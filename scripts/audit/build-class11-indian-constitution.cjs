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
  ['constitution-why-and-how','Constitution: Why and How?',
    'Explain why constitutional rules allocate power, protect rights and guide shared goals.',
    ['A constitution sets procedures for collective decisions.', 'It assigns and restrains public authority.', 'The Constituent Assembly deliberated on institutions and shared commitments.']],
  ['rights-in-the-indian-constitution','Rights in the Indian Constitution',
    'Identify constitutional rights, remedies and the policy role of the Directive Principles.',
    ['Fundamental Rights are listed in Part III.', 'Constitutional remedies help enforce protected rights.', 'Directive Principles guide policy and are listed in Part IV.']],
  ['election-and-representation','Election and Representation',
    'Compare electoral systems and explain how India safeguards access and representation.',
    ['First past the post rewards the candidate with the highest local total.', 'Proportional systems translate votes differently.', 'A reserved constituency still has a common electorate.']],
  ['executive', 'Executive',
    'Compare the parliamentary executive, ministerial responsibility and the permanent administration.',
    ['The Prime Minister heads the Council of Ministers.', 'The Council must retain the confidence of the Lok Sabha.', 'Career civil servants support implementation and continuity.']],
  ['legislature', 'Legislature',
    'Trace parliamentary lawmaking, scrutiny and the distinct roles of the two Houses.',
    ['The Lok Sabha and Rajya Sabha constitute the two Houses of Parliament.', 'The Lok Sabha has a distinctive role in confidence and Money Bills.', 'Questions and committees support oversight.']],
  ['judiciary', 'Judiciary',
    'Compare court jurisdictions and connect judicial independence with rights enforcement.',
    ['Original and appellate jurisdiction cover different routes into a court.', 'Judicial review assesses constitutional validity.', 'Access to courts helps make legal protections effective.']],
  ['federalism', 'Federalism',
    'Study the division of powers, Union-state coordination and protection of regional autonomy.',
    ['Federalism allocates power across levels of government.', 'The Union, State and Concurrent Lists organise legislative subjects.', 'Cooperation and adjudication can help resolve shared disputes.']],
  ['local-governments', 'Local Governments',
    'Compare village and urban local institutions and assess what they need to serve residents.',
    ['The 73rd and 74th Amendments strengthen elected local government.', 'The Gram Sabha includes the eligible registered electorate.', 'Devolution involves authority, funds and capacity as well as assigned functions.']],
  ['constitution-as-a-living-document', 'Constitution as a Living Document',
    'Apply amendment thresholds and explain how constitutional interpretation and change interact.',
    ['Article 368 specifies a special procedure for formal amendment.', 'Some changes to federal provisions also require state ratification.', 'The basic structure doctrine preserves foundational features.']],
  ['the-philosophy-of-the-constitution', 'The Philosophy of the Constitution',
    'Connect India’s constitutional arrangements to individual freedom, justice and diversity.',
    ['Substantive constitutional commitments include liberty and social justice.', 'Equal citizenship can coexist with protections for diverse communities.', 'Deliberation and compromise helped shape constitutional decisions.']]
];
const ids = new Set();
const book = 'Indian Constitution at Work';
const entries = definitions.map(([slug, title, summary, facts], index) => {
  const bookChapter = index + 1;
  const n = 8 + bookChapter;
  const source = 'https://ncert.nic.in/textbook/pdf/keps2' + String(bookChapter).padStart(2, '0') + '.pdf';
  const input = path.join(__dirname, 'ncert-class11-indian-constitution-' + bookChapter + '.txt');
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
console.log('Built ' + ids.size + ' eligible Indian Constitution at Work questions.');
