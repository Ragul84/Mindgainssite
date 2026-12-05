const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '../..');
const book = 'Introductory Macroeconomics';
const source = 'https://ncert.nic.in/textbook/pdf/leec101.pdf';
const slug = 'macro-introduction';
const questions = [];
function add(question, answer, distractors, explanation) {
  const id = createHash('sha256').update(question).digest('hex').slice(0, 12);
  const options = [...distractors];
  const answer_index = parseInt(id.slice(0, 2), 16) % 4;
  options.splice(answer_index, 0, answer);
  questions.push({ id: 'ncq_' + id, question, options, answer_index, explanation, difficulty: 'easy' });
}
const concepts = [
  ['What does macroeconomics study?', 'The economy as a whole', 'The pricing decision of one shop', 'The tastes of one buyer', 'The inventory of one firm', 'Macroeconomics studies aggregates such as economy-wide output and employment.'],
  ['What distinguishes a household from a firm in the chapter’s sector model?', 'A household consumes goods and supplies factors of production', 'A household issues national currency', 'A household sets the tax rate', 'A household always produces for export', 'Households buy goods and services and provide factors such as labour to producers.'],
  ['What do firms do with the factors of production they hire?', 'Use them to produce goods and services', 'Convert all of them into taxes', 'Transfer them abroad by definition', 'Use them solely to purchase finished goods', 'Firms organise inputs such as labour and capital to produce output.'],
  ['Who receives wages for providing labour?', 'Workers', 'Owners solely for owning land', 'Lenders solely for providing funds', 'Government solely for collecting taxes', 'Wages are payments to workers for their labour.'],
  ['Which payment is associated with the use of land?', 'Rent', 'Wages', 'Interest on a loan', 'Export earnings', 'Rent is the factor payment associated with the use of land.'],
  ['What makes foreign buyers part of the external sector?', 'They buy domestically produced goods from abroad', 'They collect domestic income tax', 'They are all domestic households', 'They supply only domestic labour', 'The external sector captures transactions between residents and the rest of the world.'],
  ['An Indian producer sells goods to a buyer abroad. How is this transaction classified from India’s perspective?', 'An export', 'An import', 'A domestic tax', 'A domestic wage payment', 'The goods are sold by a resident producer to a buyer in another country.'],
  ['A domestic household buys a product made and sold by a foreign producer. What does the purchase represent?', 'An import', 'An export', 'Domestic public expenditure', 'A domestic factor payment', 'The household buys output produced abroad, so the purchase is an import.'],
  ['Which economic event motivated Keynes’s analysis of widespread unemployment?', 'The Great Depression', 'The Green Revolution', 'The formation of the World Trade Organization', 'The introduction of the euro', 'The collapse in employment and production during the Great Depression prompted Keynes to explain persistent unemployment.'],
  ['Which economist published The General Theory of Employment, Interest and Money?', 'John Maynard Keynes', 'Adam Smith', 'David Ricardo', 'Alfred Marshall', 'Keynes’s 1936 book helped establish modern macroeconomics.'],
  ['Which feature characterises capitalist production in the chapter’s description?', 'Private ownership of means of production', 'A ban on hiring labour for wages', 'All goods produced solely for own use', 'Public ownership of every enterprise', 'Private owners organise production, often employing wage labour and selling output in markets.'],
  ['Which institution can collect taxes and use the revenue to provide public services?', 'The government', 'A household acting as a consumer', 'A foreign tourist', 'A private firm acting as an employer', 'Tax collection and provision of public services are functions of government in the sector model.']
];
for (const [question, answer, a, b, c, explanation] of concepts) {
  add(question, answer, [a, b, c], explanation);
}

