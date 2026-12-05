const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Statistics for Economics';
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/economics-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/economics/class11');
const chapters = [
  { bookChapter: 5, slug: 'measures-of-central-tendency', title: 'Measures of Central Tendency',
    summary: 'Choose and calculate means, medians and modes for economic data.',
    facts: ['The arithmetic mean uses every observation.','The median is based on position in the ordered data.','The mode is the most frequently occurring value.'] },
  { bookChapter: 6, slug: 'statistics-correlation', title: 'Correlation',
    summary: 'Read the direction of association and calculate rank correlation from paired observations.',
    facts: ['Positive association indicates that variables tend to move together.','A rank correlation coefficient is between minus one and one.','Correlation alone does not establish causation.'] },
  { bookChapter: 7, slug: 'statistics-index-numbers', title: 'Index Numbers',
    summary: 'Work with base-year prices and weights to calculate and interpret index numbers.',
    facts: ['An index expresses change relative to a base period.','Changing weights can change a composite index.','A price index measures changes in prices rather than changes in quantities.'] }
];
const banks = new Map(chapters.map(c => [c.bookChapter, []]));
const ids = new Set();
function round(value) { return Math.round(value * 100) / 100; }
function add(n, question, result, explanation, distractors = null) {
  const id = 'ncq_' + createHash('sha256').update(question).digest('hex').slice(0, 12);
  const format = value => n === 6 ? round(value).toFixed(2) : String(round(value));
  const answer = format(result);
  const options = (distractors || [result + 1, result - 1, result + 2]).map(format);
  const answer_index = parseInt(id.slice(4, 6), 16) % 4;
  options.splice(answer_index, 0, answer);
  const entry = { id, question, options, answer_index, explanation, difficulty: 'medium' };
  assert(exampleReady(entry), question);
  assert(!ids.has(id), 'Duplicate question: ' + question);
  ids.add(id);
  banks.get(n).push(entry);
}
const sum = values => values.reduce((total, value) => total + value, 0);
const order = values => [...values].sort((a, b) => a - b);
const weights = (values, frequencies) => sum(values.map((value, i) => value * frequencies[i]));
for (const [label, values] of [
  ['Daily orders', [32, 25, 29, 34, 30]], ['Bus arrivals', [16, 14, 10, 18, 17]],
  ['Weekly savings', [45, 65, 25, 80, 35]], ['Baskets sold', [14, 18, 9, 24, 15]],
  ['Books borrowed', [6, 12, 9, 14, 4]], ['Items repaired', [8, 19, 17, 7, 14]]
]) {
  add(5, label + ' were ' + values.join(', ') + '. What is the arithmetic mean?',
    sum(values) / values.length, 'The sum is ' + sum(values) + '. Divide by the ' + values.length + ' observations.');
}
for (const [label, values] of [
  ['Wages', [65, 42, 58, 45, 50, 72]], ['Journey times', [19, 12, 10, 15, 25]],
  ['Scores', [22, 14, 18, 9, 17, 28]], ['Delivery times', [25, 7, 10, 14, 20, 30]],
  ['Sales', [43, 51, 39, 46, 48]], ['Plant heights', [33, 26, 41, 27, 29, 36]]
]) {
  const sorted = order(values);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  add(5, label + ' are ' + values.join(', ') + '. What is the median?', median,
    'Order the values as ' + sorted.join(', ') + '. Take the middle value or average the two middle values for an even count.');
}
for (const [label, values] of [
  ['Orders', [13, 15, 11, 13, 17, 13, 15]], ['Scores', [14, 11, 15, 14, 14, 18, 20]],
  ['Delivery times', [22, 17, 19, 22, 18, 17, 22]], ['Packages', [8, 11, 8, 9, 11, 8, 10]],
  ['Sales', [34, 33, 30, 33, 32, 33, 30]], ['Work hours', [11, 7, 9, 11, 12, 11, 10]]
]) {
  const counts = new Map();
  for (const value of values) counts.set(value, (counts.get(value) || 0) + 1);
  const [mode, count] = [...counts].sort((a, b) => b[1] - a[1])[0];
  add(5, label + ' are ' + values.join(', ') + '. Which value is the mode?', mode,
    mode + ' occurs ' + count + ' times, more often than any other value.',
    [...counts.keys()].filter(x => x !== mode).slice(0, 3));
}
for (const [values, frequencies] of [
  [[10, 20, 30], [2, 3, 5]], [[20, 40, 60], [3, 2, 5]], [[6, 12, 18], [4, 2, 4]],
  [[8, 16, 24], [1, 3, 4]], [[15, 25, 35], [2, 4, 4]], [[12, 24, 36], [3, 4, 5]]
]) {
  add(5, 'Values ' + values.join(', ') + ' occur with respective frequencies ' + frequencies.join(', ') + '. What is their mean, to two decimals if needed?',
    weights(values, frequencies) / sum(frequencies),
    'Multiplying each value by its frequency gives a weighted total of ' + weights(values, frequencies) + '. Divide by ' + sum(frequencies) + '.');
}
for (const [count, average, removed] of [[5, 24, 20], [6, 32, 40], [9, 18, 26], [4, 30, 21], [8, 20, 34], [7, 27, 33]]) {
  add(5, 'There are ' + count + ' values with a mean of ' + average + '. If a value of ' + removed + ' is omitted, what is the new mean, to two decimals if needed?',
    (count * average - removed) / (count - 1), 'Start with the original sum, ' + count * average + '. Subtract the omitted value and divide by ' + (count - 1) + '.');
}

