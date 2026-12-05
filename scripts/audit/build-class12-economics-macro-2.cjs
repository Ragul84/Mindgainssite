const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Introductory Macroeconomics';
const source = 'https://ncert.nic.in/textbook/pdf/leec102.pdf';
const slug = 'national-income-accounting';
const questions = [];
function add(question, answer, incorrect, explanation, difficulty = 'easy') {
  const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
  const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
  const options = incorrect.map(String);
  options.splice(answer_index, 0, String(answer));
  questions.push({ id: 'ncq_' + hash, question, options, answer_index, explanation, difficulty });
}
const concepts = [
  ['A baker buys flour to make bread for sale. How is the flour classified?', 'Intermediate good', 'Consumer durable', 'Capital good', 'Final consumption good', 'The flour is used up in producing another good during the accounting period.'],
  ['A household buys flour to cook dinner. How is this purchase classified?', 'Final consumption', 'Intermediate consumption', 'Fixed investment', 'An inventory adjustment', 'The household is the final user. Classification depends on how the product is used.'],
  ['A factory buys a new machine that will operate for several years. What does this represent?', 'Fixed investment', 'Household consumption', 'An intermediate input used up immediately', 'A transfer payment', 'A machine provides production services over several accounting periods and adds to fixed capital.'],
  ['Which measurement is a stock?', 'Inventory on 31 March', 'Wages earned during April', 'Production over a year', 'Exports during a quarter', 'A stock is measured at a point in time. The other quantities are measured over a period.'],
  ['Which measurement is a flow?', 'Investment during the financial year', 'The capital stock on 31 March', 'Inventory on the last day of March', 'The machinery held at midnight on 1 April', 'Investment is measured over an interval and can add to the capital stock.'],
  ['Why does the value added method subtract intermediate purchases?', 'Their value is already included in the value of the output', 'They are always bought abroad', 'All intermediate goods are free', 'They are always counted as depreciation', 'Subtracting intermediate consumption prevents counting the same production value at multiple stages.'],
  ['How is unsold output produced this year treated in the expenditure method?', 'It adds to inventory investment', 'It is ignored until sold', 'It is counted as an import', 'It is recorded as a transfer payment', 'New output adds to inventories even when no final customer buys it in the period.'],
  ['Why is a pension transfer excluded from GDP as a direct addition?', 'It does not pay for current production', 'It is always paid in cash', 'Pensioners never buy goods', 'It is always financed from abroad', 'A transfer is not payment for a newly produced good or service.'],
  ['Which price basis is used to calculate real GDP?', 'Prices of a specified base year', 'Current prices in each year', 'Only export prices', 'The average wage alone', 'Holding prices fixed lets real GDP reflect changes in quantities produced.'],
  ['What can explain rising nominal GDP while real GDP stays unchanged?', 'Higher prices for the same aggregate output', 'An increase in aggregate real output', 'A larger volume of production at unchanged prices', 'A necessary fall in all prices', 'Nominal GDP values output at current prices, so higher prices alone can raise it.'],
  ['Which adjustment changes a gross domestic aggregate into its net counterpart?', 'Subtract depreciation', 'Add gross investment', 'Subtract imports a second time', 'Add consumption expenditure', 'Net aggregates exclude consumption of fixed capital, also called depreciation.'],
  ['How does the income method measure production?', 'By adding incomes generated in production', 'By adding household transfers alone', 'By adding the value of every intermediate purchase', 'By counting every financial transaction', 'The method sums incomes such as compensation and operating surplus arising from production.'],
  ['Why are imports subtracted in the expenditure method?', 'Some recorded spending buys output produced abroad', 'Imports are always investment goods', 'Foreign goods have no monetary value', 'Imports are already subtracted from consumption', 'Consumption, investment and government purchases can include imported output, which is outside domestic production.'],
  ['Why can similar GDP per capita figures hide differences in living standards?', 'The distribution of income can differ', 'GDP per capita reports every person’s income', 'Averages measure environmental damage directly', 'GDP per capita measures leisure hours', 'GDP per capita is an average and does not show who receives the income generated.'],
  ['Why might pollution make GDP an incomplete measure of welfare?', 'Damage can reduce well-being without appearing as a deduction from GDP', 'GDP is a direct measure of air quality', 'Pollution always lowers measured output by the exact cost of damage', 'GDP measures only unpaid work', 'Environmental costs can go unpriced even when the production that causes them is counted.']
];
for (const [question, answer, a, b, c, explanation] of concepts) add(question, answer, [a, b, c], explanation);
function numeric(question, value, reasoning, unit = 'crore rupees') {
  const label = number => number + ' ' + unit;
  add(question, label(value), [value - 10, value + 10, value + 20].map(label), reasoning + ' The result is ' + label(value) + '.', 'medium');
}
numeric('A firm sells output worth ₹210 crore and its inventory rises by ₹30 crore. What is the value of output?', 210 + 30, 'Add sales and the increase in inventories.');
numeric('A firm produces ₹310 crore of output using ₹125 crore of intermediate inputs. What is its gross value added?', 310 - 125, 'Gross value added equals output less intermediate consumption.');
numeric('A firm has gross value added of ₹155 crore and depreciation of ₹25 crore. What is its net value added?', 155 - 25, 'Subtract depreciation from gross value added.');
numeric('GDP is ₹920 crore and depreciation is ₹80 crore. What is net domestic product at the same price basis?', 920 - 80, 'Subtract consumption of fixed capital from GDP.');
numeric('GDP is ₹740 crore and net factor income from abroad is ₹35 crore. What is gross national product at the same price basis?', 740 + 35, 'Add net factor income from abroad to the domestic aggregate.');
numeric('Residents earn ₹80 crore of factor income abroad and non-residents earn ₹105 crore of factor income domestically. What is net factor income from abroad?', 80 - 105, 'Subtract factor income paid abroad from factor income received from abroad.');
numeric('Consumption is ₹480 crore, gross investment ₹140 crore, government purchases ₹110 crore, exports ₹70 crore and imports ₹85 crore. What is GDP by expenditure?', 480 + 140 + 110 + 70 - 85, 'Add consumption, investment, government purchases and exports, then subtract imports.');
numeric('Exports are ₹195 crore and imports are ₹147 crore. What are net exports?', 195 - 147, 'Subtract imports from exports.');
numeric('Gross investment is ₹90 crore and depreciation is ₹38 crore. What is net investment?', 90 - 38, 'Deduct the capital used up during production from gross investment.');
numeric('Opening inventories are ₹74 crore and closing inventories are ₹101 crore. What is inventory investment?', 101 - 74, 'Subtract opening inventory from closing inventory.');
numeric('A mill sells flour worth ₹80 crore to a bakery, after buying ₹45 crore of wheat. What value does the mill add?', 80 - 45, 'Subtract the value of the purchased wheat from the value of the flour produced.');
numeric('In a one-good economy, output is 60 crore units, the current price is ₹9 and the base-year price is ₹7 per unit. What is real GDP?', 60 * 7, 'Value current output using the base-year price, ₹7 per unit.');
numeric('In a one-good economy, output is 40 crore units and the current price is ₹11 per unit. What is nominal GDP?', 40 * 11, 'Multiply current output by the current price.');
numeric('Nominal GDP is ₹1,260 crore and real GDP is ₹1,050 crore. What is the GDP deflator on a base of 100?', 1260 / 1050 * 100, 'Divide nominal GDP by real GDP and multiply by 100.', 'index points');
numeric('Gross national product is ₹640 crore and depreciation is ₹40 crore. What is net national product at the same price basis?', 640 - 40, 'Subtract depreciation from gross national product.');

