const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Themes in World History';
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/history-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/history/class11');
const guides = {
  2: ['Trace the Roman Empire’s government, economy and social relationships around the Mediterranean.', ['The Mediterranean connected provinces on three continents.', 'The army and Senate each mattered in imperial politics.', 'Written records and material evidence support different historical conclusions.']],
  3: ['Connect steppe livelihoods, the Mongol conquests and the challenges of governing an empire.', ['Seasonal pastoral movement shaped steppe livelihoods.', 'Military organisation supported rapid campaigning.', 'Trade and communication networks coexisted with violence and displacement.']],
  4: ['Compare clergy, nobles and workers, then examine how towns and demographic change altered medieval European society.', ['The three orders represented a social ideal.', 'Landholding and labour obligations sustained manorial society.', 'Trade, growing towns and population losses changed relations between groups.']],
  5: ['Trace humanism, printing, changes in art and science, and religious reform in Europe.', ['Patrons supported writers, artists and architects.', 'Classical learning could coexist with religious traditions.', 'Access to education and cultural change varied across groups and regions.']],
  6: ['Compare how European settlement reshaped land rights, livelihoods and political power in North America and Australia.', ['Indigenous communities used land before settler expansion.', 'Authorities and settlers imposed new property rules and restrictions.', 'Oral histories and official records can give different perspectives.']],
  7: ['Compare institutional change, industrialisation and political conflict in Japan, China and Korea.', ['The Meiji reforms strengthened Japan’s central state.', 'China experienced different reform and revolutionary phases.', 'Modernisation brought different gains, costs and political outcomes in each context.']]
};
const ids = new Set();
const chapters = [];
for (const pair of ['2-3', '4-5', '6-7']) {
  const lines = fs.readFileSync(path.join(__dirname, 'ncert-history-' + pair + '.txt'), 'utf8').trim().split(/\r?\n/);
  let current;
  for (const line of lines) {
    const fields = line.split('|');
    if (fields.length === 3) {
      const [number, title, slug] = fields;
      const n = Number(number);
      const [summary, facts] = guides[n];
      current = {
        chapter: { n, bookChapter: n, book, title, slug, summary, facts, source: 'https://ncert.nic.in/textbook/pdf/kehs10' + n + '.pdf' },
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
assert.deepEqual(chapters.map(item => item.chapter.n), [2, 3, 4, 5, 6, 7]);
for (const { chapter, questions } of chapters) assert.equal(questions.length, 30, chapter.title);
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const slugs = new Set(chapters.map(item => item.chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...chapters.map(item => item.chapter)].sort((a, b) => a.n - b.n);
for (const { chapter, questions } of chapters) {
  const { n, title, slug, source } = chapter;
  const bank = { title, book, chapter: n, cls: 11, exam: 'NCERT', subject: 'history', topic: title, source, questions };
  fs.writeFileSync(path.join(bankDir, slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built ' + ids.size + ' eligible Class 11 History questions for Chapters 2–7.');
