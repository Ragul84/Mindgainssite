// Dec 2026 polish pass (idempotent; run after any page generator, next to hide-app-links.cjs):
//  1. adds an official "PYQs" link (/pyq/) to the site header nav: header.hh .hnav (next to Quiz Hub), header.site-nav <nav>
//     and header.nav nav.navlinks / nav.links. assets/nav-mobile.js copies these links into the phone menu.
//  2. links assets/mg-polish.css (flowing stripe, mobile rhythm, Tamil fallback) on header.hh pages and the quiz hub;
//     the ?v= is the file's hash, so re-running after a CSS change refreshes every link.
//  3. pages with Tamil question text get the Noto Sans Tamil font (unicode-range: fetched only for Tamil glyphs) + body.mg-ta.
//  4. homepage: the previous-year-papers card (between <!-- pyq-entry:start/end -->) after the exam picker.
// Markup only gains links/wrappers; scripts/audit/verify_page_parity.py proves nothing was lost.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const SKIP = new Set(['node_modules', '.git', '.claude', '.wrangler', 'scripts', 'worker', 'art', 'docs']);
const V = crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, 'assets/mg-polish.css'))).digest('hex').slice(0, 8);
const CSS_LINK = `<link rel="stylesheet" href="/assets/mg-polish.css?v=${V}">`;
const TA_FONT = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Tamil:wght@500;600;700&display=swap">';
const TA = /[\u0B80-\u0BFF]/;
const stats = { files: 0, nav: 0, css: 0, tamil: 0, home: 0 };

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
    <div class="pyq-entry"><span class="mg-flow-glow" aria-hidden="true"></span><span class="mg-flow" aria-hidden="true"></span>
      <div class="pe-copy"><span class="pe-k">Previous year papers</span><h2>Real UPSC and TNPSC papers, with answers</h2><p>Practise past papers question by question. Tap an option and see the answer and its source straight away.</p>
        <ul class="pe-stats"><li><b>${Q.length.toLocaleString('en-IN')}</b>questions</li><li><b>${yrs(Q)}</b>papers</li><li><b>Free</b>no sign-up</li></ul></div>
      <div class="pe-links">
        ${link('/pyq/', '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5"/><path d="M8 7h7M8 11h5"/>', 'All previous year papers', 'TNPSC and UPSC, year by year')}
        ${link('/pyq/upsc/', '<path d="M3 21h18M4 10h16M12 3l9 6H3zM6 10v8M10 10v8M14 10v8M18 10v8"/>', 'UPSC prelims PYQs', `GS Paper I and CSAT · ${yrs(up)} · ${up.length.toLocaleString('en-IN')} questions`)}
        ${link('/pyq/tnpsc/', '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 13l9 5 9-5"/>', 'TNPSC PYQs', `Group 1, 2, 2A and 4 · ${yrs(tn)} · ${tn.length.toLocaleString('en-IN')} questions`)}
      </div>
    </div>
  </section>
  <script>(function(){var f=document.querySelectorAll('.mg-flow,.mg-flow-glow');if(!f.length||!('IntersectionObserver' in window))return;var o=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('mg-paused',!e.isIntersecting)})});f.forEach(function(n){o.observe(n)})})();</script>
  <!-- pyq-entry:end -->`;
}
function patch(file) {
  const src = fs.readFileSync(file, 'utf8'); let s = src;
  const rel = path.relative(ROOT, file).replace(/\\/g, '/');
  const hh = /<header class="hh">[\s\S]*?<\/header>/.test(s);
  s = s.replace(/<header class="hh">[\s\S]*?<\/header>/, navHh);
  s = s.replace(/<header class="(?:site-nav|nav)"[^>]*>[\s\S]*?<\/header>/, navPlain);
  if (s !== src) stats.nav++;
  if (hh || rel === 'quiz/index.html') {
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
  if (s !== src) { fs.writeFileSync(file, s); stats.files++; }
}
(function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.isDirectory()) { if (!(d === ROOT && SKIP.has(e.name))) walk(path.join(d, e.name)); continue; }
    if (e.name.endsWith('.html')) patch(path.join(d, e.name));
  }
})(ROOT);
console.log(`apply-polish: v=${V}; ${stats.files} files changed; nav ${stats.nav}, css ${stats.css}, tamil ${stats.tamil}, home ${stats.home}`);
