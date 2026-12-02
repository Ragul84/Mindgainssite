// Dec 2026 polish pass (idempotent; run after any page generator, next to hide-app-links.cjs):
//  1. adds an official "PYQs" link (/pyq/) to the site header nav: header.hh .hnav (next to Quiz Hub), header.site-nav <nav>
//     and header.nav nav.navlinks / nav.links. assets/nav-mobile.js copies these links into the phone menu.
//  2. links assets/mg-polish.css (liquid glow card top (assets/mg-liquid.js), mobile rhythm, Tamil fallback) on header.hh pages and the quiz hub;
//     the ?v= is the file's hash, so re-running after a CSS change refreshes every link.
//  3. pages with Tamil question text get the Noto Sans Tamil font (unicode-range: fetched only for Tamil glyphs) + body.mg-ta.
//  4. homepage: the previous-year-papers card (between <!-- pyq-entry:start/end -->) after the exam picker.
//  5. study guide blocks (<section class="search-intent-guide">): a run of links joined by " · " (or a broken "?" separator) is wrapped
//     into .gl-chips / .gl-row so the shared CSS can render soft wrapped chips; the separator characters stay in the DOM (hidden), "?" becomes "·".
//  6. Thirukkural browse pages (class="tk" with .iyal / .chg): links assets/mg-tk.css (paal head, centred section titles, button-style adhikaram cards);
//     each .iyal gets a decorative .mg-liquid span (the Daily Dose glow, drawn by assets/mg-liquid.js) behind its title.
//  7. quiz search (assets/mg-search.js + .css + the hashed assets/mg-search-index.<hash>.json from scripts/build-search-index.cjs): /quiz/ gets the combobox form,
//     "Try" chips, the #mgs-page results section and WebSite/SearchAction JSON-LD; the homepage WebSite node gets the same SearchAction;
//     every page with #quiz-search links the css + script (the old inline search in quiz-search.js is gone). Re-links when any of the three files changes.
//   8. .mg-seo-study header: 'Class10' -> 'Class 10' in the H2, and the long intro paragraph is replaced by short stat chips (.mg-seo-meta). Idempotent; same markup as build-static-seo-content.cjs (scripts/lib/study-header.cjs). The dropped sentence is an intentional layout change; verify_page_parity allows it.
// Markup only gains links/wrappers (plus the intentional study-header rewrite); scripts/audit/verify_page_parity.py proves nothing else was lost.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const studyHeader = require('./lib/study-header.cjs');
const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', '.git', '.claude', '.wrangler', 'scripts', 'worker', 'art', 'docs']);
const V = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets/mg-polish.css'))).digest('hex').slice(0, 8);
const LV = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets/mg-liquid.js'))).digest('hex').slice(0, 8);
const CSS_LINK = `<link rel="stylesheet" href="/assets/mg-polish.css?v=${V}">`;
const TA_FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@500;600;700&display=swap">';
const TA = /[\u0B80-\u0BFF]/;
const TV = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets/mg-tk.css'))).digest('hex').slice(0, 8);
const fh = (f) => crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, f))).digest('hex').slice(0, 8);
const SIDX = fs.readdirSync(path.join(ROOT, 'assets')).filter((f) => /^mg-search-index\.[0-9a-f]{8}\.json$/.test(f));
if (SIDX.length !== 1) throw new Error('assets/mg-search-index.<hash>.json missing or duplicated - run: node scripts/build-search-index.cjs');
const S_CSS = `<link rel="stylesheet" href="/assets/mg-search.css?v=${fh('assets/mg-search.css')}">`;
const S_JS = `<script defer src="/assets/mg-search.js?v=${fh('assets/mg-search.js')}" data-index="/assets/${SIDX[0]}"></script>`;
const QS_V = '20261202_search';
const SEARCH_LD = '{"@type":"SearchAction","target":{"@type":"EntryPoint","urlTemplate":"https://mindgains.ai/quiz/?q={search_term_string}"},"query-input":"required name=search_term_string"}';
const TRY = [['photosynthesis', 'photosynthesis'], ['class 10 maths', 'Class 10 maths'], ['tnpsc group 4', 'TNPSC Group 4'], ['dpsp', 'DPSP'], ['திருக்குறள்', 'திருக்குறள்']];
const HUB_FORM = `<!--mgs-form--><form class="search mgs" action="/quiz/" method="get" role="search"><span aria-hidden="true">⌕</span><input id="quiz-search" type="search" name="q" aria-label="Search exams, subjects and topics" placeholder="Search topic, class or exam" autocomplete="off" enterkeyhint="search"><button type="submit">Search</button><div id="quiz-search-results" class="mgs-pop" hidden></div></form><div class="mgs-try"><span>Try</span>${TRY.map(([q, l]) => `<a class="mgs-chip" href="/quiz/?q=${encodeURIComponent(q)}" data-q="${q}">${l}</a>`).join('')}</div><!--/mgs-form-->`;
const HUB_LD = `<!--mgs-ld--><script type="application/ld+json">{"@context":"https://schema.org","@type":"WebSite","@id":"https://mindgains.ai/#website","url":"https://mindgains.ai/","name":"MindGains","potentialAction":${SEARCH_LD}}</script><!--/mgs-ld-->`;
const stats = { files: 0, search: 0, nav: 0, css: 0, tamil: 0, home: 0, study: 0 };

