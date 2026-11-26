const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
const {correct} = require('./correct.cjs');
const fixes = require('./corrections.json');
const bank = require('../../assets/quiz-data/tnpsc/maths/simple-interest.json');
const html = fs.readFileSync(path.join(root,'tnpsc/maths/simple-interest/index.html'),'utf8');
const hub = fs.readFileSync(path.join(root,'quiz/index.html'),'utf8');
const expected = [(8000*1.05-4000)*1.05,5000*.08*2+3000*.10*3,2000/(1-.08*5)];
for (const [i, change] of fixes.slice(0,3).entries()) {
  const row = bank.questions[change.ordinal-1];
  assert.deepEqual(correct(change.original,change.bank),row);
  assert.deepEqual(correct(row,change.bank),row);
  assert.throws(()=>correct({...change.original,options:[]},change.bank));
  const answer = row.options[row.answer_index];
  assert.equal(Number(answer.match(/[\d,.]+/)[0].replaceAll(',','')),Number(expected[i].toFixed(2)));
  assert.ok(html.includes(row.explanation));
  assert.ok(html.includes('<strong>Answer:</strong> '+answer));
}
assert.ok(hub.includes('TNPSC Maths · '+bank.questions.filter(require('../../worker/practice-eligibility.cjs').usable).length.toLocaleString('en-IN')+' questions'));
console.log('Three answer calculations, correction replay, upstream drift, published examples and hub count passed.');

for (const c of fixes) {
  const persisted = require(path.join(root,c.bank)).questions[c.ordinal-1];
  assert.deepEqual(correct(c.original,c.bank),persisted);
  assert.deepEqual(correct(persisted,c.bank),persisted);
}

const {normalizeQuestion} = require('../build-public-quiz.cjs');
const {usable} = require('../../worker/practice-eligibility.cjs');
const fixture = {question:'Choose a number.', options:[1,2,3,4], answer_index:2};
assert.deepEqual(normalizeQuestion(fixture).options,['1','2','3','4']);
assert.equal(normalizeQuestion(fixture).answer_index,2);
assert.throws(()=>normalizeQuestion({...fixture,options:[1,'',3,4]}));
assert.ok(usable(normalizeQuestion(fixture)));
assert.equal(usable({...normalizeQuestion(fixture),retired:true}),false);
const companion=fs.readFileSync(path.join(root,'tnpsc/maths/simple-interest/mcq-questions/index.html'),'utf8');
const schema=[...companion.matchAll(/<script type="application\/ld\+json">([^<]+)<\/script>/g)].map(m=>JSON.parse(m[1])).find(x=>x.hasPart);
assert.ok(schema.url.endsWith('/mcq-questions/'));
assert.ok(companion.includes('26. '+schema.hasPart[0].name));

assert.throws(()=>normalizeQuestion({...fixture,answer_index:7}));
assert.throws(()=>normalizeQuestion('malformed'));

const [heldStem,heldOptions]=require('../../worker/practice-holds.json')[0];
const heldCopy={question:heldStem,options:[...heldOptions].reverse(),answer_index:0};
assert.ok(require('../../worker/practice-eligibility.cjs').held(heldCopy));
assert.equal(usable(heldCopy),false);
