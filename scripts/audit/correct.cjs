const corrections = require('./corrections.json');
function correct(row, bank) {
  const candidates = corrections.filter(c => c.bank === bank && c.original.question === row.question);
  if (!candidates.length) return row;
  const matches = version => ['options','answer_index','explanation'].every(k =>
    JSON.stringify(row[k]) === JSON.stringify(version[k]));
  for (const change of candidates) {
    if (matches(change.updated)) return row;
    if (matches(change.original)) return {...row, ...change.updated};
  }
  throw Error('Re-review changed upstream question in ' + bank + ': ' + row.question);
}
module.exports = {correct};
