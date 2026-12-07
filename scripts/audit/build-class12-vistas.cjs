const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');

const root = path.resolve(__dirname, '../..');
const cls = 12;
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/english-class12.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/english/class12');
const definitions = [
  ['the-third-level','The Third Level',
    'Follow Charley?s account of an unexpected station level and examine how the evidence sustains uncertainty.',
    ['The station?s official layout conflicts with Charley?s experience.', 'Objects from different periods are clues.', 'The ending leaves more than one possible reading.']],
  ['the-tiger-king','The Tiger King',
    'Trace the prophecy and its ironic fulfilment in Kalki?s satire of authority.',
    ['A ruler?s private fear shapes public choices.', 'Readers and the King know different things about the last hunt.', 'The ending overturns the King?s confidence.']],
  ['journey-to-the-end-of-the-earth','Journey to the End of the Earth',
    'Connect the Antarctic travel account with geological time, environmental evidence and ecological interdependence.',
    ['The voyage connects observation with environmental learning.', 'Antarctica offers clues to Earth?s past.', 'Phytoplankton help support the Southern Ocean food web.']],
  ['the-enemy','The Enemy',
    'Follow the difficult decisions a doctor and his household face when an injured prisoner washes ashore.',
    ['A professional duty comes into conflict with wartime expectations.', 'Hana and the servants respond in different ways.', 'The ending invites reflection on labels and individual responsibility.']],
  ['on-the-face-of-it','On the Face of It',
    'Examine how a conversation in a garden changes Derry?s understanding of appearance and connection.',
    ['The garden is a place of encounter and observation.', 'Mr Lamb challenges assumptions about outward appearance.', 'The ending combines a changed outlook with loss.']],
  ['memories-of-childhood','Memories of Childhood',
    'Compare how Zitkala-Sa and Bama recognise and respond to injustice in two autobiographical episodes.',
    ['Both accounts present discrimination through a child?s experience.', 'The social and institutional contexts differ.', 'Resistance and education offer different responses.']]
];
const ids = new Set();
const book = 'Vistas';
const entries = definitions.map(([slug, title, summary, facts], index) => {
  const bookChapter = index + 1;
  const n = 13 + bookChapter;
  const source = 'https://ncert.nic.in/textbook/pdf/levt1' + String(bookChapter).padStart(2, '0') + '.pdf';
  const input = path.join(__dirname, 'ncert-class12-vistas-' + bookChapter + '.txt');
  const rows = fs.readFileSync(input, 'utf8').trim().split(/\r?\n/);
  assert.equal(rows.length, 25, title);
  const questions = rows.map((line) => {
    const fields = line.split('|');
    assert(fields.length === 6 && fields.every(Boolean), line);
    const [question, answer, a, b, c, explanation] = fields;
    const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
    const id = 'ncq_' + hash;
    const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
    const options = [a, b, c];
    options.splice(answer_index, 0, answer);
    const row = { id, question, options, answer_index, explanation, difficulty: 'medium' };
    assert(exampleReady(row) && !ids.has(id), question);
    ids.add(id);
    return row;
  });
  return {
    chapter: { n, bookChapter, book, slug, title, source, summary, facts },
    bank: { title, book, chapter: bookChapter, cls, exam: 'NCERT', subject: 'english', topic: title, source, questions }
  };
});
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {
  subject: 'english', name: 'English', cls, hub: '/ncert/english/class12/', up: '/ncert/english/', icon: 'book', alsoHubs: [], chapters: []
};
const slugs = new Set(entries.map(({ chapter }) => chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...entries.map(e => e.chapter)].sort((a, b) => a.n - b.n);
assert.equal(new Set(manifest.chapters.map(c => c.n)).size, manifest.chapters.length);
fs.mkdirSync(bankDir, { recursive: true });
for (const { chapter, bank } of entries) {
  fs.writeFileSync(path.join(bankDir, chapter.slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built ' + ids.size + ' eligible Class 12 Vistas questions.');
