// Topic-wise TNPSC PYQ pages: /pyq/tnpsc/topic/<slug>/ (e.g. "simple interest pyq tnpsc").
// Only verified rows (official final key or TNPSC answer-ticked booklet); nullified (acc) and figure (img) rows skipped.
// Page shell is cloned from an official paper page so the tap-to-check player, styles and nav stay identical.
// Also adds a "Topic-wise" section to /pyq/tnpsc/ and a link from each topic quiz page. build-pyq.cjs re-runs this.
//   node scripts/build-pyq-topics.cjs            # write
//   node scripts/build-pyq-topics.cjs --list hcf-lcm   # review one topic's questions
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const ORIGIN = 'https://mindgains.ai';
const PYQ = require('./data/pyq.json');
const FOCUS = require('./pyq-focus.cjs');
const M = require('./data/tnpsc-pyq-topics.cjs');
const { EXCLUDE, NOT_MATH } = M;
const GK = require('./data/tnpsc-pyq-topics.gk.cjs').map((t) => ({ ...t, gk: true }));
const TOPICS = [...M.TOPICS, ...GK];
const TEMPLATE = 'pyq/tnpsc/2024/group-1/index.html';
const MIN = 12;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PAPER = { 'group-1': 'Group 1', 'group-2': 'Group 2', 'group-2a': 'Group 2A', 'group-4': 'Group 4', acf: 'ACF' };
const paperName = (q) => PAPER[q.slug] || q.paper;
const id = (q) => `${q.year}/${q.slug}/${q.n}`;

function classify() {
  const by = Object.fromEntries(TOPICS.map((t) => [t.slug, []]));
  for (const q of PYQ) {
    if (q.exam !== 'tnpsc' || !['key', 'ticked'].includes(q.src) || q.acc || q.img) continue;
    if (!Array.isArray(q.opts) || !Number.isInteger(q.a) || !q.opts[q.a]) continue;
    if (EXCLUDE.has(id(q))) continue;
    const math = !NOT_MATH.test(q.q) && /\d/.test(q.q);
    const t = TOPICS.find((t) => (t.gk || math) && (!t.papers || t.papers.test(q.slug)) && !(t.skip && t.skip.has(id(q))) && t.re.test(q.q) && !(t.not && t.not.test(q.q)));
    if (t) by[t.slug].push(q);
  }
  for (const k in by) by[k].sort((a, b) => b.year - a.year || a.slug.localeCompare(b.slug) || a.n - b.n);
  return by;
}

function card(q, i) {
  const L = 'ABCDEFGH';
  const opts = q.opts.map((o, j) => `<button type="button"${j === q.a ? ' data-c="1"' : ''}><b>${L[j]}</b><span>${FOCUS.optionHtml(o)}</span></button>`).join('');
  const src = q.src === 'key' ? 'TNPSC final answer key' : 'TNPSC answer-marked booklet';
  return `<article class="pq mg-seo-question${/[\u0b80-\u0bff]/u.test(q.q) ? ' ta' : ''}" id="q-${i + 1}"><div class="qt" aria-hidden="true"><span class="yt">TNPSC ${q.year} · ${esc(paperName(q))} · Q${q.n}</span></div><h3>${FOCUS.stemHtml(q, `<span class="qn">${i + 1}.</span> `).html}</h3><div class="o">${opts}</div><div class="ex mg-x" role="status"><div class="mg-x-head"><span class="mg-x-label">Answer key</span></div><p class="mg-x-key"><b>Answer: ${L[q.a]}. ${FOCUS.optionHtml(q.opts[q.a])}</b></p><p>Source: ${src} · <a href="/pyq/tnpsc/${q.year}/${q.slug}/#q-${q.n}">full TNPSC ${q.year} ${esc(paperName(q))} paper</a></p></div></article>`;
}

