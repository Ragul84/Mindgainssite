const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const manifestFile = path.join(root, 'scripts/data/ncert-chapters/geography-class12.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/geography/class12');
const books = [
  {code: 1, book:'Fundamentals of Human Geography', offset:4, chapters:[
    ['human-geography-nature-and-scope','Human Geography: Nature and Scope',
      'Connect human spatial patterns to environmental conditions, technology and social choices.',
      ['Human geography studies interactions between people and the physical environment.',
       'Determinism and possibilism give different weight to environmental constraints and human choice.',
       'Neo-determinism allows development within environmental limits.']],
    ['world-population-distribution-density-growth','The World Population: Distribution, Density and Growth',
      'Calculate density and population change, then interpret migration and demographic transition.',
      ['Population density divides the number of residents by land area.',
       'Births, deaths and migration contribute to actual population change.',
       'Demographic transition describes how birth and death rates change over time.']]
  ]},
  {code:2, book:'India: People and Economy', offset:12, chapters:[]}
];
const manifest = JSON.parse(fs.readFileSync(manifestFile,'utf8'));
const ids = new Set();
const entries = [];
for (const { code, book, offset, chapters } of books) {
  for (const [index, [slug, title, summary, facts]] of chapters.entries()) {
    const bookChapter = index + 1;
    const n = offset + bookChapter;
    const source = 'https://ncert.nic.in/textbook/pdf/legy' + code + String(bookChapter).padStart(2,'0') + '.pdf';
    const rows = fs.readFileSync(path.join(__dirname,'ncert-class12-geography-'+code+'-'+bookChapter+'.txt'),'utf8').trim().split(/\r?\n/);
    assert.equal(rows.length,30,title);
    const questions = rows.map(line => {
      const parts = line.split('|');
      assert(parts.length === 6 && parts.every(Boolean), line);
      const [question, answer, ...remaining] = parts;
      const explanation = remaining.pop();
      const hash = createHash('sha256').update(question).digest('hex').slice(0,12);
      const id = 'ncq_' + hash;
      const answer_index = parseInt(hash.slice(0,2),16) % 4;
      remaining.splice(answer_index,0,answer);
      const row = {id,question,options:remaining,answer_index,explanation,difficulty:'medium'};
      assert(exampleReady(row) && !ids.has(id),question);
      ids.add(id);
      return row;
    });
    entries.push({chapter:{n,bookChapter,book,title,slug,source,summary,facts},
      bank:{title,book,chapter:bookChapter,cls:12,exam:'NCERT',subject:'geography',topic:title,source,questions}});
  }
}
const slugs = new Set(entries.map(({chapter}) => chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...entries.map(e => e.chapter)].sort((a,b)=>a.n-b.n);
assert.equal(new Set(manifest.chapters.map(c=>c.n)).size,manifest.chapters.length);
for (const {chapter,bank} of entries) fs.writeFileSync(path.join(bankDir,chapter.slug+'.json'),JSON.stringify(bank,null,2)+'\n');
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('Built '+ids.size+' eligible Class 12 Geography theory questions.');
