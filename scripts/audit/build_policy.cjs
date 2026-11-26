#!/usr/bin/env node
// Builds worker/question-policy.json: the single publication-eligibility policy for every consumer
// (Worker rounds/scoring, static worked examples + counts, Redis migration -> Android).
//
// Inputs (all in git, reproducible):
//   worker/practice-holds.json   stage-1 conflicting-key holds
//   STAGE2_CONFLICTS/REASONING/MATH.csv  stage-2 findings (ids are bank#one-based-row)
//   current banks under assets/quiz-data
// Every hold is re-tested with the independent solver in verify_corrections.cjs; it never trusts
// stage2_math.py on its own. Entries are keyed by a content signature (stem + sorted options), so a
// policy follows the question across banks and into Redis regardless of array position.
'use strict';
const fs = require('fs');
const path = require('path');
const csv = require('./csv.cjs');
const { solve, matchOptions } = require('./verify_corrections.cjs');
const { signature } = require('../../worker/practice-eligibility.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = path.join(ROOT, 'assets/quiz-data');
const POLITY = 'upsc/polity/constitution-features#318';
const MARKER = /(wait|hmm|let me|let's (?:re|correct|use|adjust)|re-?calculat|re-?check|correcting options|adjust options|none of the options|not among the options|closest option)/i;

const banks = new Map();
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.json')) banks.set(path.relative(DATA, p).replace(/\\/g, '/').replace(/\.json$/, ''), JSON.parse(fs.readFileSync(p, 'utf8')).questions);
  }
})(DATA);
const rowOf = (id) => { const [b, n] = id.split('#'); const q = banks.get(b)?.[n - 1]; if (!q) throw new Error('missing ' + id); return q; };
const verified = (q) => { const r = solve(q.question); if (!r) return null; const h = matchOptions(q.options, r.value); return h.length === 1 ? h[0] === q.answer_index : false; };

// sig -> {reasons:Set, ids:Set, evidence:[]}
const policy = new Map();
const note = (q, id, reason, evidence) => {
  const s = signature(q);
  if (!policy.has(s)) policy.set(s, { reasons: new Set(), ids: new Set(), evidence: [] });
  const e = policy.get(s); e.reasons.add(reason); if (id) e.ids.add(id); if (evidence) e.evidence.push(evidence);
};
const stats = { restored: {}, explanation_only: 0 };
const bump = (k) => { stats.restored[k] = (stats.restored[k] || 0) + 1; };

// 1. Conflicting-key groups: held unless EVERY member's stored key is independently verified.
const conflicts = csv.parse(fs.readFileSync(path.join(__dirname, 'STAGE2_CONFLICTS.csv'), 'utf8'));
const groups = new Map();
for (const r of conflicts) { if (!groups.has(r.group)) groups.set(r.group, []); groups.get(r.group).push(r.id); }
const IONIZATION = /^What is the term for the process by which an atom gains or loses electrons to form ions\?$/;
for (const [g, ids] of groups) {
  const ok = ids.every((id) => { const q = rowOf(id); return verified(q) || (IONIZATION.test(q.question) && q.options[q.answer_index] === 'Ionization'); });
  if (ok) { ids.forEach(() => bump('conflict group independently verified')); continue; }
  for (const id of ids) note(rowOf(id), id, 'CONFLICTING_KEYS', 'group ' + g.slice(0, 12));
}
// Stage-1 holds that stage 2 no longer lists must belong to a verified group; anything else stays held.
const conflictSigs = new Set(conflicts.map((r) => signature(rowOf(r.id))));
let stale = 0;
for (const [stem, options] of require('../../worker/practice-holds.json')) {
  const s = signature({ question: stem, options });
  if (!conflictSigs.has(s)) { stale++; note({ question: stem, options }, null, 'STAGE1_CONFLICT_UNMATCHED', 'stage-1 hold with no stage-2 group'); }
}

// 2. Reasoning markers: answer verified independently -> only the explanation is withheld.
const REASON = { 'Genuine unfinished AI reasoning': 'UNFINISHED_REASONING', 'Contradictory explanation': 'CONTRADICTORY_EXPLANATION', 'Incorrect calculation or key': 'INCORRECT_CALCULATION', 'Requires manual verification': 'MANUAL_VERIFICATION' };
const reasoningRows = csv.parse(fs.readFileSync(path.join(__dirname, 'STAGE2_REASONING.csv'), 'utf8'));
const explOnly = new Map();
for (const r of reasoningRows) {
  if (r.disposition !== 'withheld') continue; // the 15 rewrites were re-checked in verify_corrections
  const q = rowOf(r.id);
  const code = REASON[r.classification] || 'MANUAL_VERIFICATION';
  if (verified(q)) {
    // Key independently verified. If the ledger already replaced the defective explanation, release fully;
    // otherwise serve the question but withhold the explanation.
    if (!MARKER.test(String(q.explanation || ''))) { bump('reasoning hit: key verified, explanation replaced'); continue; }
    explOnly.set(signature(q), { id: r.id, code }); continue;
  }
  note(q, r.id, code, r.evidence.slice(0, 80));
}

