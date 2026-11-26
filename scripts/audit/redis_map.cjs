#!/usr/bin/env node
// Offline: maps website banks <-> Redis lists using a read-only snapshot (redis_snapshot.cjs).
// Never contacts Redis. Produces REDIS_MAPPING.csv (every correction + every policy occurrence),
// REDIS_DRIFT.json (per-bank drift summary) and the dry-run migration manifest input.
// Usage: node scripts/audit/redis_map.cjs --snapshot <redis-snapshot.json.gz>
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const csv = require('./csv.cjs');
const { signature, policyOf } = require('../../worker/practice-eligibility.cjs');

const ROOT = path.resolve(__dirname, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const SNAP = arg('--snapshot');
if (!SNAP) throw new Error('--snapshot required');
const snap = JSON.parse(zlib.gunzipSync(fs.readFileSync(SNAP)));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Same key -> bank path rule as scripts/build-public-quiz.cjs (parseQuizKey + slugText).
const slug = (v) => String(v || '').toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
const EXAMS = new Set(['upsc', 'tnpsc', 'ssc', 'rrb', 'samacheer', 'ncert']);
function bankOfKey(key) {
  const parts = key.slice('quiz:subject:'.length).split(':');
  if (parts.length < 3 || !EXAMS.has(parts[1])) return null;
  return `${parts[1]}/${slug(parts[0])}/${slug(parts.slice(2).join('-'))}`;
}
const stemOf = (o) => String(o.question_text || o.question || o.prompt || o.passage || '').trim();
const appKey = (o) => (typeof o.correct_answer === 'number' ? o.correct_answer : typeof o.answer_index === 'number' ? o.answer_index : null);
const webKey = (o) => (Number.isInteger(o.answer_index) ? o.answer_index : Number.isInteger(o.correctIndex) ? o.correctIndex : null);

// ---- index Redis by content signature ----
const bySig = new Map(); // sig -> [{key, index, raw_sha, obj}]
let disagree = [];
const keyToBank = {};
for (const [key, v] of Object.entries(snap.keys)) {
  keyToBank[key] = bankOfKey(key);
  v.rows.forEach((raw, index) => {
    const o = JSON.parse(raw);
    if (!Array.isArray(o.options)) return;
    const s = signature({ question: stemOf(o), options: o.options.map(String) });
    if (!bySig.has(s)) bySig.set(s, []);
    bySig.get(s).push({ key, index, raw_sha: sha(raw).slice(0, 16), obj: o });
    const a = appKey(o), w = webKey(o);
    if (a !== null && w !== null && a !== w) disagree.push({ key, index, app: a, web: w });
  });
}

// ---- website banks ----
const DATA = path.join(ROOT, 'assets/quiz-data');
const banks = new Map();
(function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.json')) banks.set(path.relative(DATA, p).replace(/\\/g, '/').replace(/\.json$/, ''), JSON.parse(fs.readFileSync(p, 'utf8')).questions); } })(DATA);

// ---- drift: website bank vs its own Redis key ----
const drift = {};
const keysOfBank = {};
for (const [k, b] of Object.entries(keyToBank)) if (b) (keysOfBank[b] = keysOfBank[b] || []).push(k);
for (const [b, qs] of banks) {
  const ks = keysOfBank[b] || [];
  const d = { static_rows: qs.length, redis_keys: ks, redis_rows: ks.reduce((a, k) => a + snap.keys[k].len, 0), same_position: 0, moved: 0, static_not_in_redis: 0 };
  if (ks.length === 1) {
    const rows = snap.keys[ks[0]].rows.map((r) => JSON.parse(r));
    const pos = new Map();
    rows.forEach((o, i) => { if (Array.isArray(o.options)) { const s = signature({ question: stemOf(o), options: o.options.map(String) }); if (!pos.has(s)) pos.set(s, []); pos.get(s).push(i); } });
    qs.forEach((q, i) => { const p = pos.get(signature(q)); if (!p) d.static_not_in_redis++; else if (p.includes(i)) d.same_position++; else d.moved++; });
  }
  drift[b] = d;
}

// ---- mapping rows: corrections (stage 1 + 2) and policy occurrences ----
const validation = csv.parse(fs.readFileSync(path.join(__dirname, 'CORRECTION_VALIDATION.csv'), 'utf8'));
const out = [];
const decide = (cands, expectKey) => {
  if (!cands.length) return 'NOT_IN_REDIS';
  return 'MAPPED';
};
function addRow(kind, id, q, extra) {
  const s = signature(q);
  const cands = bySig.get(s) || [];
  if (!cands.length) { out.push({ kind, question_id: id, fingerprint: sha(s).slice(0, 16), redis_key: '', redis_index: '', redis_id: '', redis_row_sha: '', redis_app_key: '', redis_web_key: '', mapping: 'NOT_IN_REDIS', ...extra }); return; }
  for (const c of cands) {
    out.push({ kind, question_id: id, fingerprint: sha(s).slice(0, 16), redis_key: c.key, redis_index: c.index, redis_id: c.obj.id ?? c.obj.question_id ?? '',
      redis_row_sha: c.raw_sha, redis_app_key: appKey(c.obj) ?? '', redis_web_key: webKey(c.obj) ?? '', mapping: cands.length === 1 ? 'MAPPED_UNIQUE' : 'MAPPED_MULTI_COPY', ...extra });
  }
}
for (const v of validation) {
  const [b, idx] = [v.bank, +v.row_index];
  const q = banks.get(b)[idx];
  addRow('correction', `${b}#${idx + 1}`, q, { verification: v.classification, target_key: 'ABCD'.indexOf(v.new_key), options_edited: v.options_edited });
}
// Stage-1 option edits: the Redis row still carries the ORIGINAL options, so map by original content too.
for (const c of require('./corrections.json')) {
  if (JSON.stringify(c.original.options) === JSON.stringify(c.updated.options)) continue;
  addRow('correction-original-options', c.bank.replace('assets/quiz-data/', '').replace('.json', '') + '#' + c.ordinal, c.original, { verification: 'VERIFIED_CORRECTION', target_key: c.updated.answer_index, options_edited: 'yes' });
}
for (const e of require('../../worker/question-policy.json').entries) {
  addRow('policy:' + e.status, e.occurrences[0], { question: e.stem, options: e.options }, { verification: e.reasons.join('|'), target_key: '', options_edited: '' });
}

const fields = ['kind', 'question_id', 'fingerprint', 'redis_key', 'redis_index', 'redis_id', 'redis_row_sha', 'redis_app_key', 'redis_web_key', 'mapping', 'verification', 'target_key', 'options_edited'];
fs.writeFileSync(path.join(__dirname, 'REDIS_MAPPING.csv'), csv.stringify(out, fields));

const totals = Object.values(drift).reduce((a, d) => { a.banks++; a.static_rows += d.static_rows; a.same_position += d.same_position; a.moved += d.moved; a.static_not_in_redis += d.static_not_in_redis; if (d.redis_keys.length !== 1) a.banks_without_single_key++; return a; }, { banks: 0, static_rows: 0, same_position: 0, moved: 0, static_not_in_redis: 0, banks_without_single_key: 0 });
const tally = {};
for (const r of out) { const k = r.kind + ':' + r.mapping; tally[k] = (tally[k] || 0) + 1; }
const summary = { snapshot_taken_at: snap.taken_at, redis_list_keys: Object.keys(snap.keys).length, redis_rows: Object.values(snap.keys).reduce((a, v) => a + v.len, 0),
  keys_mapping_to_website_banks: Object.values(keyToBank).filter(Boolean).length, app_vs_web_answer_field_disagreements: disagree.length, drift_totals: totals, mapping_tally: tally };
fs.writeFileSync(path.join(__dirname, 'REDIS_DRIFT.json'), JSON.stringify({ summary, answer_field_disagreements: disagree, per_bank: drift }, null, 1));
console.log(JSON.stringify(summary, null, 1));
