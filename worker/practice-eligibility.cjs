const holds = new Map();
const clean = value => String(value).trim().replace(/\s+/g,' ');
for (const [stem,options] of require('./practice-holds.json')) {
  if (!holds.has(stem)) holds.set(stem,new Set());
  holds.get(stem).add(JSON.stringify(options.sort()));
}
function held(q) {
  const variants = holds.get(clean(q.question));
  return !!variants && Array.isArray(q.options) && variants.has(JSON.stringify(q.options.map(clean).sort()));
}
// Keep stored array positions stable for signed round IDs.
function usable(q) {
  if (!q || q.retired || !Array.isArray(q.options) || q.options.length !== 4 ||
      !Number.isInteger(q.answer_index) || q.answer_index < 0 || q.answer_index >= 4) return false;
  const options = q.options.map(o => typeof o === 'string' ? o.trim().toLowerCase() : '');
  return options.every(o => o.length > 2 || /^\d{1,2}$/.test(o)) && new Set(options).size === 4 && !held(q);
}
module.exports = {usable,held};
