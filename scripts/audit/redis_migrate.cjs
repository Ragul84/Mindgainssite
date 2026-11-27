#!/usr/bin/env node
// Guarded, in-place migration of quiz:subject:* lists in Upstash Redis.
//
//   plan     (default, offline)  node redis_migrate.cjs plan --snapshot S.json.gz --out DIR
//   verify   (read-only)         node redis_migrate.cjs verify  --manifest DIR/manifest.json --env FILE
//   execute  (WRITES)            node redis_migrate.cjs execute --manifest DIR/manifest.json --env FILE --confirm <manifest sha>
//   rollback (WRITES)            node redis_migrate.cjs rollback --manifest DIR/manifest.json --env FILE --confirm <manifest sha>
//
// Safety model
// - Only LSET on an existing index, never LPUSH/RPUSH/LREM/DEL/FLUSH*. List lengths and order never change.
// - Every write is a single atomic Lua script: it re-reads the row and writes only if the row is still
//   byte-identical to the planned "before" value (and the list length is unchanged). A concurrent edit makes
//   that item a no-op that is reported as CHANGED_SINCE_PLAN, never overwritten.
// - Idempotent: an item already equal to its "after" value is reported ALREADY_APPLIED.
// - Rollback uses the same guard in reverse (writes "before" only where the row still equals "after").
// - The manifest stores the exact before/after strings, so it is also the backup.
// - Writes require --confirm with the manifest's sha256 (printed by plan) and, for non-mock targets,
//   MG_REDIS_WRITE_APPROVED=yes in the environment.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const [, , CMD = 'plan', ...rest] = process.argv;
const arg = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Conditional set. KEYS[1]=list, ARGV[1]=index, ARGV[2]=expected current, ARGV[3]=new, ARGV[4]=expected LLEN
const GUARDED_LSET = `local n = redis.call('LLEN', KEYS[1])
if n ~= tonumber(ARGV[4]) then return 'LENGTH_CHANGED' end
local cur = redis.call('LINDEX', KEYS[1], tonumber(ARGV[1]))
if cur == ARGV[3] then return 'ALREADY_APPLIED' end
if cur ~= ARGV[2] then return 'CHANGED_SINCE_PLAN' end
redis.call('LSET', KEYS[1], tonumber(ARGV[1]), ARGV[3])
return 'APPLIED'`;

// ---------------------------------------------------------------- plan (offline)
function plan() {
  const { load, apply } = require('../lib/question-corrections.cjs');
  const { policyOf } = require('../../worker/practice-eligibility.cjs');
  const policy = require('../../worker/question-policy.json');
  const { appQuestionId, hasStableId } = require('./app_identity.cjs');
  const reasonsBySig = new Map();
  const { signature } = require('../../worker/practice-eligibility.cjs');
  for (const e of policy.entries) reasonsBySig.set(signature({ question: e.stem, options: e.options }), e.reasons);
  const snap = JSON.parse(zlib.gunzipSync(fs.readFileSync(arg('--snapshot'))));
  const out = arg('--out', '.');
  const ledger = load();
  const AT = arg('--at', snap.taken_at);
  const items = [];
  const t = { rows: 0, corrected: 0, held: 0, both: 0, conflicts: 0, id_pinned: 0, unchanged: 0 };
  const conflicts = [];
  for (const [key, v] of Object.entries(snap.keys)) {
    if (key.startsWith('quiz:subject:_quarantine')) continue; // existing quarantine store: untouched
    v.rows.forEach((before, index) => {
      t.rows++;
      const o = JSON.parse(before);
      if (!Array.isArray(o.options)) { t.unchanged++; return; }
      const stem = o.question_text || o.question || o.prompt || '';
      const r = apply({ ...o, question: stem }, ledger);
      let next = o;
      const changes = [];
      if (r.kind === 'conflict') { t.conflicts++; conflicts.push({ key, index, entry: r.entry.id, reason: r.reason }); }
      if (r.kind === 'applied') {
        next = { ...o };
        for (const f of ['options', 'answer_index', 'correct_answer', 'explanation']) if (f in r.row && JSON.stringify(r.row[f]) !== JSON.stringify(o[f])) { next[f] = r.row[f]; changes.push(f); }
        if (!('question' in o)) delete next.question; // apply() saw a synthetic .question; keep the row's own shape
        if (changes.includes('options') && !hasStableId(o)) { next.id = appQuestionId(o); changes.push('id(pinned app id)'); t.id_pinned++; }
        t.corrected++;
      }
      const status = policyOf({ question: stem, options: next.options });
      if (status === 'held' && next.trust_status !== 'quarantined') {
        if (next === o) next = { ...o };
        next.trust_status = 'quarantined';
        next.mg_hold = { reasons: reasonsBySig.get(signature({ question: stem, options: next.options })) || [], policy: 'worker/question-policy.json', at: AT };
        changes.push('trust_status=quarantined');
        t.held++;
        if (r.kind === 'applied') t.both++;
      }
      if (!changes.length) { t.unchanged++; return; }
      const after = JSON.stringify(next);
      items.push({ key, index, len: v.len, id: o.id ?? o.question_id ?? null, app_id: appQuestionId(o), changes, before_sha256: sha(before), before, after,
        ledger_entry: r.entry?.id || null, answer_before: o.options[typeof o.correct_answer === 'number' ? o.correct_answer : o.answer_index] ?? null,
        answer_after: next.options[typeof next.correct_answer === 'number' ? next.correct_answer : next.answer_index] ?? null });
    });
  }
  // App identity must not move for any item.
  for (const it of items) { const n = appQuestionId(JSON.parse(it.after)); if (n !== it.app_id) throw new Error(`app id would change for ${it.key}#${it.index}`); }
  const manifest = { version: 1, created_from_snapshot: snap.taken_at, guarded_lset_lua: GUARDED_LSET, totals: t, items };
  fs.mkdirSync(out, { recursive: true });
  const text = JSON.stringify(manifest);
  fs.writeFileSync(path.join(out, 'manifest.json'), text);
  fs.writeFileSync(path.join(out, 'conflicts.json'), JSON.stringify(conflicts, null, 1));
  const keys = {};
  for (const it of items) keys[it.key] = (keys[it.key] || 0) + 1;
  const summary = { manifest_sha256: sha(text), items: items.length, keys_touched: Object.keys(keys).length, totals: t, by_key: keys };
  fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 1));
  console.log(JSON.stringify({ ...summary, by_key: undefined }, null, 1));
}

