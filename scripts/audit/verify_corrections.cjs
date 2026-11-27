#!/usr/bin/env node
// Independent verifier for every answer-key correction (stage 1 corrections.json + stage 2 key changes).
// Deliberately shares no code with run.py / math_checks.py / stage2_math.py: own regexes, own exact
// rational arithmetic, own option parsing. Writes CORRECTION_VALIDATION.csv.
// Usage: node scripts/audit/verify_corrections.cjs [--base 8679eb9a] [--head HEAD]
'use strict';
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..', '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const PRE = arg('--pre', '295ffb8378e1623f778a5443741c47bbd0c728be'); // before stage 1
const BASE = arg('--base', '8679eb9a');                                  // after stage 1
const HEAD = arg('--head', '75623bab'); // stage-2 output (WIP commit); later ledger edits are checked by verify_history.cjs
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 1 << 30 }).toString();
const bank = (rev, f) => JSON.parse(git('show', `${rev}:${f}`)).questions;

// ---- exact rationals (BigInt) ----
const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) [a, b] = [b, a % b]; return a; };
const R = (n, d = 1n) => { n = BigInt(n); d = BigInt(d); if (d < 0n) { n = -n; d = -d; } const g = gcd(n, d) || 1n; return [n / g, d / g]; };
const dec = (s) => { const [i, f = ''] = String(s).split('.'); return R(BigInt(i + f), 10n ** BigInt(f.length)); };
const add = (a, b) => R(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
const sub = (a, b) => R(a[0] * b[1] - b[0] * a[1], a[1] * b[1]);
const mul = (a, b) => R(a[0] * b[0], a[1] * b[1]);
const div = (a, b) => R(a[0] * b[1], a[1] * b[0]);
const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
const num = (a) => Number(a[0]) / Number(a[1]);
const N = (s) => dec(String(s).replace(/,/g, ''));
const modpow = (b, e, m) => { let x = 1n; b %= m; while (e > 0n) { if (e & 1n) x = (x * b) % m; b = (b * b) % m; e >>= 1n; } return x; };
const igcd = (a, b) => Number(gcd(BigInt(a), BigInt(b)));

// ---- option parsing: returns {v:rational, approx:bool} or null ----
function parseOption(o) {
  let s = String(o).trim();
  const approx = /approx/i.test(s);
  s = s.replace(/\(.*?\)/g, '').replace(/₹|rs\.?|inr/gi, '').replace(/^\s*[a-z]\s*=\s*/i, '')
       .replace(/((?:sq\.?\s*)?(?:cm|mm|km|m)\s*(?:\^\s*[23]|[23²³])(?![\d])|sq\.?\s*(?:cm|m|units)|m\/s²|m\/s\^2|m\/s|km\/hr?|km\/h|kmph)/gi, '')
       .replace(/\b(cm|km|m|kg|g|n|j|w|s|units?|min(ute)?s?|days?|hours?|hrs?|years?|marks|litres?|liters?)\b\.?/gi, '')
       .replace(/%/g, '').replace(/,/g, '').trim();
  let m;
  if ((m = s.match(/^(-?\d+)\s*\/\s*(\d+)$/))) return { v: R(m[1], m[2]), approx };
  if ((m = s.match(/^-?\d+(\.\d+)?$/))) return { v: dec(s), approx };
  return null;
}
function matchOptions(opts, value) {
  const hits = [];
  opts.forEach((o, i) => {
    const p = parseOption(o);
    if (!p) return;
    if (eq(p.v, value)) hits.push(i);
    else if (p.approx && Math.abs(num(p.v) - num(value)) < 0.01) hits.push(i);
  });
  return hits;
}

// ---- solvers: each returns {value, method} or null. Whole-stem anchored to avoid forcing templates. ----
const S = [];
const rule = (re, fn) => S.push([re, fn]);
const lin = (a, op, b, c) => { a = N(a || '1'); b = N(b || '0'); c = N(c); return div(op === '-' ? add(c, b) : sub(c, b), a); };
rule(/^(?:solve for x|solve the equation|if)\s*:?\s*(\d*)x\s*(?:([+-])\s*(\d+))?\s*=\s*(\d+)\s*(?:,\s*find x)?\??$/i,
  (m) => ({ value: lin(m[1], m[2], m[3], m[4]), method: 'linear equation ax±b=c' }));
rule(/^if a number is subtracted from the product of (\d+) and (\d+), the result is (\d+)\. what is the number\?$/i,
  (m) => ({ value: sub(mul(N(m[1]), N(m[2])), N(m[3])), method: 'p*q - x = r' }));
rule(/^(?:what is|find) the remainder when (\d+)\^(\d+) is divided by (\d+)\.?\??$/i,
  (m) => ({ value: R(modpow(BigInt(m[1]), BigInt(m[2]), BigInt(m[3]))), method: 'BigInt modular exponentiation' }));
rule(/^the (hcf|lcm) of two numbers is (\d+) and their (hcf|lcm) is (\d+)[,.] what is the product of the (?:two )?numbers\?$/i,
  (m) => ({ value: mul(N(m[2]), N(m[4])), method: 'product = HCF × LCM' }));
rule(/^(?:what is the |find (?:the )?)(lcm|hcf) of (\d+) and (\d+)\.?\??$/i, (m) => {
  const a = +m[2], b = +m[3], g = igcd(a, b);
  return { value: R(m[1].toLowerCase() === 'hcf' ? g : (a / g) * b), method: 'Euclid gcd' };
});
rule(/^what is (\d+(?:\.\d+)?)% of (\d+(?:\.\d+)?)\?$/i, (m) => ({ value: mul(div(N(m[1]), R(100)), N(m[2])), method: 'p% of n' }));
rule(/^what percentage of (\d+) is (\d+)\?$/i, (m) => ({ value: mul(div(N(m[2]), N(m[1])), R(100)), method: 'b/a × 100' }));
rule(/^a shopkeeper buys an (?:item|article) for (?:rs\.?\s*)?(\d+) and sells it for (?:rs\.?\s*)?(\d+)[,.] what is (?:his |the )?profit percentage\?$/i,
  (m) => ({ value: mul(div(sub(N(m[2]), N(m[1])), N(m[1])), R(100)), method: '(SP-CP)/CP × 100' }));
rule(/^a shopkeeper sells a product at a (\d+)% profit\. if the cost price is (?:rs\.\s*)?(\d+), what is the selling price\?$/i,
  (m) => ({ value: mul(N(m[2]), add(R(1), div(N(m[1]), R(100)))), method: 'CP × (1+p%)' }));
rule(/^a person travels (\d+(?:\.\d+)?) km in (\d+(?:\.\d+)?) hours?[,.]\s*(?:what is (?:the |his )?(?:average )?speed\??|his speed is)$/i,
  (m) => ({ value: div(N(m[1]), N(m[2])), method: 'distance / time' }));
rule(/^the ratio of boys to girls in a school is (\d+):(\d+)\. if there are (\d+) boys, how many girls are there\?$/i,
  (m) => ({ value: div(mul(N(m[3]), N(m[2])), N(m[1])), method: 'girls = boys × g/b' }));
rule(/^a shopkeeper offers two successive discounts of (\d+)% and (\d+)% on a marked price\. if the final selling price is ₹([\d,]+), what is the marked price\?$/i,
  (m) => ({ value: div(N(m[3]), mul(sub(R(1), div(N(m[1]), R(100))), sub(R(1), div(N(m[2]), R(100))))), method: 'MP = SP / Π(1-d)' }));
rule(/^what is the surface area of a cube with edge length (\d+) cm\?$/i, (m) => ({ value: mul(R(6), mul(N(m[1]), N(m[1]))), method: '6a²' }));
rule(/^what is the area of a triangle with a base of (\d+) cm and a height of (\d+) cm\?$/i, (m) => ({ value: div(mul(N(m[1]), N(m[2])), R(2)), method: 'bh/2' }));
rule(/^find the area of a rectangle with length (\d+) cm and breadth (\d+) cm$/i, (m) => ({ value: mul(N(m[1]), N(m[2])), method: 'l×b' }));
rule(/^what is the principal amount if the simple interest is rs\. (\d+) at (\d+)% interest rate for (\d+(?:\.\d+)?) years\?$/i,
  (m) => ({ value: div(mul(N(m[1]), R(100)), mul(N(m[2]), N(m[3]))), method: 'P = 100·SI/(R·T)' }));
rule(/^a bag contains (\d+) red balls and (\d+) blue balls\. what is the probability of drawing a red ball\?$/i,
  (m) => ({ value: div(N(m[1]), add(N(m[1]), N(m[2]))), method: 'r/(r+b)' }));
rule(/^a can fill a tank in (\d+) min\. b can fill in (\d+) min\. c can empty in (\d+) min\. all 3 together:$/i,
  (m) => ({ value: div(R(1), sub(add(div(R(1), N(m[1])), div(R(1), N(m[2]))), div(R(1), N(m[3])))), method: '1/(1/a+1/b-1/c)' }));
rule(/^a can do a work in (\d+) days and b in (\d+) days\. they work together for (\d+) days, then a leaves\. how many more days will b take to finish the remaining work\?$/i,
  (m) => { const a = N(m[1]), b = N(m[2]), t = N(m[3]); return { value: mul(b, sub(R(1), mul(t, add(div(R(1), a), div(R(1), b))))), method: 'b × (1 - t(1/a+1/b))' }; });
rule(/^the ratio of the ages of two persons a and b is (\d+):(\d+)\. if (\d+) years ago, the ratio of their ages was (\d+):(\d+), then the present age of a is$/i,
  (m) => { // (p k - y)/(q k - y) = r/s  ->  k = y(s - r)/(p s - q r)
    const [p, q, y, r, s] = m.slice(1).map(N);
    const k = div(mul(y, sub(s, r)), sub(mul(p, s), mul(q, r)));
    return { value: mul(p, k), method: 'age ratio linear system' };
  });
rule(/^a man borrows ₹(\d+) at (\d+)% compound interest per annum\. he repays ₹(\d+) at end of year 1\. what does he owe at the end of year 2\?$/i,
  (m) => { const g = add(R(1), div(N(m[2]), R(100))); return { value: mul(sub(mul(N(m[1]), g), N(m[3])), g), method: '(P·g − repay)·g' }; });
rule(/^₹([\d,]+) is invested at (\d+)% si for (\d+) years and ₹([\d,]+) at (\d+)% si for (\d+) years\. total interest earned:$/i,
  (m) => { const si = (p, r, t) => div(mul(mul(N(p), N(r)), N(t)), R(100)); return { value: add(si(m[1], m[2], m[3]), si(m[4], m[5], m[6])), method: 'ΣPRT/100' }; });
rule(/^the simple interest on a sum for (\d+) years at (\d+)% is ₹([\d,]+) less than the principal\. the principal is:$/i,
  (m) => ({ value: div(N(m[3]), sub(R(1), div(mul(N(m[1]), N(m[2])), R(100)))), method: 'P − PRT/100 = d' }));

// ---- stage-3 coverage expansion (each anchored to a whole stem; unknown wording is never forced) ----
const NUM = '(\\d+(?:\\.\\d+)?)';
const MONEY = '(?:₹\\s?|rs\\.?\\s*)?([\\d,]+(?:\\.\\d+)?)';
const pct = (p) => div(N(p), R(100));
// Exact rational evaluator for + - * × / ÷ ^ and parentheses. Integer exponents only, capped.
function evalExpr(src) {
  const t = String(src).replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
  if (!/^[\d.+\-*/^()]+$/.test(t)) return null;
  // Ambiguous notations are never "corrected": 16^1/2 (meant √16), a/b*c or a/b/c (left-to-right vs grouped).
  if (/\^\d+(\.\d+)?\//.test(t) || /\^\(?\d+\/\d+\)?/.test(t) || /\/\d+(\.\d+)?[*/]/.test(t) || /\/\([^()]*\)[*/]/.test(t)) return null;
  let i = 0;
  const peek = () => t[i];
  function atom() {
    if (peek() === '(') { i++; const v = expr(); if (t[i++] !== ')') throw 0; return v; }
    if (peek() === '-') { i++; const v = atom(); return R(-v[0], v[1]); }
    const m = t.slice(i).match(/^\d+(\.\d+)?/); if (!m) throw 0; i += m[0].length; return dec(m[0]);
  }
  function power() {
    const b = atom();
    if (peek() === '^') { i++; const e = power(); if (e[1] !== 1n || e[0] < 0n || e[0] > 64n) throw 0; let r = R(1); for (let k = 0n; k < e[0]; k++) r = mul(r, b); return r; }
    return b;
  }
  function term() { let v = power(); while (peek() === '*' || peek() === '/') { const op = t[i++]; const w = power(); if (op === '/' && w[0] === 0n) throw 0; v = op === '*' ? mul(v, w) : div(v, w); } return v; }
  function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const op = t[i++]; const w = term(); v = op === '+' ? add(v, w) : sub(v, w); } return v; }
  try { const v = expr(); return i === t.length ? v : null; } catch { return null; }
}
const lcmAll = (xs) => xs.reduce((a, b) => (a / igcd(a, b)) * b);
const hcfAll = (xs) => xs.reduce((a, b) => igcd(a, b));
// linear forms: ax + b = c, ax - b = c, ax = c, x/a = c, x/a + b = c, x/a - b = c
function linearForm(e) {
  const m = e.replace(/\s+/g, '').match(/^(\d*)x(?:\/(\d+))?(?:([+-])(\d+(?:\.\d+)?))?=(-?\d+(?:\.\d+)?)$/);
  if (!m) return null;
  const a = N(m[1] || '1'), d = N(m[2] || '1'), b = N(m[4] || '0'), c = N(m[5]);
  const rhs = m[3] === '-' ? add(c, b) : sub(c, b);
  return div(mul(rhs, d), a);
}
rule(/^(?:what is the value of x in the equation|what is the value of x in|find the value of x if|solve for x:?|solve:?|the value of x in the equation)\s*(.+?)\s*(?:\?|is)?$/i,
  (m) => { const v = linearForm(m[1]); return v && { value: v, method: 'linear equation (general form)' }; });
