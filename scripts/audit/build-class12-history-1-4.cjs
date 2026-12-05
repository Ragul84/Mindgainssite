const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Themes in Indian History, Part I';
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/history-class12.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/history/class12');
const guides = {
  1: ['Interpret evidence of Harappan cities, craft, trade and settlement.', ['The Mature Harappan phase lasted approximately 2600?1900 BCE.', 'Archaeology links artefacts to their excavated contexts.', 'The Harappan script remains undeciphered.']],
  2: ['Study early state formation, agriculture, trade and inscriptions from around 600 BCE to 600 CE.', ['Magadha expanded from the Ganga valley.', 'Ashoka communicated through inscriptions.', 'Land grants, coins and inscriptions support different historical questions.']] ,
  3: ['Use narratives, inscriptions and normative texts to study social relationships.', ['Patriliny describes descent through the male line.', 'Marriage and property rules could differ from practice.', 'Inscriptions can record specific people and transactions.']],
  4: ['Compare early religious debates and examine what monuments and images can reveal.', ['Distinct traditions offered different ways of understanding conduct and liberation.', 'Stupas and temples reveal religious practices and patterns of patronage.', 'Context helps interpret sculpture and buildings.']]
};
const ids = new Set();
const chapters = [];
for (const pair of ['12-1-2', '12-3-4']) {
  const lines = fs.readFileSync(path.join(__dirname, 'ncert-history' + pair + '.txt'), 'utf8').trim().split(/\r?\n/);
  let current;
  for (const line of lines) {
    const fields = line.split('|');
    if (fields.length === 3) {
      const [number, title, slug] = fields;
      const n = Number(number);
      const [summary, facts] = guides[n];
      current = {
        chapter: { n, bookChapter: n, book, title, slug, summary, facts, source: 'https://ncert.nic.in/textbook/pdf/lehs10' + n + '.pdf' },
        questions: []
      };
      chapters.push(current);
      continue;
    }
    assert(current && fields.length === 6 && fields.every(Boolean), line);
    const [question, answer, a, b, c, explanation] = fields;
    const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
    const id = 'ncq_' + hash;
    const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
    const options = [a, b, c];
    options.splice(answer_index, 0, answer);
    const row = { id, question, options, answer_index, explanation, difficulty: 'medium' };
    assert(exampleReady(row) && !ids.has(id), question);
    ids.add(id);
    current.questions.push(row);
  }
}
assert.deepEqual(chapters.map(item => item.chapter.n), [1, 2, 3, 4]);
for (const { chapter, questions } of chapters) assert.equal(questions.length, 30, chapter.title);
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { subject: 'history', name: 'History', cls: 12, hub: '/ncert/history/class12/', up: '/ncert/history/', icon: 'book', alsoHubs: [], chapters: [] };
fs.mkdirSync(bankDir,{recursive:true});
const slugs = new Set(chapters.map(item => item.chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...chapters.map(item => item.chapter)].sort((a, b) => a.n - b.n);
for (const { chapter, questions } of chapters) {
  const { n, title, slug, source } = chapter;
  const bank = { title, book, chapter: n, cls: 12, exam: 'NCERT', subject: 'history', topic: title, source, questions };
  fs.writeFileSync(path.join(bankDir, slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built ' + ids.size + ' eligible Class 12 History questions for Chapters 2–7.');
