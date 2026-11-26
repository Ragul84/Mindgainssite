#!/usr/bin/env node
// READ-ONLY snapshot of the quiz:subject:* lists in Upstash Redis.
// Only SCAN / LLEN / LRANGE / TYPE are ever sent (enforced below). Credentials are read from an env
// file and never printed. Output: <out>/redis-snapshot.json.gz  {taken_at, keys:{key:{len, rows:[raw strings]}}}
// Usage: node scripts/audit/redis_snapshot.cjs --env C:/mindwhite/.env --out <dir> [--keys-only]
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const ENV = arg('--env', 'C:/mindwhite/.env');
const OUT = arg('--out', '.');
const env = {};
for (const l of fs.readFileSync(ENV, 'utf8').split(/\r?\n/)) { const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, ''); }
const URL_ = env.UPSTASH_REDIS_REST_URL, TOKEN = env.UPSTASH_REDIS_REST_TOKEN;
if (!URL_ || !TOKEN) throw new Error('UPSTASH_REDIS_REST_URL/TOKEN missing in ' + ENV);

const READ = new Set(['SCAN', 'LLEN', 'LRANGE', 'TYPE']);
let calls = 0;
async function pipeline(cmds) {
  for (const c of cmds) if (!READ.has(String(c[0]).toUpperCase())) throw new Error('refusing non-read command ' + c[0]);
  calls += cmds.length;
  for (let attempt = 0; ; attempt++) {
    const r = await fetch(URL_.replace(/\/$/, '') + '/pipeline', { method: 'POST', headers: { authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(cmds) });
    if (r.ok) return (await r.json()).map((x) => { if (x.error) throw new Error(x.error); return x.result; });
    if (attempt >= 3) throw new Error('Redis HTTP ' + r.status);
    await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
  }
}

(async () => {
  const keys = new Set();
  let cursor = '0';
  do { const [[c, ks]] = await pipeline([['SCAN', cursor, 'MATCH', 'quiz:subject:*', 'COUNT', 1000]]); cursor = String(c); ks.forEach((k) => keys.add(k)); } while (cursor !== '0');
  const list = [...keys].sort();
  const types = [], lens = [];
  for (let i = 0; i < list.length; i += 200) {
    const part = list.slice(i, i + 200);
    types.push(...await pipeline(part.map((k) => ['TYPE', k])));
  }
  const lists = list.filter((k, i) => types[i] === 'list');
  for (let i = 0; i < lists.length; i += 200) lens.push(...await pipeline(lists.slice(i, i + 200).map((k) => ['LLEN', k])));
  const snap = { taken_at: new Date().toISOString(), non_list_keys: list.filter((k, i) => types[i] !== 'list'), keys: {} };
  lists.forEach((k, i) => { snap.keys[k] = { len: lens[i] }; });
  if (!process.argv.includes('--keys-only')) {
    for (const k of lists) {
      const rows = [];
      for (let s = 0; s < snap.keys[k].len; s += 1000) rows.push(...(await pipeline([['LRANGE', k, s, s + 999]]))[0]);
      snap.keys[k].rows = rows;
      // A list that changed length while being read is flagged, not silently trusted.
      const [after] = await pipeline([['LLEN', k]]);
      if (after !== snap.keys[k].len) snap.keys[k].changed_during_read = after;
    }
  }
  fs.mkdirSync(OUT, { recursive: true });
  const file = path.join(OUT, 'redis-snapshot.json.gz');
  fs.writeFileSync(file, zlib.gzipSync(JSON.stringify(snap)));
  const total = Object.values(snap.keys).reduce((a, b) => a + b.len, 0);
  console.log(JSON.stringify({ file, list_keys: lists.length, non_list_keys: snap.non_list_keys.length, total_rows: total, redis_calls: calls }));
})().catch((e) => { console.error(e.message); process.exit(1); });
