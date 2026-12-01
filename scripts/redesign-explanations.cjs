#!/usr/bin/env node
/*
 * One-off, in-place: rewrites ONLY the explanation block of every static question preview
 * (`<p><strong>Explanation:</strong> …</p>` → the MGExplain block) and adds the mg-explain.css link to the
 * MG_SEO_STYLE block. It reads the explanation text from the page itself, so questions, options, answers,
 * JSON-LD, URLs and the sitemap are never touched, even where the page is older than the question bank.
 * build-static-seo-content.cjs emits the same markup, so later full rebuilds keep the new look.
 *   node scripts/redesign-explanations.cjs [--check]      (--check: report only, write nothing)
 */
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.resolve(__dirname, '..');
const CHECK = process.argv.includes('--check');
const MGX = require('../assets/mg-explain.js');
const CSS_V = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets', 'mg-explain.css'))).digest('hex').slice(0, 8);
const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const SKIP = new Set(['node_modules', '.git', '.wrangler', 'nationlap', 'quiz-data']);
const stats = { pages: 0, explanations: 0, removed: { draft: 0, meta: 0, filler: 0, lead: 0, label: 0, repeat: 0, markdown: 0 }, modes: { single: 0, math: 0, prose: 0 }, keyLines: 0, explanationsCleaned: 0 };
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p); else if (e.name === 'index.html') page(p);
  }
}
function page(p) {
  const h0 = fs.readFileSync(p, 'utf8');
  if (!h0.includes('mg-seo-question') || !/<p><strong>Explanation:<\/strong> /.test(h0)) return;
  let h = h0.replace(/<p><strong>Explanation:<\/strong> (.*?)<\/p>/g, (_, x) => {
    const text = dec(x.replace(/<br>/g, '\n'));
    const parsed = MGX.parse(text);
    stats.explanations++; stats.modes[parsed.mode]++; if (parsed.key) stats.keyLines++;
    let any = false; for (const k in parsed.removed) { stats.removed[k] += parsed.removed[k]; if (parsed.removed[k]) any = true; }
    if (any) stats.explanationsCleaned++;
    return MGX.html(text);
  });
  if (!h.includes('/assets/mg-explain.css')) h = h.replace('<!-- MG_SEO_STYLE_START --><style>', `<!-- MG_SEO_STYLE_START --><link rel="stylesheet" href="/assets/mg-explain.css?v=${CSS_V}"><style>`);
  if (h !== h0) { stats.pages++; if (!CHECK) fs.writeFileSync(p, h); }
}
walk(ROOT);
console.log(JSON.stringify({ mode: CHECK ? 'check (nothing written)' : 'applied', cssVersion: CSS_V, ...stats }, null, 1));
