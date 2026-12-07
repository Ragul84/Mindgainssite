// Builds the NCERT chapter practice pages (Class 10 pilot Dec 2026, then rolled out to other classes):
//   /ncert/<subject>/class<N>/<slug>/
// and adds a chapter list (between MG_NCERT_CHAPTERS markers) to each class hub, plus filtered lists on related subject hubs
// (e.g. /ncert/history/class6/ lists the history chapters of the Class 6 Social Science book), without touching anything else.
// Questions: assets/quiz-data/ncertv2/<subject>/class<N>/<slug>.json (MindGains practice set, not PYQ).
// Chapter copy: scripts/data/ncert-class10-chapters.json (Class 10 pilot) and scripts/data/ncert-chapters/*.json (one file per class+subject).
// Look: the PYQ v3 design (CSS, JS, hero, sections, focus-mode question cards) is taken from scripts/build-pyq.cjs so the two stay in sync.
// After running: node scripts/hide-app-links.cjs && node scripts/apply-polish.cjs
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const MGX = require('../assets/mg-explain.js');
const { exampleReady } = require('../worker/practice-eligibility.cjs');

// --- shared PYQ design: evaluate the template/helper part of build-pyq.cjs (no data, no writes) ---
const src = fs.readFileSync(path.join(__dirname, 'build-pyq.cjs'), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error('build-pyq.cjs changed: cannot find ' + a); return src.slice(i, j); };
const shared = cut('const tpl =', 'const L = ') + cut('const CSS = `', '// meta strings') + cut('// meta strings', 'const okSet');
const D = new Function('require', 'fs', 'path', 'ROOT', `${shared}; return { page, hero, btn, sec, I, esc, SITE };`)(require, fs, path, ROOT);
const { hero, btn, sec, I, esc, SITE } = D;

