#!/usr/bin/env node
/* Corpus test for assets/mg-explain.js (the explanation formatter). Runs over every explanation in assets/quiz-data.
 * Asserts: never throws or returns empty; HTML is balanced and escaped; the visible words are the original words except
 * the logged cleanup (removed sentences, "Wait," lead-ins, "**" markers, solver labels); cleanup never empties an explanation.
 * Prints the cleanup counts and how many suspected artifacts remain untouched.   node scripts/audit/test-explain.cjs [--json out.json] */
const fs = require('fs'), path = require('path');
const X = require('../../assets/mg-explain.js');
const DATA = path.join(__dirname, '..', '..', 'assets', 'quiz-data');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = path.join(d, e.name); return e.isDirectory() ? walk(p) : e.name.endsWith('.json') ? [p] : []; });
const dec = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const toks = (s) => dec(s).toLowerCase().replace(/\*\*/g, '').replace(/\s*\*\s*/g, ' × ').replace(/\s*×\s*/g, ' × ').replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').split(' ').filter(Boolean);
const sub = (small, big) => { let j = 0; for (const t of big) if (j < small.length && t === small[j]) j++; return j === small.length; };
const ARTIFACT = /\b(wait|hmm+|oops|let me (?:re|check|verify|redo|calc)|let's re|re-?check|re-?evaluat|re-?calc|answer_index|correct index)\b/i;
let n = 0, fails = [], modes = { single: 0, math: 0, prose: 0 }, keys = 0, removed = {}, cleanedN = 0, residual = 0, tamil = 0;
for (const f of walk(DATA)) {
  let j; try { j = JSON.parse(fs.readFileSync(f, 'utf8')); } catch { continue; }
  for (const q of j.questions || []) {
    const e = String(q.explanation || ''); if (!e.trim()) continue; n++;
    let h, p;
    try { h = X.html(e); p = X.parse(e); } catch (err) { fails.push([f, 'throw ' + err.message]); continue; }
    if (!h) { fails.push([f, 'empty']); continue; }
    modes[p.mode]++; if (p.key) keys++; if (/[\u0B80-\u0BFF]/.test(e)) tamil++;
    let any = false; for (const k in p.removed) { removed[k] = (removed[k] || 0) + p.removed[k]; if (p.removed[k]) any = true; }
    if (any) cleanedN++;
    const open = (h.match(/<(div|p|ol|ul|li|span|sup|sub)\b/g) || []).length, close = (h.match(/<\/(div|p|ol|ul|li|span|sup|sub)>/g) || []).length;
    if (open !== close) fails.push([f, 'unbalanced tags', e.slice(0, 80)]);
    if (/<(script|img|iframe|a )/i.test(h)) fails.push([f, 'raw tag in output']);
    const t = h.replace(/<div class="mg-x-head">.*?<\/div>/, '').replace(/<p class="mg-x-key">.*?<\/p>/, '').replace(/<\/(li|p)>/g, ' ').replace(/<[^>]+>/g, '');
    if (!sub(toks(t), toks(e))) fails.push([f, 'text not a subsequence of the original', e.slice(0, 100)]);
    if (!any && toks(t).join(' ') !== toks(e).join(' ')) fails.push([f, 'text changed without a logged cleanup', e.slice(0, 100)]);
    if (ARTIFACT.test(p.units.join(' '))) residual++;
  }
}
const out = { explanations: n, modes, keyLines: keys, tamil, explanationsCleaned: cleanedN, removedUnits: removed, residualSuspectedArtifacts: residual, failures: fails.length };
console.log(JSON.stringify(out, null, 1));
const ji = process.argv.indexOf('--json'); if (ji > 0) fs.writeFileSync(process.argv[ji + 1], JSON.stringify(out, null, 1));
if (fails.length) { console.error(fails.slice(0, 15)); process.exit(1); }
console.log('Explanation formatter corpus test passed.');
