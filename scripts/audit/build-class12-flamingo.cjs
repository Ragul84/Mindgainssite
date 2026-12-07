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
  ['the-last-lesson', 'The Last Lesson', 'Follow Franz as an ordinary school day becomes a farewell to lessons in French.', ['Notice how Franz’s attitude to school changes.', 'Look at what the villagers’ attendance tells us.', 'Connect M. Hamel’s final lesson to the loss of language in public life.']],
  ['lost-spring', 'Lost Spring', 'Compare the choices available to Saheb and Mukesh in two accounts of childhood labour.', ['Compare the two settings and their kinds of work.', 'Track the gap between the children’s wishes and available choices.', 'Notice where the narrator’s observations support her argument.']],
  ['deep-water', 'Deep Water', 'Trace how William Douglas develops a fear of water and tests his recovery.', ['Distinguish the beach episode from the pool accident.', 'Follow how Douglas learns swimming in stages.', 'Connect the descriptions of panic with the closing reflection.']],
  ['the-rattrap', 'The Rattrap', 'Follow how a peddler’s view of the world shapes his choices and changes after Christmas at the ironmaster’s home.', ['Identify what acts as bait in the story.', 'Compare the ironmaster’s response with Edla’s.', 'Use the gift and letter to explain the ending.']],
  ['indigo', 'Indigo', 'Follow the Champaran sharecroppers’ dispute from Shukla’s appeal through the inquiry and settlement.', ['Distinguish the indigo obligation from the later refund.', 'Trace what changes when the peasants gather at court.', 'Connect the village work to Gandhi’s approach to independence.']],
  ['poets-and-pancakes', 'Poets and Pancakes', 'Read Asokamitran’s recollections of Gemini Studios as an account of work, ambition and literary life.', ['Follow the organisation of the make-up department.', 'Compare how the office boy and narrator view Subbu.', 'Trace how the narrator later identifies the English visitor.']],
  ['the-interview', 'The Interview', 'Compare views about interviews and examine how Mukund Padmanabhan’s questions develop the conversation with Umberto Eco.', ['Distinguish arguments in the introduction from Eco’s answers.', 'Explain how Eco uses gaps in his day.', 'Notice how follow-up questions link topics.']],
  ['going-places', 'Going Places', 'Track Sophie’s aspirations and the difference between what the narrator shows and what Sophie imagines.', ['Compare Sophie’s plans with Jansie’s practical questions.', 'Separate the football match from the reported encounter.', 'Observe the change in Sophie’s mood as she waits.']],
  ['my-mother-at-sixty-six', 'My Mother at Sixty-six', 'Follow the speaker’s changing focus from her mother to the passing landscape and back at the airport.', ['Compare the stillness of the mother with the movement outside.', 'Track the differences between private fear and the farewell.', 'Connect the poem’s two images of the mother.']],
  ['keeping-quiet', 'Keeping Quiet', 'Consider what a shared pause might allow people to notice about themselves and their actions.', ['Distinguish a pause from permanent inactivity.', 'Examine how examples show the effects of human action.', 'Use the Earth image to interpret the invitation to pause.']],
  ['a-thing-of-beauty', 'A Thing of Beauty', 'Explore how Keats connects enduring beauty with relief from discouragement.', ['Identify what the natural images have in common.', 'Compare the poem’s descriptions of distress and consolation.', 'Follow the closing image of a continuing source of joy.']],
  ['a-roadside-stand', 'A Roadside Stand', 'Examine what the roadside sellers hope for and how passing motorists respond.', ['Separate the sellers’ hopes from the drivers’ complaints.', 'Consider how the poem questions promised help.', 'Read the closing shift in the speaker’s thinking.']],
  ['aunt-jennifers-tigers', 'Aunt Jennifer’s Tigers', 'Read the embroidered tigers alongside Aunt Jennifer’s experience to understand the poem’s contrast.', ['Compare the tigers’ movement with Aunt Jennifer’s hands.', 'Interpret the weight associated with the wedding band.', 'Think about why the artwork outlasts its maker.']]
];
const ids = new Set();
const book = 'Flamingo';
const entries = definitions.map(([slug, title, summary, facts], index) => {
  const poetry = index >= 8;
  const section = poetry ? 'Poetry' : 'Prose';
  const bookChapter = poetry ? index - 7 : index + 1;
  const n = index + 1;
  const source = 'https://ncert.nic.in/textbook/pdf/lefl1' + String(bookChapter + (poetry ? 10 : 0)).padStart(2, '0') + '.pdf';
  const input = path.join(__dirname, 'ncert-class12-flamingo-' + section.toLowerCase() + '-' + bookChapter + '.txt');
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
    chapter: { n, bookChapter, book, section, slug, title, source, summary, facts },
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
console.log('Built ' + ids.size + ' eligible Class 12 Flamingo questions.');
