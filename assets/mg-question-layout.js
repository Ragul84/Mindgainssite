// "Focus mode" helpers for PYQ question cards (Dec 2026).
//  - splitAsk(q): separates the final question line (the ask) from the body so the ask is never folded away.
//  - keyTerms(q): at most 3-4 sparse highlights, from real signals only: NOT/EXCEPT/INCORRECT qualifiers, the phrases the site's own
//    topic analysis matches (pyq-topic-intelligence GROUPS), Article references, acronyms and multi-word proper nouns.
//  - topicChip(q): "Subject · Topic" from the same topic analysis (stem only). null when nothing matches.
// Nothing is rewritten: every function only chooses where to put markup around the original text, so textContent is unchanged.
(function (root, create) {
  if (typeof module === 'object' && module.exports) {
    module.exports = create(require('../scripts/seo/intelligence/pyq-topic-intelligence.cjs').GROUPS);
  } else {
    root.MGQuestionLayout = create([]);
  }
})(typeof globalThis === 'object' ? globalThis : this, function (GROUPS) {
'use strict';
const TA = /[\u0B80-\u0BFF]/;
const ABBR = /(?:\b(?:No|Nos|Dr|Mr|Mrs|Ms|St|Sri|Smt|Art|Sec|vs|etc|e\.g|i\.e|viz|Vol|Fig|approx|Co|Ltd)|\b[A-Z]|\d)\.$/;
// papers where a topic chip makes sense (general studies, not language / aptitude papers)
const GS = new Set(['gs1', 'group-1', 'group-2', 'group-2a', 'group-4', 'acf']);

const ASK_START = /^(Which|What|Who|Whom|Whose|Where|When|How|Why|Select|Choose|Identify|Find|Arrange|Pick|State|Name|Give|In which|With which|By which|From which|Of the|Among|Using|Based on|Statement|Assertion|Examine|Evaluate)\b/;
const ASK_HAS = /\?\s*$|\b(correct|incorrect|true|false|code|codes|answer|option|options|sequence|order)\b[^.?!]*[:.?]?\s*$/i;
const OPENERS = /\s(?=(?:In how many of the|How many of the|Which of the (?:above|following|statements|pairs)|Which one of the|Which among|Select the (?:correct )?(?:answer|code)|Choose the (?:correct )?(?:answer|option|code)|Using the codes?|What is the|What are the|From these, which|In the recent past, which|in this context, (?:what|which))\b)/gi;
const isAsk = (x) => { const y = x.trim(); return y.length >= 12 && y.length <= 260 && (ASK_START.test(y) || /\?\s*$/.test(y)) && ASK_HAS.test(y); };
const TAMIL_ASK_END = /(?:\?|(?:கண்டறிக|தேர்ந்தெடு(?:க்கவும்|க்க|ங்கள்)?|குறிப்பிடுக|விடையளிக்க|எழுதுக)[.?!]?)\s*$/u;
function splitAsk(text) {
  const t = String(text);
  const explicit = /\s+(?=(?:Question|வினா)\s*:)/giu;
  const prompts = [...t.matchAll(explicit)];
  const prompt = prompts.at(-1);
  if (prompt && prompt.index > 80) {
    const body = t.slice(0, prompt.index).trimEnd();
    const sep = t.slice(body.length, prompt.index + prompt[0].length);
    const ask = t.slice(body.length + sep.length);
    if (ask.length >= 12 && ask.length <= 260 && !findMarkers(ask)) return { body, sep, ask };
  }
  // Tamil comprehension papers often put the actual prompt on the final line.
  const line = t.lastIndexOf('\n');
  if (line > 210 && TA.test(t.slice(line + 1))) {
    const body = t.slice(0, line).trimEnd();
    const rest = t.slice(body.length);
    const sep = rest.match(/^\s+/)[0];
    const ask = rest.slice(sep.length);
    if (ask.length >= 12 && ask.length <= 260 && TAMIL_ASK_END.test(ask) && !findMarkers(ask)) return { body, sep, ask };
  }
  // cut points: sentence ends (not abbreviations), line breaks, and the usual ask openers
  const cuts = new Set();
  const re = /([.?!:])(\s+)(?=[A-Z("\u2018\u201c\d])/g; let m;
  while ((m = re.exec(t))) { if (!ABBR.test(t.slice(Math.max(0, m.index - 8), m.index + 1))) cuts.add(m.index + 1); }
  for (const x of t.matchAll(/\n/g)) cuts.add(x.index);
  for (const x of t.matchAll(OPENERS)) cuts.add(x.index);
  for (const x of t.matchAll(/\s(?=(?:Question\s*:|வினா\s*:))/giu)) cuts.add(x.index);
  const sorted = [...cuts].filter((c) => c > 0 && c < t.length).sort((x, y) => x - y);
  if (!sorted.length) return null;
  // the ask is the last piece; "Select the correct answer using the code below:" alone is half an ask, so absorb the piece before it when that is an ask too
  let start = sorted[sorted.length - 1];
  let ask = t.slice(start).trim();
  if ((!isAsk(ask) && !/^(?:Question|வினா)\s*:/iu.test(ask)) || findMarkers(ask)) return null;
  if (/^(Select|Choose|Using|Based on)\b/.test(ask) && sorted.length > 1) { const prev = sorted[sorted.length - 2]; const pa = t.slice(prev, start).trim(); if (isAsk(pa)) { start = prev; ask = t.slice(start).trim(); } }
  const body = t.slice(0, start).replace(/\s+$/, ''), rest = t.slice(body.length);
  const mm = rest.match(/^\s+/);
  if (!body || !mm) return null;
  const sep = mm[0], askTxt = rest.slice(sep.length);
  return { body, sep, ask: askTxt };
}

const QUAL = /\b(NOT|EXCEPT|INCORRECT|FALSE|LEAST)\b|\b(incorrect|false|except)\b/g;
const ARTICLE = /\bArticle\s\d+[A-Z]?(?:\(\d+\))?/g;
const ACRO = /\b[A-Z]{2,6}\b/g;
const ACRO_SKIP = new Set(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'NOT', 'EXCEPT', 'INCORRECT', 'FALSE', 'LEAST', 'UPSC', 'TNPSC', 'MCQ', 'CSAT', 'AND', 'OR', 'THE', 'ALL', 'ONLY', 'ANY']);
const PROPER = /\b(?:[A-Z][a-z]{2,}(?:\s(?:of|the|and)\s)?(?:\s?[A-Z][a-z]{2,})+)\b/g;
const STOP = new Set(['Which', 'What', 'Who', 'Whom', 'Whose', 'Where', 'When', 'How', 'Consider', 'Statement', 'Statements', 'The', 'In', 'With', 'Match', 'Arrange', 'Select', 'Choose', 'Identify', 'Assertion', 'Reason', 'List', 'Given', 'Among', 'Both', 'Only', 'Code', 'Codes', 'Read', 'Study', 'Examine', 'Find', 'Name', 'Of', 'These', 'Those', 'This', 'That', 'Some', 'For', 'From', 'During', 'After', 'Before', 'Under', 'According', 'Why', 'Mention', 'Choose']);

function topicHits(text) {
  const out = [];
  for (const g of GROUPS) for (const [topic, re] of g.topics) {
    const rg = new RegExp(re.source, 'gi'); const hits = [];
    for (const x of text.matchAll(rg)) {
      // "article 3[6-9]" must not fire on "Article 368"
      if (/\d$/.test(x[0]) && /\d/.test(text[x.index + x[0].length] || '')) continue;
      // grow the match to whole words ("greenhouse gas" -> "greenhouse gases")
      let i = x.index, j = x.index + x[0].length;
      while (i > 0 && /[A-Za-z]/.test(text[i - 1])) i--;
      while (j < text.length && /[A-Za-z]/.test(text[j])) j++;
      hits.push({ i, s: text.slice(i, j) });
    }
    if (hits.length) out.push({ subject: g.subject, topic, hits });
  }
  return out;
}
// words that are also personal names or very generic: one such hit alone never decides a topic ("Indrajit Gupta committee" is not about the Gupta dynasty)
const WEAK = new Set(['gupta', 'maurya', 'ashoka', 'buddha', 'speaker', 'climate', 'mountain', 'plateau', 'erosion', 'taxation', 'virus', 'bacteria', 'satellite', 'drainage', 'krishna']);
function bestTopic(q) {
  if (!GS.has(q.slug) || TA.test(q.q)) return null;
  const all = topicHits(q.q).map((t) => ({ ...t, strong: new Set(t.hits.map((h) => h.s.toLowerCase()).filter((x) => !WEAK.has(x))).size, weak: new Set(t.hits.map((h) => h.s.toLowerCase())).size }))
    // keep a topic when it has a non-weak phrase, or when two different phrases of it appear
    .filter((t) => t.strong >= 1 || t.weak >= 2)
    .sort((a, b) => b.weak - a.weak || b.hits.length - a.hits.length);
  return all[0] || null;
}
function topicChip(q) { const t = bestTopic(q); return t ? { label: `${t.subject} · ${t.topic}`, subject: t.subject } : null; }
// highlights = qualifiers (NOT / EXCEPT / incorrect), Article references, and the exact phrases that put the question under its topic chip.
// Terms must sit between whitespace (or the text edge) so the page text stays identical when the DOM is split into nodes.
function keyTerms(q, max = 4) {
  const t = String(q.q);
  if (TA.test(t) || t.length < 60) return [];
  const cand = [];
  const add = (prio, re) => { for (const m of t.matchAll(re)) cand.push({ prio, s: m[0], i: m.index }); };
  add(1, QUAL); add(2, ARTICLE);
  const bt = bestTopic(q); if (bt) bt.hits.forEach((h) => cand.push({ prio: 3, s: h.s, i: h.i }));
  const ok = (c) => { const b = c.i > 0 ? t[c.i - 1] : ' ', a = c.i + c.s.length < t.length ? t[c.i + c.s.length] : ' '; return c.s.length >= 3 && /\s/.test(b) && /\s/.test(a) && !/\n/.test(c.s); };
  const seen = new Set(), picked = [];
  for (const c of cand.filter(ok).sort((a, b) => a.prio - b.prio || a.i - b.i)) {
    const key = c.s.toLowerCase();
    if (seen.has(key)) continue;
    if (picked.some((p) => c.i < p.i + p.s.length && p.i < c.i + c.s.length)) continue;
    seen.add(key); picked.push(c);
    if (picked.length >= max) break;
  }
  return picked.sort((a, b) => a.i - b.i);
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// returns html for one text chunk of the question starting at offset `off` in the full text
function markup(chunk, off, terms) {
  let out = '', pos = 0;
  for (const tm of terms) {
    if (tm.i < off || tm.i + tm.s.length > off + chunk.length) continue;
    const a = tm.i - off; out += esc(chunk.slice(pos, a)) + '<mark class="kw">' + esc(tm.s) + '</mark>'; pos = a + tm.s.length;
  }
  return out + esc(chunk.slice(pos));
}
// full h3 inner html (after the question number): body span (foldable when long) + ask span; text content equals the original text
// ---- statement blocks: "Statement I: ...", "Assertion [A]: ... Reason [R]: ...", "1. ... 2. ...", "(a) ... (b) ...", "(i) ... (ii) ..." ----
// Each marker + its text becomes its own block. The marker text stays in the DOM exactly as written ("Statement I:", "1.", "(a)").
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'], roman = ['i', 'ii', 'iii', 'iv', 'v', 'vi'];
const reasoningLabel = /^(?:Assertion|Reasons?|Reasoning|கூற்று|காரணம்)(?:\s|:)/iu;
const FAMILIES = [
  { re: /(?<=^|\s)Statement[\s-]*(I{1,3}|IV|V|VI|[1-9])\s*[:.\-\u2013)]/g, keys: [ROMAN, ['1', '2', '3', '4', '5', '6']], norm: (k) => k.toUpperCase() },
  { re: /(?<=^|\s)(Assertion|Statement|Reasoning|Reasons?)\s*(?:[\[(][A-Za-z][\])])?\s*:/gi, keys: [['ASSERTION', 'REASON']], norm: (k) => /^reason/i.test(k) ? 'REASON' : 'ASSERTION' },
  { re: /(?<=^|\s)(கூற்று|காரணம்)\s*(?:[\[(][^\])]+[\])])?\s*:/gu, keys: [['கூற்று', 'காரணம்']], norm: (k) => k },
  { re: /(?<=^|\s)கூற்று\s+(\d)\s*:/gu, keys: [['1','2','3','4','5','6']], norm: (k) => k },
  { re: /(?<=^|\s)(S1|[P-S]|S6)\s*:/g, keys: [['S1','P','Q','R','S','S6'], ['P','Q','R','S']], norm: (k) => k, complete: true },
  { re: /(?<=^|\s)(\d{1,2})[.)]\s+(?=\S)/g, keys: [['1', '2', '3', '4', '5', '6', '7', '8', '9']], norm: (k) => k },
  { re: /(?<=^|\s)\(([1-9])\)\s+(?=\S)/g, keys: [['1', '2', '3', '4', '5', '6', '7', '8', '9']], norm: (k) => k },
  { re: /(?<=^|\s)\((i{1,3}|iv|v|vi)\)\s/g, keys: [roman], norm: (k) => k },
  { re: /(?<=^|\s)\((I{1,3}|IV|V|VI)\)\s/g, keys: [ROMAN], norm: (k) => k },
  { re: /(?<=^|\s)(I{1,3}|IV|V|VI)[.)]\s/g, keys: [ROMAN], norm: (k) => k },
  { re: /(?<=^|\s)(i{1,3}|iv|v|vi)[.)]\s/g, keys: [roman], norm: (k) => k },
  { re: /(?<=^|\s)([a-e])\)\s+(?=\S)/g, keys: [['a', 'b', 'c', 'd', 'e']], norm: (k) => k },
  { re: /(?<=^|\s)\(([a-e])\)\s/g, keys: [['a', 'b', 'c', 'd', 'e']], norm: (k) => k },
  { re: /(?<=^|\s)\(([A-E])\)\s/g, keys: [['A', 'B', 'C', 'D', 'E']], norm: (k) => k },
  { re: /(?<=^|\s)\(([P-S])\)\s/g, keys: [['P', 'Q', 'R', 'S']], norm: (k) => k },
  { re: /(?<=^|\s)\(([அஆஇஈஉ])\)\s/gu, keys: [['அ', 'ஆ', 'இ', 'ஈ', 'உ']], norm: (k) => k },
];
function findFamily(t, f) {
  for (const order of f.keys) {
    const found = []; let k = 0;
    for (const m of t.matchAll(f.re)) {
      if (f.norm(m[1]) === order[k]) { found.push({ i: m.index, mk: m[0].replace(/\s+$/, ''), end: m.index + m[0].length }); k++; if (k >= order.length) break; }
    }
    if (found.length >= 2 && (!f.complete || found.length === order.length)) return found;
  }
  return null;
}
function findMarkers(t) {
  // statement / assertion lists win; otherwise take the list that starts first, so "(a) pair 1. value" lines split on (a), (b)...
  for (const f of FAMILIES.slice(0, 5)) { const r = findFamily(t, f); if (r) return r; }
  let best = null;
  for (const f of FAMILIES.slice(5)) { const r = findFamily(t, f); if (r && (!best || r[0].i < best[0].i)) best = r; }
  return best;
}
// one group: { lead:{s,off}|null, items:[{label,text,textOff}] } or null when there is no list
function parseGroup(t, off) {
  const mk = findMarkers(t); if (!mk) return null;
  const lead = t.slice(0, mk[0].i).replace(/\s+$/, '');
  const items = mk.map((m, k) => {
    const next = k + 1 < mk.length ? mk[k + 1].i : t.length;
    const raw = t.slice(m.end, next), lead = raw.length - raw.replace(/^\s+/, '').length, text = raw.replace(/^\s+|\s+$/g, '');
    let tail = null, tx = text;
    if (k === mk.length - 1) { const nl = text.indexOf('\n'); if (nl > 0 && text.slice(nl).trim()) { tx = text.slice(0, nl).replace(/\s+$/, ''); tail = { s: text.slice(nl).replace(/^\s+/, ''), off: off + m.end + lead + nl + (text.slice(nl).length - text.slice(nl).replace(/^\s+/, '').length) }; } }
    return { label: m.mk, text: tx, textOff: off + m.end + lead, tail };
  });
  return { lead: lead ? { s: lead, off } : null, items };
}
function structure(body) {
  // list columns can be joined by " — ", "--" or " | " (match-the-following); each side is parsed on its own
  const parts = []; let last = 0;
  for (const m of body.matchAll(/(?:\s(\u2014|--|\|)\s|(?<=\n)(?=List[\s-]*II\b))/g)) { parts.push({ s: body.slice(last, m.index), off: last, sep: m[1] || null }); last = m.index + m[0].length; }
  parts.push({ s: body.slice(last), off: last, sep: null });
  if (parts.length > 1) {
    const g = parts.map((p) => parseGroup(p.s, p.off));
    if (g.slice(1).some(Boolean) && g[0]) return parts.map((p, k) => ({ g: g[k], p }));
  }
  // Some matching papers put the second list on a new line without a separator.
  const matching = /\bmatch\b|பொருத்துக|பொருத்து/iu.test(body);
  const boundaries = matching ? /\s(?=\s*(?:1[.)]|\(1\)|\(P\))\s)/g : /\n(?=\s*(?:1[.)]|\(1\)|\(P\))\s)/g;
  for (const m of body.matchAll(boundaries)) {
    const left = parseGroup(body.slice(0, m.index), 0);
    const right = parseGroup(body.slice(m.index + 1), m.index + 1);
    if (left && right && /^\(?[aAஅ]\)?[.)]?$/.test(left.items[0].label)) {
      return [{ g: left, p: {} }, { g: right, p: {} }];
    }
  }
  const g = parseGroup(body, 0);
  return g ? [{ g, p: { s: body, off: 0, sep: null } }] : null;
}
function structHtml(groups, terms, pre = '') {
  if (groups.length === 2 && groups.every(({ g }) => g)) {
    const [left, right] = groups;
    const lead = left.g.lead ? `<span class="ql">${markup(left.g.lead.s, left.g.lead.off, terms)}</span> ` : '';
    const a = structHtml([{ ...left, g: { ...left.g, lead: null }, p: {} }], terms, pre);
    const b = structHtml([{ ...right, p: {} }], terms);
    return `${lead}<span class="match-lists"><span>${a}</span> <span class="gs">${esc(left.p.sep || '')}</span> <span>${b}</span></span>`;
  }
  let out = '', first = true;
  groups.forEach(({ g, p }, gi) => {
    if (!g) { out += `<span class="ql2">${markup(p.s, p.off, terms)}</span>`; }
    else {
      if (g.lead) out += `<span class="${gi ? 'ql2' : 'ql'}">${markup(g.lead.s, g.lead.off, terms)}</span> `;
      for (const it of g.items) {
        out += `<span class="it${reasoningLabel.test(it.label) ? ' ar' : ''}">${first ? pre : ''}<span class="sl">${esc(it.label)}</span> <span class="sx">${markup(it.text, it.textOff, terms)}</span></span> `;
        first = false;
        if (it.tail) out += `<span class="tr">${markup(it.tail.s, it.tail.off, terms)}</span> `;
      }
    }
    if (p.sep) out += `<span class="gs">${esc(p.sep)}</span> `;
  });
  return out.trim();
}
function optionHtml(value) {
  const text = String(value);
  const code = /^\s*(?:\([a-eஅஆஇஈஉ]\)\s*[-–:]?\s*\d+\s*){2,}\s*$/iu;
  if (!code.test(text)) return esc(text);
  const cells = text.split(/(\([a-eஅஆஇஈஉ]\)\s*[-–:]?\s*\d+)/giu).map((part, i) =>
    i % 2 ? `<span class="pc">${esc(part)}</span>` : esc(part),
  ).join('');
  return `<span class="option-code">${cells}</span>`;
}
function stemHtml(q, pre = '', post = '') {
  const t = String(q.q), terms = keyTerms(q, 4), sp = splitAsk(t);
  const body = sp ? sp.body : t, bl = body.length;
  const st = structure(body), cls = st ? 'qb bl' : 'qb';
  // a question that opens straight with a list (no lead line): the number goes inside the first item so it stays on that line
  const lead0 = st && st[0].g && st[0].g.lead, numIn = st && !lead0 && st[0].g;
  const instruction = !st && body.match(/^([^:\n]{3,190}:)[ \t]*(?=\n|["“‘])/u);
  const sourceHeading = !st && sp && body.match(/^[^\n]+\b\d{4}\s*[-–]\s*\d{4}[ \t]*\n\d+(?:\.\d+)+[^\n]+:\s*(?=\n|\S)/u);
  const inner = st ? structHtml(st, terms, numIn ? pre : '') : sourceHeading
    ? `<span class="passage-source">${pre}${markup(sourceHeading[0].trimEnd(), 0, terms)}</span> ${markup(body.slice(sourceHeading[0].length), sourceHeading[0].length, terms)}`
    : instruction
    ? `<span class="ql">${markup(instruction[1], 0, terms)}</span><span class="px">${markup(body.slice(instruction[0].length), instruction[0].length, terms)}</span>`
    : markup(body, 0, terms);
  if (numIn || sourceHeading) pre = '';
  if (!sp) {
    const fold = !!q.passage && !st && bl > 210;
    return { html: `<span class="${cls}"${fold ? ' data-f="1"' : ''}>${pre}${inner}${post}</span>`, fold, split: false, struct: !!st };
  }
  const long = !st && bl > 210, ask = markup(sp.ask, bl + sp.sep.length, terms);
  return { html: `<span class="${cls}"${long ? ' data-f="1"' : ''}>${pre}${inner}</span>${sp.sep.includes('\n') ? '\n' : ' '}<span class="qa">${ask}${post}</span>`, fold: long, split: true, struct: !!st };
}
return { splitAsk, keyTerms, topicChip, stemHtml, optionHtml, markup };
});
