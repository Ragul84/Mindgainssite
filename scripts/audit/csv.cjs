'use strict';
// Minimal RFC-4180 CSV reader/writer (quoted fields, embedded commas/newlines). No dependencies.
function parse(text) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(f); f = ''; }
    else if (c === '\n') { row.push(f); rows.push(row); row = []; f = ''; }
    else if (c !== '\r') f += c;
  }
  if (f || row.length) { row.push(f); rows.push(row); }
  const head = rows.shift() || [];
  return rows.filter((r) => r.length > 1 || r[0]).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i] ?? ''])));
}
const cell = (v) => { const s = String(v ?? ''); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
function stringify(rows, fields) {
  fields = fields || Object.keys(rows[0] || {});
  return [fields.join(','), ...rows.map((r) => fields.map((k) => cell(r[k])).join(','))].join('\n') + '\n';
}
module.exports = { parse, stringify };