rule(/^(?:what is the value of the expression|simplify the following\.?|simplify:?|evaluate:?|what is the value of)\s*(.+?)\s*\??$/i,
  (m) => { if (/[a-z]/i.test(m[1])) return null; const v = evalExpr(m[1]); return v && { value: v, method: 'exact rational arithmetic' }; });
rule(new RegExp(`^the average of (\\d+) numbers is ${NUM}\\. if one number is excluded, the average becomes ${NUM}\\. what is the excluded number\\?$`, 'i'),
  (m) => ({ value: sub(mul(N(m[1]), N(m[2])), mul(sub(N(m[1]), R(1)), N(m[3]))), method: 'n·a − (n−1)·b' }));
rule(/^what is the average of ([\d.,\s]+?)(?:,? and ([\d.]+))?\??$/i,
  (m) => { const xs = m[1].split(/[,\s]+/).filter(Boolean).concat(m[2] ? [m[2]] : []); if (xs.length < 2) return null; return { value: div(xs.map(N).reduce(add), R(xs.length)), method: 'arithmetic mean' }; });
rule(new RegExp(`^a car travels at ${NUM} km/h for ${NUM} hours\\. how much distance does it cover\\?$`, 'i'), (m) => ({ value: mul(N(m[1]), N(m[2])), method: 'speed × time' }));
rule(new RegExp(`^an? (?:car|train|bus|person|cyclist) travels ${NUM} km in ${NUM} hours[,.]\\s*what is its average speed(?: in km/h)?\\?$`, 'i'), (m) => ({ value: div(N(m[1]), N(m[2])), method: 'distance / time' }));
rule(/^the (lcm|hcf) of two numbers is (\d+) and their (lcm|hcf) is (\d+)[,.] what is their product\?$/i, (m) => ({ value: mul(N(m[2]), N(m[4])), method: 'product = HCF × LCM' }));
rule(/^the lcm of two numbers is (\d+) and one number is (\d+)\. if their hcf is (\d+), find the other number\.?$/i, (m) => ({ value: div(mul(N(m[1]), N(m[3])), N(m[2])), method: 'other = HCF·LCM / a' }));
rule(/^the lcm of two numbers is (\d+) and their hcf is (\d+)\. if one number is (\d+), what is the other number\?$/i, (m) => ({ value: div(mul(N(m[1]), N(m[2])), N(m[3])), method: 'other = HCF·LCM / a' }));
rule(/^(?:what is the |find the )?(lcm|hcf|least common multiple|highest common factor) of (\d+), (\d+),? and (\d+)\??$/i,
  (m) => { const xs = [+m[2], +m[3], +m[4]]; const l = /^l/i.test(m[1]); return { value: R(l ? lcmAll(xs) : hcfAll(xs)), method: l ? 'LCM of three (Euclid)' : 'HCF of three (Euclid)' }; });