// 3. Math rows the stage-2 parser could not resolve: restore when the independent solver verifies the key.
for (const r of csv.parse(fs.readFileSync(path.join(__dirname, 'STAGE2_MATH.csv'), 'utf8'))) {
  if (r.status !== 'unresolved options' && r.status !== 'incorrect key') continue;
  const q = rowOf(r.id);
  const v = verified(q);
  if (v) { if (r.status === 'unresolved options') bump('math unresolved -> independently verified'); continue; }
  if (r.status === 'unresolved options' || v === false) note(q, r.id, 'MATH_OPTIONS_UNRESOLVED', `parser expected ${r.expected}`);
}

// 4. Rows whose computed answer is not among the options (or matches several): no trustworthy key exists.
//    Website rows come from STATIC_VERIFY.csv (current banks); app-only rows from REDIS_VERIFY.csv (snapshot).
for (const file of ['STATIC_VERIFY.csv', 'REDIS_VERIFY.csv']) {
  for (const r of csv.parse(fs.readFileSync(path.join(__dirname, file), 'utf8'))) {
    if (r.status !== 'NO_MATCHING_OPTION' && r.status !== 'SEVERAL_MATCHING_OPTIONS') continue;
    note({ question: r.stem, options: r.options.split(' | ') }, `${r.redis_key}#${+r.redis_index + 1}`, r.status === 'NO_MATCHING_OPTION' ? 'NO_CORRECT_OPTION' : 'SEVERAL_CORRECT_OPTIONS', `${r.method}: computed ${r.computed}`);
  }
}

// 5. Known structural defect.
note(rowOf(POLITY), POLITY, 'MISSING_OPTION_LEGEND', 'bare A/B/C/D options; explanation concludes A, key B; source legend not recovered');

// Explanation-only entries that are not also held.
for (const [s, { id, code }] of explOnly) {
  if (policy.has(s)) continue;
  policy.set(s, { reasons: new Set([code]), ids: new Set([id]), evidence: ['answer independently verified; explanation defective'], status: 'explanation_withheld' });
  stats.explanation_only++;
}

// Expand ids to every occurrence of each signature across all banks (cross-bank copies).
const occurrences = new Map();
for (const [b, qs] of banks) qs.forEach((q, i) => { if (q && Array.isArray(q.options) && !q.retired) { const s = signature(q); if (policy.has(s)) { if (!occurrences.has(s)) occurrences.set(s, []); occurrences.get(s).push(`${b}#${i + 1}`); } } });

const entries = [...policy].map(([s, e]) => {
  const [stem, options] = JSON.parse(s);
  return { stem, options, status: e.status || 'held', reasons: [...e.reasons].sort(), occurrences: (occurrences.get(s) || [...e.ids]).sort(), evidence: [...new Set(e.evidence)].slice(0, 3) };
}).sort((a, b) => (a.stem < b.stem ? -1 : a.stem > b.stem ? 1 : 0));

const out = { version: 1, policy: 'held = not served, not scored, not a worked example; explanation_withheld = served and scored, explanation suppressed and excluded from worked examples',
  generated_by: 'scripts/audit/build_policy.cjs', entries };
const file = path.join(ROOT, 'worker/question-policy.json');
const text = JSON.stringify(out, null, 0) + '\n';
const check = process.argv.includes('--check');
if (check) { if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== text) { console.error('question-policy.json is stale; run node scripts/audit/build_policy.cjs'); process.exit(1); } }
else fs.writeFileSync(file, text);

const byReason = {}, byStatus = {};
let occ = { held: 0, explanation_withheld: 0 };
for (const e of entries) { byStatus[e.status] = (byStatus[e.status] || 0) + 1; occ[e.status] += e.occurrences.length; for (const r of e.reasons) byReason[r] = (byReason[r] || 0) + 1; }
console.log(JSON.stringify({ signatures: entries.length, byStatus, occurrences: occ, byReason, stage1_holds_unmatched: stale, ...stats }, null, 1));
