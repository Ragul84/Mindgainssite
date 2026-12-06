const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');

const root = path.resolve(__dirname, '../..');
const cls = 11;
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/polity-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/polity/class11');
const definitions = [
  ['political-theory-an-introduction', 'Political Theory: An Introduction',
    'Use political ideas to explain and evaluate decisions that affect public life.',
    ['Political theory clarifies concepts such as freedom and equality.', 'Politics includes negotiations over shared choices.', 'Reasoned argument connects principles to everyday policy questions.']],
  ['freedom', 'Freedom',
    'Compare different dimensions of liberty and reason about restrictions using the harm principle.',
    ['Negative liberty concerns freedom from interference.', 'Positive liberty concerns the ability to act on meaningful choices.', 'A restriction requires a defensible purpose and proportionate scope.']],
  ['equality', 'Equality',
    'Distinguish political, social and economic equality and recognise barriers to fair participation.',
    ['Equal citizenship includes equal rights and legal standing.', 'Formal equality can coexist with unequal access to opportunities.', 'Targeted support can address relevant disadvantages.']],
  ['social-justice', 'Social Justice',
    'Use equal treatment, proportionality and special needs to examine fair arrangements.',
    ['Fair treatment takes account of similarities and relevant differences.', 'The veil of ignorance removes information about one’s own future position.', 'Access to basic needs can shape the fairness of competition.']],
  ['rights', 'Rights',
    'Compare political, economic and cultural rights and explain what makes a right usable.',
    ['Rights are justified claims with responsibilities for others or institutions.', 'Legal recognition can give a right enforceable standing.', 'Rights can limit authority and sometimes require positive provision.']],
  ['citizenship', 'Citizenship',
    'Examine equal political membership and the challenges of exercising it in practice.',
    ['Citizenship involves membership, rights and participation.', 'Formal membership can coexist with practical barriers.', 'Global responsibilities can coexist with national citizenship.']],
  ['nationalism', 'Nationalism',
    'Compare accounts of national identity and consider ways to protect pluralism.',
    ['Shared beliefs, histories, territory and ideals can shape national identity.', 'A nation and a state are distinct concepts.', 'Self-determination and pluralism raise questions about the rights of different groups.']],
  ['secularism', 'Secularism',
    'Distinguish forms of religious domination and compare institutional approaches to secularism.',
    ['Secularism addresses domination within and between religious communities.', 'Freedom of conscience protects diverse beliefs.', 'Principled distance evaluates intervention and restraint in context.']]
];
const ids = new Set();
const book = 'Political Theory';
const entries = definitions.map(([slug, title, summary, facts], index) => {
  const n = index + 1;
  const source = 'https://ncert.nic.in/textbook/pdf/keps1' + String(n).padStart(2, '0') + '.pdf';
  const input = path.join(__dirname, 'ncert-class11-political-theory-' + n + '.txt');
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
    chapter: { n, bookChapter: n, book, slug, title, source, summary, facts },
    bank: { title, book, chapter: n, cls, exam: 'NCERT', subject: 'polity', topic: title, source, questions }
  };
});
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {
  subject: 'polity', name: 'Political Science', cls, hub: '/ncert/polity/class11/', up: '/ncert/polity/', icon: 'landmark', alsoHubs: [], chapters: []
};
const slugs = new Set(entries.map(({ chapter }) => chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...entries.map(e => e.chapter)].sort((a, b) => a.n - b.n);
assert.equal(new Set(manifest.chapters.map(c => c.n)).size, manifest.chapters.length);
fs.mkdirSync(bankDir, { recursive: true });
for (const { chapter, bank } of entries) {
  fs.writeFileSync(path.join(bankDir, chapter.slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built ' + ids.size + ' eligible Class 11 Political Theory questions.');
