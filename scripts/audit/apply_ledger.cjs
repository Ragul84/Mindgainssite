#!/usr/bin/env node
// Applies scripts/data/question-corrections.json to every website bank in place.
// Row count, order and every unrelated field are preserved. Idempotent: a second run changes nothing.
// Conflicts go to CORRECTION_CONFLICTS.csv and the process exits 1 (nothing silently published).
// Usage: node scripts/audit/apply_ledger.cjs [--check]
'use strict';
const fs = require('fs');
const path = require('path');
const csv = require('./csv.cjs');
const { load, apply } = require('../lib/question-corrections.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const DATA = path.join(ROOT, 'assets/quiz-data');
const CHECK = process.argv.includes('--check');
const index = load();
const files = [];
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.json')) files.push(p); } })(DATA);
const t = { applied: 0, ok: 0, conflict: 0, banks_changed: 0 };
const conflicts = [];
const hit = new Set();
for (const f of files.sort()) {
  const raw = fs.readFileSync(f, 'utf8');
  const bank = JSON.parse(raw);
  let changed = false;
  bank.questions = bank.questions.map((q, i) => {
    if (!q || q.retired) return q;
    const r = apply(q, index);
    if (r.entry) hit.add(r.entry.id);
    if (r.kind === 'applied') { t.applied++; changed = true; return r.row; }
    if (r.kind === 'ok') t.ok++;
    if (r.kind === 'conflict') { t.conflict++; conflicts.push({ bank: path.relative(DATA, f).split(path.sep).join('/'), row: i + 1, entry: r.entry.id, reason: r.reason, stem: q.question }); }
    return q;
  });
  if (changed) {
    t.banks_changed++;
    if (!CHECK) fs.writeFileSync(f, JSON.stringify(bank));
  }
}
fs.writeFileSync(path.join(__dirname, 'CORRECTION_CONFLICTS.csv'), csv.stringify(conflicts, ['bank', 'row', 'entry', 'reason', 'stem']));
console.log(JSON.stringify({ ...t, ledger_entries: index.ledger.entries.length, ledger_entries_matched_in_website: hit.size }));
if (t.conflict || (CHECK && t.applied)) process.exitCode = 1;
