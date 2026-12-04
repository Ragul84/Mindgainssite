#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const dir = path.resolve(__dirname, '../../assets/quiz-data/ncertv2/maths/class11');
const expected = ['sets.json', 'relations-and-functions.json', 'trigonometric-functions.json'];
const failures = [];
for (const file of expected) {
  const bank = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  if (bank.questions.length !== 30) failures.push(`${file}: expected 30 questions, got ${bank.questions.length}`);
  if (!bank.source.includes('ncert.nic.in/textbook/pdf/')) failures.push(`${file}: missing official source URL`);
  const stems = new Set(), ids = new Set();
  for (const q of bank.questions) {
    if (!exampleReady(q)) failures.push(`${file}: ineligible question ${q.id}`);
    if (stems.has(q.question.trim().toLowerCase())) failures.push(`${file}: duplicate stem ${q.id}`);
    if (ids.has(q.id)) failures.push(`${file}: duplicate id ${q.id}`);
    if (!q.explanation.trim()) failures.push(`${file}: empty explanation ${q.id}`);
    stems.add(q.question.trim().toLowerCase()); ids.add(q.id);
  }
}
const byStem = (file, prefix) => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8')).questions.find(q => q.question.toLowerCase().includes(prefix.toLowerCase()));
const checks = [
  ['sets.json', 'Which roster form gives the real solutions', '{2, 3}'],
  ['sets.json', 'A set has four distinct elements', '16'],
  ['relations-and-functions.json', 'If A has 2 elements and B has 3 elements', '6'],
  ['relations-and-functions.json', 'how many possible relations are there', '64'],
  ['trigonometric-functions.json', 'Convert 60 degrees to radians', 'pi/3'],
  ['trigonometric-functions.json', 'What is sin(2x)', '2 sin x cos x'],
  ['trigonometric-functions.json', 'What is tan(a + b)', '1'],
];
for (const [file, prefix, answer] of checks) {
  const q = byStem(file, prefix);
  if (!q || q.options[q.answer_index] !== answer) failures.push(`${file}: deterministic answer check failed for ${prefix}`);
}
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log('Class 11 Maths: 90/90 structurally eligible; uniqueness, provenance and deterministic key checks passed.');
