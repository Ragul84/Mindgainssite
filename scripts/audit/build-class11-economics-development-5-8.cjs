const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Indian Economic Development';
const definitions = [
  [5, 'rural-development', 'Rural Development',
    'Explore rural credit, agricultural marketing, livelihood diversification and organic farming.',
    ['Rural development covers livelihoods, infrastructure and services.','Institutional credit can reduce reliance on informal lenders.','Diversification can reduce dependence on a single agricultural activity.']],
  [6, 'employment-growth-and-informalisation', 'Employment: Growth, Informalisation and Other Issues',
    'Distinguish employment categories, use worker ratios, and identify labour market challenges.',
    ['Workers include people engaged in economic activity.','Employment status and sector formality measure different features.','Disguised unemployment can coexist with apparently busy workplaces.']],
  [7, 'environment-and-sustainable-development', 'Environment and Sustainable Development',
    'Connect resource use, pollution and environmental limits to choices about long-term development.',
    ['The environment provides resources and absorbs wastes.','Renewable resources can be depleted if extraction exceeds regeneration.','Sustainable development considers future generations.']],
  [8, 'comparative-development-india-and-its-neighbours', 'Comparative Development Experiences of India and Its Neighbours',
    'Compare the development strategies and indicators of India, China and Pakistan in their historical context.',
    ['Compare countries using consistent definitions and years.','China began major reforms in 1978, Pakistan in 1988 and India in 1991 in the textbook comparison.','Economic output and human development indicators capture different outcomes.']]
];
const sourceDir = path.join(__dirname, 'ncert-economics-development');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/economics/class11');
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/economics-class11.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const existingSlugs = new Set(definitions.map(([, slug]) => slug));
const seen = new Set();
const output = definitions.map(([n, slug, title, summary, facts]) => {
  const source = 'https://ncert.nic.in/textbook/pdf/keec10' + n + '.pdf';
  const raw = fs.readFileSync(path.join(sourceDir, n + '.txt'), 'utf8');
  const questions = raw.trim().split(/\r?\n/).map(line => {
    const fields = line.split('|').map(value => value.trim());
    if (fields.length !== 6 || fields.some(value => !value)) throw new Error('Invalid question: ' + line);
    const [question, answer, a, b, c, explanation] = fields;
    const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
    const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
    const options = [a, b, c];
    options.splice(answer_index, 0, answer);
    const q = { id: 'ncq_' + hash, question, options, answer_index, explanation, difficulty: 'medium' };
    if (!exampleReady(q) || seen.has(q.id)) throw new Error('Ineligible or duplicate: ' + question);
    seen.add(q.id);
    return q;
  });
  if (questions.length !== 30) throw new Error(title + ': expected 30 questions');
  return {
    chapter: { n, bookChapter: n, book, slug, title, summary, facts, source },
    bank: { title, book, chapter: n, exam: 'NCERT', subject: 'economics', cls: 11, topic: title, source, questions }
  };
});
manifest.chapters = [...manifest.chapters.filter(c => !existingSlugs.has(c.slug)), ...output.map(c => c.chapter)]
  .sort((a, b) => a.n - b.n);
const write = (file, value) => fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
for (const { chapter, bank } of output) write(path.join(bankDir, chapter.slug + '.json'), bank);
write(manifestPath, manifest);
console.log('Built four Class 11 Economics chapter banks, 120 eligible questions');