// Examples use untied ranks, so Spearman's difference-of-ranks formula applies directly.
const permutations = [
  [1, 2, 3, 5, 4], [1, 3, 2, 5, 4], [2, 1, 4, 3, 5], [2, 3, 1, 5, 4],
  [3, 2, 1, 4, 5], [1, 4, 2, 5, 3], [2, 5, 1, 4, 3], [5, 4, 3, 2, 1],
  [5, 1, 3, 2, 4], [4, 2, 5, 3, 1], [3, 1, 5, 2, 4], [4, 3, 2, 1, 5],
  [3, 5, 4, 2, 1], [5, 2, 4, 1, 3], [1, 2, 3, 4, 5]
];
for (const ranks of permutations) {
  const d2 = sum(ranks.map((rank, i) => (i + 1 - rank) ** 2));
  const coefficient = 1 - d2 / 20;
  const alternatives = [0, 0.2, -0.2, 0.6, -0.6, 1, -1].filter(x => Math.abs(x - coefficient) > 0.0001).slice(0, 3);
  add(6, 'The first assessor ranks five cases as 1, 2, 3, 4, 5. The second ranks the same cases as ' + ranks.join(', ') + '. What is Spearman’s rank correlation?',
    coefficient, 'The sum of squared rank differences is ' + d2 + '. Apply 1 − 6 × ' + d2 + ' ÷ (5 × 24).', alternatives);
}
for (const [n, square] of [[4, 2], [4, 6], [5, 12], [6, 14], [6, 28], [5, 20], [6, 42], [5, 36]]) {
  const coefficient = 1 - 6 * square / (n * (n ** 2 - 1));
  add(6, 'There are ' + n + ' untied pairs of ranks and the squared differences sum to ' + square + '. What is Spearman’s coefficient, to two decimal places?',
    coefficient, 'Use one minus six times the squared-difference sum divided by n times (n squared minus one).',
    [0, -0.25, 0.25, -0.75, 0.75].filter(x => x !== round(coefficient)).slice(0, 3));
}
for (const [x, y] of [
  [[2, 4, 6], [8, 12, 16]], [[3, 5, 7], [18, 14, 10]], [[4, 5, 6], [1, 3, 5]],
  [[2, 5, 8], [18, 12, 6]], [[1, 3, 5], [16, 20, 24]], [[2, 4, 8], [24, 20, 12]],
  [[4, 6, 8], [20, 19, 18]]
]) {
  const mx = sum(x) / x.length, my = sum(y) / y.length;
  const dx = x.map(value => value - mx), dy = y.map(value => value - my);
  const coefficient = weights(dx, dy) / Math.sqrt(weights(dx, dx) * weights(dy, dy));
  add(6, 'Paired values read in listed order are X = [' + x.join(', ') + '] and Y = [' + y.join(', ') + ']. What is Pearson’s coefficient?',
    coefficient, 'The points lie exactly on a straight line. The sign of the slope determines whether the coefficient is positive or negative.',
    [0, 0.5, coefficient > 0 ? -1 : 1]);
}

