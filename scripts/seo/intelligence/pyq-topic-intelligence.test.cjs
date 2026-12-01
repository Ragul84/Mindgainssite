const assert = require('node:assert/strict');
const { build, render } = require('./pyq-topic-intelligence.cjs');

const records = [
  { exam: 'upsc', year: 2024, slug: 'gs1', src: 'key', q: 'Which Article protects the right to equality?', opts: ['Article 14', 'Article 20'] },
  { exam: 'upsc', year: 2024, slug: 'gs1', src: 'mg', q: 'Which Article protects the right to equality?', opts: ['Article 14', 'Article 20'] },
  { exam: 'upsc', year: 2024, slug: 'csat', src: 'key', q: 'Fundamental Rights passage', opts: ['A', 'B'] },
  { exam: 'tnpsc', year: 2022, slug: 'group-4', src: 'key', q: 'Which river is the longest?', opts: ['Ganga', 'Cauvery'] },
  { exam: 'tnpsc', year: 2022, slug: 'group-4-tamil', src: 'key', q: 'Ganga river', opts: ['A', 'B'] },
];
const result = build(records);
const upsc = result.exams.find((exam) => exam.exam === 'UPSC');
const tnpsc = result.exams.find((exam) => exam.exam === 'TNPSC');
assert.equal(upsc.officialKeyQuestionCount, 1, 'Only official-key UPSC GS-I records are counted');
assert.equal(upsc.topics.find((topic) => topic.topic === 'Fundamental Rights').count, 1);
assert.equal(tnpsc.officialKeyQuestionCount, 1, 'Tamil-slugged TNPSC items are excluded from English phrase analysis');
assert.ok(tnpsc.topics.every((topic) => topic.subject !== 'Environment' || topic.url === '/tnpsc/science/environment/'), 'TNPSC environment matches link to the existing environment quiz');
assert.equal(tnpsc.topics.find((topic) => topic.topic === 'Indian Rivers and Drainage').url, '/tnpsc/geography/');
assert.match(render(result), /not a validated topic classification/);
console.log('PYQ topic intelligence provenance, paper scope, language filtering and canonical links passed.');