rule(/^what is the (least common multiple|highest common factor|greatest common divisor) of (\d+) and (\d+)\??$/i,
  (m) => { const a = +m[2], b = +m[3], g = igcd(a, b); return { value: R(/^l/i.test(m[1]) ? (a / g) * b : g), method: 'Euclid gcd' }; });
rule(/^what is the sum of the first (\d+) natural numbers\?$/i, (m) => { const n = BigInt(m[1]); return { value: R((n * (n + 1n)) / 2n), method: 'n(n+1)/2' }; });
rule(new RegExp(`^(?:what is )?the area of a triangle with base ${NUM} cm and height ${NUM} cm(?: is|\\?)$`, 'i'), (m) => ({ value: div(mul(N(m[1]), N(m[2])), R(2)), method: 'bh/2' }));
rule(new RegExp(`^the area of a parallelogram with base ${NUM} cm and height ${NUM} cm is$`, 'i'), (m) => ({ value: mul(N(m[1]), N(m[2])), method: 'base × height' }));
rule(new RegExp(`^what is the perimeter of a rectangle with length ${NUM} cm and (?:breadth|width) ${NUM} cm\\?$`, 'i'), (m) => ({ value: mul(R(2), add(N(m[1]), N(m[2]))), method: '2(l+b)' }));
rule(new RegExp(`^a number is ${NUM}% less than ${NUM}, what is the number\\?$`, 'i'), (m) => ({ value: mul(N(m[2]), sub(R(1), pct(m[1]))), method: 'n(1 − p%)' }));
rule(new RegExp(`^if ${NUM}% of a number is ${NUM}, what is the number\\?$`, 'i'), (m) => ({ value: div(N(m[2]), pct(m[1])), method: 'v / p%' }));
rule(new RegExp(`^a student scored ${NUM}% marks out of ${NUM}\\. how many marks did the student score\\?$`, 'i'), (m) => ({ value: mul(pct(m[1]), N(m[2])), method: 'p% of n' }));
rule(new RegExp(`^(?:find|what is) ${NUM}% of ${NUM}\\??$`, 'i'), (m) => ({ value: mul(pct(m[1]), N(m[2])), method: 'p% of n' }));
rule(new RegExp(`^the simple interest on a certain sum of money for ${NUM} years at ${NUM}% per annum is ${MONEY}\\. (?:find the principal amount\\.?|the sum is:?|what is the sum\\?)$`, 'i'),
  (m) => ({ value: div(mul(N(m[3]), R(100)), mul(N(m[1]), N(m[2]))), method: 'P = 100·SI/(R·T)' }));
