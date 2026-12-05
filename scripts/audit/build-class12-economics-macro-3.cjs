const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const source = 'https://ncert.nic.in/textbook/pdf/leec103.pdf';
const book = 'Introductory Macroeconomics';
const slug = 'money-and-banking';
const questions = [];
function add(question, answer, wrong, explanation, difficulty = 'easy') {
  const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
  const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
  const options = [...wrong];
  options.splice(answer_index, 0, answer);
  questions.push({ id: 'ncq_' + hash, question, options, answer_index, explanation, difficulty });
}
const concepts = [
  ['A tailor wants vegetables, but the farmer does not want clothes. Which barter problem does this show?', 'Lack of double coincidence of wants', 'An increase in bank reserves', 'An excess of legal tender', 'A fall in the reserve ratio', 'Barter requires each trader to want what the other offers.'],
  ['A shopper pays for vegetables with cash. Which function of money is illustrated?', 'Medium of exchange', 'Store of value', 'Unit of account', 'Measure of depreciation', 'The cash is used directly to complete the purchase.'],
  ['A menu states the prices of all meals in rupees. Which function does this illustrate?', 'Unit of account', 'Creation of credit', 'Store of value', 'Medium of exchange', 'The rupee gives the menu a common unit in which to express and compare prices.'],
  ['A learner sets aside cash today to buy a book next week. Which function is illustrated?', 'Store of value', 'Unit of account', 'Creation of credit', 'Barter settlement', 'Money carries purchasing power forward, although its real value can change.'],
  ['If prices rise while your cash balance stays fixed, what happens to its purchasing power?', 'It falls', 'It rises at the same rate as prices', 'It remains unchanged', 'It necessarily doubles', 'The same nominal balance buys fewer goods when their prices rise.'],
  ['What makes a bank deposit a demand deposit?', 'The holder can withdraw it on demand', 'It can be withdrawn only at a chosen maturity date', 'It is a bank loan to a business', 'It can be held only by government', 'The customer has access to the deposit without waiting for a fixed term to expire.'],
  ['Why can demand deposits be used as money?', 'Their balances can be transferred to settle purchases', 'They consist entirely of printed notes', 'They cannot be withdrawn', 'They require the seller to accept a different good', 'Payment instructions can transfer balances between accounts.'],
  ['What does legal tender describe?', 'Money recognised by law for settling payment obligations', 'Every object accepted by one seller', 'Any asset that earns interest', 'Any promise to pay at a future date', 'Legal tender has a legal status distinct from the willingness of individuals to accept other payment instruments.'],
  ['Which item is a liability for a commercial bank?', 'A customer deposit', 'A loan the bank has made', 'Cash the bank holds', 'A security owned by the bank', 'The bank owes the deposited amount to its customer.'],
  ['Which item is an asset for a commercial bank?', 'A loan the bank has made to a borrower', 'A current account balance owed to a depositor', 'A term deposit owed to a customer', 'Money the bank has borrowed', 'The borrower owes principal and any agreed interest to the bank.'],
  ['What is the main purpose of bank reserves in the deposit model?', 'To meet withdrawals and reserve obligations', 'To count every bank loan as currency', 'To finance only exports', 'To guarantee that no customer ever withdraws funds', 'Banks retain reserves while using part of their funding to support lending.'],
  ['In the simple deposit creation model, why can a loan lead to a new deposit at another bank?', 'The borrower spends the proceeds and the recipient deposits them', 'The original bank prints notes for the recipient', 'The recipient cancels the loan contract', 'The central bank automatically replaces the borrower', 'Loan spending can move funds to another account, creating another deposit in the banking system.'],
  ['In the simple model, what happens to potential deposit expansion when the required reserve ratio rises?', 'It falls', 'It increases', 'It stays constant for every initial reserve amount', 'It becomes independent of reserves', 'A higher ratio leaves less room for successive rounds of lending.'],
  ['What does the simple deposit multiplier assume about cash leakage?', 'Funds are redeposited within the banking system', 'All borrowers keep the proceeds as cash', 'Banks keep every deposit entirely in reserves', 'Depositors hold no balances at banks', 'Successive rounds depend on loan proceeds returning to banks as deposits.'],
  ['Which institution conducts monetary policy in India?', 'Reserve Bank of India', 'A single commercial bank', 'The stock exchange', 'A household savings association', 'The RBI is India’s central bank and conducts monetary policy.'],
  ['What does the central bank do as lender of last resort?', 'It can provide liquidity to banks facing a funding shortage', 'It replaces all commercial bank deposits with taxes', 'It sets the price of every privately sold good', 'It guarantees profits on every bank loan', 'Emergency lending can supply liquidity when banks cannot readily obtain it elsewhere.'],
  ['What is an open market purchase by the central bank?', 'Buying securities in the market', 'Raising income tax rates', 'Selling goods from a retail shop', 'Making a household open a deposit account', 'The central bank buys securities and pays for them, adding liquidity in the usual textbook example.'],
  ['What is the usual immediate effect of a central bank sale of securities on banking system liquidity?', 'It absorbs liquidity', 'It creates new household income by definition', 'It directly increases government purchases', 'It has the same effect as a securities purchase', 'Payment for the securities withdraws funds from the banking system in the standard example.'],
  ['Which is typically more liquid for immediate payment?', 'Cash held by the public', 'A building', 'Machinery installed in a factory', 'A long-term loan receivable', 'Cash can be used immediately without first selling an asset or waiting for repayment.'],
  ['If a person withdraws cash from a demand deposit, what happens to that person’s two balances?', 'Cash rises and the deposit falls', 'Both balances rise by the same amount', 'The deposit rises and cash falls', 'Neither balance changes', 'A withdrawal changes the form of the funds from a bank deposit to currency.'],
  ['Which quantity belongs in currency held by the public?', 'Notes in a household wallet', 'Notes held as reserves by a commercial bank', 'A firm’s demand deposit balance', 'An outstanding bank loan', 'Currency held by the public excludes cash retained by banks as reserves.'],
  ['Why is the simple deposit multiplier a model rather than a forecast?', 'Cash withdrawals and banks holding extra reserves can change the outcome', 'It requires prices to equal wages numerically', 'It assumes the economy contains only one product', 'It measures the growth rate of GDP', 'Real lending and deposits depend on behaviour that the simple model holds fixed.']
];
for (const [question, answer, a, b, c, explanation] of concepts) add(question, answer, [a, b, c], explanation);
for (const [deposit, percent] of [[500, 20], [800, 25], [1200, 10], [1500, 40]]) {
  const reserves = deposit * percent / 100;
  const rupees = value => value + ' rupees';
  add('A bank receives a fresh deposit of ₹' + deposit + ' and holds ' + percent + '% as reserves. How much of the deposit does it set aside?',
    rupees(reserves), [deposit - reserves, deposit, reserves + 50].map(rupees),
    'Multiply the deposit by the reserve ratio. ₹' + deposit + ' × ' + percent + '% = ₹' + reserves + '.', 'medium');
}
for (const [percent, reserves] of [[10, 300], [20, 400], [25, 500], [50, 600]]) {
  const deposits = reserves * 100 / percent;
  const rupees = value => value + ' rupees';
  add('Assume all loan proceeds are redeposited and banks hold only required reserves. With a reserve ratio of ' + percent + '% and ₹' + reserves + ' of new reserves, what total increase in deposits can the model support?',
    rupees(deposits), [deposits - reserves, deposits + reserves, deposits * 2].map(rupees),
    'Divide the new reserves by the reserve ratio expressed as a decimal. This gives a total deposit increase of ₹' + deposits + '.', 'medium');
}
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/economics-class12.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const chapter = {
  n: 8, bookChapter: 3, book, slug, source, title: 'Money and Banking',
  summary: 'Explain why money helps exchange, distinguish currency and deposits, and follow how commercial banks and the central bank affect liquidity.',
  facts: ['Money can serve as a medium of exchange, a unit of account and a store of value.', 'Demand deposits can be withdrawn on demand and used for payments.', 'A bank records customer deposits as liabilities and loans it makes as assets.', 'Deposit expansion depends on reserve holdings and redepositing loan proceeds.', 'Central bank purchases and sales of securities affect liquidity.']
};
if (questions.length !== 30 || !questions.every(exampleReady) || new Set(questions.map(q => q.id)).size !== questions.length) {
  throw new Error('Money and Banking must have 30 unique practice-eligible questions');
}
manifest.chapters = [...manifest.chapters.filter(entry => entry.slug !== slug), chapter].sort((a, b) => a.n - b.n);
const bank = {
  title: 'Class 12 Economics: Money and Banking', exam: 'NCERT', subject: 'economics',
  topic: chapter.title, cls: 12, book, chapter: 3, source: 'MindGains original practice questions based on ' + source, questions
};
fs.writeFileSync(path.join(root, 'assets/quiz-data/ncertv2/economics/class12', slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
