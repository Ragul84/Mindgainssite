#!/usr/bin/env node
/*
 * Proves the explanation redesign is presentation-only. For every page the redesign rebuilt it compares the
 * file at <baseRef> (default HEAD) with the working tree, article by article:
 *   - question title, option list and Answer line must be byte-identical,
 *   - JSON-LD blocks, <title>, canonical and everything outside the MG style block and the explanation must be identical,
 *   - the explanation text must be identical after normalisation, or differ only by removed junk sentences
 *     (new words are a subsequence of the old words). Anything else is reported as a mismatch (exit 1).
 * Usage: node scripts/audit/verify-explanation-redesign.cjs [baseRef] [--json out.json]
 */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const jsonOut = args.includes('--json') ? args[args.indexOf('--json') + 1] : null;
const base = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--json') || 'HEAD';
const sh = (c) => cp.execSync(c, { cwd: ROOT, maxBuffer: 1 << 28 }).toString();
const files = sh(`git diff --name-only ${base} -- '*.html'`).split('\n').filter(Boolean);
const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const words = (s) => dec(s).toLowerCase().replace(/\*\*/g, '').replace(/\*/g, '×').replace(/\s+/g, '').replace(/[^\S]+/g, '');
const tokens = (s) => dec(s).toLowerCase().replace(/\*\*/g, '').replace(/\s*\*\s*/g, ' × ').replace(/\s*×\s*/g, ' × ').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').split(/ /).filter(Boolean);
function isSubsequence(small, big) { let j = 0; for (const t of big) if (j < small.length && t === small[j]) j++; return j === small.length; }
const OLD_EXP = /<p><strong>Explanation:<\/strong> (.*?)<\/p>/;
function articles(html) { return html.split('<article class="mg-seo-question">').slice(1).map((a) => a.slice(0, a.indexOf('</article>'))); }
function newExpText(a) {
  const m = a.match(/<div class="mg-x [^>]*>([\s\S]*)$/); if (!m) return null;
  let t = m[1].replace(/<div class="mg-x-head">.*?<\/div>/, '').replace(/<p class="mg-x-key">.*?<\/p>/, '');
  t = t.replace(/<\/(li|p)>/g, ' ').replace(/<[^>]+>/g, '');
  return t.replace(/<\/div>$/, '');
}
const strip = (html) => html
  .replace(/<!-- MG_SEO_STYLE_START -->[\s\S]*?<!-- MG_SEO_STYLE_END -->/, '')
  .replace(/<article class="mg-seo-question">[\s\S]*?<\/article>/g, (a) => '<article>' + a.slice(a.indexOf('<h3'), a.indexOf('</ol>') + 5) + (a.match(/<p><strong>Answer:<\/strong>.*?<\/p>/) || [''])[0] + '</article>');
const R = { pages: files.length, articles: 0, expOld: 0, expNew: 0, identical: 0, cleaned: 0, mismatch: 0, structureDiff: 0, jsonLdDiff: 0, outsideDiff: 0, titleDiff: 0, samples: [], mismatches: [] };
for (const f of files) {
  let oldH; try { oldH = sh(`git show ${base}:${f}`); } catch { continue; }
  const newH = fs.readFileSync(path.join(ROOT, f), 'utf8');
  const A = articles(oldH), B = articles(newH);
  if (A.length !== B.length) { R.structureDiff++; R.mismatches.push({ f, why: `articles ${A.length} -> ${B.length}` }); continue; }
  R.articles += A.length;
  const ld = (h) => (h.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).join('\n');
  if (ld(oldH) !== ld(newH)) { R.jsonLdDiff++; R.mismatches.push({ f, why: 'json-ld differs' }); }
  if (strip(oldH) !== strip(newH)) { R.outsideDiff++; R.mismatches.push({ f, why: 'content outside explanations/style differs' }); }
  for (let i = 0; i < A.length; i++) {
    const a = A[i], b = B[i];
    const head = (x) => x.slice(0, x.indexOf('</ol>') + 5) + (x.match(/<p><strong>Answer:<\/strong>.*?<\/p>/) || [''])[0];
    if (head(a) !== head(b)) { R.structureDiff++; R.mismatches.push({ f, i, why: 'question/options/answer differ' }); continue; }
    const om = a.match(OLD_EXP), nt = newExpText(b);
    if (!om && !nt) continue;
    if (om) R.expOld++; if (nt != null) R.expNew++;
    if (!om || nt == null) { R.mismatch++; R.mismatches.push({ f, i, why: 'explanation missing on one side' }); continue; }
    const ot = om[1].replace(/<br>/g, ' ');
    if (words(ot) === words(nt)) R.identical++;
    else if (isSubsequence(tokens(nt), tokens(ot))) { R.cleaned++; if (R.samples.length < 8) R.samples.push({ f, i, before: dec(ot).slice(0, 400), after: dec(nt).replace(/\s+/g, ' ').slice(0, 400) }); }
    else { R.mismatch++; R.mismatches.push({ f, i, why: 'explanation text differs beyond removals', before: dec(ot).slice(0, 300), after: dec(nt).slice(0, 300) }); }
  }
}
console.log(JSON.stringify({ ...R, mismatches: R.mismatches.slice(0, 10), samples: undefined }, null, 1));
if (jsonOut) fs.writeFileSync(jsonOut, JSON.stringify(R, null, 1));
process.exit(R.mismatch || R.structureDiff || R.jsonLdDiff || R.outsideDiff ? 1 : 0);
