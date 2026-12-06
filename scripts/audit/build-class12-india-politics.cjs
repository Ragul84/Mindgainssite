const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');

const root = path.resolve(__dirname, '../..');
const cls = 12;
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/polity-class12.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/polity/class12');
const definitions = [
  ['challenges-of-nation-building','Challenges of Nation Building',
    'Trace the challenges of Partition, integration and reorganisation after independence.',
    ['Independent India faced challenges of unity, democracy and development.', 'Partition displaced many people and raised issues of equal citizenship.', 'Integration and linguistic reorganisation addressed different institutional questions.']],
  ['era-of-one-party-dominance','Era of One-Party Dominance',
    'Distinguish Congress dominance in competitive elections from the absence of political competition.',
    ['The first general election used universal adult franchise.', 'Congress drew on a broad social and organisational base.', 'Opposition parties contributed debate and sometimes won state office.']],
  ['politics-of-planned-development','Politics of Planned Development',
    'Compare early planning priorities and assess the trade-offs in a mixed economy.',
    ['Early plans allocated scarce resources across competing needs.', 'The First and Second Plans emphasised different priorities.', 'Debates concerned distribution as well as productive capacity.']],
  ['indias-external-relations','India’s External Relations',
    'Connect non-alignment, relations with neighbours and evolving security policy to their historical context.',
    ['Non-alignment allowed active diplomacy and independent judgement.', 'Conflict and negotiation both shaped relations with neighbours.', 'Dated events distinguish different phases of policymaking.']],
  ['challenges-to-and-restoration-of-the-congress-system','Challenges to and Restoration of the Congress System',
    'Follow the changes in political competition between the 1967 elections and the 1971 result.',
    ['Opposition coalitions gained power in some states.', 'The 1969 presidential election sharpened conflict within Congress.', 'Congress electoral strength returned in a different organisational form.']],
  ['crisis-of-democratic-order','The Crisis of Democratic Order',
    'Examine the political setting, constitutional consequences and electoral aftermath of the 1975 Emergency.',
    ['The Emergency restricted civil liberties and political opposition.', 'The 1977 election produced a change of government.', 'Later amendments added safeguards for extraordinary powers.']],
  ['regional-aspirations','Regional Aspirations',
    'Compare cases of regional mobilisation and examine responses through negotiation and constitutional institutions.',
    ['Regional movements do not all make the same demands.', 'Autonomy and separation are distinct goals.', 'Settlements depend on implementation and participation.']],
  ['recent-developments-in-indian-politics','Recent Developments in Indian Politics',
    'Trace the chapter’s dated developments in coalitions, social representation and economic policy.',
    ['The 1989 election was a turning point for Union coalition politics.', 'Mandal debates affected representation and public policy.', 'Changes in majorities do not erase the role of regional parties.']]
];
const ids = new Set();
const book = 'Politics in India Since Independence';
const entries = definitions.map(([slug, title, summary, facts], index) => {
  const bookChapter = index + 1;
  const n = 7 + bookChapter;
  const source = 'https://ncert.nic.in/textbook/pdf/leps2' + String(bookChapter).padStart(2, '0') + '.pdf';
  const input = path.join(__dirname, 'ncert-class12-india-politics-' + bookChapter + '.txt');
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
    bank: { title, book, chapter: bookChapter, cls, exam: 'NCERT', subject: 'polity', topic: title, source, questions }
  };
});
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : {
  subject: 'polity', name: 'Political Science', cls, hub: '/ncert/polity/class12/', up: '/ncert/polity/', icon: 'landmark', alsoHubs: [], chapters: []
};
const slugs = new Set(entries.map(({ chapter }) => chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...entries.map(e => e.chapter)].sort((a, b) => a.n - b.n);
assert.equal(new Set(manifest.chapters.map(c => c.n)).size, manifest.chapters.length);
fs.mkdirSync(bankDir, { recursive: true });
for (const { chapter, bank } of entries) {
  fs.writeFileSync(path.join(bankDir, chapter.slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built ' + ids.size + ' eligible Class 12 Politics in India Since Independence questions.');
