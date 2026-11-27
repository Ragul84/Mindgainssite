#!/usr/bin/env node
// REDIS_MAPPING.csv from the dry-run manifest (authoritative mapping) + ledger entries that have no Redis row.
'use strict';
const fs = require('fs');
const path = require('path');
const csv = require('./csv.cjs');
const { signature } = require('../../worker/practice-eligibility.cjs');
const m = JSON.parse(fs.readFileSync(process.argv[process.argv.indexOf('--manifest') + 1], 'utf8'));
const ledger = require('../data/question-corrections.json');
const byId = new Map(ledger.entries.map((e) => [e.id, e]));
const rows = [];
const seen = new Set();
for (const it of m.items) {
  const e = it.ledger_entry ? byId.get(it.ledger_entry) : null;
  if (e) seen.add(e.id);
  const after = JSON.parse(it.after);
  rows.push({ mapping: 'MAPPED_BY_CONTENT_SIGNATURE', redis_key: it.key, redis_index: it.index, list_length: it.len, stored_id: it.id ?? '', app_question_id: it.app_id,
    before_sha256: it.before_sha256, change: it.changes.join('+'), answer_before: it.answer_before ?? '', answer_after: it.answer_after ?? '',
    hold_reasons: after.mg_hold ? after.mg_hold.reasons.join('|') : '', ledger_entry: it.ledger_entry || '', verification: e ? e.sources.map((s) => s.split(':')[0]).filter((v, i, a) => a.indexOf(v) === i).join('+') : (after.mg_hold ? 'policy hold' : ''),
    stem: (after.question_text || after.question || '').slice(0, 200) });
}
for (const e of ledger.entries) if (!seen.has(e.id)) rows.push({ mapping: 'WEBSITE_ONLY_NOT_IN_REDIS', ledger_entry: e.id, answer_after: e.set.answer_text, verification: e.sources.map((s) => s.split(':')[0]).filter((v, i, a) => a.indexOf(v) === i).join('+'), stem: e.match.stem.slice(0, 200) });
const fields = ['mapping', 'redis_key', 'redis_index', 'list_length', 'stored_id', 'app_question_id', 'before_sha256', 'change', 'answer_before', 'answer_after', 'hold_reasons', 'ledger_entry', 'verification', 'stem'];
fs.writeFileSync(path.join(__dirname, 'REDIS_MAPPING.csv'), csv.stringify(rows, fields));
const t = {}; for (const r of rows) t[r.mapping] = (t[r.mapping] || 0) + 1;
const dupIdx = new Set(); let dup = 0; for (const it of m.items) { const k = it.key + '#' + it.index; if (dupIdx.has(k)) dup++; dupIdx.add(k); }
console.log(JSON.stringify({ ...t, duplicate_targets: dup, ledger_entries: ledger.entries.length }));
