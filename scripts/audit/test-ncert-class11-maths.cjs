#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const dir = path.resolve(__dirname, '../../assets/quiz-data/ncertv2/maths/class11');
const expected = [
  'sets.json', 'relations-and-functions.json', 'trigonometric-functions.json',
  'complex-numbers-and-quadratic-equations.json', 'linear-inequalities.json', 'permutations-and-combinations.json',
  'binomial-theorem.json', 'sequences-and-series.json', 'straight-lines.json',
  'conic-sections.json', 'introduction-to-three-dimensional-geometry.json', 'limits-and-derivatives.json',
  'statistics.json', 'probability.json',
];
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
  ['complex-numbers-and-quadratic-equations.json', 'What is the modulus of 3 + 4i?', '5'],
  ['complex-numbers-and-quadratic-equations.json', 'Evaluate i^27.', '-i (negative imaginary unit)'],
  ['linear-inequalities.json', 'Solve -2x + 5 > 11.', 'x < -3'],
  ['linear-inequalities.json', 'Does (2, 1) satisfy 3x + 2y ≤ 8?', 'Yes, it satisfies the inequality'],
  ['permutations-and-combinations.json', 'How many ordered arrangements of 2 objects can be chosen from 5 distinct objects', '20'],
  ['permutations-and-combinations.json', 'How many groups of 3 can be selected from 7 distinct objects', '35'],
  ['binomial-theorem.json', 'In the expansion of (x + 1)^4', '4'],
  ['sequences-and-series.json', 'An arithmetic progression starts with 3 and has common difference 4', '31'],
  ['straight-lines.json', 'Find the slope of the line through (1, 2) and (5, 10)', '2'],
  ['straight-lines.json', 'On the line y = 2x + 3, find y when x = 4', '11'],
  ['binomial-theorem.json', 'Find the coefficient of x^2 in (2x + 1)^4.', '24'],
  ['sequences-and-series.json', 'Find the sum of the first 10 terms of the arithmetic progression', '155'],
  ['sequences-and-series.json', 'A geometric progression has first term 2 and common ratio 3', '486'],
  ['straight-lines.json', 'Find the distance between (0, 0) and (3, 4)', '5'],
  ['straight-lines.json', 'For the line 2x + 3y = 12, what are the x- and y-intercepts?', '6 and 4'],
  ['conic-sections.json', 'Find the centre of the circle', '(2, -1)'],
  ['conic-sections.json', 'For the ellipse x^2/25 + y^2/9 = 1, what is the focal distance c?', '4'],
  ['conic-sections.json', 'The parabola y^2 = 8x opens to the right.', '(2, 0)'],
  ['conic-sections.json', 'Find c for the hyperbola x^2/9 - y^2/16 = 1.', '5'],
  ['introduction-to-three-dimensional-geometry.json', 'Which coordinate plane contains (2, 3, 0)?', 'XY-plane'],
  ['introduction-to-three-dimensional-geometry.json', 'Find the distance between (0, 0, 0) and (2, 3, 6).', '7'],
  ['introduction-to-three-dimensional-geometry.json', 'What is the midpoint of the segment joining (1, 2, 3) and (5, 6, 7)?', '(3, 4, 5)'],
  ['introduction-to-three-dimensional-geometry.json', 'In which octant is the point (-2, 3, 4)?', 'Octant II'],
  ['limits-and-derivatives.json', 'Evaluate lim(x -> 2) (x^2 + -4)', '0'],
  ['limits-and-derivatives.json', 'Evaluate lim(x -> 3) (x^2 - 9)/(x - 3)', '6'],
  ['limits-and-derivatives.json', 'Evaluate lim(x -> 0) sin(2x)/x', '2'],
  ['limits-and-derivatives.json', 'If f(x)=x^2, what is f\'(4)?', '8'],
  ['limits-and-derivatives.json', 'If f(x)=x^3 + 2x, find f\'(3).', '29'],
  ['statistics.json', 'Find the range of the data 2, 4, 6, 8, 10.', '8'],
  ['statistics.json', 'Find the arithmetic mean of 2, 4, 6, 8.', '5'],
  ['statistics.json', 'Find the median of 1, 4, 6, 9.', '5'],
  ['statistics.json', 'Find the population variance of 2, 4, 6, rounded to two decimal places when needed.', '2.67'],
  ['statistics.json', 'Find the population standard deviation of 1, 1, 5, 5.', '2'],
  ['statistics.json', 'Find the mean deviation about the mean for 2, 3, 5, 6, 8, rounded to two decimal places.', '1.84'],
  ['probability.json', 'A fair coin is tossed 3 times. What is the probability of exactly 2 heads?', '3/8'],
  ['probability.json', 'In an equally likely sample space of 10 outcomes, events A and B contain 3 and 4 outcomes and share 1.', '3/5'],
  ['probability.json', 'If P(A) = 2/5, what is the probability of the complementary event A\'?', '3/5'],
  ['probability.json', 'Events A and B are mutually exclusive with P(A)=1/10 and P(B)=2/5.', '1/2'],
  ['probability.json', 'A fair die is rolled once. What is the event that the result is even?', '{2, 4, 6}'],
  ['probability.json', 'What is the probability of the sure event S?', '1'],
];
for (const [file, prefix, answer] of checks) {
  const q = byStem(file, prefix);
  if (!q || q.options[q.answer_index] !== answer) failures.push(`${file}: deterministic answer check failed for ${prefix}`);
}
if (failures.length) { console.error(failures.join('\n')); process.exit(1); }
console.log('Class 11 Maths: 420/420 structurally eligible; uniqueness, provenance and deterministic key checks passed.');
