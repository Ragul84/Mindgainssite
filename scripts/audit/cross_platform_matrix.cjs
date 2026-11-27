#!/usr/bin/env node
// Cross-platform verification matrix (offline). For every item of a migration manifest it simulates:
//   App (updated build): manifest "after" row -> app normaliseQuestion shuffle -> utils/questionServability.ts
//   App (installed build): same, without the servability gate (shows what older installs still do)
//   Website: the matching website row (by content signature) -> worker practice-eligibility usable()/explanationOf()
// and checks question identity, answer text, explanation and hold status agree with the verified ledger.
// Usage: node cross_platform_matrix.cjs --manifest DIR/manifest.json   (needs esbuild on NODE_PATH)
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');
const csv = require('./csv.cjs');
const elig = require('../../worker/practice-eligibility.cjs');
const { load } = require('../lib/question-corrections.cjs');
const { appQuestionId } = require('./app_identity.cjs');

const arg = (k) => process.argv[process.argv.indexOf(k) + 1];
const m = JSON.parse(fs.readFileSync(arg('--manifest'), 'utf8'));
const APP = process.env.MINDWHITE_DIR || 'C:/mindwhite';
const srcGate = path.join(APP, 'utils/questionServability.ts');
const gm = new Module(srcGate); gm.filename = srcGate;
gm._compile(require('esbuild').transformSync(fs.readFileSync(srcGate, 'utf8'), { loader: 'ts', format: 'cjs' }).code, srcGate);
const { isServableQuestion } = gm.exports;

// app shuffle (same verbatim copy validated by app_identity.cjs)
const seeded = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } let st = h >>> 0; return () => { st = (st + 0x6d2b79f5) >>> 0; let t = st; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
function appView(o) {
  const question = o.question_text || o.question || o.prompt || o.passage;
  const qtype = o.question_type || o.type || '';
  let options = o.options;
  let k = typeof o.correct_answer === 'number' ? o.correct_answer : typeof o.answer_index === 'number' ? o.answer_index : undefined;
  if (options && options.length >= 2 && (!qtype || /mcq/i.test(qtype)) && typeof k === 'number' && k >= 0 && k < options.length) {
    const rng = seeded(String(question || '')); const idx = options.map((_, i) => i);
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    options = idx.map((i) => o.options[i]); k = idx.indexOf(k);
  }
  const norm = { question, options, answer_index: k, explanation: o.explanation || '', trust_status: o.trust_status || 'legacy_unverified' };
  return { norm, answer: typeof k === 'number' ? String(options[k]) : null, servableUpdated: isServableQuestion(norm), servableInstalled: true };
}

const DATA = path.join(__dirname, '..', '..', 'assets/quiz-data');
const web = new Map();
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.json')) JSON.parse(fs.readFileSync(p, 'utf8')).questions.forEach((q, i) => { if (q && Array.isArray(q.options) && !q.retired) { const s = elig.signature(q); if (!web.has(s)) web.set(s, { q, id: path.relative(DATA, p).split(path.sep).join('/').replace(/\.json$/, '') + '#' + (i + 1) }); } }); } })(DATA);
const ledger = load();
const clean = (v) => String(v ?? '').trim().replace(/\s+/g, ' ');

const rows = [];
const t = { items: 0, shared_with_website: 0, pass: 0, fail: 0 };
for (const it of m.items) {
  t.items++;
  const before = JSON.parse(it.before), after = JSON.parse(it.after);
  const a = appView(after);
  const stem = after.question_text || after.question || after.prompt || '';
  const sig = elig.signature({ question: stem, options: after.options });
  const w = web.get(sig);
  const entry = ledger.bySig.get(elig.signature({ question: stem, options: before.options }));
  const held = after.trust_status === 'quarantined';
  const checks = [];
  checks.push(['identity_stable', appQuestionId(before) === appQuestionId(after)]);
  if (entry) checks.push(['app_answer_matches_ledger', clean(a.answer) === clean(entry.set.answer_text)]);
  if (entry && entry.set.explanation) checks.push(['app_explanation_matches_ledger', clean(a.norm.explanation) === clean(entry.set.explanation)]);
  checks.push(['app_hold_enforced_updated_build', held ? a.servableUpdated === false : a.servableUpdated === true]);
  if (w) {
    t.shared_with_website++;
    const wUsable = elig.usable(w.q);
    const wAnswer = clean(w.q.options[w.q.answer_index]);
    checks.push(['same_hold_status_both_platforms', held === !wUsable || (!held && !wUsable && elig.policyOf(w.q) !== 'held')]);
    if (!held) checks.push(['same_answer_text_both_platforms', wAnswer === clean(a.answer)]);
    if (!held && entry) checks.push(['website_explanation_matches_ledger', clean(elig.explanationOf(w.q)) === clean(entry.set.explanation || w.q.explanation)]);
  }
  const ok = checks.every(([, v]) => v);
  ok ? t.pass++ : t.fail++;
  rows.push({ redis_key: it.key, redis_index: it.index, app_id: it.app_id, website_id: w ? w.id : '', change: it.changes.join('+'), held: held ? 'yes' : 'no',
    app_answer: a.answer ?? '', website_answer: w ? w.q.options[w.q.answer_index] : '', installed_app_serves_held: held ? 'YES (needs app update)' : 'n/a',
    checks: checks.map(([k, v]) => `${k}=${v ? 'ok' : 'FAIL'}`).join(' '), result: ok ? 'PASS' : 'FAIL' });
}
fs.writeFileSync(path.join(__dirname, 'CROSS_PLATFORM_MATRIX.csv'), csv.stringify(rows));
console.log(JSON.stringify(t));
if (t.fail) process.exitCode = 1;
