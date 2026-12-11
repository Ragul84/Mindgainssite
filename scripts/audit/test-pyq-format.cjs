const assert = require('node:assert/strict');
const questions = require('../data/pyq.json');
const { stemHtml, optionHtml } = require('../pyq-focus.cjs');

const fixtures = [
  [2025, 'group-4-tamil', 62, 8, 'match-lists'],
  [2025, 'group-4-tamil', 7, 2, 'it ar'],
  [2024, 'group-2-tamil', 179, 3, 'it ar'],
  [2017, 'group-1', 177, 2, 'it ar'],
  [2025, 'group-4-english', 75, 6, 'qb bl'],
  [2024, 'gs1', 11, 3, 'qa'],
];
const englishPassage = questions.find(q => q.year === 2025 && q.slug === 'group-4-english' && q.n === 90);
assert(stemHtml(englishPassage).fold);
assert(stemHtml(englishPassage).html.includes('class="qa">Question:'));
const practicePassage = require('../../assets/quiz-data/ssc/english/comprehension.json').questions[0];
assert(stemHtml({ q: practicePassage.question, passage: true }).fold);
for (const number of [84, 85]) {
  const q = questions.find(q => q.year === 2025 && q.slug === 'group-4-tamil' && q.n === number);
  const result = stemHtml(q);
  assert(result.fold && result.split, `Tamil comprehension Q${number}`);
  assert(result.html.includes('class="qa"'));
  if (number === 85) assert(result.html.includes('class="passage-source"'));
}
for (const [year, slug, number, rows, format] of fixtures) {
  const question = questions.find(q => q.year === year && q.slug === slug && q.n === number);
  assert(question, `${year}/${slug}/${number}`);
  const { html } = stemHtml(question);
  assert.equal((html.match(/class="it(?: ar)?"/g) || []).length, rows, `${year}/${slug}/${number}`);
  assert(html.includes(`class="${format}"`));
}

const text = html => html.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const compact = text => text.replace(/\s+/g, '');
for (const q of questions) {
  const ref = `${q.exam}/${q.year}/${q.slug}/${q.n}`;
  assert.equal(compact(text(stemHtml(q).html)), compact(q.q), ref);
  for (const option of q.opts) assert.equal(text(optionHtml(option)), option, ref);
}
console.log(`PYQ format checks passed for ${questions.length} stems and all choices.`);
