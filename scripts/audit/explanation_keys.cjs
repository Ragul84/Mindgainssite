#!/usr/bin/env node
// Finds numeric MCQs whose stored key contradicts the row's OWN worked explanation.
// Rule (conservative, shares the exact-rational option parser of verify_corrections.cjs):
//   * every plain-arithmetic step "a op b = c" in the explanation must evaluate correctly
//   * the final clause must not be an input ("evaluate it at x = 2", "substitute x = 2", "let x = 3")
//   * "... = N" must follow checkable arithmetic or a single named quantity; worded conclusions need other working
//   * the explanation's final clause ends in a number ("... = 3", "... is 60 degrees"), introduced by =, is, gives, ...
//   * no reasoning/hedge marker anywhere (wait, closest, however, re-calculate, approx, ...)
//   * that number equals exactly ONE option (exact rational comparison) and it is not the stored key
//   * when the independent solver (verify_corrections.solve) handles the stem, it must agree with that option
// Findings feed build_ledger.cjs source 5 (explanation_source = existing-explanation-supports-answer).
// Usage: node scripts/audit/explanation_keys.cjs [--rev <commit>]  -> writes EXPLANATION_KEY_FINDINGS.csv
'use strict';
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const csv = require('./csv.cjs');
const { solve, matchOptions, parseOption } = require('./verify_corrections.cjs');

