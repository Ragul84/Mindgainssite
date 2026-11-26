// Single publication-eligibility rule shared by the Worker (rounds, scoring), the static builders
// (worked examples, counts, JSON-LD) and the Redis migration that carries holds to the app.
// Policy data: ./question-policy.json, built by scripts/audit/build_policy.cjs.
const policy = require('./question-policy.json');

const clean = value => String(value).trim().replace(/\s+/g,' ');
// Content signature: independent of bank, array position and option order.
const signature = q => JSON.stringify([clean(q.question), (q.options || []).map(clean).sort()]);

const status = new Map();
for (const e of policy.entries) status.set(signature({question: e.stem, options: e.options}), e.status);

const policyOf = q => (q && Array.isArray(q.options) && status.get(signature(q))) || 'ok';
const held = q => policyOf(q) === 'held';

// Keep stored array positions stable for signed round IDs.
function usable(q) {
  if (!q || q.retired || !Array.isArray(q.options) || q.options.length !== 4 ||
      !Number.isInteger(q.answer_index) || q.answer_index < 0 || q.answer_index >= 4) return false;
  const options = q.options.map(o => typeof o === 'string' ? o.trim().toLowerCase() : '');
  return options.every(o => o.length > 2 || /^\d{1,2}$/.test(o)) && new Set(options).size === 4 && !held(q);
}
// Explanation that may be shown to learners ('' when the policy withholds it).
const explanationOf = q => policyOf(q) === 'ok' ? String(q.explanation || '') : '';
// Worked examples need a trustworthy explanation as well as a trustworthy key.
const exampleReady = q => usable(q) && policyOf(q) === 'ok' && !!String(q.explanation || '').trim();

module.exports = {usable, held, policyOf, explanationOf, exampleReady, signature};