// groups: one per class + subject. S = { subject, name, cls, hub, up, icon, chapters, alsoHubs: [{ hub, name, ns }] }
const C10 = require('./data/ncert-class10-chapters.json');
const GROUPS = [
  { subject: 'science', name: 'Science', cls: 10, hub: '/ncert/science/class10/', up: '/ncert/science/', icon: 'atom', chapters: C10.science },
  { subject: 'maths', name: 'Maths', cls: 10, hub: '/ncert/maths/class10/', up: '/ncert/maths/', icon: 'chart', chapters: C10.maths },
];
const GDIR = path.join(__dirname, 'data', 'ncert-chapters');
if (fs.existsSync(GDIR)) for (const f of fs.readdirSync(GDIR).filter((x) => x.endsWith('.json')).sort()) GROUPS.push(JSON.parse(fs.readFileSync(path.join(GDIR, f), 'utf8')));
const onlyGroup = process.argv.find((x) => x.startsWith('--only='))?.slice('--only='.length);
const SELECTED_GROUPS = onlyGroup ? GROUPS.filter((x) => `${x.subject}-class${x.cls}` === onlyGroup) : GROUPS;
if (onlyGroup && !SELECTED_GROUPS.length) throw new Error(`Unknown NCERT chapter group: ${onlyGroup}`);
const L = 'ABCD';
const SHOW = 10; // representative questions on the page (DESIGN.md: 5-10); the full chapter set is in the shuffled round
const bankPath = (S, slug) => `/assets/quiz-data/ncertv2/${S.subject}/class${S.cls}/${slug}.json`;
const bank = (S, slug) => JSON.parse(fs.readFileSync(path.join(ROOT, bankPath(S, slug)), 'utf8'));
const QS_TAG = (fs.readFileSync(path.join(ROOT, '/ncert/science/class10/', 'index.html'), 'utf8').match(/<script src="\/assets\/quiz-search\.js[^"]*" defer><\/script>/) || ['<script src="/assets/quiz-search.js" defer></script>'])[0];

const EXTRA_CSS = `<style>
/* NCERT chapter pages: reuse PYQ v3; only the bits it does not have */
.py .prose{max-width:66ch;color:var(--ink);font:400 16.5px/1.75 Inter,sans-serif}
.py .facts{display:grid;gap:10px;max-width:70ch;margin:0;padding:0;list-style:none}
.py .facts li{position:relative;padding:14px 18px 14px 44px;border:var(--edge);border-radius:14px;background:#fff;box-shadow:var(--raise);font:400 15.5px/1.6 Inter,sans-serif;color:var(--ink)}
.py .facts li:before{content:"";position:absolute;left:18px;top:21px;width:10px;height:10px;border-radius:50%;background:linear-gradient(180deg,#1de0d4,var(--t));box-shadow:0 0 0 4px #e8f8f6}
.py .pq .ex .ans{margin:0 0 12px;font:600 16px/1.5 Inter,sans-serif;color:var(--td)}
.py .pq .ex .mg-x{margin:0}
.py .pq .qt span.lv{color:var(--td)}
.py .pn{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:0}
.py .pn a{display:block;padding:14px 18px;border:var(--edge);border-radius:14px;background:#fff;box-shadow:var(--raise);text-decoration:none;color:var(--ink)}
.py .pn a small{display:block;color:var(--mu);font:500 12.5px/1.4 Inter,sans-serif;letter-spacing:.04em;text-transform:uppercase}
.py .pn a b{display:block;margin-top:4px;font:600 15.5px/1.4 Inter,sans-serif}.py .pn a:hover b{color:var(--td)}
.py .pn a.nx{text-align:right;grid-column:2}
.py .round{margin:56px 0 0}
body.inner-v2 .py .quiz-player{margin:24px 0 0}
@media(max-width:600px){.py .pn{grid-template-columns:1fr}.py .pn a.nx{grid-column:auto;text-align:left}}
</style>`;

// Part II books (e.g. Class 7 SS gees2) restart chapter numbering at 1: such chapters carry part + pn (number printed in the book); n stays a unique running order.
const CL = (c) => (c.part ? `Part ${c.part}, Chapter ${c.pn}` : c.unit ? `Unit ${c.n}` : c.book ? `${c.book}, ${c.section || 'Chapter'} ${c.bookChapter || c.n}` : `Chapter ${c.n}`);
const CS = (c) => (c.part ? `Part ${c.part} Ch ${c.pn}` : c.unit ? `Unit ${c.n}` : c.book ? `${c.book} ${c.section || 'Ch'} ${c.bookChapter || c.n}` : `Ch ${c.n}`);
function qcard(q, i, lvl) {
  const ok = q.answer_index;
  return `<article class="pq mg-seo-question" id="q-${i}"><div class="qt" aria-hidden="true"><span class="tp">${esc(lvl)}</span><span class="yt">Practice question</span></div>` +
    `<h3><span><span class="qn">${i}.</span> ${esc(q.question)}</span></h3>` +
    `<div class="o">${q.options.map((o, k) => `<button type="button"${k === ok ? ' data-c="1"' : ''}><b>${L[k]}</b><span>${esc(o)}</span></button>`).join('')}</div>` +
    `<div class="ex" role="status"><p class="ans">Answer: ${L[ok]}. ${esc(q.options[ok])}</p>${q.explanation ? MGX.html(q.explanation) : ''}</div></article>`;
}
// a spread of difficulty for the on-page sample: easy first, then medium, then hard
function sample(qs) {
  const by = (d) => qs.filter((q) => q.difficulty === d);
  const e = by('easy'), m = by('medium'), h = by('hard');
  const pick = [...e.slice(0, 3), ...m.slice(0, 4), ...h.slice(0, 3)];
  for (const q of qs) { if (pick.length >= SHOW) break; if (!pick.includes(q)) pick.push(q); }
  const order = { easy: 0, medium: 1, hard: 2 };
  return pick.slice(0, SHOW).sort((a, b) => order[a.difficulty] - order[b.difficulty]);
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const quizPlayer = (asset) => `<section class="quiz-player" id="quiz-player" data-quiz-src="${asset}" hidden><div class="quiz-shell"><div class="quiz-status"><span data-progress>Question 1 / 20</span><span data-score>Score 0</span></div><div class="quiz-meter"><span data-meter></span></div><h2 data-question></h2><div class="quiz-options" data-options></div><div class="quiz-feedback" data-feedback hidden></div><div class="quiz-actions"><button type="button" data-next disabled>Next</button></div></div></section>`;

function chapterPage(S, c, list) {
  const K = `Class ${S.cls}`, url = `${S.hub}${c.slug}/`, b = bank(S, c.slug), all = b.questions.filter(exampleReady), shown = sample(all);
  const n = all.length;
  const title = `${c.title} ${K} MCQs with Answers (${CL(c)}) | NCERT ${S.name} | MindGains`;
  const desc = `Practise ${K} ${S.name} ${CL(c)} ${c.title} MCQs with answers and short explanations, based on the latest NCERT syllabus. Free, one question at a time.`;
  const crumbs = [['Home', '/'], ['NCERT', '/ncert/'], [S.name, S.up], [K, S.hub], [`${CS(c)}: ${c.title}`, url]];
  const sequence = S.subject === 'english' && S.cls >= 11
    ? list.filter((chapter) => (chapter.section === 'Writing Skills') === (c.section === 'Writing Skills'))
    : list;
  const position = sequence.indexOf(c);
  const prev = sequence[position - 1], next = sequence[position + 1];
  const ld = [{
    '@context': 'https://schema.org', '@type': ['LearningResource', 'Quiz'], name: `${c.title}: ${K} ${S.name} MCQs`, url: SITE + url,
    description: desc, inLanguage: 'en-IN', educationalLevel: K, learningResourceType: 'Practice questions', isAccessibleForFree: true,
    teaches: `NCERT ${K} ${S.name} ${CL(c)}: ${c.title}`, about: { '@type': 'Thing', name: c.title },
    isPartOf: { '@type': 'CollectionPage', name: `${K} ${S.name} MCQs`, url: SITE + S.hub },
    provider: { '@type': 'Organization', name: 'MindGains', url: SITE },
    hasPart: shown.map((q) => ({ '@type': 'Question', name: q.question, acceptedAnswer: { '@type': 'Answer', text: q.options[q.answer_index] } })),
  }];
  const cta = btn('#q-1', 'Start practising') + btn('#round', 'Shuffled 20-question round', 'layers', 's');
  const body =
    hero(`NCERT ${K} ${S.name} · ${CL(c)}`, `${c.title}: ${K} MCQs`,
      `Practise ${esc(c.title)} one question at a time. Tap an option to check it, then read why the answer is right.`,
      ['Chapter-based practice', 'Answer explanations', 'Latest NCERT syllabus'], cta, S.icon) +
    sec('about', 'book', 'About this chapter', `<p class="prose">${esc(c.summary)}</p>`) +
    sec('points', 'check', 'Key points to remember', `<ul class="facts">${c.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>`) +
    sec('practice', 'target', `${c.title} MCQs with answers`,
      `<div class="pwrap"><aside class="pbar" aria-label="Your progress"><div class="row"><span class="cnt" data-cnt aria-live="polite">Try the questions below and reveal answers as you go</span><button type="button" class="rv" data-reveal aria-pressed="false">${I('eye')}<span>Show answers</span></button></div><div class="trk"><span class="pfill"></span></div></aside>` +
      `<div class="qlist">${shown.map((q, k) => qcard(q, k + 1, cap(q.difficulty))).join('')}</div></div>`,
      `Try a selection below, then use the shuffled round for fresh chapter practice.`) +
    `<section class="sec round" id="round"><h2>Shuffled practice round</h2><p class="sec-n">20 questions at a time, in a new order each attempt. Explanations appear after you answer.</p>` +
    `<div class="cta">${`<button class="btn btn-p" type="button" data-start-quiz>${I('play')}<span>Start a 20-question round</span></button>`}</div>` +
    quizPlayer(bankPath(S, c.slug)) + `</section>` +
    sec('chapters', 'layers', `${K} ${S.name} chapters`,
      `<nav class="pn" aria-label="Previous and next chapter">${prev ? `<a href="${S.hub}${prev.slug}/"><small>Previous · ${CL(prev)}</small><b>${esc(prev.title)}</b></a>` : ''}${next ? `<a class="nx" href="${S.hub}${next.slug}/"><small>Next · ${CL(next)}</small><b>${esc(next.title)}</b></a>` : ''}</nav>` +
      `<div class="yr big" style="margin-top:24px">${list.map((x) => `<a href="${S.hub}${x.slug}/"${x.slug === c.slug ? ' aria-current="page"' : ''}><span class="pi">${I('book')}</span><span class="tx"><b>${x.part ? `Part ${x.part}.${x.pn}` : x.bookChapter || x.n}. ${esc(x.title)}</b></span>${I('arrow', 'go')}</a>`).join('')}</div>` +
      `<p class="note"><a href="${S.hub}">All ${K} ${S.name} MCQs</a> · <a href="${S.up}">NCERT ${S.name}</a></p>`) +
    `<p class="note" id="src">These are practice questions written by MindGains for the current NCERT ${K} ${S.name} syllabus. They are not previous year board questions. Spot a mistake? Write to <a href="mailto:contact@mindgains.ai">contact@mindgains.ai</a>.</p>`;
  let html = D.page({ url, title, desc, crumbs, body, ld });
  html = html.replace('</head>', `${EXTRA_CSS}\n</head>`).replace('</body>', `${QS_TAG}\n</body>`);
  html = html.replace(/[ \t]+$/gm, '');
  const f = path.join(ROOT, url, 'index.html'); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, html);
  return { url, n };
}

// --- hub teaser: chapter list inserted right after the hub hero; nothing else on the hub changes ---
const HUB_START = '<!-- MG_NCERT_CHAPTERS_START -->', HUB_END = '<!-- MG_NCERT_CHAPTERS_END -->';
function hubBlock(S, rows, H) {
  const chapterLink = (r) => `<li><a href="${S.hub}${r.c.slug}/"><span class="n">${r.c.part ? r.c.pn : r.c.bookChapter || r.c.n}</span><span class="t"><b>${esc(r.c.title)}</b></span></a></li>`;
  let lists = `<ol>${rows.map(chapterLink).join('')}</ol>`;
  if (!H && S.subject === 'english' && S.cls >= 11) {
    const groups = new Map();
    for (const row of rows) {
      const label = [row.c.book, row.c.section].filter(Boolean).join(' ? ');
      const chapters = groups.get(label) || [];
      chapters.push(row);
      groups.set(label, chapters);
    }
    lists = [...groups].map(([label, chapters]) =>
      `<h3>${esc(label)}</h3><ol>${chapters.map(chapterLink).join('')}</ol>`).join('');
  }
  // H: optional related hub ({ hub, name }) that lists only some chapters of this book
  const K = `Class ${S.cls}`;
  return `${HUB_START}<section class="mg-ch" aria-labelledby="mg-ch-title"><style>.mg-ch{margin:28px 0 8px}.mg-ch h2{margin:0 0 6px!important;font:600 clamp(22px,5vw,28px)/1.25 "Inter Tight",Inter,sans-serif!important;letter-spacing:-.018em}.mg-ch>p{margin:0 0 18px;color:#5b6b7c;font:400 15px/1.6 Inter,sans-serif}.mg-ch ol{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:12px;margin:0;padding:0;list-style:none}.mg-ch li{display:flex}.mg-ch li a{flex:1;display:flex;align-items:center;gap:12px;min-height:52px;padding:10px 14px;border:1px solid rgba(15,23,42,.06);border-radius:14px;background:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(15,23,42,.05),0 6px 14px -6px rgba(15,23,42,.12);color:#0d1b2a;text-decoration:none;transition:transform .18s ease,box-shadow .18s ease}.mg-ch li a:hover{transform:translateY(-2px);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 1px 2px rgba(15,23,42,.06),0 10px 20px -8px rgba(15,23,42,.16),0 18px 32px -20px rgba(0,128,120,.2)}.mg-ch .n{display:grid;place-items:center;flex:none;width:32px;height:32px;border-radius:10px;background:#e8f8f6;color:#0a6f68;font:700 14px/1 Inter,sans-serif}.mg-ch .t{flex:1;min-width:0}.mg-ch .t b{display:block;font:600 15.5px/1.35 Inter,sans-serif}</style>` +
    (H ? `<h2 id="mg-ch-title">Chapter-wise ${K} ${H.name} MCQs</h2><p>${esc(H.note || `${H.name} chapters from the NCERT ${K} ${S.name} textbook. Practise one chapter at a time, with an explanation for every answer.`)}</p>`
      : `<h2 id="mg-ch-title">Chapter-wise ${K} ${S.name} MCQs</h2><p>Practise one NCERT chapter at a time, with an explanation for every answer.</p>`) +
      `${lists}</section>${HUB_END}`;
}
function normalizedText(value) {
  return String(value ?? '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
function buildAllPractice(S, rows, H) {
  const subject = H ? H.hub.split('/')[2] : S.subject;
  const name = H ? H.name : S.name;
  const legacyFile = path.join(ROOT, 'assets', 'quiz-data', 'ncert', subject, `class${S.cls}.json`);
  const legacy = fs.existsSync(legacyFile) ? (JSON.parse(fs.readFileSync(legacyFile, 'utf8')).questions || []) : [];
  const chapterQuestions = rows.flatMap((r) => bank(S, r.c.slug).questions.filter(exampleReady).map((q) => ({ ...q, id: `rollout_${r.c.slug}_${q.id}` })));
  const accepted = new Map(), conflicts = new Set();
  const add = (question, priority) => {
    if (!exampleReady(question)) return;
    const stem = normalizedText(question.question), options = (question.options || []).map(normalizedText).sort();
    if (!stem || options.length !== 4 || options.some((x) => !x)) return;
    const key = `${stem}|${options.join('|')}`, answer = normalizedText(question.options[question.answer_index]);
    if (conflicts.has(key)) return;
    const previous = accepted.get(key);
    if (!previous) { accepted.set(key, { question, answer, priority }); return; }
    if (previous.answer !== answer) {
      // Prefer the rollout key, which was checked against the chapter source text.
      if (priority > previous.priority) accepted.set(key, { question, answer, priority });
      else if (priority === previous.priority) { accepted.delete(key); conflicts.add(key); }
      return;
    }
    if (priority > previous.priority) accepted.set(key, { question, answer, priority });
  };
  legacy.forEach((q) => add(q, 0));
  chapterQuestions.forEach((q) => add(q, 1));
  const questions = [...accepted.values()].map(({ question }, index) => ({
    ...question,
    id: question.id || `legacy_${crypto.createHash('sha256').update(`${subject}:${S.cls}:${index}:${question.question}`).digest('hex').slice(0, 12)}`,
  }));
  const asset = `assets/quiz-data/ncertv2/${subject}/class${S.cls}/all-practice.json`;
  fs.mkdirSync(path.dirname(path.join(ROOT, asset)), { recursive: true });
  fs.writeFileSync(path.join(ROOT, asset), JSON.stringify({
    title: `Class ${S.cls} ${name}: all practice`, exam: 'NCERT', subject, topic: name, cls: S.cls,
    source: 'Combined practice set: existing class-bank questions plus chapter-specific MindGains questions. Chapter sets are based on the current NCERT text; existing records retain their original provenance.',
    questions,
  }, null, 2) + '\n');
  return { asset: `/${asset}`, total: questions.length, legacy: legacy.length, chapter: chapterQuestions.length, conflicts: conflicts.size };
}
function ensureClassCard(S) {
  if (![11, 12].includes(S.cls) || !['maths', 'english'].includes(S.subject)) return;
  const f = path.join(ROOT, S.up, 'index.html');
  let html = fs.readFileSync(f, 'utf8');
  if (html.includes(`href="${S.hub}"`)) return;
  const previousClass = S.cls - 1;
  const previousCard = new RegExp(`<a class="card" href="${S.up}class${previousClass}/">[\\s\\S]*?<\\/a>`);
  const card = `<a class="card" href="${S.hub}"><span class="pill">${S.subject === 'maths' ? 'Mathematics' : esc(S.name)}</span><h2>Class ${S.cls}</h2><p>Class ${S.cls} chapter-wise NCERT ${esc(S.name)} practice.</p><div class="meta">Start practice</div></a>`;
  if (!previousCard.test(html)) throw new Error(`Class ${previousClass} card anchor missing in ${f}`);
  html = html.replace(previousCard, (match) => `${match}${card}`);
  fs.writeFileSync(f, html);
}
function ensureClassHub(S) {
  const target = path.join(ROOT, S.hub, 'index.html');
  if (fs.existsSync(target)) return;
  if (S.subject === 'english' && [11, 12].includes(S.cls)) {
    const level = `Class ${S.cls}`;
    const title = `NCERT ${level} English Chapter-wise Quizzes | MindGains`;
    const desc = `Practise NCERT ${level} English Core chapter by chapter. Check your answers and read short explanations, or play a mixed practice round.`;
    const cta = btn('#mg-ch-title', 'Chapter-wise practice') +
      `<button class="btn btn-s" type="button" data-start-quiz>${I('play')}<span>Practise all chapters</span></button>`;
    const body = hero(`NCERT ${level}`, `${level} English Quizzes`, desc, [], cta, 'book') +
      '<!-- MG_STATIC_PREVIEW_START -->' + quizPlayer(bankPath(S, 'all-practice'));
    const crumbs = [['Home', '/'], ['NCERT', '/ncert/'], ['English', S.up], [level, S.hub]];
    let html = D.page({ url: S.hub, title, desc, crumbs, body });
    html = html.replace('property="og:type" content="article"', 'property="og:type" content="website"')
      .replace('</head>', `${EXTRA_CSS}
</head>`).replace('</body>', `${QS_TAG}
</body>`);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, html.replace(/[ \t]+$/gm, ''));
    return;
  }
  if (S.subject !== 'maths' || S.cls !== 12) throw new Error(`Missing class hub ${target}`);
  const template = fs.readFileSync(path.join(ROOT, 'ncert/maths/class11/index.html'), 'utf8');
  let html = template.replaceAll('/ncert/maths/class11/', '/ncert/maths/class12/')
    .replaceAll('ncertv2/maths/class11', 'ncertv2/maths/class12')
    .replaceAll('Class 11', 'Class 12').replaceAll('Class11', 'Class12').replaceAll('class11', 'class12');
  html = html.replace(/<title>[\s\S]*?<\/title>/, '<title>NCERT Class 12 Maths Chapter-wise MCQs | MindGains</title>')
    .replace(/(<meta name="description" content=")[^"]*/, '$1Practice Class 12 NCERT Maths chapter-wise with original questions, answer explanations and interactive quizzes.')
    .replace(/(<meta property="og:title" content=")[^"]*/, '$1NCERT Class 12 Maths Chapter-wise MCQs | MindGains')
    .replace(/(<meta property="og:description" content=")[^"]*/, '$1Practice Class 12 NCERT Maths chapter-wise with original questions, answer explanations and interactive quizzes.')
    .replace(/(<meta name="twitter:title" content=")[^"]*/, '$1NCERT Class 12 Maths Chapter-wise MCQs | MindGains')
    .replace(/(<meta name="twitter:description" content=")[^"]*/, '$1Practice Class 12 NCERT Maths chapter-wise with original questions, answer explanations and interactive quizzes.');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
}
function addHub(S, rows, H) {
  if (!H) ensureClassHub(S);
  ensureClassCard(S);
  const f = path.join(ROOT, (H || S).hub, 'index.html');
  let html = fs.readFileSync(f, 'utf8');
  const block = hubBlock(S, rows, H);
  const combined = rows.length ? buildAllPractice(S, rows, H) : null;
  const a = html.indexOf(HUB_START), b = html.indexOf(HUB_END);
  if (a >= 0 && b > a) html = html.slice(0, a) + block + html.slice(b + HUB_END.length);
  else {
    const at = html.indexOf('<!-- MG_STATIC_PREVIEW_START -->');
    if (at < 0) throw new Error('hub anchor not found: ' + f);
    html = html.slice(0, at) + block + html.slice(at);
  }
  if (combined && rows.length) {
    html = html.replace(/(<section class="quiz-player" id="quiz-player" data-quiz-src=")[^"]+/, `$1${combined.asset}`);
    html = html.replace(/Question 1 \/ [\d,]+/g, 'Question 1 / 20');
    html = html.replace(/(\d[\d,]*)\s+free practice questions/g, `${combined.total.toLocaleString('en-IN')} practice questions`);
    // Class hubs may carry old hand-written counts in descriptions and the visible "full set" stat.
    // Keep these synchronized with the merged legacy + chapter bank that powers the all-practice quiz.
    const count = combined.total.toLocaleString('en-IN');
    html = html.replace(/(<b>)[\d,]+(<\/b> in the full set)/g, `$1${count}$2`);
    html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (match, open, raw, close) => {
      let data; try { data = JSON.parse(raw); } catch { return match; }
      if (data.url !== SITE + S.hub) return match;
      data.numberOfItems = combined.total;
      if (typeof data.description === 'string') data.description = data.description.replace(/^\d[\d,]*/, combined.total.toLocaleString('en-IN'));
      return open + JSON.stringify(data).replace(/</g, '\\u003c') + close;
    });
    html = html.replace(/<div class="start-wrapper(?: [^"]*)?">[\s\S]*?<\/div>/,
      `<div class="start-wrapper mg-ncert-actions"><a class="start mg-chapter-link" href="#mg-ch-title" aria-controls="mg-ch-title">Chapter-wise practice</a><button class="start" type="button" data-start-quiz aria-label="Practice all Class ${S.cls} ${esc(S.name)} quizzes"><svg class="mg-start-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13L18.5 12 8 5.5Z"/></svg><span data-start-label>Practice all Class ${S.cls} ${esc(S.name)} quizzes</span></button></div>`);
    const actionCss = `<style id="mg-ncert-actions-style">.start-wrapper.mg-ncert-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.start-wrapper.mg-ncert-actions>.start{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-height:42px;width:auto;max-width:100%;padding:9px 13px;border-radius:10px;font-size:13px;line-height:1.25;text-align:center;white-space:normal}.start-wrapper.mg-ncert-actions>.mg-chapter-link{border:1px solid #0b7a72;background:#fff;color:#0b6f68;text-decoration:none}.start-wrapper.mg-ncert-actions>.mg-chapter-link:hover{background:#eefaf8}.mg-start-icon{width:15px;height:15px;fill:currentColor;flex:none}.mg-ncert-actions [data-start-label]{display:inline!important;visibility:visible!important;opacity:1!important}.mg-ch{scroll-margin-top:24px}@media(max-width:640px){.start-wrapper.mg-ncert-actions{display:flex;flex-wrap:wrap}.start-wrapper.mg-ncert-actions>.start{width:auto;max-width:100%}}</style>`;
    if (html.includes('id="mg-ncert-actions-style"')) html = html.replace(/<style id="mg-ncert-actions-style">[\s\S]*?<\/style>/, actionCss);
    else html = html.replace('</head>', `${actionCss}</head>`);
  }
  fs.writeFileSync(f, html);
  if (combined) console.log(`  all-practice: ${combined.total} (${combined.legacy} existing + ${combined.chapter} chapter entries; ${combined.conflicts} conflicting duplicate groups withheld)`);
}