function navHh(h) {
  return h.replace(/<div class="hnav">[\s\S]*?<\/div>/, (nav) => {
    if (nav.includes('href="/pyq/"')) return nav;
    const q = nav.match(/(\s*)<a class="lnk" href="\/quiz\/">Quiz Hub<\/a>/);
    if (q) return nav.replace(q[0], `${q[0]}${q[1]}<a class="lnk" href="/pyq/">PYQs</a>`);
    const m = nav.match(/(\s*)(<span class="mg-auth-slot"|<a class="btn)/);
    if (m) return nav.replace(m[0], `${m[1]}<a class="lnk" href="/pyq/">PYQs</a>${m[0]}`);
    return nav;
  });
}
function navPlain(h) {
  return h.replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/, (nav) => nav.includes('href="/pyq/"') ? nav
    : nav.replace(/<a href="\/quiz\/">Quiz Hub<\/a>/, '$&<a href="/pyq/">PYQs</a>'));
}
function homeCard() {
  const Q = require('./data/pyq.json');
  const yrs = (qs) => { const y = qs.map((q) => q.year); return `${Math.min(...y)}–${Math.max(...y)}`; };
  const up = Q.filter((q) => q.exam === 'upsc'), tn = Q.filter((q) => q.exam === 'tnpsc');
  const ic = (p) => `<span class="pe-ic"><svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg></span>`;
  const go = '<svg class="pe-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const link = (href, icon, b, s) => `<a href="${href}">${ic(icon)}<span class="pe-t"><b>${b}</b><small>${s}</small></span>${go}</a>`;
  return `<!-- pyq-entry:start -->
  <section class="wrap sec" id="pyq">
    <div class="pyq-entry"><div class="mg-liquid" aria-hidden="true"><canvas></canvas></div>
      <div class="pe-copy"><span class="pe-k">Previous year papers</span><h2>Real UPSC and TNPSC papers, with answers</h2><p>Practise past papers question by question. Tap an option and see the answer and its source straight away.</p>
        <ul class="pe-stats"><li><b>${Q.length.toLocaleString('en-IN')}</b>questions</li><li><b>${yrs(Q)}</b>papers</li><li><b>Free</b>no sign-up</li></ul></div>
      <div class="pe-links">
        ${link('/pyq/', '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h7M8 11h5"/>', 'All previous year papers', 'TNPSC and UPSC, year by year')}
        ${link('/pyq/upsc/', '<path d="M3 21h18M4 10h16M12 3l9 6H3zM6 10v8M10 10v8M14 10v8M18 10v8"/>', 'UPSC prelims PYQs', `GS Paper I and CSAT · ${yrs(up)} · ${up.length.toLocaleString('en-IN')} questions`)}
        ${link('/pyq/tnpsc/', '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>', 'TNPSC PYQs', `Group 1, 2, 2A and 4 · ${yrs(tn)} · ${tn.length.toLocaleString('en-IN')} questions`)}
      </div>
    </div>
  </section>
  <script defer src="/assets/mg-liquid.js?v=${LV}"></script>
  <!-- pyq-entry:end -->`;
}
const SEP = /^\s*[?\u00b7|]\s*$/;
function guideP(m, inner) {
  const links = [...inner.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/g)];
  if (links.length < 2) return m;
  for (let k = 1; k < links.length; k++) if (!SEP.test(inner.slice(links[k - 1].index + links[k - 1][0].length, links[k].index))) return m;
  const first = links[0].index, last = links[links.length - 1], end = last.index + last[0].length;
  const chips = links.map((l) => l[0]).join('<i class="gs"> \u00b7 </i>');
  const lead = inner.slice(0, first).trim(), rest = inner.slice(end);
  if (!lead && !rest.replace(/[.\s]/g, '')) return `<p class="gl-row">${chips}${rest.trim() ? `<i class="gs">${rest.trim()}</i>` : ''}</p>`;
  const rm = rest.match(/^(\s*[.,;:]?)([\s\S]*)$/), tail = rm[2].trim();
  return `<p class="gl-p">${lead ? `<span class="gl-lead">${lead}</span>` : ''}<span class="gl-chips">${chips}</span>${rm[1].trim() ? `<i class="gs">${rm[1].trim()}</i>` : ''}${tail ? `<span class="gl-rest">${tail}</span>` : ''}</p>`;
}
function guide(h) {
  return h.replace(/(<section class="search-intent-guide"[^>]*>)([\s\S]*?)(<\/section>)/g, (m, a, b, z) => a + b.replace(/<p>([\s\S]*?)<\/p>/g, guideP) + z);
}
function tk(h) {
  if (!/class="tk"/.test(h) || !/class="iyal"/.test(h)) return h;
  const link = `<link rel="stylesheet" href="/assets/mg-tk.css?v=${TV}">`;
  if (/<link rel="stylesheet" href="\/assets\/mg-tk\.css[^"]*">/.test(h)) h = h.replace(/<link rel="stylesheet" href="\/assets\/mg-tk\.css[^"]*">/, link);
  else h = h.replace('</head>', `${link}\n</head>`);
  // the hub intro (h2 + two paragraphs, one a long link run) gets the same calm guide treatment as the quiz pages
  h = h.replace(/(<h2>Kural quizzes by adhikaram<\/h2>[\s\S]*?<\/p>\s*(?:<p>[\s\S]*?<\/p>\s*)*?)(?=<section class="paal")/, (m, a, off) =>
    h.slice(Math.max(0, off - 40), off).includes('search-intent-guide') ? m : `<section class="search-intent-guide">${a.trim()}</section>\n`);
  if (/class="iyal"/.test(h)) {
    h = h.replace(/<div class="iyal">(?!<span class="mg-liquid")/g, '<div class="iyal"><span class="mg-liquid" aria-hidden="true"><canvas></canvas></span>');
    const s = `<script defer src="/assets/mg-liquid.js?v=${LV}"></script>`;
    if (/<script defer src="\/assets\/mg-liquid\.js[^"]*"><\/script>/.test(h)) h = h.replace(/<script defer src="\/assets\/mg-liquid\.js[^"]*"><\/script>/, s);
    else h = h.replace('</body>', `${s}\n</body>`);
  }
  return h;
}
function search(s, rel) {
  const hub = rel === 'quiz/index.html', home = rel === 'index.html';
  if (home && !s.includes('"SearchAction"')) {
    s = s.replace(/("@type": "WebSite",[\s\S]*?"publisher": \{ "@id": "https:\/\/mindgains\.ai\/#organization" \})/, `$1,\n      "potentialAction": ${SEARCH_LD}`);
    if (!s.includes('"SearchAction"')) throw new Error('homepage WebSite node not found');
  }
  if (!hub && !s.includes('id="quiz-search"')) return s;
  if (hub) {
    if (/<!--mgs-form-->[\s\S]*?<!--\/mgs-form-->/.test(s)) s = s.replace(/<!--mgs-form-->[\s\S]*?<!--\/mgs-form-->/, () => HUB_FORM);
    else {
      const a = s.indexOf('<form class="search"'), b = s.indexOf('</form>', a) + 7;
      if (a < 0) throw new Error('quiz hub search form not found');
      s = s.slice(0, a) + HUB_FORM + s.slice(b);
    }
    if (!s.includes('id="mgs-page"')) s = s.replace('<section class="section" id="exams">', '<section id="mgs-page" aria-live="polite" hidden></section>\n<section class="section" id="exams">');
    if (/<!--mgs-ld-->[\s\S]*?<!--\/mgs-ld-->/.test(s)) s = s.replace(/<!--mgs-ld-->[\s\S]*?<!--\/mgs-ld-->/, () => HUB_LD);
    else s = s.replace('</head>', () => `${HUB_LD}\n</head>`);
  }
  if (hub && !s.includes('family=Noto+Sans+Tamil')) s = s.replace('</head>', () => `${TA_FONT}\n</head>`);
  s = s.replace(/(\/assets\/quiz-search\.js\?v=)[A-Za-z0-9_]+/g, '$1' + QS_V);   // the player file lost its old search: bust cached copies on the search pages
  s = /<link rel="stylesheet" href="\/assets\/mg-search\.css[^"]*">/.test(s) ? s.replace(/<link rel="stylesheet" href="\/assets\/mg-search\.css[^"]*">/, () => S_CSS) : s.replace('</head>', () => `${S_CSS}\n</head>`);
  s = /<script defer src="\/assets\/mg-search\.js[^"]*"[^>]*><\/script>/.test(s) ? s.replace(/<script defer src="\/assets\/mg-search\.js[^"]*"[^>]*><\/script>/, () => S_JS) : s.replace('</body>', () => `${S_JS}\n</body>`);
  return s;
}