function build(t, qs, all) {
  const url = `/pyq/tnpsc/topic/${t.slug}/`;
  const years = [...new Set(qs.map((q) => q.year))];
  const span = `${years[years.length - 1]}–${years[0]}`;
  const papers = [...new Set(qs.map(paperName))];
  const title = `TNPSC ${t.short || t.name} PYQ: Previous Year Questions with Answers (${span}) | MindGains`;
  const desc = `${qs.length} ${t.name.toLowerCase()} questions asked in TNPSC ${papers.slice(0, 4).join(', ')} exams (${span}), with official answers. Tap an option to check. Free.`;
  const h1 = `TNPSC ${t.name} Previous Year Questions with Answers`;
  const groups = years.map((y) => {
    const ys = qs.filter((q) => q.year === y);
    return `<p class="qg" id="y${y}">TNPSC ${y} · ${ys.length} question${ys.length > 1 ? 's' : ''}</p>` + ys.map((q) => card(q, qs.indexOf(q))).join('');
  }).join('');
  const others = TOPICS.filter((o) => o !== t && all[o.slug].length >= MIN).map((o) => `<a href="/pyq/tnpsc/topic/${o.slug}/"><b>${esc(o.name)}</b><small>${all[o.slug].length} PYQs</small></a>`).join('');
  const main = `<main class="pyqm"><nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a><span>›</span><a href="/pyq/">Previous year questions</a><span>›</span><a href="/pyq/tnpsc/">TNPSC</a><span>›</span><span>${esc(t.name)}</span></nav>
<div class="py">
<section class="topic-hero pyh"><div class="mg-liquid" aria-hidden="true"><canvas></canvas></div><div class="eyebrow-chip">TNPSC · Topic-wise PYQ</div><h1>${esc(h1)}</h1><p>Every ${esc(t.name.toLowerCase())} (${esc(t.ta)}) question asked in TNPSC ${esc(papers.join(', '))} papers from ${span}, newest first. Answers come from TNPSC's own keys. Tap an option to check it.</p><div class="meta"><span class="st"><b>${qs.length}</b> questions</span><span class="st"><b>${span}</b></span><span class="st"><b>${papers.length}</b> exams</span></div><div class="cta"><a class="btn btn-p" href="#q-1"><span>Start practising</span></a><a class="btn btn-s" href="${t.quiz}"><span>${esc(t.name)} practice quiz</span></a></div></section><div class="pwrap"><aside class="pbar" aria-label="Your progress"><div class="row"><span class="cnt" data-cnt aria-live="polite">0/${qs.length} answered · 0 correct</span><button type="button" class="rv" data-reveal aria-pressed="false"><span>Show answers</span></button></div><div class="trk"><span class="pfill"></span></div><span class="jl">Jump to</span><nav class="jump" aria-label="Jump to year">${years.map((y) => `<a href="#y${y}">${y}</a>`).join('')}</nav></aside><div class="qlist">${groups}</div></div>
<section class="sec"><h2>More TNPSC topic-wise previous year questions</h2><div class="yr chips">${others}<a href="/pyq/tnpsc/"><b>All papers</b><small>by year</small></a></div></section>
</div></main>`;
  let html = fs.readFileSync(path.join(ROOT, TEMPLATE), 'utf8');
  const s = html.indexOf('<main'), e = html.indexOf('</main>') + 7;
  html = html.slice(0, s) + main + html.slice(e);
  const ld = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', '/'], ['Previous year questions', '/pyq/'], ['TNPSC', '/pyq/tnpsc/'], [t.name, url]].map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: ORIGIN + u })) };
  html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${esc(title)}`)
    .replace(/(<meta name="twitter:description" content=")[^"]*/, `$1${esc(desc)}`)
    .replace(/(<link rel="canonical" href=")[^"]*/, `$1${ORIGIN}${url}`)
    .replace(/(<meta property="og:url" content=")[^"]*/, `$1${ORIGIN}${url}`)
    .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\s*/g, '')
    .replace('</head>', `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n</head>`);
  if (html.includes('2024/group-1') && !main.includes('2024/group-1')) {
    const left = html.slice(0, html.indexOf('<main')).match(/[^"]*2024\/group-1[^"]*/g);
    if (left) throw new Error(`template head still references the paper: ${left.join(', ')}`);
  }
  const dir = path.join(ROOT, url);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
  return url;
}

function patch(file, S, E, block, anchor) {
  const f = path.join(ROOT, file);
  if (!fs.existsSync(f)) return;
  let html = fs.readFileSync(f, 'utf8');
  if (html.includes(S)) html = html.replace(new RegExp(`${S}[\\s\\S]*?${E}`), () => S + block + E);
  else {
    const at = [].concat(anchor).map((x) => html.indexOf(x)).find((i) => i >= 0) ?? -1;
    if (at < 0) { console.warn('no anchor in', file); return; }
    html = html.slice(0, at) + S + block + E + html.slice(at);
  }
  fs.writeFileSync(f, html);
}

const all = classify();
const listArg = process.argv.indexOf('--list');
if (listArg > 0) {
  for (const q of all[process.argv[listArg + 1]]) console.log(id(q), '|', q.q.replace(/\s+/g, ' ').slice(0, 110), '|', q.opts[q.a]);
  process.exit(0);
}
const built = TOPICS.filter((t) => all[t.slug].length >= MIN).map((t) => ({ t, url: build(t, all[t.slug], all), n: all[t.slug].length }));
const chips = built.map(({ t, url, n }) => `<a href="${url}"><b>${esc(t.name)}</b><small>${n} PYQs</small></a>`).join('');
patch('pyq/tnpsc/index.html', '<!-- MG_PYQ_TOPICS_START -->', '<!-- MG_PYQ_TOPICS_END -->',
  `<section class="sec" id="topics"><h2>TNPSC previous year questions topic-wise</h2><p class="sec-n">Questions from every TNPSC paper, grouped by topic, with official answers</p><div class="yr chips">${chips}</div></section>`,
  '<section class="sec" id="g-group-1">');
for (const { t, url, n } of built) {
  patch(t.quiz.slice(1) + 'index.html', '<!-- MG_PYQ_TOPIC_LINK_START -->', '<!-- MG_PYQ_TOPIC_LINK_END -->',
    `<p class="gl-row"><a href="${url}">${n} ${esc(t.name.toLowerCase())} questions asked in TNPSC exams (PYQ) →</a></p>`,
    ['<section class="mg-seo-study"', '<section class="ibento"']);
}
console.log(built.map(({ t, n }) => `${t.slug}: ${n}`).join(', '));