const urls = [], urls10 = [];
for (const S of SELECTED_GROUPS) {
  const list = S.chapters;
  const rows = list.map((c) => ({ c, ...chapterPage(S, c, list) }));
  addHub(S, rows);
  for (const H of S.alsoHubs || []) addHub(S, rows.filter((r) => H.ns.includes(r.c.n)), H);
  urls.push(...rows.map((r) => r.url));
  if (S.cls === 10) urls10.push(...rows.map((r) => r.url));
  console.log(`${S.subject}/class${S.cls}`, rows.map((r) => `${r.c.n}:${r.n}`).join(' '));
}
const allUrlsFile = path.join(__dirname, 'data', 'ncert-chapter-urls.json');
// A selected build may generate just one group, but these index files are global inventories.
// Recompute them from every loaded chapter manifest so a prior --only build cannot erase other groups.
const allUrls = GROUPS.flatMap((S) => S.chapters.map((c) => `${S.hub}${c.slug}/`));
fs.writeFileSync(allUrlsFile, JSON.stringify([...new Set(allUrls)], null, 1) + '\n');
const class10File = path.join(__dirname, 'data', 'ncert-class10-chapter-urls.json');
const allUrls10 = GROUPS.filter((S) => S.cls === 10).flatMap((S) => S.chapters.map((c) => `${S.hub}${c.slug}/`));
fs.writeFileSync(class10File, JSON.stringify([...new Set(allUrls10)], null, 1) + '\n');
console.log('pages', urls.length);
