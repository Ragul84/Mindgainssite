#!/usr/bin/env node
// Per-topic mathematical verification coverage on the website banks, measured on the pre-ledger snapshot
// (commit 75623bab) so "incorrect detected" and "corrected" are real before/after numbers. Also checks the
// rank-mock pack and the PYQ snapshot (read-only: official keys are never changed by this tool).
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { solve, matchOptions } = require('./verify_corrections.cjs');
const elig = require('../../worker/practice-eligibility.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const WIP = '75623bab';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 30 }).toString();
const TOPIC = [[/simple-interest|si-ci/, 'Simple and Compound Interest'], [/percentage/, 'Percentage'], [/profit-loss/, 'Profit and Loss'], [/ratio-proportion/, 'Ratio and Proportion'],
  [/average/, 'Average'], [/hcf-lcm/, 'HCF and LCM'], [/time-work/, 'Time and Work'], [/time-distance|speed-distance/, 'Speed, Time and Distance'], [/ages?/, 'Age Problems'],
  [/number-system/, 'Number Systems'], [/geometry|mensuration/, 'Mensuration / Geometry'], [/probability/, 'Probability'], [/algebra/, 'Algebra'], [/physics/, 'Physics'],
  [/simplification/, 'Simplification'], [/data-interpretation/, 'Data Interpretation'], [/series/, 'Series'], [/arithmetic/, 'Arithmetic (mixed)'], [/^(ncert|samacheer)\/maths\//, 'School maths (NCERT/Samacheer)']];
const topicOf = (b) => (TOPIC.find(([re]) => re.test(b)) || [null, null])[1];
const cur = new Map();
const out = {};
for (const f of git('ls-tree', '-r', '--name-only', WIP, '--', 'assets/quiz-data').trim().split(/\r?\n/).filter((x) => x.endsWith('.json'))) {
  const b = f.replace('assets/quiz-data/', '').replace('.json', '');
  const t = topicOf(b); if (!t) continue;
  const before = JSON.parse(git('show', `${WIP}:${f}`)).questions;
  const now = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).questions;
  const c = (out[t] = out[t] || { total_records: 0, parsed_by_independent_solver: 0, verified_correct_before: 0, incorrect_key_detected: 0, corrected: 0, no_correct_option_held: 0, several_options_held: 0, held_any_reason_now: 0, not_independently_verified: 0 });
  before.forEach((q, i) => {
    if (!q || q.retired || !Array.isArray(q.options)) return;
    c.total_records++;
    if (elig.held(now[i])) c.held_any_reason_now++;
    const r = solve(q.question);
    if (!r) { c.not_independently_verified++; return; }
    c.parsed_by_independent_solver++;
    const h = matchOptions(q.options.map(String), r.value);
    if (h.length === 1 && h[0] === q.answer_index) c.verified_correct_before++;
    else if (h.length === 1) { c.incorrect_key_detected++; if (now[i].answer_index === h[0]) c.corrected++; }
    else if (!h.length) c.no_correct_option_held++;
    else c.several_options_held++;
  });
}
// rank-mock pack and PYQ (report only)
const extra = {};
const pack = JSON.parse(fs.readFileSync(path.join(ROOT, 'worker/rank-mock-pack.json'), 'utf8'));
const rm = { rows: 0, solved: 0, correct: 0, incorrect: [], no_option: [], held_by_policy: [] };
for (const [s, rows] of Object.entries(pack)) for (const r of rows) {
  rm.rows++;
  if (elig.held({ question: r.q, options: r.o })) rm.held_by_policy.push(`${s}/${r.h}`);
  const v = solve(r.q); if (!v) continue; rm.solved++;
  const h = matchOptions(r.o.map(String), v.value);
  if (h.length === 1 && h[0] === r.a) rm.correct++; else if (h.length === 1) rm.incorrect.push(`${s}/${r.h}`); else rm.no_option.push(`${s}/${r.h}`);
}
extra.rank_mock = rm;
const pyq = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/pyq.json'), 'utf8'));
const py = { rows: pyq.length, solved: 0, agrees_with_official_key: 0, disagrees: [] };
for (const r of pyq) { const v = solve(r.q); if (!v) continue; py.solved++; const h = matchOptions((r.opts || []).map(String), v.value); const keys = Array.isArray(r.a) ? r.a : [r.a]; if (h.length === 1 && keys.includes(h[0])) py.agrees_with_official_key++; else py.disagrees.push(`${r.exam}/${r.year}/${r.slug}/${r.n}`); }
extra.pyq = py;
// Tamil-script numeric stems in the website banks (not parsed by the solvers)
let tamil = 0;
for (const [, q] of [].entries()) void q;
for (const f of git('ls-tree', '-r', '--name-only', WIP, '--', 'assets/quiz-data').trim().split(/\r?\n/).filter((x) => x.endsWith('.json') && /maths|quant/.test(x)))
  for (const q of JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).questions) if (q && /[஀-௿]/.test(q.question) && /\d/.test(q.question)) tamil++;
extra.tamil_numeric_stems_in_maths_banks_not_parsed = tamil;
const res = { measured_on: WIP + ' (before ledger) and current banks (after)', per_topic: out, ...extra };
fs.writeFileSync(path.join(__dirname, 'COVERAGE.json'), JSON.stringify(res, null, 1));
const tot = Object.values(out).reduce((a, c) => { for (const k in c) a[k] = (a[k] || 0) + c[k]; return a; }, {});
console.log(JSON.stringify({ totals: tot, rank_mock: { ...rm, incorrect: rm.incorrect.length, no_option: rm.no_option.length, held_by_policy: rm.held_by_policy.length }, pyq: { ...py, disagrees: py.disagrees.slice(0, 10), n_disagree: py.disagrees.length }, tamil }, null, 1));
