#!/usr/bin/env node
// Exercises redis_migrate.cjs execute/verify/rollback against a local mock of the Upstash REST API
// loaded with real snapshot rows. Never contacts a real Redis.
// Usage: node scripts/audit/test_migrate.cjs --snapshot S.json.gz --manifest DIR/manifest.json
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const zlib = require('zlib');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const arg = (k) => { const i = process.argv.indexOf(k); return process.argv[i + 1]; };
const snap = JSON.parse(zlib.gunzipSync(fs.readFileSync(arg('--snapshot'))));
const full = JSON.parse(fs.readFileSync(arg('--manifest'), 'utf8'));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mg-migrate-'));
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');

// Three touched lists + one untouched list.
const counts = {}; for (const i of full.items) counts[i.key] = (counts[i.key] || 0) + 1;
const keys = Object.keys(counts).sort((x, y) => counts[y] - counts[x]).slice(0, 3); // busiest lists
const untouched = Object.keys(snap.keys).find((k) => !full.items.some((i) => i.key === k));
const items = full.items.filter((i) => keys.includes(i.key));
const manifestFile = path.join(tmp, 'manifest.json');
fs.writeFileSync(manifestFile, JSON.stringify({ ...full, items }));
const digest = sha(fs.readFileSync(manifestFile, 'utf8'));

let store;
const reset = () => { store = new Map([...keys, untouched].map((k) => [k, [...snap.keys[k].rows]])); };
reset();
const original = new Map([...store].map(([k, v]) => [k, [...v]]));

// Minimal Upstash REST mock. EVAL accepts only the migration's guarded script and mirrors its semantics.
const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const cmd = JSON.parse(body);
    const [op, ...a] = cmd;
    let result;
    const list = (k) => store.get(k) || [];
    if (op === 'LLEN') result = list(a[0]).length;
    else if (op === 'LINDEX') result = list(a[0])[+a[1]] ?? null;
    else if (op === 'EVAL') {
      assert.equal(a[0], full.guarded_lset_lua, 'only the guarded script may be evaluated');
      const [, , key, idx, from, to, len] = a;
      const l = list(key);
      if (l.length !== +len) result = 'LENGTH_CHANGED';
      else if (l[+idx] === to) result = 'ALREADY_APPLIED';
      else if (l[+idx] !== from) result = 'CHANGED_SINCE_PLAN';
      else { l[+idx] = to; result = 'APPLIED'; }
    } else { res.writeHead(400); return res.end(JSON.stringify({ error: 'mock refuses ' + op })); }
    res.end(JSON.stringify({ result }));
  });
});

server.listen(0, '127.0.0.1', () => {
  const port = server.address().port;
  const envFile = path.join(tmp, '.env');
  fs.writeFileSync(envFile, `UPSTASH_REDIS_REST_URL=http://127.0.0.1:${port}\nUPSTASH_REDIS_REST_TOKEN=mock\n`);
  const tool = path.join(__dirname, 'redis_migrate.cjs');
  const run = (...a) => new Promise((ok, fail) => require('child_process').execFile(process.execPath, [tool, ...a, '--manifest', manifestFile, '--env', envFile], (e, out, err) => (e ? fail(new Error(err || e.message)) : ok(JSON.parse(out.trim().split('\n').pop())))));
  (async () => {
    // refuses without the manifest digest
    await assert.rejects(run('execute', '--confirm', 'nope'));
    assert.deepEqual(await run('verify'), { applied: 0, pending: items.length, changed_elsewhere: 0, length_changed: 0 });
    const ex = await run('execute', '--confirm', digest);
    assert.equal(ex.results.APPLIED, items.length);
    assert.deepEqual(await run('verify'), { applied: items.length, pending: 0, changed_elsewhere: 0, length_changed: 0 });
    for (const k of keys) assert.equal(store.get(k).length, original.get(k).length, 'length preserved');
    assert.deepEqual(store.get(untouched), original.get(untouched), 'unrelated list untouched');
    for (const it of items) assert.equal(store.get(it.key)[it.index], it.after);
    // every untouched index in touched lists is byte-identical
    for (const k of keys) store.get(k).forEach((v, i) => { if (!items.some((it) => it.key === k && it.index === i)) assert.equal(v, original.get(k)[i]); });
    // idempotent rerun
    assert.equal((await run('execute', '--confirm', digest)).results.ALREADY_APPLIED, items.length);
    // rollback restores byte-identical lists
    assert.equal((await run('rollback', '--confirm', digest)).results.APPLIED, items.length);
    for (const k of [...keys, untouched]) assert.deepEqual(store.get(k), original.get(k), 'rollback restores ' + k);
    // concurrent edit between plan and execute is detected and not overwritten
    reset();
    const victim = items[0];
    store.get(victim.key)[victim.index] = victim.before.replace(/}$/, ',"edited_elsewhere":true}');
    const ex2 = await run('execute', '--confirm', digest);
    assert.equal(ex2.results.CHANGED_SINCE_PLAN, 1);
    assert.ok(store.get(victim.key)[victim.index].includes('edited_elsewhere'), 'concurrent edit preserved');
    // a list whose length changed is skipped entirely
    reset();
    store.get(keys[1]).push('{"question":"appended elsewhere","options":["a","b"]}');
    const ex3 = await run('execute', '--confirm', digest);
    assert.equal(ex3.results.LENGTH_CHANGED, items.filter((i) => i.key === keys[1]).length);
    // production guard: a non-local URL needs MG_REDIS_WRITE_APPROVED=yes (checked without sending anything)
    const prodEnv = path.join(tmp, '.env.prod');
    fs.writeFileSync(prodEnv, 'UPSTASH_REDIS_REST_URL=https://example.invalid\nUPSTASH_REDIS_REST_TOKEN=x\n');
    assert.throws(() => execFileSync(process.execPath, [tool, 'execute', '--manifest', manifestFile, '--env', prodEnv, '--confirm', digest], { stdio: 'pipe', env: { ...process.env, MG_REDIS_WRITE_APPROVED: '' } }), /MG_REDIS_WRITE_APPROVED/);
    console.log(`Migration test passed on ${items.length} real rows in ${keys.length} lists: guarded apply, verify, idempotent rerun, byte-identical rollback, concurrent-edit and length-change detection, production guard.`);
    server.close();
  })().catch((e) => { console.error(e); server.close(); process.exit(1); });
});
