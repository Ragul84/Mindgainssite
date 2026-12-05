const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Introductory Macroeconomics';
const source = 'https://ncert.nic.in/textbook/pdf/leec104.pdf';
const title = 'Determination of Income and Employment';
const slug = 'determination-of-income-and-employment';
const questions = [];
function add(question, answer, wrong, explanation, difficulty = 'easy') {
  const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
  const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
  const options = [...wrong];
  options.splice(answer_index, 0, answer);
  questions.push({ id: 'ncq_' + hash, question, options, answer_index, explanation, difficulty });
}
const concepts = [
  ['What is autonomous consumption in a linear consumption function?', 'Consumption when income is zero', 'Consumption divided by income', 'The increase in consumption per extra rupee of income', 'The share of income saved', 'Autonomous consumption is the intercept of the consumption function.'],
  ['What does the marginal propensity to consume measure?', 'The change in consumption divided by the change in income', 'Total consumption divided by total income', 'Total saving divided by total income', 'The interest rate divided by consumption', 'The marginal propensity measures how much of an increment in income is spent on consumption.'],
  ['What does the average propensity to consume measure?', 'Total consumption divided by total income', 'The change in consumption divided by the change in income', 'Total investment divided by total saving', 'Total saving divided by consumption', 'The average propensity uses total levels, while the marginal propensity uses changes.'],
  ['In a model where additional income is either consumed or saved, what is the sum of MPC and MPS?', 'Exactly one', 'Always zero', 'Always equal to investment', 'Greater than one whenever consumption rises', 'Consumption and saving exhaust the increment in income.'],
  ['When can the average propensity to consume exceed one?', 'When consumption exceeds income', 'When income equals consumption', 'When saving is positive', 'When consumption is zero and income is positive', 'An average propensity above one means consumption is greater than income and saving is negative.'],
  ['Which condition identifies equilibrium output in the fixed-price spending model?', 'Planned aggregate expenditure equals output', 'Planned consumption equals zero', 'All households save their entire income', 'Firms always sell less than they produce', 'Firms experience no unplanned inventory change when intended expenditure equals production.'],
  ['What happens to unplanned inventories if firms produce more than buyers plan to purchase?', 'Inventories rise', 'Inventories fall', 'Inventories must already be zero', 'Inventories stay unchanged by definition', 'The part of output buyers do not purchase adds to stocks.'],
  ['If planned expenditure exceeds output, what happens before firms change production?', 'Inventories fall unexpectedly', 'Inventories rise unexpectedly', 'Planned saving must be zero', 'The price level must double', 'Firms meet some of the extra demand by selling from existing inventories.'],
  ['Why can a rise in planned investment increase equilibrium income by more than the initial rise?', 'The extra income leads to further consumption spending', 'The original investment is counted twice in GDP', 'Every consumer must borrow the same amount', 'Firms immediately double their prices', 'The original expenditure becomes income for others, who spend part of it in subsequent rounds.'],
  ['What happens to the simple investment multiplier when the marginal propensity to save rises?', 'It becomes smaller', 'It becomes larger', 'It remains fixed at one', 'It becomes equal to autonomous consumption', 'More of each extra rupee is saved, so the spending rounds shrink faster.'],
  ['Can the economy be in equilibrium below full employment in the fixed-price model?', 'Yes, planned spending can support output below full employment', 'No, equilibrium always means full employment', 'No, equilibrium requires zero unemployment by definition', 'Yes, but only if planned spending is zero', 'Equality of planned expenditure and output can occur at a level of output too low to employ all available labour.'],
  ['What does deficient demand mean at full-employment output?', 'Planned spending is below full-employment output', 'Planned spending exceeds full-employment output', 'Planned spending equals full-employment output', 'Households have stopped consuming', 'At the full-employment level, insufficient planned expenditure leaves part of potential output unsold.'],
  ['In a simple economy with households and firms only, what must planned saving equal at equilibrium?', 'Planned investment', 'Autonomous consumption', 'Total household consumption', 'Depreciation in every case', 'Equilibrium requires income to equal consumption plus planned investment, so the remainder after consumption equals planned investment.'],
  ['In the Keynesian cross, what does the 45-degree line represent?', 'Points where spending on the vertical axis equals output on the horizontal axis', 'All possible consumption functions', 'A situation where investment is always zero', 'Only outputs with full employment', 'Each point on the line has equal horizontal and vertical coordinates.'],
  ['What does the paradox of thrift illustrate in the simple fixed-price model with unchanged planned investment?', 'Trying to save more can reduce equilibrium income without increasing total equilibrium saving', 'Saving always raises equilibrium income by the same amount', 'An increase in planned saving automatically raises planned investment', 'Households can raise consumption and saving by cutting income', 'Lower consumption reduces expenditure and income. At the new equilibrium, saving still equals unchanged planned investment.']
];
for (const [q, answer, a, b, c, why] of concepts) add(q, answer, [a, b, c], why);
function amount(question, result, steps) {
  const label = value => value + ' crore rupees';
  add(question, label(result), [result - 10, result + 10, result + 20].map(label),
    steps + ' The result is ' + label(result) + '.', 'medium');
}
for (const [base, quarters, income] of [[40, 2, 200], [25, 3, 240], [35, 1, 320], [60, 2, 460], [15, 3, 160]]) {
  const fraction = quarters / 4;
  amount('Autonomous consumption is ₹' + base + ' crore and the MPC is ' + fraction + '. At income of ₹' + income + ' crore, how much is consumed?',
    base + fraction * income, 'Use consumption = autonomous consumption + MPC × income.');
}
for (const [base, quarters, investment] of [[40, 2, 50], [30, 3, 45], [90, 1, 30], [75, 2, 55], [10, 3, 65]]) {
  const fraction = quarters / 4;
  amount('In a two-sector fixed-price model, autonomous consumption is ₹' + base + ' crore, the MPC is ' + fraction + ' and planned investment is ₹' + investment + ' crore. What is equilibrium income?',
    (base + investment) / (1 - fraction), 'Set income equal to consumption plus investment, then divide autonomous spending by one minus MPC.');
}
for (const [percentSaved, investmentChange] of [[20, 30], [25, 50], [50, 40], [10, 15], [25, 75]]) {
  amount('In the simple two-sector model, the marginal propensity to save is ' + percentSaved + '%. If autonomous investment rises by ₹' + investmentChange + ' crore, by how much does equilibrium income rise?',
    investmentChange * 100 / percentSaved, 'The multiplier is one divided by the marginal propensity to save expressed as a decimal. Multiply it by the increase in investment.');
}
const manifestFile = path.join(root, 'scripts/data/ncert-chapters/economics-class12.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
const chapter = {
  n: 9, bookChapter: 4, book, slug, title, source,
  summary: 'Use consumption and saving to explain how planned spending determines equilibrium output in a simple economy.',
  facts: ['The MPC and MPS add to one in the simple model.', 'Equilibrium occurs when planned expenditure equals output.', 'Unexpected inventory changes signal a gap between output and planned spending.', 'The simple investment multiplier equals one divided by the MPS.']
};
if (questions.length !== 30 || !questions.every(exampleReady) || new Set(questions.map(q => q.id)).size !== questions.length) {
  throw new Error('Expected 30 unique practice-eligible questions');
}
manifest.chapters = [...manifest.chapters.filter(entry => entry.slug !== slug), chapter].sort((a, b) => a.n - b.n);
const bank = {
  title: 'Class 12 Economics: ' + title, exam: 'NCERT', subject: 'economics', topic: title,
  cls: 12, book, chapter: 4, source: 'MindGains original practice questions based on ' + source, questions
};
fs.writeFileSync(path.join(root, 'assets/quiz-data/ncertv2/economics/class12', slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
