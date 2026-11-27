#!/usr/bin/env node
// Every website row that differs from the pre-audit baseline must be explained by the verified-correction
// ledger. Row counts, order and stems must match the baseline. Only primary_topic/related_topics (stage-2
// classification metadata, not read by any runtime) may differ without a ledger entry.
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { load, apply } = require('../lib/question-corrections.cjs');
const ROOT = path.resolve(__dirname, '..', '..');
const PRE = '295ffb8378e1623f778a5443741c47bbd0c728be';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 30 }).toString();
const index = load();
const META = new Set(['primary_topic', 'related_topics']);
const core = (q) => JSON.stringify([q.question, q.options, q.answer_index, q.explanation]);
let banks = 0, changed = 0, viaLedger = 0, metaOnly = 0;
const bad = [];
for (const f of git('diff', '--name-only', PRE, '--', 'assets/quiz-data').trim().split('\n').filter(Boolean)) {
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) { bad.push(f + ': deleted'); continue; }
  let old; try { old = JSON.parse(git('show', `${PRE}:${f}`)).questions; } catch { continue; } // new bank: nothing to compare
  const now = JSON.parse(fs.readFileSync(p, 'utf8')).questions;
  banks++;
  if (old.length !== now.length) { bad.push(`${f}: ${old.length} -> ${now.length} rows`); continue; }
  old.forEach((o, i) => {
    const n = now[i];
    if (JSON.stringify(o) === JSON.stringify(n)) return;
    changed++;
    if (o.question !== n.question) { bad.push(`${f}#${i + 1}: stem changed`); return; }
    const extra = Object.keys({ ...o, ...n }).filter((k) => !['question', 'options', 'answer_index', 'explanation'].includes(k) && JSON.stringify(o[k]) !== JSON.stringify(n[k]));
    if (extra.some((k) => !META.has(k))) { bad.push(`${f}#${i + 1}: unexpected fields ${extra}`); return; }
    if (core(o) === core(n)) { metaOnly++; return; }
    const r = apply(o, index);
    if (r.kind === 'applied' && core(r.row) === core(n)) { viaLedger++; return; }
    bad.push(`${f}#${i + 1}: change not explained by the ledger (${r.kind})`);
  });
}
if (bad.length) { console.error(bad.slice(0, 20).join('\n')); console.error(`${bad.length} unexplained changes`); process.exit(1); }
console.log(`${banks} banks: ${changed} changed rows; ${viaLedger} explained by verified ledger entries, ${metaOnly} classification-metadata only. Counts, order and stems match ${PRE.slice(0, 8)}.`);