// ---------------------------------------------------------------- live helpers
function client() {
  const env = {};
  for (const l of fs.readFileSync(arg('--env'), 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
  const url = (arg('--url') || env.UPSTASH_REDIS_REST_URL).replace(/\/$/, ''), token = env.UPSTASH_REDIS_REST_TOKEN;
  const call = async (cmd) => {
    const r = await fetch(url, { method: 'POST', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
    const j = await r.json();
    if (!r.ok || j.error) throw new Error('Redis: ' + (j.error || r.status));
    return j.result;
  };
  return { url, call };
}
function readManifest() {
  const text = fs.readFileSync(arg('--manifest'), 'utf8');
  return { text, m: JSON.parse(text), digest: sha(text) };
}
function requireApproval(digest, url) {
  if (arg('--confirm') !== digest) throw new Error(`refusing to write: pass --confirm ${digest}`);
  const local = /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(url);
  if (!local && process.env.MG_REDIS_WRITE_APPROVED !== 'yes') throw new Error('refusing to write to a non-local Redis without MG_REDIS_WRITE_APPROVED=yes (production approval)');
}
const logLine = (file, o) => fs.appendFileSync(file, JSON.stringify({ t: new Date().toISOString(), ...o }) + '\n');

async function verify() {
  const { m } = readManifest(); const { call } = client();
  const t = { applied: 0, pending: 0, changed_elsewhere: 0, length_changed: 0 };
  for (const it of m.items) {
    const n = await call(['LLEN', it.key]);
    if (n !== it.len) { t.length_changed++; continue; }
    const cur = await call(['LINDEX', it.key, it.index]);
    if (cur === it.after) t.applied++; else if (cur === it.before) t.pending++; else t.changed_elsewhere++;
  }
  console.log(JSON.stringify(t));
  return t;
}

async function run(direction) {
  const { m, digest } = readManifest(); const { url, call } = client();
  requireApproval(digest, url);
  const log = arg('--log', path.join(path.dirname(arg('--manifest')), `${direction}-${Date.now()}.jsonl`));
  const t = {};
  for (const it of m.items) {
    const [from, to] = direction === 'execute' ? [it.before, it.after] : [it.after, it.before];
    let res;
    try { res = await call(['EVAL', m.guarded_lset_lua, 1, it.key, String(it.index), from, to, String(it.len)]); }
    catch (e) { res = 'ERROR:' + e.message; }
    // Read back every write; a mismatch is logged and stops the run (failure recovery = rollback with the same manifest).
    if (res === 'APPLIED') { const back = await call(['LINDEX', it.key, it.index]); if (back !== to) res = 'READBACK_MISMATCH'; }
    t[res] = (t[res] || 0) + 1;
    logLine(log, { direction, key: it.key, index: it.index, result: res, before_sha256: sha(from), after_sha256: sha(to) });
    if (res === 'READBACK_MISMATCH' || String(res).startsWith('ERROR')) { console.error(`stopped at ${it.key}#${it.index}: ${res}. Log: ${log}`); break; }
  }
  console.log(JSON.stringify({ direction, results: t, log }));
  return t;
}

const main = { plan: async () => plan(), verify, execute: () => run('execute'), rollback: () => run('rollback') }[CMD];
if (!main) { console.error('usage: plan|verify|execute|rollback'); process.exit(2); }
Promise.resolve(main()).catch((e) => { console.error(e.message); process.exit(1); });
