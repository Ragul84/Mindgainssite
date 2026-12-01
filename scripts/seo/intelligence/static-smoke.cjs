#!/usr/bin/env node
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { readManifest } = require('./apply-guidance.cjs');

const ROOT = path.resolve(__dirname, '../../..');
const queue = readManifest(path.join(__dirname, 'page-work-queue.csv'));
const assets = new Set();
const mime = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end(); return; }
  const relative = pathname.replace(/^\/+/, '').replace(/\/$/, '');
  let file = path.resolve(ROOT, relative || '.', relative ? 'index.html' : 'index.html');
  if (path.extname(relative)) file = path.resolve(ROOT, relative);
  if (!file.startsWith(ROOT + path.sep) && file !== path.join(ROOT, 'index.html')) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});

function listen() { return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port))); }
function close() { return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())); }

(async () => {
  const port = await listen();
  const base = `http://127.0.0.1:${port}`;
  const failures = [];
  let pages = 0;
  let quizAssets = 0;
  try {
    for (const row of queue) {
      const route = row.canonical_route.replace(/\/+$/, '') + '/';
      const response = await fetch(base + route);
      const html = await response.text();
      const expectedCanonical = `https://mindgains.ai${route}`;
      if (response.status !== 200) failures.push(`${route}: HTTP ${response.status}`);
      if (!html.includes(`<link rel="canonical" href="${expectedCanonical}"`)) failures.push(`${route}: canonical mismatch`);
      if (!/<title>[^<]+<\/title>/i.test(html) || !/<meta name="description" content="[^"]+"/i.test(html) || !/<h1\b/i.test(html)) failures.push(`${route}: missing title, description or H1`);
      if (/noindex/i.test(html)) failures.push(`${route}: noindex in production-targeted HTML`);
      if (route === '/tnpsc/tamil/thirukkural/' && !/[\u0B80-\u0BFF]/.test(html)) failures.push(`${route}: Tamil content has no Tamil Unicode`);
      for (const match of html.matchAll(/data-quiz-src="([^"]+)"/g)) assets.add(match[1]);
      pages++;
    }
    for (const asset of assets) {
      const response = await fetch(base + asset);
      if (response.status !== 200) { failures.push(`${asset}: HTTP ${response.status}`); continue; }
      try {
        const data = await response.json();
        if (!Array.isArray(data.questions) || data.questions.length === 0) failures.push(`${asset}: empty or invalid quiz bank`);
      } catch { failures.push(`${asset}: invalid JSON`); }
      quizAssets++;
    }
    const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
    if (!locs.length || locs.some((url) => !url.startsWith('https://mindgains.ai/'))) failures.push('sitemap contains a non-production or invalid URL');
    if (/localhost|127\.0\.0\.1|staging/i.test(sitemap)) failures.push('sitemap leaks a staging or local URL');
    console.log(`Static HTTP smoke: ${pages}/${queue.length} canonical routes, ${quizAssets}/${assets.size} quiz datasets, ${locs.length} sitemap URLs; ${failures.length} errors.`);
    for (const failure of failures) console.error(failure);
    process.exitCode = failures.length ? 1 : 0;
  } finally {
    await close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