const manifestFile = path.join(root, 'scripts/data/ncert-chapters/economics-class12.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
const chapter = {
  n: 7, bookChapter: 2, book, slug, title: 'National Income Accounting', source,
  summary: 'Follow the flow of output, spending and income. Practise calculating domestic and national aggregates and separating price changes from changes in output.',
  facts: ['Intermediate consumption is deducted when calculating value added.', 'The product, income and expenditure methods measure the same aggregate from different sides.', 'Gross aggregates include depreciation. Net aggregates exclude it.', 'Real GDP uses base-year prices. Nominal GDP uses current prices.', 'GDP does not capture every aspect of welfare.']
};
if (questions.length !== 30 || !questions.every(exampleReady) || new Set(questions.map(q => q.id)).size !== 30) {
  throw new Error('Expected 30 unique questions eligible for chapter practice');
}
manifest.chapters = [...manifest.chapters.filter(entry => entry.slug !== slug), chapter].sort((a, b) => a.n - b.n);
const bank = {
  title: 'Class 12 Economics: National Income Accounting', exam: 'NCERT', subject: 'economics',
  topic: chapter.title, cls: 12, book, chapter: 2, source: 'MindGains original practice questions based on ' + source, questions
};
fs.writeFileSync(path.join(root, 'assets/quiz-data/ncertv2/economics/class12', slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
