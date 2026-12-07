const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');

const root = path.resolve(__dirname, '../..');
const cls = 11;
const book = 'Hornbill';
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/english-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/english/class11');
const sections = [
  { label: 'Prose', file: 'prose', offset: 0, definitions: [
    ['the-portrait-of-a-lady','The Portrait of a Lady',101,30,
      'Trace the narrator’s affectionate portrait of his grandmother through childhood, separation and reunion.',
      ['The village and city routines differ.', 'Character emerges through repeated gestures and habits.', 'The sparrows help express the final loss.']],
    ['were-not-afraid-to-die','We’re Not Afraid to Die… if We Can All Be Together',102,30,
      'Follow the Wavewalker through the storm and identify the roles of practical judgement, teamwork and courage.',
      ['The intended voyage becomes a survival challenge.', 'The family and crew contribute in several ways.', 'The title draws on Jonathan’s sense of solidarity.']],
    ['discovering-tut-the-saga-continues','Discovering Tut: the Saga Continues',103,30,
      'Distinguish the tomb’s discovery from later scientific investigations and separate evidence from speculation.',
      ['The discovery is associated with Howard Carter in 1922.', 'Imaging offers views into fragile remains.', 'Interpretation must account for preservation and later disturbance.']],
    ['the-ailing-planet','The Ailing Planet: the Green Movement’s Role',104,30,
      'Read the essay for its ecological argument, supporting examples and emphasis on responsibility across generations.',
      ['The author presents the Earth as an interconnected system.', 'Four biological systems support much human activity.', 'Sustainability connects current needs with future opportunity.']],
    ['the-adventure','The Adventure',105,30,
      'Compare the two accounts of Panipat and examine how historical evidence and scientific analogies shape this fiction.',
      ['An alternate outcome reshapes the professor’s present.', 'The library and torn page are clues, not proofs about real history.', 'The story uses scientific ideas to imagine contingency.']],
    ['silk-road','Silk Road',106,30,
      'Follow the traveller towards Kailash and examine how the landscape, local encounters and uncertainty shape the narrative.',
      ['A kora is a circuit of a sacred place.', 'Terrain and altitude change the traveller’s plans.', 'The meeting with Norbu offers a way forward.']]
  ]},
  { label: 'Poetry', file: 'poetry', offset: 6, definitions: [
    ['a-photograph','A Photograph',101,30,
      'Follow the image across the mother’s youth, her later recollection and the speaker’s grief.',
      ['The photograph preserves the outward scene but not the experience.', 'Different generations remember different moments.', 'The poem closes with an image of silence.']],
    ['the-laburnum-top','The Laburnum Top',103,25,
      'Read the change in sound and movement as the goldfinch enters and leaves the tree.',
      ['A quiet scene frames a moment of concentrated activity.', 'Two comparisons illuminate distinct kinds of movement.', 'The final stillness is understood differently after the visit.']],
    ['the-voice-of-the-rain','The Voice of the Rain',103,25,
      'Trace the rain’s journey and explain how the poem links a water cycle to the journey of a song.',
      ['The rain is given an imagined speaking voice.', 'Its change in form belongs to one continuing cycle.', 'The final comparison connects natural and artistic return.']],
    ['childhood','Childhood',104,25,
      'Compare the moments the speaker considers as possible signs of growing up.',
      ['The recurring questions keep the precise timing open.', 'The speaker identifies questioning, inconsistency and independent thought.', 'The final image locates innocence in an infant.']],
    ['father-to-son','Father to Son',106,25,
      'Explore how proximity and emotional distance coexist, and why the closing gestures remain tentative.',
      ['Living together does not ensure understanding.', 'Images of growth and return express the father’s hopes.', 'The ending allows for connection without confirming reconciliation.']]
  ]},
  { label: 'Writing Skills', file: 'writing', offset: 11, definitions: [
    ['note-making','Note-making',111,30,'Select main ideas and organise brief notes with clear headings and abbreviations.',
      ['A note outline distinguishes main ideas and supporting details.', 'An abbreviation key explains shortened forms.', 'Brevity should preserve meaning.']],
    ['summarising','Summarising',112,30,'Condense a source into connected prose while preserving its meaning and qualifications.',
      ['Identify the main ideas before drafting.', 'Restate them in your own words.', 'Preserve important qualifications and relationships.']],
    ['sub-titling','Sub-titling',113,30,'Write concise headings that reflect the focus of each section.',
      ['A sub-title signals a section?s main idea.', 'Headings can clarify changes in topic.', 'Related headings should have consistent scope.']],
    ['essay-writing','Essay-writing',114,30,'Plan, draft and revise an essay with a clear focus and coherent paragraphs.',
      ['Brainstorm before choosing relevant ideas.', 'Develop each main point with suitable support.', 'Revise structure as well as wording.']],
    ['letter-writing','Letter-writing',115,30,'Choose the format, tone and details that suit a letter?s audience and purpose.',
      ['A formal letter identifies the recipient and purpose.', 'Relevant facts and a clear request help the recipient respond.', 'Personal correspondence can use a more familiar tone.']],
    ['creative-writing','Creative Writing',116,30,'Practise using imagery, analogy and precise language to develop an original scene.',
      ['A comparison works through a meaningful similarity.', 'Specific details help readers imagine a scene.', 'Revision strengthens clarity and effect.']]
  ]}
];
const ids = new Set();
const entries = [];
for (const { label, file, offset, definitions } of sections) {
  for (const [index, [slug, title, code, expected, summary, facts]] of definitions.entries()) {
    const bookChapter = index + 1;
    const n = offset + bookChapter;
    const source = 'https://ncert.nic.in/textbook/pdf/kehb' + code + '.pdf';
    const input = path.join(__dirname, 'ncert-class11-hornbill-' + file + '-' + bookChapter + '.txt');
    const rows = fs.readFileSync(input, 'utf8').trim().split(/\r?\n/);
    assert.equal(rows.length, expected, title);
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
    entries.push({
      chapter: { n, bookChapter, book, section: label, slug, title, source, summary, facts },
      bank: { title, book, chapter: bookChapter, cls, exam: 'NCERT', subject: 'english', topic: title, source, questions }
    });
  }
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const slugs = new Set(entries.map(({ chapter }) => chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...entries.map(e => e.chapter)].sort((a, b) => a.n - b.n);
assert.equal(new Set(manifest.chapters.map(c => c.n)).size, manifest.chapters.length);
for (const { chapter, bank } of entries) {
  fs.writeFileSync(path.join(bankDir, chapter.slug + '.json'), JSON.stringify(bank, null, 2) + '\n');
}
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log('Built ' + ids.size + ' eligible Hornbill questions.');
