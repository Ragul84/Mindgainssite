// Orders a topic's example questions so the public preview (first 50: topic page + /mcq-questions/) shows
// different question types instead of the same template with new numbers (e.g. 24 "find the missing number
// in the series" items) or the same question reworded. Nothing is removed; repeats move to the end.
const STOP = new Set('the a an of in on to is are was what which find value if and then for by with from at its as be this that how many much'.split(' '));
const words = (s) => String(s || '').toLowerCase().replace(/<[^>]+>/g, ' ').normalize('NFKC').split(/[^\p{L}\p{N}]+/u).filter((w) => w && !STOP.has(w));
// Template: wording with every number blanked, so "series: 1, 3, 5" and "series: 2, 4, 8" share one key.
const template = (q) => words(q.question).map((w) => (/\d/.test(w) ? '#' : w)).join(' ');
// Shape: the opening wording without numbers, single-letter variables or filler verbs, so 'Solve for x: x + 2 = 9'
// and 'What is the value of y in y/3 = 6' share one shape.
const FILLER = new Set('solve value equation given determine identify select complete following'.split(' '));
const shape = (q) => template(q).split(' ').filter((w) => w !== '#' && w.length > 1 && !FILLER.has(w)).slice(0, 6).join(' ');
function overlap(a, b) {
  if (!a.size || !b.size) return 0;
  let n = 0; for (const x of a) if (b.has(x)) n++;
  return n / Math.min(a.size, b.size);
}
function diverseExamples(list, firstN = 50) {
  const items = list.map((q, i) => ({ q, i, t: template(q), s: shape(q), w: new Set(words(q.question)) }));
  const picked = [], rest = [], shapes = new Map(), temps = new Set();
  for (const it of items) {
    if (picked.length >= firstN) { rest.push(it); continue; }
    // Same idea reworded: 80% shared words, or 55% for longer stems without numbers (concept questions).
    const wordy = it.w.size >= 7 && !/\d/.test(it.q.question);
    const near = picked.some((p) => overlap(p.w, it.w) >= (wordy && p.w.size >= 7 ? 0.55 : 0.8));
    const sameShape = (shapes.get(it.s) || 0) >= 2;   // at most 2 items opening with the same wording
    if (temps.has(it.t) || near || sameShape) { rest.push(it); continue; }
    picked.push(it); temps.add(it.t); shapes.set(it.s, (shapes.get(it.s) || 0) + 1);
  }
  const out = [...picked, ...rest].map((x) => x.q);
  out.distinct = picked.length;   // topic page shows only these; /mcq-questions/ may continue into the repeats
  return out;
}
module.exports = { diverseExamples, template };
