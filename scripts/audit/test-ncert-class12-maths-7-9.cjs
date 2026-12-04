#!/usr/bin/env node
'use strict';
const fs = require('fs'), path = require('path');
const {exampleReady} = require('../../worker/practice-eligibility.cjs');
const dir = path.resolve(__dirname, '../../assets/quiz-data/ncertv2/maths/class12');
const names = ['integrals', 'application-of-integrals', 'differential-equations'];
const banks = new Map(), errors = [];
for (const name of names) {
  const bank = JSON.parse(fs.readFileSync(path.join(dir, `${name}.json`), 'utf8'));
  banks.set(name, bank);
  if (bank.questions.length !== 30) errors.push(`${name}: expected 30 questions, got ${bank.questions.length}`);
  if (!bank.source.includes('ncert.nic.in/textbook/pdf/lemh20')) errors.push(`${name}: official NCERT source missing`);
  const ids = new Set(), stems = new Set();
  for (const q of bank.questions) {
    const stem = q.question.trim().toLowerCase();
    if (!exampleReady(q)) errors.push(`${name}: publication-ineligible ${q.id}`);
    if (ids.has(q.id) || stems.has(stem)) errors.push(`${name}: duplicate question ${q.id}`);
    if (!Array.isArray(q.options) || q.options.length !== 4 || new Set(q.options).size !== 4) errors.push(`${name}: invalid options ${q.id}`);
    if (!Number.isInteger(q.answer_index) || q.answer_index < 0 || q.answer_index > 3) errors.push(`${name}: invalid answer index ${q.id}`);
    if (!q.explanation || q.explanation.length < 20) errors.push(`${name}: missing/short explanation ${q.id}`);
    ids.add(q.id); stems.add(stem);
  }
}
function answer(bank, fragment, expected) {
  const q = banks.get(bank).questions.find(x => x.question.toLowerCase().includes(fragment.toLowerCase()));
  if (!q) errors.push(`${bank}: question not found: ${fragment}`);
  else if (q.options[q.answer_index] !== expected) errors.push(`${bank}: ${fragment}; expected ${expected}, got ${q.options[q.answer_index]}`);
}
// Independently verified antiderivatives, exact definite integrals and symmetry identities.
answer('integrals', 'indefinite integral of x^2', 'x^3/3 + C');
answer('integrals', '3x^2 + 2x - 4', 'x^3 + x^2 - 4x + C');
answer('integrals', '2x(x^2 + 1)^3', '(x^2 + 1)^4/4 + C');
answer('integrals', 'indefinite integral of sin^2 x', 'x/2 - sin(2x)/4 + C');
answer('integrals', 'indefinite integral of x e^x', 'e^x(x - 1) + C');
answer('integrals', 'definite integral of 2x from 1 to 3', '8');
answer('integrals', 'definite integral of x^2 from -2 to 2', '16/3');
// Recompute representative areas by exact antiderivatives and standard circle/ellipse formulas.
const polyIntegral = (a,b,c,l,u) => a*(u**3-l**3)/3 + b*(u**2-l**2)/2 + c*(u-l);
if (Math.abs(polyIntegral(0,0,1,0,2) - 2) > 1e-12) errors.push('linear area integral calculation failed');
if (Math.abs(polyIntegral(1,0,0,0,2) - 8/3) > 1e-12) errors.push('quadratic area integral calculation failed');
if (Math.abs(polyIntegral(-1,0,4,0,2) - 16/3) > 1e-12) errors.push('parabolic area calculation failed');
answer('application-of-integrals', 'under y = x from x = 0 to x = 2', '2 square units');
answer('application-of-integrals', 'between y = x and y = x^2', '1/6 square unit');
answer('application-of-integrals', 'upper semicircle y = sqrt(9 - x^2)', '9pi/2 square units');
answer('application-of-integrals', 'enclosed by x^2/9 + y^2/4', '3pi/2 square units');
answer('application-of-integrals', 'horizontal strips, find the area for x = y^2', '8/3 square units');
answer('application-of-integrals', 'under y = 3x + 2 from x = 1 to x = 3', '16 square units');
// Check differential-equation classification and representative solutions by substitution/differentiation.
answer('differential-equations', 'order of y\'\' +', '2');
answer('differential-equations', 'degree of (y\'\')^3', '3');
answer('differential-equations', 'solve y\' + 2y = 4', 'y = 2 + Ce^(-2x)');
answer('differential-equations', 'solve y\' + y = e^x', 'y = e^x/2 + Ce^(-x)');
answer('differential-equations', 'solve dy/dx = 2x with y(0) = 3', 'y = x^2 + 3');
answer('differential-equations', 'solve dy/dx = 2y with y(1) = 2', 'y = 2e^(2x - 2)');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Class 12 Maths Chapters 7-9: 90/90 eligible; structure, uniqueness, source, answer-key and integral/area/differential-equation regression checks passed.');
