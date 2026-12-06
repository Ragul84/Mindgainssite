const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');

const root = path.resolve(__dirname, '../..');
const cls = 11;
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/english-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/english/class11');
const definitions = [
  ['the-summer-of-the-beautiful-white-horse','The Summer of the Beautiful White Horse',
    'Read William Saroyan’s remembered childhood adventure for its contrast between temptation, honesty and trust.',
    ['Aram recalls riding the horse with his cousin Mourad.', 'John Byro’s trust in the family complicates their encounter.', 'The return of the horse brings the adventure and its moral conflict together.']],
  ['the-address','The Address',
    'Follow Marga Minco’s account of a return visit and compare the meanings household objects carry before and after the war.',
    ['The narrator looks for belongings associated with her mother.', 'Familiar possessions feel different in another household.', 'The ending distinguishes keeping an object from recovering a lost way of life.']],
  ['mothers-day','Mother’s Day',
    'Track how the play’s personality exchange reveals the Pearson family’s assumptions about domestic work.',
    ['A change in character creates dramatic irony.', 'The family’s reactions expose patterns of expectation.', 'The ending suggests a more reciprocal arrangement for work and leisure.']],
  ['birth','Birth',
    'Explore the tension, viewpoint and professional growth in A. J. Cronin’s account of a difficult delivery.',
    ['The narrative often follows Andrew Manson’s viewpoint.', 'The household’s long wait raises the stakes.', 'Andrew’s response to the crisis shows persistence and responsibility.']],
  ['the-tale-of-melon-city','The Tale of Melon City',
    'Read Vikram Seth’s verse satire for its reversals, arbitrary procedures and questions about authority.',
    ['An incident with a low arch starts a shifting search for blame.', 'The King’s own decree leads to an ironic result.', 'An old custom produces an absurd successor.']]
];
const ids = new Set();
const book = 'Snapshots';
const entries = definitions.map(([slug, title, summary, facts], index) => {
  const bookChapter = index + 1;
  const n = 17 + bookChapter;
  const source = 'https://ncert.nic.in/textbook/pdf/kesp1' + String(bookChapter).padStart(2, '0') + '.pdf';
  const input = path.join(__dirname, 'ncert-class11-snapshots-' + bookChapter + '.txt');
  const rows = fs.readFileSync(input, 'utf8').trim().split(/\r?\n/);
  assert.equal(rows.length, 30, title);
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
  subject: 'english', name: 'English', cls, hub: '/ncert/english/class11/', up: '/ncert/english/', icon: 'book', alsoHubs: [], chapters: []
};
const slugs = new Set(entries.map(({ chapter }) => chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...entries.map(e => e.chapter)].sort((a, b) => a.n - b.n);
assert.equal(new Set(manifest.chapters.map(c => c.n)).size, manifest.chapters.length);
fs.mkdirSync(bankDir, { recursive: true });
for (const { chapter, bank } of entries) {
  fs.writeFileSync(path.join(bankDir, chapter.slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built ' + ids.size + ' eligible Class 11 Snapshots questions.');
