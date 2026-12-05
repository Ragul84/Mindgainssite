const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const slug = 'government-budget-and-the-economy';
const source = 'https://ncert.nic.in/textbook/pdf/leec105.pdf';
const book = 'Introductory Macroeconomics';
const title = 'Government Budget and the Economy';
const questions = [];
function add(question, answer, wrong, explanation, difficulty = 'easy') {
  const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
  const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
  const options = [...wrong];
  options.splice(answer_index, 0, answer);
  questions.push({ id: 'ncq_' + hash, question, options, answer_index, explanation, difficulty });
}
const concepts = [
  ['What does a government budget set out for a financial year?', 'Estimated government receipts and expenditure', 'Only the previous year’s tax collections', 'The balance sheets of private firms', 'Only the value of exports', 'The budget presents anticipated public receipts and planned expenditure for the financial year.'],
  ['The government funds flood protection that private firms would have little incentive to provide. Which budget function does this illustrate?', 'Allocation', 'Depreciation', 'Inventory valuation', 'Currency issuance', 'Budget choices can direct resources to services that markets would otherwise supply inadequately.'],
  ['A government uses tax receipts to fund transfers to low-income households. Which budget objective does this illustrate?', 'Redistribution of income', 'Replacement of depreciated machinery', 'Measurement of real GDP', 'Commercial deposit creation', 'Taxes and transfers affect the distribution of disposable income.'],
  ['Which budget objective is served by supporting aggregate demand during a slump?', 'Economic stabilisation', 'Inventory accounting', 'Measurement of depreciation', 'Changing the unit of account', 'Fiscal policy can influence output and employment by changing aggregate demand.'],
  ['How is ordinary income tax collected by the government classified?', 'Tax revenue receipt', 'Non-tax revenue receipt', 'Debt capital receipt', 'Capital expenditure', 'Income tax is compulsory tax revenue and does not create a liability for government.'],
  ['How is a fee collected for a government service usually classified?', 'Non-tax revenue receipt', 'Tax revenue receipt', 'Debt capital receipt', 'Revenue expenditure', 'Service fees are non-tax revenue receipts because they do not normally create a liability or reduce an asset.'],
  ['Why is government borrowing classified as a capital receipt?', 'It creates a repayment liability', 'It is income tax under another name', 'It is always a grant from abroad', 'It reduces government expenditure', 'Borrowing brings in cash today and creates an obligation to repay.'],
  ['Why is repayment of a loan previously made by government a capital receipt?', 'It reduces the government’s loan asset', 'It creates a new borrowing liability', 'It is a direct tax on the borrower', 'It is a recurrent salary payment', 'The cash received replaces the outstanding loan claim, which was an asset.'],
  ['The government sells shares it holds in a public enterprise. How are the proceeds classified?', 'Non-debt capital receipts', 'Tax revenue receipts', 'Revenue expenditure', 'Debt capital receipts', 'The sale reduces the government’s ownership asset without creating a borrowing liability.'],
  ['The government builds a new public hospital that it will own. How is the construction outlay classified?', 'Capital expenditure', 'Revenue expenditure', 'Non-tax revenue receipts', 'Debt receipts', 'Construction creates an asset owned by the government.'],
  ['The government pays the regular salaries of hospital staff. Which budget category applies?', 'Revenue expenditure', 'Capital expenditure', 'Non-debt capital receipts', 'Interest earned', 'Regular salary payments fund operations without creating a government asset.'],
  ['How are interest payments on existing government debt classified?', 'Revenue expenditure', 'Capital receipts', 'Tax revenue', 'Repayment of debt principal', 'Interest is the current cost of borrowing. It is distinct from repayment of the principal.'],
  ['How is repayment of government debt principal classified?', 'Capital expenditure', 'Revenue expenditure', 'Tax revenue receipt', 'Non-debt capital receipt', 'Principal repayment reduces outstanding government liabilities.'],
  ['What does a positive revenue deficit show?', 'Revenue expenditure exceeds revenue receipts', 'Tax revenue exceeds all expenditure', 'Total borrowing equals interest payments', 'Government has no capital receipts', 'Revenue deficit compares revenue expenditure with revenue receipts.'],
  ['Why are borrowings excluded from the receipts used to calculate fiscal deficit?', 'Fiscal deficit measures the gap that borrowing or other financing must cover', 'Borrowings are included in tax revenue instead', 'Borrowings never create liabilities', 'Borrowings are deducted from interest payments only', 'Including borrowing among available receipts would obscure the size of the financing gap.'],
  ['If fiscal deficit is entirely accounted for by interest payments, what is primary deficit?', 'Zero', 'Equal to total expenditure', 'Equal to revenue receipts', 'Equal to twice the interest bill', 'Primary deficit equals fiscal deficit minus interest payments.'],
  ['At fixed prices with spare capacity, how can higher government purchases affect aggregate demand?', 'They can raise it directly', 'They must reduce it by an equal amount', 'They enter only as household saving', 'They affect demand only after an export occurs', 'Government purchases are a component of planned aggregate spending.'],
  ['In the simple fixed-price model, how does a lump-sum tax cut initially affect consumption when MPC is positive?', 'Consumption rises as disposable income increases', 'Consumption falls because disposable income falls', 'Consumption necessarily falls to zero', 'Consumption changes only if planned investment changes', 'Households spend a fraction of the increase in disposable income.']
];
for (const [question, answer, a, b, c, explanation] of concepts) {
  add(question, answer, [a, b, c], explanation);
}
function budgetAmount(question, result, explanation) {
  const money = value => value + ' crore rupees';
  add(question, money(result), [result - 30, result + 30, result + 60].map(money),
    explanation + ' The result is ' + money(result) + '.', 'medium');
}
for (const [expenditure, receipts] of [[510, 380], [760, 590], [925, 705], [1180, 850]]) {
  budgetAmount('Revenue expenditure is ₹' + expenditure + ' crore and revenue receipts are ₹' + receipts + ' crore. What is the revenue deficit?',
    expenditure - receipts, 'Subtract revenue receipts from revenue expenditure.');
}
for (const [outlay, revenue, capital] of [[970, 710, 45], [1150, 870, 80], [1480, 1060, 125], [1900, 1450, 100]]) {
  budgetAmount('Total expenditure is ₹' + outlay + ' crore, revenue receipts are ₹' + revenue + ' crore and non-debt capital receipts are ₹' + capital + ' crore. What is the fiscal deficit?',
    outlay - revenue - capital, 'From total expenditure subtract both revenue receipts and non-debt capital receipts.');
}
for (const [fiscal, interest] of [[270, 95], [360, 175], [525, 215], [685, 325]]) {
  budgetAmount('Fiscal deficit is ₹' + fiscal + ' crore and interest payments are ₹' + interest + ' crore. What is the primary deficit?',
    fiscal - interest, 'Subtract interest payments from fiscal deficit.');
}
const chapter = {
  n: 10, bookChapter: 5, book, slug, title, source,
  summary: 'Read a government budget by classifying receipts and spending, then compare revenue, fiscal and primary deficits.',
  facts: ['Revenue receipts do not create liabilities or reduce assets.', 'Borrowing and recovery of loans are capital receipts for different reasons.', 'Revenue deficit compares revenue expenditure with revenue receipts.', 'Fiscal deficit measures expenditure left after receipts other than borrowing.', 'Primary deficit excludes interest payments from fiscal deficit.']
};
if (questions.length !== 30 || !questions.every(exampleReady) || new Set(questions.map(q => q.id)).size !== 30) {
  throw new Error('Expected 30 unique practice-eligible questions');
}
const manifestFile = path.join(root, 'scripts/data/ncert-chapters/economics-class12.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
manifest.chapters = [...manifest.chapters.filter(entry => entry.slug !== slug), chapter].sort((a, b) => a.n - b.n);
const bank = {
  title: 'Class 12 Economics: ' + title, exam: 'NCERT', subject: 'economics', topic: title,
  cls: 12, book, chapter: 5, source: 'MindGains original practice questions based on ' + source, questions
};
const bankFile = path.join(root, 'assets/quiz-data/ncertv2/economics/class12', slug + '.json');
fs.writeFileSync(bankFile, JSON.stringify(bank, null, 2) + '\n');
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