rule(new RegExp(`^(?:what is |find )?the simple interest on ${MONEY} at ${NUM}% per annum for ${NUM} years\\??$`, 'i'),
  (m) => ({ value: div(mul(mul(N(m[1]), N(m[2])), N(m[3])), R(100)), method: 'PRT/100' }));
rule(new RegExp(`^a man invests ${MONEY} at ${NUM}% per annum simple interest, what is the interest after ${NUM} years\\?$`, 'i'),
  (m) => ({ value: div(mul(mul(N(m[1]), N(m[2])), N(m[3])), R(100)), method: 'PRT/100' }));
rule(new RegExp(`^a sum of money amounts to ${MONEY} in ${NUM} years and ${MONEY} in ${NUM} years (?:when invested )?at simple interest\\. (?:what is the rate of interest\\??|find the rate of interest\\.?)$`, 'i'),
  (m) => { const a1 = N(m[1]), t1 = N(m[2]), a2 = N(m[3]), t2 = N(m[4]); if (eq(t1, t2)) return null; const d = div(sub(a2, a1), sub(t2, t1)); const p = sub(a1, mul(t1, d)); if (p[0] <= 0n) return null; return { value: mul(div(d, p), R(100)), method: 'r = (ΔA/Δt)/P × 100' }; });
rule(new RegExp(`^the difference between compound interest and simple interest on a sum of money for 2 years at ${NUM}% per annum is ${MONEY}\\. (?:what is the sum\\??|find the sum\\.?|what is the principal\\??|find the principal\\.?)$`, 'i'),
  (m) => { const q = div(R(100), N(m[1])); return { value: mul(N(m[2]), mul(q, q)), method: 'P = D(100/r)² (2 years)' }; });