for (const [base, current] of [[80, 100], [120, 90], [40, 50], [75, 90], [150, 180], [50, 45], [60, 78], [100, 115], [90, 72], [140, 175]]) {
  add(7, 'An item’s base-year price is ₹' + base + ' and its current price is ₹' + current + '. What is its price relative on a base of 100?',
    100 * current / base, 'Divide the current price by the base-year price and multiply by 100.');
}
for (const [base, current] of [
  [[20, 30, 50], [24, 41, 55]], [[15, 20, 25], [18, 24, 30]], [[16, 24, 40], [18, 27, 47]],
  [[40, 40, 20], [35, 34, 21]], [[30, 50, 40], [33, 45, 48]], [[35, 40, 25], [42, 47, 31]],
  [[45, 45, 30], [42, 38, 28]], [[50, 30, 20], [62, 36, 22]], [[30, 30, 40], [36, 36, 36]],
  [[20, 20, 40], [18, 22, 48]]
]) {
  add(7, 'Base prices are [' + base.join(', ') + '] and current prices are [' + current.join(', ') + ']. Find the simple aggregative price index, rounded to two decimals.',
    100 * sum(current) / sum(base), 'Divide the current price sum of ' + sum(current) + ' by the base-price sum of ' + sum(base) + ' and multiply by 100.');
}
for (const [base, current, quantities] of [
  [[10, 20], [12, 24], [6, 2]], [[20, 30], [25, 27], [3, 2]], [[10, 40], [15, 35], [4, 4]],
  [[15, 25], [18, 27], [5, 1]], [[15, 30], [14, 35], [2, 3]], [[20, 40], [18, 38], [5, 2]],
  [[30, 50], [36, 55], [4, 1]], [[12, 18], [15, 21], [3, 2]], [[25, 35], [24, 40], [4, 2]],
  [[16, 24], [18, 30], [6, 2]]
]) {
  const currentCost = weights(current, quantities), baseCost = weights(base, quantities);
  add(7, 'A basket has base quantities [' + quantities.join(', ') + '], base prices [' + base.join(', ') + '] and current prices [' + current.join(', ') + ']. What is the Laspeyres index, rounded to two decimals?',
    100 * currentCost / baseCost, 'At the base quantities, the basket costs ₹' + baseCost + ' at base prices and ₹' + currentCost + ' at current prices. Divide and multiply by 100.');
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const slugs = new Set(chapters.map(c => c.slug));
const newChapters = chapters.map(chapter => {
  const n = chapter.bookChapter;
  const questions = banks.get(n);
  assert.equal(questions.length, 30, chapter.title);
  const source = 'https://ncert.nic.in/textbook/pdf/kest10' + n + '.pdf';
  const bank = { title: chapter.title, book, chapter: n, exam: 'NCERT', subject: 'economics', cls: 11, topic: chapter.title, source, questions };
  fs.writeFileSync(path.join(bankDir, chapter.slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
  return { ...chapter, n: 8 + n, book, source };
});
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...newChapters].sort((a, b) => a.n - b.n);
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built 90 calculated Class 11 Statistics questions across chapters 5–7.');
