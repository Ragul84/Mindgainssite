#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '../../..');
const HERE = __dirname;

function parseLine(line) {
  const fields = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') { field += '"'; i++; }
      else quoted = !quoted;
    } else if (char === ',' && !quoted) {
      fields.push(field); field = '';
    } else field += char;
  }
  if (quoted) throw new Error('Unclosed quote in guidance CSV row');
  fields.push(field);
  return fields;
}

function readManifest(file) {
  const text = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '');
  const lines = text.split(/\r?\n/).filter(Boolean);
  const headers = parseLine(lines.shift());
  return lines.map((line) => {
    const values = parseLine(line);
    if (values.length !== headers.length) throw new Error(`Malformed row in ${path.basename(file)}: ${line}`);
    return Object.fromEntries(headers.map((key, i) => [key, values[i]]));
  });
}

function escapeHtml(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function applyRow(html, route, row, marker) {
  const block = `<section class="search-intent-guide" data-seo-guidance="${marker}" aria-label="Study guidance"><p>${escapeHtml(row.introductory_study_guidance)}</p></section>`;
  const existing = new RegExp(`<section class="search-intent-guide" data-seo-guidance="${marker}"[^>]*>[\\s\\S]*?<\\/section>`);
  if (existing.test(html)) return html.replace(existing, block);
  const main = html.indexOf('<main');
  if (main < 0) throw new Error(`Missing main element on ${route}`);
  const heroEnd = html.indexOf('</section>', main);
  if (heroEnd < 0) throw new Error(`Missing first content section on ${route}`);
  const insertAt = heroEnd + '</section>'.length;
  return `${html.slice(0, insertAt)}${block}${html.slice(insertAt)}`;
}

function applyAll(root = ROOT, manifestPaths = null) {
  const manifests = manifestPaths || fs.readdirSync(HERE)
    .filter((name) => /^page-guidance-batch-.*\.csv$/.test(name))
    .sort()
    .map((name) => path.join(HERE, name));
  let changed = 0;
  let checked = 0;
  for (const manifest of manifests) {
    const marker = `seo-guidance-${path.basename(manifest, '.csv').replace('page-guidance-', '')}`;
    for (const row of readManifest(manifest)) {
      if (row.status !== 'PREPARED' || !row.canonical_path || !row.introductory_study_guidance) {
        throw new Error(`Incomplete guidance row in ${path.basename(manifest)}`);
      }
      const route = row.canonical_path.trim().replace(/^\/\s+/, '/').replace(/^\/+|\/+$/g, '');
      const page = path.join(root, route, 'index.html');
      if (!fs.existsSync(page)) throw new Error(`Guided page does not exist: ${route}`);
      const before = fs.readFileSync(page, 'utf8');
      const after = applyRow(before, route, row, marker);
      if (after !== before) { fs.writeFileSync(page, after, 'utf8'); changed++; }
      checked++;
    }
  }
  return { checked, changed };
}

if (require.main === module) {
  const result = applyAll(ROOT, process.argv.slice(2).map((file) => path.resolve(file)).length ? process.argv.slice(2).map((file) => path.resolve(file)) : null);
  console.log(`Applied ${result.checked} guidance records; updated ${result.changed} pages.`);
}

module.exports = { applyAll, readManifest, applyRow };
