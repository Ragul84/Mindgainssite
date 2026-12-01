const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '../..');
// Replay now goes through the verified-correction ledger (scripts/data/question-corrections.json).
const ledger = require('../lib/question-corrections.cjs');
const LEDGER = ledger.load();
const correct = (row) => { const r = ledger.apply(row, LEDGER); if (r.kind === 'conflict') throw Error(r.reason); return r.row; };
const core = (q) => ({ question: q.question, options: q.options, answer_index: q.answer_index, explanation: q.explanation });
const fixes = require('./corrections.json');
const bank = require('../../assets/quiz-data/tnpsc/maths/simple-interest.json');
const html = fs.readFileSync(path.join(root,'tnpsc/maths/simple-interest/index.html'),'utf8');
const hub = fs.readFileSync(path.join(root,'quiz/index.html'),'utf8');
const visible = (h) => h.replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/\*/g,'×').replace(/\s+/g,'');
const expected = [(8000*1.05-4000)*1.05,5000*.08*2+3000*.10*3,2000/(1-.08*5)];
for (const [i, change] of fixes.slice(0,3).entries()) {
  const row = bank.questions[change.ordinal-1];
  assert.deepEqual(core(correct(change.original)),core(row));
  assert.deepEqual(core(correct(row)),core(row));
  // a third, unrecorded answer on the original stem must be refused, not silently overwritten
  if (Array.isArray(LEDGER.bySig.get(ledger.signature(change.original))?.before))
    assert.throws(()=>correct({...change.original,answer_index:(change.original.options.findIndex((o,k)=>k!==change.original.answer_index&&o!==row.options[row.answer_index]))}));
  const answer = row.options[row.answer_index];
  assert.equal(Number(answer.match(/[\d,.]+/)[0].replaceAll(',','')),Number(expected[i].toFixed(2)));
  // explanations are styled by assets/mg-explain.js (equation chips, fractions), so compare the visible text, not raw markup
  assert.ok(visible(html).includes(visible(row.explanation)), 'published page must still carry the full explanation text');
  assert.ok(html.includes('<strong>Answer:</strong> '+answer));
}
assert.ok(hub.includes('TNPSC Maths · '+bank.questions.filter(require('../../worker/practice-eligibility.cjs').usable).length.toLocaleString('en-IN')+' questions'));
console.log('Three answer calculations, correction replay, upstream drift, published examples and hub count passed.');

for (const c of fixes) {
  const persisted = require(path.join(root,c.bank)).questions[c.ordinal-1];
  assert.deepEqual(core(correct(c.original)),core(persisted));
  assert.deepEqual(core(correct(persisted)),core(persisted));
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

// Unified policy: every entry is enforced, a held copy with shuffled options stays held, and policy is current.
const elig = require('../../worker/practice-eligibility.cjs');
const policy = require('../../worker/question-policy.json');
for (const e of policy.entries) {
  const q = {question:e.stem, options:[...e.options].reverse(), answer_index:0};
  assert.equal(elig.policyOf(q), e.status);
  if (e.status === 'held') assert.equal(elig.usable(q), false);
}
assert.ok(policy.entries.some(e=>e.reasons.includes('MISSING_OPTION_LEGEND')));
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'build_policy.cjs'),'--check'],{stdio:'pipe'});
require('node:child_process').execFileSync(process.execPath,[path.join(__dirname,'apply_ledger.cjs'),'--check'],{stdio:'pipe'});
// Ledger rows are order independent: a shuffled copy of a corrected question is corrected by option text.
const e0 = LEDGER.ledger.entries.find(e=>e.before==='*');
const shuffled = {question:e0.match.stem, options:[...e0.match.options].reverse(), answer_index:0, explanation:''};
const fixed = correct(shuffled);
assert.equal(fixed.options[fixed.answer_index].trim(), e0.set.answer_text.trim());
// Generator ingest: non-MCQ rows are skipped, unkeyed rows are rejected, app precedence (correct_answer) is used.
assert.equal(normalizeQuestion({question:'Fill: ____', blank_answer:'x'}), null);
assert.throws(()=>normalizeQuestion({question:'True or false?', options:['True','False'], answer_index:null}));
assert.equal(normalizeQuestion({question:'Pick', options:['a1','b1','c1','d1'], correct_answer:2}).answer_index, 2);
console.log('Ledger replay, unified policy, order-independent corrections and ingest rules passed.');
