#!/usr/bin/env node
// Redis rows re-keyed by the 2026-11-09 math recompute (fact_check "math-recompute-*", verified_at set) that the
// website never received: build-public-quiz.cjs kept "reviewed" sets verbatim from JSON, so a later verified
// Redis fix was frozen out. This module is the single gate deciding which of those Redis keys may be published:
//   * fact_check starts with "math-recompute-" and verified_at is present
//   * the Redis explanation supports the Redis answer (verify_corrections.explanationConsistent) with no
//     unfinished-reasoning marker
//   * no ambiguous power notation ("16^1/2"), and the independent solver, when it handles the stem, agrees
// Used by build-public-quiz.cjs (reviewed sets) and by build_ledger.cjs source 6 (REDIS_FACTCHECK.csv), so every
// published change is also in the replayable ledger.
// Usage: node scripts/audit/redis_factcheck.cjs --snapshot <snap.json[.gz]> | --backup-dir <dir>  -> REDIS_FACTCHECK.csv
'use strict';
const fs = require('fs');
const path = require('path');
const { solve, matchOptions, explanationConsistent } = require('./verify_corrections.cjs');

const MARKER = /\b(wait|hmm|let me|let's (?:re|correct|use|adjust)|re-?calculat|re-?check|correcting options|adjust options|none of the options|not among the options|closest option)\b/i;
const AMBIGUOUS = /\^\s*-?\d+(?:\.\d+)?\s*\/\s*\d|\d\s*\/\s*\d+\s*\(|√\s*\d+\s*[+\-*/]/;
const clean = (v) => String(v).trim().replace(/\s+/g, ' ');

// raw: Redis string. Returns {question, options, answer_text, explanation, fact_check} or null.
function verifiedRedisKey(raw) {
  let o; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { return null; }
  if (!o || typeof o !== 'object' || !/^math-recompute-/.test(String(o.fact_check || '')) || !o.verified_at) return null;
  if (o.trust_status === 'quarantined' || o.mg_hold) return null;
  const question = clean(o.question_text ?? o.question ?? '');
  const options = Array.isArray(o.options) ? o.options.map((x) => String(x).trim()) : [];
  const k = Number.isInteger(o.correct_answer) ? o.correct_answer : Number.isInteger(o.answer_index) ? o.answer_index : -1;
  if (!question || options.length < 2 || k < 0 || k >= options.length) return null;
  if (Number.isInteger(o.correct_answer) && Number.isInteger(o.answer_index) && o.correct_answer !== o.answer_index) return null;
  const explanation = String(o.explanation || '').trim();
  if (!explanation || MARKER.test(explanation) || AMBIGUOUS.test(question)) return null;
  if (explanationConsistent(explanation, options[k]) !== 'yes') return null;
  const s = solve(question);
  if (s) { const h = matchOptions(options, s.value); if (h.length === 1 && h[0] !== k) return null; }
  return { question, options, answer_text: options[k], explanation, fact_check: String(o.fact_check) };
}

module.exports = { verifiedRedisKey };

if (require.main === module) {
  const csv = require('./csv.cjs');
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
  const lists = {};
  if (arg('--snapshot')) {
    const buf = fs.readFileSync(arg('--snapshot'));
    const snap = JSON.parse(/\.gz$/.test(arg('--snapshot')) ? require('zlib').gunzipSync(buf) : buf);
    for (const [k, v] of Object.entries(snap.keys)) lists[k] = v.rows || [];
  } else if (arg('--backup-dir')) {
    for (const f of fs.readdirSync(arg('--backup-dir')).filter((x) => x.endsWith('.json'))) { const b = JSON.parse(fs.readFileSync(path.join(arg('--backup-dir'), f), 'utf8')); lists[b.key] = b.rows; }
  } else { console.error('need --snapshot or --backup-dir'); process.exit(2); }
  const rows = [];
  for (const [key, items] of Object.entries(lists).sort()) items.forEach((raw, i) => {
    const r = verifiedRedisKey(raw);
    if (r) rows.push({ redis_key: key, redis_index: i, stem: r.question, options: JSON.stringify(r.options), answer_text: r.answer_text, explanation: r.explanation, fact_check: r.fact_check });
  });
  fs.writeFileSync(path.join(__dirname, 'REDIS_FACTCHECK.csv'), csv.stringify(rows, ['redis_key', 'redis_index', 'stem', 'options', 'answer_text', 'explanation', 'fact_check']));
  console.log(JSON.stringify({ lists: Object.keys(lists).length, verified_redis_keys: rows.length }));
}
