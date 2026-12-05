const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const slug = 'open-economy-macroeconomics';
const source = 'https://ncert.nic.in/textbook/pdf/leec106.pdf';
const book = 'Introductory Macroeconomics';
const title = 'Open Economy Macroeconomics';
const questions = [];
function add(question, answer, wrong, explanation, difficulty = 'easy') {
  const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
  const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
  const options = [...wrong];
  options.splice(answer_index, 0, answer);
  questions.push({ id: 'ncq_' + hash, question, options, answer_index, explanation, difficulty });
}
const concepts = [
  ['Which activity makes an economy open?', 'Trading goods or assets with the rest of the world', 'Buying only from domestic households', 'Producing only for home consumption', 'Using a domestic currency', 'An open economy has economic transactions with the rest of the world.'],
  ['Which transaction is a current account credit for India?', 'An Indian firm exports software services', 'An Indian firm imports equipment', 'An Indian tourist spends abroad', 'An Indian resident buys foreign shares', 'An export of a service earns income from abroad and is recorded in the current account.'],
  ['Which transaction appears as an import of services for India?', 'An Indian resident pays for hotel accommodation abroad', 'A foreign visitor pays for a hotel in India', 'An Indian firm ships goods abroad', 'An Indian household buys a domestic bond', 'The Indian resident purchases a service from a non-resident supplier.'],
  ['What does the merchandise trade balance compare?', 'Goods exports and goods imports', 'Service exports and government spending', 'Capital inflows and domestic saving', 'Foreign investment and household income', 'The merchandise trade balance covers goods only.'],
  ['How is a gift received from a relative abroad classified in the current account?', 'A transfer receipt', 'A domestic tax receipt', 'A merchandise export', 'A purchase of foreign assets', 'Money received without a good, service or asset supplied in return is a transfer.'],
  ['A foreign investor buys shares in a domestic company. Where does the chapter classify the transaction?', 'The capital account', 'Goods exports', 'Service imports', 'Current transfers', 'NCERT uses the capital account for transactions that change cross-border asset holdings.'],
  ['What does a current account deficit indicate?', 'Current account payments exceed receipts', 'Goods exports always exceed goods imports', 'There can be no foreign investment', 'Foreign reserves always increase', 'A deficit means current transactions taken together give a negative balance.'],
  ['Who determines the exchange rate under a freely floating system?', 'Buyers and sellers in the foreign exchange market', 'Retailers in the goods market alone', 'The government through a fixed official parity', 'The central bank by fixing it every day', 'Demand for and supply of foreign currency determine the rate in a pure float.'],
  ['The rupee price of one dollar rises under a floating rate. What happens to the rupee against the dollar?', 'It depreciates', 'It appreciates', 'It is officially revalued', 'Its value against the dollar remains fixed', 'More rupees are needed to buy one dollar after the change.'],
  ['What is a devaluation under a fixed exchange-rate system?', 'An official reduction in the domestic currency?s value', 'A market rise in the domestic currency?s value', 'An increase in the quantity exported', 'An official increase in the domestic currency?s value', 'Devaluation is an official change in the fixed rate that lowers the domestic currency?s value.'],
  ['What does a managed float allow?', 'Market determination of the rate with occasional central bank intervention', 'A rate that is legally fixed forever', 'No foreign exchange transactions', 'Only purchases of domestic currency', 'The rate can move with market conditions, while authorities may intervene.'],
  ['Which transaction creates demand for foreign currency in India?', 'An Indian importer pays a foreign supplier in dollars', 'An exporter sells dollar receipts for rupees', 'A foreign visitor sells dollars for rupees', 'A foreign investor converts dollars to buy domestic assets', 'The importer needs dollars to pay the foreign supplier.'],
  ['What can a central bank do to support its currency using reserves?', 'Sell foreign currency and buy domestic currency', 'Buy foreign currency using newly sold domestic currency', 'Require all imports to be recorded as exports', 'Increase the foreign price of every domestic product', 'Selling reserves and buying domestic currency increases its demand in the foreign exchange market.'],
  ['If a domestic currency depreciates, what happens to the domestic price of an imported good if its foreign price stays fixed?', 'It rises', 'It falls', 'It stays fixed under every exchange rate', 'It becomes equal to the tariff rate', 'Each unit of foreign currency costs more in domestic currency.'],
  ['Why does a merchandise trade deficit alone fail to establish a current account deficit?', 'Services, income and transfers can offset the goods deficit', 'Merchandise is excluded from the current account', 'All goods imports are recorded as financial assets', 'The current account contains only reserve transactions', 'The current account includes other transactions in addition to trade in goods.']
];
for (const [question, answer, a, b, c, explanation] of concepts) add(question, answer, [a, b, c], explanation);
function numeric(question, result, unit, explanation) {
  const label = value => value + ' ' + unit;
  add(question, label(result), [result - 15, result + 15, result + 30].map(label),
    explanation + ' The result is ' + label(result) + '.', 'medium');
}
for (const [exports, imports] of [[150, 110], [280, 340], [560, 420], [650, 740], [910, 770]]) {
  numeric('Goods exports are ?' + exports + ' crore and goods imports are ?' + imports + ' crore. What is the signed merchandise trade balance?',
    exports - imports, 'crore rupees', 'Subtract goods imports from goods exports. A negative result is a deficit.');
}
for (const [goods, services, transfers] of [[-70, 60, 30], [-120, 45, 35], [130, -25, 10], [-100, 150, 45], [80, -105, 10]]) {
  numeric('Net goods exports are ' + goods + ', net service exports are ' + services + ' and net current transfers are ' + transfers + ', all in crore rupees. If net primary income is zero, what is the signed current account balance?',
    goods + services + transfers, 'crore rupees', 'Add the net balances for goods, services and current transfers.');
}
for (const [rate, dollars] of [[80, 45], [83, 60], [75, 32], [82, 50], [85, 24]]) {
  numeric('A resident buys US$' + dollars + ' at ?' + rate + ' per dollar. Ignoring fees, how many rupees does the purchase cost?',
    rate * dollars, 'rupees', 'Multiply the dollar amount by the rupee price of one dollar.');
}
const chapter = {
  n: 11, bookChapter: 6, book, slug, title, source,
  summary: 'Classify transactions in the balance of payments and explain exchange-rate changes under different regimes.',
  facts: ['The current account covers goods, services, income and current transfers.', 'A trade balance is goods exports minus goods imports.', 'A floating exchange rate responds to demand and supply of foreign currency.', 'Devaluation is an official reduction in a fixed currency value.']
};
if (questions.length !== 30 || !questions.every(exampleReady) || new Set(questions.map(q => q.id)).size !== 30) {
  throw new Error('Expected 30 unique practice-eligible questions');
}
const manifestFile = path.join(root, 'scripts/data/ncert-chapters/economics-class12.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
manifest.chapters = [...manifest.chapters.filter(entry => entry.slug !== slug), chapter].sort((a, b) => a.n - b.n);
const bank = {
  title: 'Class 12 Economics: ' + title, exam: 'NCERT', subject: 'economics', topic: title,
  cls: 12, book, chapter: 6, source: 'MindGains original practice questions based on ' + source, questions
};
const bankFile = path.join(root, 'assets/quiz-data/ncertv2/economics/class12', slug + '.json');
fs.writeFileSync(bankFile, JSON.stringify(bank, null, 2) + '\n');
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
