#!/usr/bin/env node
// Builds scripts/data/question-corrections.json — the authoritative, replayable list of verified corrections.
// Sources (each independently verified before it is admitted):
//   1. stage-1 corrections.json (60; editorial, includes option replacements)        -> verify_corrections.cjs
//   2. stage-2 key/explanation changes between 8679eb9a and 75623bab (250 keys)        -> verify_corrections.cjs
//   3. solver findings on the website banks  (STATIC_VERIFY.csv, INCORRECT_KEY)       -> redis_verify.cjs --static
//   4. solver findings on the Redis snapshot (REDIS_VERIFY.csv, INCORRECT_KEY)        -> redis_verify.cjs
//   5. numeric keys contradicted by the row's own worked explanation, found at EXPL_BASE  -> explanation_keys.cjs
//      (only when no earlier source covers the signature, the solver does not disagree, and the question is not held)
//   6. Redis keys verified by the 2026-11-09 math recompute that the website never received (REDIS_FACTCHECK.csv,
//      written by redis_factcheck.cjs / build-public-quiz.cjs through the same gate)
// Only VERIFIED rows are admitted. Explanations: a verified explanation is kept; otherwise the row's own
// explanation is kept when it already supports the verified answer; otherwise a short explanation is
// generated from the verified calculation (marked explanation_source=generated).
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const csv = require('./csv.cjs');
const { solve, matchOptions, explanationConsistent } = require('./verify_corrections.cjs');
const { signature } = require('../../worker/practice-eligibility.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const BASE = '8679eb9a', WIP = '75623bab';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 30 }).toString();
const clean = (v) => String(v).trim().replace(/\s+/g, ' ');
const MARKER = /\b(wait|hmm|let me|let's (?:re|correct|use|adjust)|re-?calculat|re-?check|correcting options|adjust options|none of the options|not among the options|closest option)\b/i;

const display = (v) => (v[1] === 1n ? v[0].toString() : (Number(v[0]) / Number(v[1])).toFixed(2).replace(/\.?0+$/, ''));
function generated(stem, answer) {
  const r = solve(stem);
  return r ? `${r.method}: the result is ${display(r.value)}, so the answer is ${answer}.` : '';
}
const entries = new Map();
function admit(q, source, set, before, extra = {}) {
  const sig = signature(q);
  const prev = entries.get(sig);
  if (prev) {
    if (clean(prev.set.answer_text) !== clean(set.answer_text)) throw new Error('two verified answers for one signature: ' + q.question);
    prev.sources = [...new Set([...prev.sources, source])];
    if (!prev.set.explanation && set.explanation) prev.set.explanation = set.explanation, prev.explanation_source = extra.explanation_source;
    if (prev.before !== '*' && before === '*') prev.before = '*';
    else if (Array.isArray(prev.before) && Array.isArray(before)) prev.before = [...new Set([...prev.before, ...before])];
    return;
  }
  entries.set(sig, { id: 'qc-' + require('crypto').createHash('sha256').update(sig).digest('hex').slice(0, 12), match: { stem: clean(q.question), options: q.options.map(String) },
    before, set, sources: [source], ...extra });
}

// 1 + 2: earlier stages (validation CSV must be all VERIFIED).
const validation = csv.parse(fs.readFileSync(path.join(__dirname, 'CORRECTION_VALIDATION.csv'), 'utf8'));
if (validation.some((v) => v.classification !== 'VERIFIED_CORRECTION')) throw new Error('CORRECTION_VALIDATION has unverified rows');
for (const c of require('./corrections.json')) {
  const replace = {};
  c.original.options.forEach((o, i) => { if (clean(o) !== clean(c.updated.options[i])) replace[clean(o)] = c.updated.options[i]; });
  const set = { answer_text: c.updated.options[c.updated.answer_index], explanation: c.updated.explanation };
  if (Object.keys(replace).length) set.replace_options = replace;
  // When the solver independently verifies the corrected answer, any prior key on another copy may be replaced.
  const sv = solve(c.original.question);
  const anyPrior = sv && matchOptions(c.updated.options, sv.value).length === 1 && matchOptions(c.updated.options, sv.value)[0] === c.updated.answer_index;
  admit(c.original, 'stage1:' + c.bank.replace('assets/quiz-data/', '').replace('.json', '') + '#' + c.ordinal, set, anyPrior ? '*' : [c.original.options[c.original.answer_index]], { explanation_source: 'reviewed' });
}
for (const f of git('diff', '--name-only', BASE, WIP, '--', 'assets/quiz-data').trim().split('\n').filter(Boolean)) {
  const a = JSON.parse(git('show', `${BASE}:${f}`)).questions, b = JSON.parse(git('show', `${WIP}:${f}`)).questions;
  a.forEach((x, i) => {
    const y = b[i];
    if (x.answer_index === y.answer_index && x.explanation === y.explanation) return;
    // explanation-only edits are admitted only when the key is independently verified
    const r = solve(y.question); const h = r ? matchOptions(y.options, r.value) : [];
    const keyVerified = (h.length === 1 && h[0] === y.answer_index) || (x.answer_index !== y.answer_index && validation.some((v) => v.question_id === f.replace('assets/quiz-data/', '').replace('.json', '') + '#' + i && v.stage === '2'));
    if (!keyVerified) return;
    admit(x, 'stage2:' + f.replace('assets/quiz-data/', '').replace('.json', '') + '#' + (i + 1), { answer_text: y.options[y.answer_index], explanation: y.explanation },
      x.answer_index === y.answer_index ? '*' : [x.options[x.answer_index]], { explanation_source: 'stage2-verified-calculation' });
  });
}
// 3 + 4: solver findings.
// Website findings are computed here from the fixed pre-ledger commit (WIP), so a rebuild after the banks
// were corrected reproduces the same ledger. Redis findings come from REDIS_VERIFY.csv (read-only snapshot).
const wipBanks = new Map();
for (const f of git('ls-tree', '-r', '--name-only', WIP, '--', 'assets/quiz-data').trim().split(/\r?\n/).filter((x) => x.endsWith('.json')))
  wipBanks.set(f.replace('assets/quiz-data/', '').replace('.json', ''), JSON.parse(git('show', `${WIP}:${f}`)).questions);
const staticFindings = [];
for (const [b, qs] of wipBanks) qs.forEach((q, i) => {
  if (!q || q.retired || !Array.isArray(q.options) || q.options.length < 2) return;
  const r = solve(q.question); if (!r) return;
  const h = matchOptions(q.options.map(String), r.value);
  if (h.length === 1 && h[0] !== q.answer_index) staticFindings.push({ status: 'INCORRECT_KEY', stem: q.question, options: q.options.join(' | '), correct_index: h[0], redis_key: 'static:' + b, redis_index: i });
});
for (const [rows, src] of [[staticFindings, 'static-solver'], [csv.parse(fs.readFileSync(path.join(__dirname, 'REDIS_VERIFY.csv'), 'utf8')), 'redis-solver']]) {
  for (const r of rows) {
    if (r.status !== 'INCORRECT_KEY') continue;
    const options = r.options.split(' | ');
    const q = { question: r.stem, options };
    const answer = options[+r.correct_index];
    const sig = signature(q);
    if (entries.has(sig)) { admit(q, src + ':' + r.redis_key + '#' + r.redis_index, { answer_text: answer }, '*'); continue; }
    admit(q, src + ':' + r.redis_key + '#' + r.redis_index, { answer_text: answer }, '*', { explanation_source: 'pending' });
  }
}
// 5: explanation-conclusion findings (2026-12-02 answer-key repair). Computed from a fixed commit so a rebuild is
// reproducible. The row's own explanation is kept verbatim (it is the evidence) and only the stored prior key may be
// replaced (before = [old option text]), so a later editorial fix is never overwritten.
{
  const EXPL_BASE = '6fd10a38';
  const { findings, banksAt } = require('./explanation_keys.cjs');
  const held = new Set(require('../../worker/question-policy.json').entries.map((e) => signature({ question: e.stem, options: e.options })));
  const base = banksAt(ROOT, EXPL_BASE);
  const bySig = new Map();
  for (const f of findings(base)) {
    const q = base.get(f.bank)[f.row - 1];
    const sig = signature(q);
    if (entries.has(sig) || held.has(sig)) continue;
    const answer = String(q.options[f.new_index]);
    const prev = bySig.get(sig);
    if (prev === undefined) bySig.set(sig, { q, answer, before: new Set([String(q.options[q.answer_index])]), src: ['explanation-conclusion:' + f.bank + '#' + f.row] });
    else if (prev && clean(prev.answer) === clean(answer)) { prev.before.add(String(q.options[q.answer_index])); prev.src.push('explanation-conclusion:' + f.bank + '#' + f.row); }
    else bySig.set(sig, null); // copies disagree: leave for review
  }
  for (const [, v] of bySig) {
    if (!v || MARKER.test(v.q.explanation || '')) continue;
    for (const src of v.src) admit(v.q, src, { answer_text: v.answer, explanation: v.q.explanation }, [...v.before], { explanation_source: 'existing-explanation-supports-answer' });
  }
}
// 6: verified Redis recompute keys (gate: redis_factcheck.cjs). The Redis explanation travels with the key.
{
  const file = path.join(__dirname, 'REDIS_FACTCHECK.csv');
  const held = new Set(require('../../worker/question-policy.json').entries.map((e) => signature({ question: e.stem, options: e.options })));
  const bySig = new Map();
  for (const r of fs.existsSync(file) ? csv.parse(fs.readFileSync(file, 'utf8')) : []) {
    const q = { question: r.stem, options: JSON.parse(r.options) };
    const sig = signature(q);
    if (held.has(sig)) continue;
    const prev = bySig.get(sig);
    if (prev === undefined) bySig.set(sig, { q, r, src: [`redis-factcheck:${r.redis_key}#${r.redis_index}`] });
    else if (prev && clean(prev.r.answer_text) === clean(r.answer_text)) prev.src.push(`redis-factcheck:${r.redis_key}#${r.redis_index}`);
    else bySig.set(sig, null); // copies disagree: leave for review
  }
  for (const [sig, v] of bySig) {
    if (!v) continue;
    const prev = entries.get(sig);
    if (prev) { if (clean(prev.set.answer_text) === clean(v.r.answer_text)) prev.sources = [...new Set([...prev.sources, ...v.src])]; continue; } // earlier source wins
    for (const src of v.src) admit(v.q, src, { answer_text: v.r.answer_text, explanation: v.r.explanation }, '*', { explanation_source: 'redis-math-recompute' });
  }
}
// Explanations for solver entries: keep the row's own when it supports the answer, else generate.
const DATA = path.join(ROOT, 'assets/quiz-data');
const rowsBySig = new Map();
for (const qs of wipBanks.values()) for (const q of qs) if (q && Array.isArray(q.options)) { const s = signature(q); if (!rowsBySig.has(s)) rowsBySig.set(s, q); }
for (const [sig, e] of entries) {
  if (e.set.explanation) continue;
  const own = rowsBySig.get(sig)?.explanation || '';
  if (own && explanationConsistent(own, e.set.answer_text) === 'yes' && !MARKER.test(own)) { e.explanation_source = 'existing-explanation-supports-answer'; e.set.explanation = own; continue; }
  e.set.explanation = generated(e.match.stem, e.set.answer_text);
  e.explanation_source = 'generated-from-verified-calculation';
}
const out = { version: 1, description: 'Verified answer corrections, keyed by content signature (stem + sorted options). Apply with scripts/lib/question-corrections.cjs. Never edit by hand without adding evidence.',
  generated_by: 'scripts/audit/build_ledger.cjs', entries: [...entries.values()].sort((a, b) => (a.id < b.id ? -1 : 1)) };
fs.mkdirSync(path.join(ROOT, 'scripts/data'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'scripts/data/question-corrections.json'), JSON.stringify(out, null, 1) + '\n');
const t = {}; for (const e of out.entries) { const k = e.sources.map((s) => s.split(':')[0]).sort().join('+'); t[k] = (t[k] || 0) + 1; }
const ex = {}; for (const e of out.entries) ex[e.explanation_source] = (ex[e.explanation_source] || 0) + 1;
console.log(JSON.stringify({ entries: out.entries.length, by_source: t, explanations: ex }, null, 1));