function patch(file) {
  const src = fs.readFileSync(file, 'utf8'); let s = src;
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const hh = /<header class="hh">[\s\S]*?<\/header>/.test(s);
  s = s.replace(/<header class="hh">[\s\S]*?<\/header>/, navHh);
  s = s.replace(/<header class="(?:site-nav|nav)"[^>]*>[\s\S]*?<\/header>/, navPlain);
  if (s !== src) stats.nav++;
  s = tk(s);
  { const b4 = s; s = search(s, rel); if (s !== b4) stats.search++; }
  const hasGuide = s.includes('class="search-intent-guide"');
  if (hasGuide) s = guide(s);
  if (hh || hasGuide || rel === 'quiz/index.html') {
    const before = s;
    if (/<link rel="stylesheet" href="\/assets\/mg-polish\.css[^"]*">/.test(s)) s = s.replace(/<link rel="stylesheet" href="\/assets\/mg-polish\.css[^"]*">/, CSS_LINK);
    else s = s.replace('</head>', `${CSS_LINK}\n</head>`);
    if (s !== before) stats.css++;
    const qs = s.match(/<article class="mg-seo-question[\s\S]*?<\/article>/g) || [];
    if (qs.some((q) => TA.test(q))) {
      if (!s.includes('family=Noto+Sans+Tamil')) s = s.replace(CSS_LINK, `${TA_FONT}\n${CSS_LINK}`);
      s = s.replace(/<body class="([^"]*)"/, (m, c) => c.split(/\s+/).includes('mg-ta') ? m : `<body class="${c} mg-ta"`);
      stats.tamil++;
    }
  }
  if (rel === 'index.html') {
    const card = homeCard();
    if (/<!-- pyq-entry:start -->[\s\S]*?<!-- pyq-entry:end -->/.test(s)) s = s.replace(/<!-- pyq-entry:start -->[\s\S]*?<!-- pyq-entry:end -->/, card);
    else {
      const i = s.indexOf('<section class="wrap sec" id="exams">'), j = s.indexOf('</section>', i) + '</section>'.length;
      if (i < 0) throw new Error('homepage exam section not found');
      s = `${s.slice(0, j)}\n\n  ${card}${s.slice(j)}`;
    }
    stats.home++;
  }
  { const b4 = s; s = studyHeader.polish(s); if (s !== b4) stats.study++; }
  if (s !== src) { fs.writeFileSync(file, s); stats.files++; }
}
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!(d === ROOT && SKIP.has(e.name))) walk(path.join(d, e.name)); continue; }
    if (e.name.endsWith('.html')) patch(path.join(d, e.name));
  }
})(ROOT);
console.log(`apply-polish: v=${V}; ${stats.files} files changed; nav ${stats.nav}, css ${stats.css}, tamil ${stats.tamil}, home ${stats.home}, search ${stats.search}, study ${stats.study}`);
