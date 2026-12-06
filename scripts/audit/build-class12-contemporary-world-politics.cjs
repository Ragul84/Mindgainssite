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
  ['the-end-of-bipolarity','The End of Bipolarity',
    'Trace the decline of the Soviet system and distinguish dissolution from the reforms that followed it.',
    ['Cold War bipolarity centred on two main blocs.', 'The Berlin Wall fell before the Soviet Union dissolved.', 'Post-Soviet transitions reshaped politics and economic ownership.']],
  ['contemporary-centres-of-power','Contemporary Centres of Power',
    'Compare the institutions and sources of influence of key economies and regional groupings.',
    ['Regional groups differ in the depth of their integration.', 'Economic influence can arise from markets and technology.', 'The scope and period matter when comparing centres of power.']],
  ['contemporary-south-asia','Contemporary South Asia',
    'Connect distinct national histories with opportunities and barriers to regional cooperation.',
    ['South Asian states have followed different political paths.', 'SAARC enables cooperation on shared concerns.', 'Conflict and cooperation can coexist.']],
  ['international-organisations','International Organisations',
    'Distinguish multilateral mandates and analyse debates about United Nations representation.',
    ['United Nations organs have distinct functions.', 'Security Council reform involves representation and effectiveness.', 'Multilateral organisations support cooperation among states.']],
  ['security-in-the-contemporary-world','Security in the Contemporary World',
    'Compare state-centred and human-centred security, and examine why some risks require cooperation.',
    ['Traditional security focuses strongly on military threats to states.', 'Human security considers threats to people and their livelihoods.', 'Cooperative responses can address cross-border risks.']],
  ['environment-and-natural-resources','Environment and Natural Resources',
    'Understand global commons, resource politics and disagreements about responsibilities.',
    ['Environmental problems can cross borders.', 'Shared goals can coexist with differentiated responsibilities.', 'Resource policies affect communities and distributions of power.']],
  ['globalisation','Globalisation',
    'Compare the economic, political and cultural consequences of flows across borders.',
    ['Globalisation includes flows of people, ideas, goods and capital.', 'Markets and rules influence who gains access to opportunities.', 'Global influences can coexist with local adaptation.']]
];
const ids = new Set();
const book = 'Contemporary World Politics';
const entries = definitions.map(([slug, title, summary, facts], index) => {
  const n = index + 1;
  const source = 'https://ncert.nic.in/textbook/pdf/leps1' + String(n).padStart(2, '0') + '.pdf';
  const input = path.join(__dirname, 'ncert-class12-contemporary-world-politics-' + n + '.txt');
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
console.log('Built ' + ids.size + ' eligible Class 12 Contemporary World Politics questions.');