rule(new RegExp(`^(?:what is |find )?the compound interest on ${MONEY} at ${NUM}% per annum for (\\d) years(?:,? compounded annually)?\\??$`, 'i'),
  (m) => { const g = add(R(1), pct(m[2])); let a = N(m[1]); for (let k = 0; k < +m[3]; k++) a = mul(a, g); return { value: sub(a, N(m[1])), method: 'P(1+r)^t − P' }; });
rule(new RegExp(`^a body starts with velocity ${NUM} m/s and accelerates uniformly at ${NUM} m/s²\\. the distance covered in ${NUM} s is:?$`, 'i'),
  (m) => { const u = N(m[1]), a = N(m[2]), t = N(m[3]); return { value: add(mul(u, t), div(mul(a, mul(t, t)), R(2))), method: 's = ut + ½at²' }; });
rule(new RegExp(`^a body with initial velocity ${NUM} m/s moves with uniform acceleration ${NUM} m/s² for ${NUM} s\\. its final velocity is:?$`, 'i'),
  (m) => ({ value: add(N(m[1]), mul(N(m[2]), N(m[3]))), method: 'v = u + at' }));
rule(/^speeds of two trains are in ratio (\d+):(\d+)\. they take (\d+) and x minutes respectively to cover same distance\. x = \?$/i,
  (m) => ({ value: div(mul(N(m[3]), N(m[1])), N(m[2])), method: 'time ∝ 1/speed: x = t·a/b' }));
