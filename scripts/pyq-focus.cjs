// "Focus mode" helpers for PYQ question cards (Dec 2026).
//  - splitAsk(q): separates the final question line (the ask) from the body so the ask is never folded away.
//  - keyTerms(q): at most 3-4 sparse highlights, from real signals only: NOT/EXCEPT/INCORRECT qualifiers, the phrases the site's own
//    topic analysis matches (pyq-topic-intelligence GROUPS), Article references, acronyms and multi-word proper nouns.
//  - topicChip(q): "Subject · Topic" from the same topic analysis (stem only). null when nothing matches.
// Nothing is rewritten: every function only chooses where to put markup around the original text, so textContent is unchanged.
const { GROUPS } = require('./seo/intelligence/pyq-topic-intelligence.cjs');
const TA = /[\u0B80-\u0BFF]/;
const ABBR = /(?:\b(?:No|Nos|Dr|Mr|Mrs|Ms|St|Sri|Smt|Art|Sec|vs|etc|e\.g|i\.e|viz|Vol|Fig|approx|Co|Ltd)|\b[A-Z]|\d)\.$/;
// papers where a topic chip makes sense (general studies, not language / aptitude papers)
const GS = new Set(['gs1', 'group-1', 'group-2', 'group-2a', 'group-4', 'acf']);

const ASK_START = /^(Which|What|Who|Whom|Whose|Where|When|How|Why|Select|Choose|Identify|Find|Arrange|Pick|State|Name|Give|In which|With which|By which|From which|Of the|Among|Using|Based on|Statement|Assertion|Examine|Evaluate)\b/;
const ASK_HAS = /\?\s*$|\b(correct|incorrect|true|false|code|codes|answer|option|options|sequence|order)\b[^.?!]*[:.?]?\s*$/i;
const OPENERS = /\s(?=(?:How many of the|Which of the (?:above|following|statements|pairs)|Which one of the|Which among|Select the (?:correct )?(?:answer|code)|Choose the (?:correct )?(?:answer|option|code)|Using the codes?|What is the|What are the)\b)/g;
const isAsk = (x) => { const y = x.trim(); return y.length >= 12 && y.length <= 260 && (ASK_START.test(y) || /\?\s*$/.test(y)) && ASK_HAS.test(y); };
function splitAsk(text) {
  const t = String(text);
  if (TA.test(t)) return null;
  // cut points: sentence ends (not abbreviations), line breaks, and the usual ask openers
  const cuts = new Set();
  const re = /([.?!:])(\s+)(?=[A-Z("\u2018\u201c\d])/g; let m;
  while ((m = re.exec(t))) { if (!ABBR.test(t.slice(Math.max(0, m.index - 8), m.index + 1))) cuts.add(m.index + 1); }
  for (const x of t.matchAll(/\n/g)) cuts.add(x.index);
  for (const x of t.matchAll(OPENERS)) cuts.add(x.index);
  const sorted = [...cuts].filter((c) => c > 0 && c < t.length).sort((x, y) => x - y);
  if (!sorted.length) return null;
  // the ask is the last piece; "Select the correct answer using the code below:" alone is half an ask, so absorb the piece before it when that is an ask too
  let start = sorted[sorted.length - 1];
  let ask = t.slice(start).trim();
  if (!isAsk(ask)) return null;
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
function stemHtml(q, pre = '', post = '') {
  const t = String(q.q), terms = keyTerms(q, 4), sp = splitAsk(t);
  if (!sp) return { html: `<span class="qb">${pre}${markup(t, 0, terms)}${post}</span>`, fold: false, split: false };
  const bl = sp.body.length, sl = sp.sep.length;
  const long = bl > 210;
  const body = markup(sp.body, 0, terms), ask = markup(sp.ask, bl + sl, terms);
  return { html: `<span class="qb"${long ? ' data-f="1"' : ''}>${pre}${body}</span>${sp.sep.includes('\n') ? '\n' : ' '}<span class="qa">${ask}${post}</span>`, fold: long, split: true };
}
module.exports = { splitAsk, keyTerms, topicChip, stemHtml, markup };
