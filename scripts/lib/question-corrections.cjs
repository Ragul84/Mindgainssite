'use strict';
// Applies the verified-correction ledger (scripts/data/question-corrections.json) to a question row.
// Used by every writer of question data: the website generator (build-public-quiz.cjs), the offline
// bank refresher (scripts/audit/apply_ledger.cjs) and the Redis migration (scripts/audit/redis_migrate.cjs).
//
// Identity is the content signature (stem + sorted options), never the array position. The target answer
// is stored as option TEXT, so a copy with shuffled options is still corrected correctly.
// Result kinds:  'none' (no entry) | 'ok' (already correct) | 'applied' | 'conflict' (needs review; caller must not publish it)
const path = require('path');
const { signature } = require('../../worker/practice-eligibility.cjs');

const clean = (v) => String(v).trim().replace(/\s+/g, ' ');
const stemOf = (q) => clean(q.question ?? q.question_text ?? q.prompt ?? '');
const keyOf = (q) => (Number.isInteger(q.answer_index) ? q.answer_index : Number.isInteger(q.correct_answer) ? q.correct_answer : -1);

function load(file = path.join(__dirname, '..', 'data', 'question-corrections.json')) {
  const ledger = require(file);
  const bySig = new Map();
  for (const e of ledger.entries) {
    const s = signature({ question: e.match.stem, options: e.match.options });
    if (bySig.has(s)) throw new Error('duplicate ledger signature: ' + e.id);
    bySig.set(s, e);
  }
  return { ledger, bySig };
}

// row: {question|question_text, options, answer_index?, correct_answer?, explanation?}. Returns {kind, row, entry, reason}.
function apply(row, index) {
  if (!row || !Array.isArray(row.options)) return { kind: 'none', row };
  const entry = index.bySig.get(signature({ question: stemOf(row), options: row.options }));
  if (!entry) return { kind: 'none', row };
  const set = entry.set;
  let options = row.options.map((o) => String(o));
  if (set.replace_options) {
    options = options.map((o) => (clean(o) in set.replace_options ? set.replace_options[clean(o)] : o));
  }
  const target = options.findIndex((o) => clean(o) === clean(set.answer_text));
  if (target < 0) return { kind: 'conflict', row, entry, reason: 'verified answer text not among options' };
  const cur = keyOf(row);
  const curText = cur >= 0 && cur < row.options.length ? clean(row.options[cur]) : null;
  const optionsChanged = options.some((o, i) => o !== String(row.options[i]));
  if (cur === target && !optionsChanged && (!set.explanation || clean(row.explanation || '') === clean(set.explanation))) return { kind: 'ok', row, entry };
  // Who may be overwritten: solver-verified entries accept any prior key (the computation is authoritative);
  // editorial entries only replace one of the recorded prior answers.
  const allowed = entry.before === '*' || (Array.isArray(entry.before) && entry.before.map(clean).includes(curText)) || cur === target;
  if (!allowed) return { kind: 'conflict', row, entry, reason: `current answer "${curText}" is neither the verified answer nor a recorded prior answer` };
  const out = { ...row, options };
  if ('answer_index' in row || !('correct_answer' in row)) out.answer_index = target;
  // The app reads correct_answer first when it is a number; a non-numeric correct_answer is ignored by both
  // platforms and left untouched.
  if (typeof row.correct_answer === 'number') out.correct_answer = target;
  if (set.explanation) out.explanation = set.explanation;
  return { kind: 'applied', row: out, entry };
}

module.exports = { load, apply, signature, stemOf, keyOf };
