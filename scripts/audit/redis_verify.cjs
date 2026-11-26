#!/usr/bin/env node
// Offline: runs the independent solver (verify_corrections.cjs) over every row of a Redis snapshot and
// checks the answer field EACH platform reads (app: correct_answer ?? answer_index; web: answer_index).
// Output: REDIS_VERIFY.csv (every solved row that is wrong or unresolved) + summary on stdout.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const csv = require('./csv.cjs');
const { solve, matchOptions, explanationConsistent } = require('./verify_corrections.cjs');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
// --static: run over the website banks instead (one pseudo-key per bank, rows = JSON strings).
let snap;
if (process.argv.includes('--static')) {
  const DATA = path.join(__dirname, '..', '..', 'assets/quiz-data'); snap = { keys: {} };
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.name.endsWith('.json')) snap.keys['static:' + path.relative(DATA, p).split(path.sep).join('/').replace(/\.json$/, '')] = { rows: JSON.parse(fs.readFileSync(p, 'utf8')).questions.map((q) => JSON.stringify(q)) }; } })(DATA);
} else snap = JSON.parse(zlib.gunzipSync(fs.readFileSync(arg('--snapshot'))));
const OUTFILE = process.argv.includes('--static') ? 'STATIC_VERIFY.csv' : 'REDIS_VERIFY.csv';
const stemOf = (o) => String(o.question_text || o.question || o.prompt || '').trim();
const appKey = (o) => (typeof o.correct_answer === 'number' ? o.correct_answer : typeof o.answer_index === 'number' ? o.answer_index : null);

const s = { rows: 0, with_options: 0, solved: 0, verified_correct: 0, incorrect_key: 0, no_matching_option: 0, several_matching: 0 };
const byMethod = {};
const out = [];
for (const [key, v] of Object.entries(snap.keys)) {
  v.rows.forEach((raw, index) => {
    s.rows++;
    const o = JSON.parse(raw);
    if (!Array.isArray(o.options) || o.options.length < 2 || o.retired) return;
    s.with_options++;
    const r = solve(stemOf(o));
    if (!r) return;
    s.solved++;
    const m = (byMethod[r.method] = byMethod[r.method] || { solved: 0, correct: 0, incorrect: 0, unresolved: 0 });
    m.solved++;
    const hits = matchOptions(o.options.map(String), r.value);
    const cur = appKey(o);
    const computed = r.value[1] === 1n ? r.value[0].toString() : `${r.value[0]}/${r.value[1]}`;
    let status;
    if (hits.length === 1 && hits[0] === cur) { s.verified_correct++; m.correct++; return; }
    if (hits.length === 1) { status = 'INCORRECT_KEY'; s.incorrect_key++; m.incorrect++; }
    else if (!hits.length) { status = 'NO_MATCHING_OPTION'; s.no_matching_option++; m.unresolved++; }
    else { status = 'SEVERAL_MATCHING_OPTIONS'; s.several_matching++; m.unresolved++; }
    out.push({ redis_key: key, redis_index: index, redis_id: o.id ?? o.question_id ?? '', status, stem: stemOf(o), options: o.options.join(' | '), current_app_key: cur ?? '',
      current_web_key: Number.isInteger(o.answer_index) ? o.answer_index : '', computed, correct_index: hits.length === 1 ? hits[0] : '', method: r.method,
      explanation_supports_correct: hits.length === 1 ? explanationConsistent(o.explanation, o.options[hits[0]]) : '' });
  });
}
fs.writeFileSync(path.join(__dirname, OUTFILE), csv.stringify(out));
console.log(JSON.stringify({ ...s, byMethod }, null, 1));