rule(/^a man can do a piece of work in (\d+) days\. how many men are required to complete the work in (\d+) days?\?$/i,
  (m) => ({ value: div(N(m[1]), N(m[2])), method: 'men = d₁ / d₂' }));

// Non-arithmetic items reviewed explicitly (no template forced). Keyed by question fingerprint.
const REVIEWED = {
  'What is the term for the process by which an atom gains or loses electrons to form ions?': {
    answer: 'Ionization', note: 'Explicit review: formation of ions by gain/loss of electrons is ionization (NCERT Class 11 Ch.3/Ch.4 usage); oxidation/reduction each cover only one direction; "electron transfer" is not the term.' },
};

const fp = (q) => crypto.createHash('sha256').update(JSON.stringify([String(q.question).replace(/\s+/g, ' ').trim(), (q.options || []).map((o) => String(o).replace(/\s+/g, ' ').trim())])).digest('hex').slice(0, 16);

function solve(stem) {
  const s = String(stem).replace(/\s+/g, ' ').trim();
  for (const [re, fn] of S) { const m = s.match(re); if (m) return fn(m); }
  return null;
}

function classify(rec) {
  const r = solve(rec.question);
  const rev = REVIEWED[String(rec.question).trim()];
  if (r) {
    const hits = matchOptions(rec.options, r.value);
    const computed = r.value[1] === 1n ? r.value[0].toString() : `${r.value[0]}/${r.value[1]} (≈${num(r.value).toFixed(2)})`;
    if (hits.length === 0) return { cls: 'INSUFFICIENT_EVIDENCE', computed, method: r.method, note: 'computed value is not among the options' };
    if (hits.length > 1) return { cls: 'AMBIGUOUS', computed, method: r.method, note: 'several options equal the computed value' };
    if (hits[0] !== rec.newKey) return { cls: 'INCORRECT_AUTOMATED_CORRECTION', computed, method: r.method, note: `correct option is ${'ABCD'[hits[0]]}` };
    return { cls: 'VERIFIED_CORRECTION', computed, method: r.method, note: '' };
  }
  if (rev) {
    const i = rec.options.findIndex((o) => String(o).trim() === rev.answer);
    return { cls: i === rec.newKey ? 'VERIFIED_CORRECTION' : 'INCORRECT_AUTOMATED_CORRECTION', computed: rev.answer, method: 'explicit editorial review', note: rev.note };
  }
  return { cls: 'INSUFFICIENT_EVIDENCE', computed: '', method: 'no independent solver', note: 'needs human review' };
}

