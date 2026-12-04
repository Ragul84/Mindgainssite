#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const dir = path.resolve(__dirname, '../../assets/quiz-data/ncertv2/maths/class12');
const expected = [
  'relations-and-functions.json',
  'inverse-trigonometric-functions.json',
  'matrices.json',
];
const errors = [];
const banks = new Map();
for (const file of expected) {
  const bank = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  banks.set(file, bank);
  if (bank.questions.length !== 30) errors.push(`${file}: expected 30 questions, found ${bank.questions.length}`);
  if (!bank.source.includes('ncert.nic.in/textbook/pdf/')) errors.push(`${file}: missing official source reference`);
  const ids = new Set(), stems = new Set();
  for (const q of bank.questions) {
    if (!exampleReady(q)) errors.push(`${file}: question ${q.id} fails practice eligibility`);
    if (ids.has(q.id)) errors.push(`${file}: duplicate ID ${q.id}`);
    if (stems.has(q.question.trim().toLowerCase())) errors.push(`${file}: duplicate stem ${q.question}`);
    if (q.options.length !== 4 || new Set(q.options).size !== 4) errors.push(`${file}: invalid options ${q.id}`);
    if (q.answer_index < 0 || q.answer_index > 3 || !q.explanation.trim()) errors.push(`${file}: invalid key/explanation ${q.id}`);
    ids.add(q.id); stems.add(q.question.trim().toLowerCase());
  }
}
function answer(file, contains, expectedAnswer) {
  const q = banks.get(file).questions.find(x => x.question.toLowerCase().includes(contains.toLowerCase()));
  if (!q || q.options[q.answer_index] !== expectedAnswer) errors.push(`${file}: expected ${expectedAnswer} for ${contains}`);
}
function value(q) { return q.options[q.answer_index]; }
const relationBank = banks.get('relations-and-functions.json');
for (const q of relationBank.questions) {
  let m = q.question.match(/How many relations are possible from a set with (\d+) elements to a set with (\d+) elements/);
  if (m && value(q) !== String(2 ** (+m[1] * +m[2]))) errors.push(`wrong relation count: ${q.question}`);
  m = q.question.match(/How many functions are possible from a set with (\d+) elements to a set with (\d+) elements/);
  if (m && value(q) !== String((+m[2]) ** (+m[1]))) errors.push(`wrong function count: ${q.question}`);
}
const trigBank = banks.get('inverse-trigonometric-functions.json');
const principal = {
  'Evaluate sin inverse (0).': '0',
  'Evaluate sin inverse (1/2).': 'pi/6',
  'Evaluate sin inverse (sqrt(2)/2).': 'pi/4',
  'Evaluate sin inverse (sqrt(3)/2).': 'pi/3',
  'Evaluate sin inverse (1).': 'pi/2',
  'Evaluate cos inverse (1).': '0',
  'Evaluate cos inverse (sqrt(3)/2).': 'pi/6',
  'Evaluate cos inverse (sqrt(2)/2).': 'pi/4',
  'Evaluate cos inverse (1/2).': 'pi/3',
  'Evaluate cos inverse (0).': 'pi/2',
  'Evaluate tan inverse (0).': '0',
  'Evaluate tan inverse (1).': 'pi/4',
  'Evaluate tan inverse (sqrt(3)).': 'pi/3',
  'Evaluate tan inverse (-1).': '-pi/4',
  'Evaluate tan inverse (sqrt(3)/3).': 'pi/6',
};
for (const q of trigBank.questions) {
  if (principal[q.question] && value(q) !== principal[q.question]) errors.push(`wrong principal inverse value: ${q.question}`);
  if (q.question.startsWith('Find sin inverse(') && value(q) !== 'pi/2') errors.push(`wrong inverse-trig identity: ${q.question}`);
}
const matrixBank = banks.get('matrices.json');
for (const q of matrixBank.questions) {
  let m = q.question.match(/Add the row matrices \[(-?\d+), (-?\d+)\] and \[(-?\d+), (-?\d+)\]/);
  if (m) {
    const [a,b,c,d] = m.slice(1).map(Number), expected = `[${a+c}, ${b+d}]`;
    if (value(q) !== expected) errors.push(`wrong row-matrix sum: ${q.question}`);
  }
  m = q.question.match(/Multiply the matrix \[(-?\d+), (-?\d+); (-?\d+), (-?\d+)\] by the scalar (-?\d+)/);
  if (m) {
    const [a,b,c,d,k] = m.slice(1).map(Number), expected = `[${k*a}, ${k*b}; ${k*c}, ${k*d}]`;
    if (value(q) !== expected) errors.push(`wrong scalar product: ${q.question}`);
  }
  m = q.question.match(/What is the transpose of \[(-?\d+), (-?\d+); (-?\d+), (-?\d+)\]/);
  if (m) {
    const [a,b,c,d] = m.slice(1).map(Number), expected = `[${a}, ${c}; ${b}, ${d}]`;
    if (value(q) !== expected) errors.push(`wrong transpose: ${q.question}`);
  }
  m = q.question.match(/Multiply \[(-?\d+), (-?\d+); (-?\d+), (-?\d+)\] by \[(-?\d+), (-?\d+); (-?\d+), (-?\d+)\]/);
  if (m) {
    const [a,b,c,d,e,f,g,h] = m.slice(1).map(Number), expected = `[${a*e+b*g}, ${a*f+b*h}; ${c*e+d*g}, ${c*f+d*h}]`;
    if (value(q) !== expected) errors.push(`wrong matrix product: ${q.question}`);
  }
}
answer('relations-and-functions.json', 'How many relations are possible from a set with 2 elements to a set with 3 elements', '64');
answer('relations-and-functions.json', 'How many functions are possible from a set with 2 elements to a set with 3 elements', '9');
answer('relations-and-functions.json', '(f after g)(4)', '3');
answer('relations-and-functions.json', '(g after f)(3)', '11');
answer('inverse-trigonometric-functions.json', 'Evaluate sin inverse(sin(-3pi/4))', '-pi/4');
answer('inverse-trigonometric-functions.json', 'Evaluate cos inverse(cos(-pi/3))', 'pi/3');
answer('inverse-trigonometric-functions.json', 'Evaluate tan inverse (sqrt(3))', 'pi/3');
answer('inverse-trigonometric-functions.json', 'Find sin inverse(1/2) + cos inverse(1/2)', 'pi/2');
answer('matrices.json', 'Multiply [1, 2; 3, 4] by [2, 0; 1, 3]', '[4, 6; 10, 12]');
answer('matrices.json', 'What is the transpose of [1, 2; 3, 4]', '[1, 3; 2, 4]');
answer('matrices.json', 'Multiply the matrix [2, 5; 1, 3] by the scalar -1', '[-2, -5; -1, -3]');
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log('Class 12 Maths Chapters 1-3: 90/90 eligible; structure, uniqueness, source, options, selected deterministic keys passed.');
