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
       'Demographic transition describes how birth and death rates change over time.']],
    ['human-development','Human Development',
      'Compare development approaches and assess health, education, living standards and opportunity.',
      ['Equity and sustainability concern how opportunities are shared across people and generations.',
       'The capability approach considers the choices that people can realistically make.',
       'HDI combines three broad dimensions and does not by itself reveal inequalities within a country.']],
    ['primary-activities','Primary Activities',
      'Compare ways of obtaining natural resources through farming, herding, gathering and mining.',
      ['Primary activities obtain products from natural resources.',
       'Markets and physical conditions influence different farming systems.',
       'The location and depth of an ore body affect whether it can be mined economically.']],
    ['secondary-activities','Secondary Activities',
      'Follow raw materials into manufacturing and compare how plants choose locations.',
      ['Manufacturing transforms materials into goods with new uses.',
       'Material, energy, labour, transport and customers can influence site choice.',
       'Manufacturers can be classified by inputs, scale, end use and ownership.']],
    ['tertiary-and-quaternary-activities','Tertiary and Quaternary Activities',
      'Distinguish consumer services, information work and the decisions that shape them.',
      ['Tertiary activities provide services such as trade and transport.',
       'Quaternary activities rely on processing information and specialised knowledge.',
       'Digital access affects who can supply and use remotely delivered services.']],
    ['transport-and-communication-human-geography','Transport and Communication',
      'Choose suitable transport modes and explain how routes and communications connect places.',
      ['Tonnage, urgency, location and available links affect the choice of transport.',
       'Navigable waterways, canals and rail routes connect important places.',
       'Communication transfers information that can coordinate physical movement.']],
    ['international-trade-human-geography','International Trade',
      'Interpret trade flows, read a trade balance and explain the role of ports.',
      ['Trade composition describes the goods and services exchanged.',
       'Exports minus imports give the trade balance for the stated scope and period.',
       'Ports connect shipping routes to inland transport and markets.']]
  ]},
  {code:2, book:'India: People and Economy', offset:12, chapters:[
    ['india-population-distribution-density-growth-composition','Population: Distribution, Density, Growth and Composition',
      'Compare population densities, interpret census change and distinguish kinds of population composition.',
      ['Arithmetic and physiological density use different area denominators.',
       'Natural change and net migration contribute to actual population change.',
       'Composition describes characteristics such as settlement type and occupation.']],
    ['human-settlements-india','Human Settlements',
      'Identify village settlement patterns and explain how Indian towns are classified and connected.',
      ['Clustered, semi-clustered, hamleted and dispersed patterns describe the arrangement of dwellings.',
       'Statutory status and census criteria distinguish different routes to urban classification.',
       'A town can have several functions even when one role is most prominent.']],
    ['land-resources-and-agriculture','Land Resources and Agriculture',
      'Compare land uses, calculate cropping intensity and connect crop choice to the growing season.',
      ['Net sown area counts each physical area once.',
       'Gross cropped area counts land again when it is sown again.',
       'Water availability, soils and crop requirements shape agricultural choices.']],
    ['water-resources-india','Water Resources',
      'Distinguish surface and groundwater and evaluate ways to store, conserve and protect water.',
      ['Rainfall totals and usable supply differ in place and time.',
       'Pumping that exceeds recharge reduces underground storage.',
       'Conservation, pollution control and reuse address different pressures.']],
    ['mineral-and-energy-resources','Mineral and Energy Resources',
      'Classify mineral inputs and compare where different energy resources can be used.',
      ['Ores are concentrated by geological processes.',
       'Coal, oil and mineral fuels are finite resources.',
       'Efficient use, recycling and restoration can reduce extraction pressures.']],
    ['planning-and-sustainable-development-in-indian-context','Planning and Sustainable Development in Indian Context',
      'Compare planning approaches and evaluate development outcomes in Bharmaur and the Indira Gandhi Canal command area.',
      ['Sectoral planning focuses on an activity and regional planning focuses on a place.',
       'Integrated plans connect services, livelihoods and physical conditions.',
       'Sustainability depends on long-term social, economic and environmental outcomes.']],
    ['transport-and-communication-india','Transport and Communication',
      'Trace Indian road, rail, water, air and pipeline connections, and distinguish communication services.',
      ['Road classes support trips at different scales.',
       'Geography and demand shape rail and water networks.',
       'Personal and mass communication address different audiences.']],
    ['international-trade-india','International Trade',
      'Read India’s historical trade composition and connect major port locations with their hinterlands.',
      ['An export share must be interpreted alongside its year and category.',
       'Cargo choice affects the balance between air and sea routes.',
       'Port roles depend on facilities, navigation and inland connections.']],
    ['geographical-perspective-on-selected-issues-and-problems','Geographical Perspective on Selected Issues and Problems',
      'Link pollution, urbanisation and land degradation to their causes and possible responses.',
      ['Pollution sources and pathways affect who experiences exposure.',
       'Migration and housing pressures can expose neighbourhood service gaps.',
       'Soil and watershed conservation can help restore degraded land.']]
  ]}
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