const MARKER = /\b(wait|hmm|let me|let's (?:re|correct|use|adjust)|re-?calculat|re-?check|correcting options|adjust options|none of the options|not among the options|closest|nearest|however|but|approx\w*|assum\w*|mistake|does not match)\b/i;
const UNITS = '(?:%|percent|years?|days?|hours?|hrs?|minutes?|mins?|seconds?|secs?|km/?h|kmph|m/s|km|cm|mm|m|kg|g|l|litres?|liters?|rs\\.?|₹|units?|degrees?|°|sq\\.? ?(?:cm|m|units)|cm\\^?[23]|m\\^?[23])?';
const TAIL = new RegExp('(-?\\d[\\d,]*(?:\\.\\d+)?)\\s*' + UNITS + '\\s*$', 'i');
const LEAD = /(=|≈|\bis|\bare|\bbe|\bgives?|\bequals?|\banswer|\btakes?|\btotal|\bwill)$/i;

const ARITH = /[0-9.+\-*/×÷^() ]/;
// Evaluates a plain arithmetic run ("1/12 - 1/16", "(200 / 800) * 100"); null when it is not one.
function evalArith(t) {
  const x = t.trim();
  if (!/\d/.test(x) || !/^[0-9.+\-*/×÷^() ]+$/.test(x)) return null;
  const js = x.replace(/×/g, '*').replace(/÷/g, '/').replace(/\^/g, '**').replace(/(\d)\s*\(/g, '$1*(').replace(/\)\s*(\d)/g, ')*$1');
  try { const v = Function('"use strict";return (' + js + ')')(); return Number.isFinite(v) ? v : null; } catch { return null; }
}
const close = (a, b) => Math.abs(a - b) <= Math.max(0.011, Math.abs(b) * 0.005);
// Every "arithmetic = arithmetic" step in the explanation must hold; a false step (or a restated equation such
// as "x + 1 = 8" read as "+ 1 = 8") disqualifies the explanation as evidence.
function arithmeticHolds(e) {
  for (let p = e.indexOf('='); p >= 0; p = e.indexOf('=', p + 1)) {
    let i = p; while (i > 0 && ARITH.test(e[i - 1])) i--;
    let j = p + 1; while (j < e.length && ARITH.test(e[j])) j++;
    let left = e.slice(i, p), right = e.slice(p + 1, j);
    if (i > 0 && /[A-Za-z]/.test(e[i - 1]) && /^\s*\(/.test(left)) continue; // function call / implicit product with a symbol
    if (i > 0 && /[A-Za-z]/.test(e[i - 1]) && !/^\s/.test(left)) continue;     // "2x = 18", "x^2 = 9": symbolic, not checkable here
    const a = evalArith(left), b = evalArith(right.replace(/[+\-*/×÷^(\s]+$/, ''));
    if (a === null || b === null) continue;
    if (!/[+\-*/×÷^]/.test(left.trim().replace(/^-/, '')) && !/[+\-*/×÷^]/.test(right)) continue;
    if (!close(a, b)) return false;
  }
  return true;
}

function conclusion(expl) {
  const e = String(expl || '').replace(/,(?=\d{3}\b)/g, '').replace(/₹/g, '').trim().replace(/[.\s]+$/, '');
  if (!e || MARKER.test(e) || /\b(minus 1|identity)\b/i.test(e)) return null;
  const m = e.match(TAIL);
  if (!m) return null;
  const before = e.slice(0, m.index).trimEnd();
  if (!LEAD.test(before) || !arithmeticHolds(e)) return null;
  // "... then evaluate it at x = 2", "substitute x = 2": the number is an input, not the result
  const lastClause = before.split(/[,;:]/).pop();
  if (/\b(at|when|where|put|putting|substitut\w*|plug\w*|let)\s+(?:the\s+)?[\w\s'θ]{0,20}(=|\bis)$/i.test(lastClause)) return null;
  if (/=$/.test(before)) {
    // "... = 60": the side before the final "=" must be checkable arithmetic (already verified above) or a single
    // named quantity ("x", "AC", "Girls", "the radius"); anything symbolic ("(x - 1)^2", "sin^2 + cos^2") is rejected.
    let i = before.length - 1; while (i > 0 && ARITH.test(before[i - 1])) i--;
    const run = before.slice(i, -1);
    const arith = evalArith(run) !== null && /[+\-*/×÷^]/.test(run.trim().replace(/^-/, ''));
    const named = /(?:^|[\s,:(])(?:the\s+)?[A-Za-z][A-Za-z'’]*(?:\s+[a-z]+){0,2}\s*$/.test(before.slice(0, -1)) && !/[\^*/+\-]\s*[A-Za-z]*\s*$/.test(before.slice(0, -1));
    if (!arith && !named) return null;
  } else {
    // worded conclusion ("..., which equals 9", "3/4 of 1200 is 900"): require some working besides the answer
    if (new Set(e.match(/\d+(?:\.\d+)?/g)).size < 2) return null;
  }
  return parseOption(m[1].replace(/,/g, ''));
}

// Numeric subjects only; a number in a polity/GK explanation is not a computed result.
const QUANT = /^[^/]+\/(maths|quant|reasoning|csat-quant)\//;

// banks: Map(bankId -> questions[]). Returns [{bank,row(1-based),stem,options,old_index,new_index,solver}]
function findings(banks) {
  const out = [];
  for (const [bank, qs] of banks) if (QUANT.test(bank)) qs.forEach((q, i) => {
    if (!q || q.retired || !Array.isArray(q.options) || q.options.length !== 4 || !Number.isInteger(q.answer_index)) return;
    // ill-posed premise: "LCM of two numbers is 120 and one number is 30" has several valid answers; leave for review
    if (/\bLCM of (?:the )?two numbers is \d+,? and one (?:of the )?numbers? is\b/i.test(q.question) && !/HCF|GCD|H\.C\.F/i.test(q.question)) return;
    const c = conclusion(q.explanation);
    if (!c) return;
    const hits = matchOptions(q.options.map(String), c.v);
    if (hits.length !== 1 || hits[0] === q.answer_index) return;
    const cur = parseOption(String(q.options[q.answer_index] ?? ''));
    if (cur && close(Number(cur.v[0]) / Number(cur.v[1]), Number(c.v[0]) / Number(c.v[1]))) return; // stored key is the same value (22/3 vs 7.33)
    const s = solve(q.question);
    let solver = 'none';
    if (s) {
      const h = matchOptions(q.options.map(String), s.value);
      if (h.length === 1 && h[0] !== hits[0]) return; // independent solver disagrees with the explanation: leave for review
      if (h.length === 1) solver = 'agrees';
    }
    out.push({ bank, row: i + 1, stem: q.question, options: q.options.join(' | '), old_index: q.answer_index, new_index: hits[0], solver });
  });
  return out;
}

function banksAt(root, rev) {
  const git = (...a) => execFileSync('git', a, { cwd: root, maxBuffer: 1 << 30 }).toString();
  const m = new Map();
  for (const f of git('ls-tree', '-r', '--name-only', rev, '--', 'assets/quiz-data').trim().split(/\r?\n/).filter((x) => x.endsWith('.json')))
    m.set(f.replace('assets/quiz-data/', '').replace('.json', ''), JSON.parse(git('show', `${rev}:${f}`)).questions);
  return m;
}

module.exports = { findings, banksAt, conclusion };

if (require.main === module) {
  const ROOT = path.resolve(__dirname, '..', '..');
  const i = process.argv.indexOf('--rev');
  const rows = findings(banksAt(ROOT, i > 0 ? process.argv[i + 1] : 'HEAD'));
  fs.writeFileSync(path.join(__dirname, 'EXPLANATION_KEY_FINDINGS.csv'), csv.stringify(rows, ['bank', 'row', 'stem', 'options', 'old_index', 'new_index', 'solver']));
  console.log(JSON.stringify({ findings: rows.length, banks: new Set(rows.map((r) => r.bank)).size, solver_agrees: rows.filter((r) => r.solver === 'agrees').length }));
}
