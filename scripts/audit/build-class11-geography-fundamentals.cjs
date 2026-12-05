const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/geography-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/geography/class11');
const guides = {
  1: ['Connect spatial patterns with the natural and human processes that produce them.', ['Geography studies spatial patterns and relationships.', 'Systematic and regional approaches answer different questions.', 'Maps, fieldwork and spatial data help test geographic claims.']],
  2: ['Follow the formation of Earth and the early changes in its layers, atmosphere and oceans.', ['Accretion builds larger bodies from smaller material.', 'Differentiation sorts materials by density.', 'Cooling, volcanic activity and photosynthesis helped change the atmosphere.']],
  3: ['Use seismic observations and volcanic evidence to explain the structure of Earth.', ['Wave behaviour provides evidence about inaccessible layers.', 'The outer core is liquid and the inner core is solid.', 'Magma can solidify underground or erupt as lava.']],
  4: ['Compare evidence for continental drift, ocean-floor spreading and plate tectonics.', ['Similar fossils and rock sequences can support past connections.', 'New oceanic crust forms at spreading ridges.', 'Plates move apart, converge or slide past each other.']]
};
const ids = new Set();
const chapters = [];
guides[5] = ['Distinguish weathering, erosion and mass movement, and connect them to soil formation.', ['Weathering breaks down or alters rock in place.', 'Gravity drives mass movement.', 'Soil development reflects several interacting conditions.']];
guides[6] = ['Identify how rivers, ice, waves, wind and groundwater shape landscapes.', ['Fluvial erosion and deposition build different kinds of landforms.', 'Glacial action can create a U-shaped valley.', 'Limestone dissolution can produce a karst landscape.']];
guides[7] = ['Identify atmospheric gases, distinguish the main layers and interpret their temperature patterns.', ['Nitrogen and oxygen dominate dry air.', 'Most weather occurs in the troposphere.', 'Stratospheric ozone absorbs ultraviolet radiation.']];
guides[8] = ['Trace incoming and outgoing energy and explain local and global temperature patterns.', ['Solar angle affects insolation per unit area.', 'Albedo is the fraction of incoming radiation reflected.', 'A temperature inversion can limit vertical mixing.']];
guides[9] = ['Explain how pressure, rotation and friction shape winds, fronts and weather systems.', ['Pressure differences drive air movement.', 'The Coriolis effect changes direction across the Equator.', 'Cyclones and local breezes operate on different scales.']];
guides[10] = ['Follow water vapour through condensation, cloud formation and precipitation.', ['Relative humidity depends on temperature and moisture content.', 'Air can reach saturation as it cools.', 'Convection, relief and fronts can lift moist air.']];
guides[11] = ['Interpret climate classifications and evaluate evidence of long-term change.', ['Climate describes long-term conditions and variability.', 'Temperature and precipitation help define climate zones.', 'Regional impacts depend on climate changes and exposure.']];
guides[12] = ['Describe the water cycle, features of the ocean floor and patterns of temperature and salinity.', ['Water moves between oceans, air and land.', 'The shelf, slope and deep ocean have different relief features.', 'Freshwater inputs and evaporation affect salinity.']];
guides[13] = ['Distinguish waves, tides and currents and explain how they form.', ['Wind generates most ordinary surface waves.', 'Lunar and solar gravity drive tides.', 'Winds and density differences drive different parts of ocean circulation.']];
guides[14] = ['Compare forms of biodiversity, identify pressures on them and evaluate conservation options.', ['Diversity occurs within species and across species and ecosystems.', 'Habitat loss and fragmentation can threaten populations.', 'In situ and ex situ conservation can complement one another.']];
for (const pair of ['1-2', '3-4', '5-6', '7-8', '9-10', '11-12', '13-14']) {
  const lines = fs.readFileSync(path.join(__dirname, 'ncert-geography-fundamentals-' + pair + '.txt'), 'utf8').trim().split(/\r?\n/);
  let current;
  for (const line of lines) {
    const fields = line.split('|');
    if (fields.length === 3) {
      const [number, title, slug] = fields;
      const n = Number(number);
      const [summary, facts] = guides[n];
      const book = 'Fundamentals of Physical Geography';
      const code = 200 + n;
      current = {
        chapter: { n: 12 + n, bookChapter: n, book, title, slug, summary, facts, source: 'https://ncert.nic.in/textbook/pdf/kegy' + code + '.pdf' },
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
assert.deepEqual(chapters.map(item => item.chapter.bookChapter), Array.from({ length: 14 }, (_, i) => i + 1));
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
console.log('Built ' + ids.size + ' eligible Fundamentals of Physical Geography questions.');
