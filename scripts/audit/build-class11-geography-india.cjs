const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/geography-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/geography/class11');
const guides = {
  1: ['Locate India by latitude, longitude and its relationship to nearby seas and countries.', ['India lies north of the Equator and east of Greenwich.', 'Its peninsula extends south into the Indian Ocean.', 'A common standard meridian sets official time.']],
  2: ['Compare the main physical divisions and relate them to structure, erosion and deposition.', ['The peninsula includes ancient plateau rocks.', 'River sediments form extensive northern plains.', 'The Himalayas, plateau, coasts and islands have distinct origins and features.']],
  3: ['Trace the main Himalayan and peninsular river systems and identify common drainage patterns.', ['Relief and rock structure influence drainage.', 'The Indus, Ganga and Brahmaputra are the main Himalayan systems.', 'Major peninsular rivers drain to both the Arabian Sea and Bay of Bengal.']],
  4: ['Explain seasonal weather, the monsoon and regional variations in temperature and rain.', ['India experiences a seasonal reversal of winds in the monsoon system.', 'Relief, latitude and the sea affect local climates.', 'Rainfall varies both by region and within the season.']],
  5: ['Relate vegetation to environmental conditions and compare forest types and conservation strategies.', ['Climate, soils and altitude influence vegetation.', 'Mangroves are adapted to tidal environments.', 'Conservation depends on habitat condition as well as area.']],
  6: ['Identify natural hazards and explain how exposure and vulnerability shape disasters.', ['Hazards can have different impacts in different places.', 'Warnings and resilient infrastructure reduce risk.', 'Floods, drought, landslides, earthquakes and cyclones require different measures.']]
};
const ids = new Set();
const chapters = [];
for (const pair of ['1-3', '4-6']) {
  const lines = fs.readFileSync(path.join(__dirname, 'ncert-geography-india-' + pair + '.txt'), 'utf8').trim().split(/\r?\n/);
  let current;
  for (const line of lines) {
    const fields = line.split('|');
    if (fields.length === 3) {
      const [number, title, slug] = fields;
      const n = Number(number);
      const [summary, facts] = guides[n];
      const book = 'India Physical Environment';
      const code = 100 + n;
      current = {
        chapter: { n: 6 + n, bookChapter: n, book, title, slug, summary, facts, source: 'https://ncert.nic.in/textbook/pdf/kegy' + code + '.pdf' },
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
assert.deepEqual(chapters.map(item => item.chapter.bookChapter), [1, 2, 3, 4, 5, 6]);
for (const { chapter, questions } of chapters) assert.equal(questions.length, 30, chapter.title);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
fs.mkdirSync(bankDir,{recursive:true});
const slugs = new Set(chapters.map(item => item.chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...chapters.map(item => item.chapter)].sort((a, b) => a.n - b.n);
for (const { chapter, questions } of chapters) {
  const { bookChapter, title, slug, source, book } = chapter;
  const bank = { title, book, chapter: bookChapter, cls: 11, exam: 'NCERT', subject: 'geography', topic: title, source, questions };
  fs.writeFileSync(path.join(bankDir, slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built ' + ids.size + ' eligible Class 11 India Physical Environment questions across all six chapters.');