// Each scenario contrasts a different economy-wide measure with individual decisions.
const comparisons = [
  ['study employment', 'the share of workers employed nationwide', 'a bakery’s decision to hire a cashier'],
  ['study output', 'a change in national production', 'the number of notebooks sold by one shop'],
  ['study prices', 'the change in the general price level', 'one grocer’s price for rice'],
  ['study household spending', 'total spending by domestic households', 'one household’s monthly food bill'],
  ['study investment', 'total spending on new capital goods nationwide', 'one firm’s choice of a machine supplier'],
  ['study trade', 'the total value of exports', 'one exporter’s choice of packaging'],
  ['study savings', 'household saving across the economy', 'one worker’s savings account balance'],
  ['study income', 'income generated across the economy', 'one engineer’s annual salary'],
  ['study government demand', 'total government purchases in the economy', 'one shop’s choice of shelving']
];
for (const [goal, aggregate, individual] of comparisons) {
  add('An economist wants to ' + goal + ' at the macroeconomic level. Which observation fits?',
    aggregate, [individual, 'a customer’s preference between two brands', 'the opening hours of one store'],
    'The measure combines outcomes across the economy. The other examples track decisions or outcomes of individual units.');
}
const transactions = [
  ['A carpenter accepts paid employment at a furniture factory.', 'Households supply labour to firms.', 'The carpenter provides a factor service to the firm in exchange for wages.'],
  ['A family uses its income to buy a finished table for home use.', 'Households buy output from firms.', 'The family purchases the firm’s finished output for consumption.'],
  ['A ministry pays a domestic builder to construct a public school.', 'Government buys output from firms.', 'The public authority purchases construction services from a producer.'],
  ['A French clothing retailer orders shirts made by an Indian factory.', 'A domestic firm sells output to the external sector.', 'The buyer is abroad and purchases goods produced domestically.'],
  ['A domestic wholesaler orders finished bicycles from a factory overseas.', 'A domestic firm buys output from the external sector.', 'The wholesaler purchases output from a producer abroad.'],
  ['A farmer pays a landowning family for use of a field.', 'A producer pays a household for use of a factor of production.', 'The household supplies land and receives rent from the producer.'],
  ['A household pays income tax from its earnings.', 'A household makes a tax payment to government.', 'The payment goes from the household to the public authority.'],
  ['A business pays its assembly line staff at the end of the month.', 'A firm pays wages to households.', 'The employees receive factor income for supplying labour.'],
  ['A café uses employees, ovens and ingredients to prepare meals for sale.', 'A firm combines inputs to produce output.', 'The café organises labour, capital and materials to make a product for customers.']
];
for (const [scenario, answer, explanation] of transactions) {
  add(scenario + ' Which description fits?', answer,
    ['A central bank issues currency.', 'A household receives an inheritance.', 'A foreign authority changes its tax rules.'],
    explanation);
}
const manifestFile = path.join(root, 'scripts/data/ncert-chapters/economics-class12.json');
const manifest = JSON.parse(fs.readFileSync(manifestFile, 'utf8'));
const chapter = {
  n: 6, bookChapter: 1, book, slug, title: 'Introduction', source,
  summary: 'Distinguish aggregate outcomes from individual decisions and identify the sectors that interact in an economy.',
  facts: ['Macroeconomics studies aggregate output, employment and prices.', 'Households consume output and provide factors of production.', 'Firms use factors of production to produce goods and services.', 'Government and the external sector also shape economy-wide outcomes.']
};
manifest.chapters = [...manifest.chapters.filter(entry => entry.slug !== slug), chapter].sort((a, b) => a.n - b.n);
const bank = {
  title: 'Class 12 Economics: Introduction to Macroeconomics', exam: 'NCERT', subject: 'economics',
  topic: chapter.title, cls: 12, book, chapter: 1,
  source: 'MindGains original practice questions based on ' + source,
  questions
};
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
if (questions.length !== 30 || !questions.every(exampleReady) || new Set(questions.map(q => q.id)).size !== 30) {
  throw new Error('Expected 30 unique questions eligible for chapter practice');
}
fs.writeFileSync(path.join(root, 'assets/quiz-data/ncertv2/economics/class12', slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + '\n');