function explanationConsistent(expl, opt) {
  const e = String(expl || '').replace(/[,₹]/g, '');
  const p = parseOption(opt);
  if (/\b(wait|hmm|let me (re)?(check|calculate|think))\b/i.test(e)) return 'reasoning-marker';
  if (String(opt) && e.includes(String(opt).replace(/[,₹]/g, '').replace(/\s*\(approximately\)/i, ''))) return 'yes';
  if (p) { const nums = (e.match(/-?\d+(?:\.\d+)?(?:\/\d+)?/g) || []).map((t) => t.includes('/') ? R(...t.split('/')) : dec(t)); if (nums.some((x) => eq(x, p.v) || Math.abs(num(x) - num(p.v)) < 0.01)) return 'yes'; }
  return 'check';
}

module.exports = { solve, matchOptions, parseOption, fp, explanationConsistent };
if (require.main === module) {
// ---- collect ----
const rows = [];
const c1 = require('./corrections.json');
for (const c of c1) {
  const f = c.bank, idx = c.ordinal - 1, now = bank(HEAD, f)[idx]; // ordinal is one-based
  if (now.question !== c.original.question) throw new Error('stage-1 row moved: ' + f + '#' + idx);
  const rec = { stage: 1, bank: f.replace('assets/quiz-data/', '').replace('.json', ''), idx, question: c.original.question,
    options: c.updated.options, oldKey: c.original.answer_index, newKey: c.updated.answer_index, optionsChanged: JSON.stringify(c.original.options) !== JSON.stringify(c.updated.options),
    expl: c.updated.explanation, origFp: fp(c.original), headMatches: JSON.stringify(now) === JSON.stringify(bank(BASE, f)[idx]) || now.answer_index === c.updated.answer_index };
  rows.push(rec);
}
const files = git('diff', '--name-only', BASE, HEAD, '--', 'assets/quiz-data').trim().split('\n').filter(Boolean);
for (const f of files) {
  const a = bank(BASE, f), b = bank(HEAD, f);
  if (a.length !== b.length) throw new Error('row count changed in ' + f);
  a.forEach((x, i) => {
    const y = b[i];
    if (x.answer_index === y.answer_index) return;
    if (JSON.stringify(x.options) !== JSON.stringify(y.options) || x.question !== y.question) throw new Error('stem/options changed ' + f + '#' + i);
    rows.push({ stage: 2, bank: f.replace('assets/quiz-data/', '').replace('.json', ''), idx: i, question: y.question, options: y.options, oldKey: x.answer_index,
      newKey: y.answer_index, optionsChanged: false, expl: y.explanation, origFp: fp(x), headMatches: true });
  });
}

const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const head = ['stage', 'question_id', 'bank', 'row_index', 'original_fingerprint', 'question', 'options', 'old_key', 'new_key', 'options_edited', 'computed_answer', 'method', 'classification', 'explanation_consistent', 'notes'];
const out = [head.join(',')];
const tally = {};
for (const r of rows) {
  const c = classify(r);
  tally[`stage${r.stage}:${c.cls}`] = (tally[`stage${r.stage}:${c.cls}`] || 0) + 1;
  out.push([r.stage, `${r.bank}#${r.idx}`, r.bank, r.idx, r.origFp, r.question, r.options.map((o, i) => 'ABCD'[i] + ') ' + o).join(' | '), 'ABCD'[r.oldKey], 'ABCD'[r.newKey],
    r.optionsChanged ? 'yes' : 'no', c.computed, c.method, c.cls, explanationConsistent(r.expl, r.options[r.newKey]), c.note].map(esc).join(','));
}
fs.writeFileSync(path.join(__dirname, 'CORRECTION_VALIDATION.csv'), out.join('\n') + '\n');
console.log(JSON.stringify({ total: rows.length, tally }, null, 1));
if (Object.keys(tally).some((k) => !k.endsWith('VERIFIED_CORRECTION'))) process.exitCode = 1;
}
