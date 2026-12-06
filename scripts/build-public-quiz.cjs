#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const reviewed = require('./quiz-review/progress.json');
// Verified corrections are replayed on every pull so a fresh Redis read can never reintroduce a fixed
// answer. Identity is the content signature, not the row position (Redis order drifts).
const corrections = require('./lib/question-corrections.cjs');
const LEDGER = corrections.load();
const CONFLICTS = [];
const INGEST_REJECTS = [];
const { verifiedRedisKey } = require('./audit/redis_factcheck.cjs');
const { policyOf } = require('../worker/practice-eligibility.cjs');
const REDIS_FACTCHECK = [];
// A kept (reviewed) row takes the verified upstream key when no ledger entry covers it and policy does not hold it.
function fromVerifiedUpstream(row, verified) {
  if (!row || !Array.isArray(row.options) || !verified.size) return row;
  const sig = corrections.signature({ question: corrections.stemOf(row), options: row.options });
  const v = verified.get(sig);
  if (!v || LEDGER.bySig.has(sig) || policyOf(row) !== 'ok') return row;
  const target = row.options.findIndex((o) => String(o).trim().replace(/\s+/g, ' ') === String(v.answer_text).trim().replace(/\s+/g, ' '));
  if (target < 0 || target === row.answer_index) return row;
  return { ...row, answer_index: target, explanation: v.explanation };
}
function correct(row, bank) {
  const r = corrections.apply(row, LEDGER);
  if (r.kind === 'conflict') CONFLICTS.push({ bank, entry: r.entry.id, reason: r.reason, stem: row.question });
  return r.kind === 'applied' ? r.row : row;
}
// --snapshot <redis-snapshot.json.gz>: regenerate offline from a read-only snapshot (scripts/audit/redis_snapshot.cjs).
const SNAPSHOT_ARG = process.argv.indexOf('--snapshot');
const SNAPSHOT = SNAPSHOT_ARG > 0 ? JSON.parse(require('zlib').gunzipSync(fs.readFileSync(process.argv[SNAPSHOT_ARG + 1]))) : null;
const ENV_PATH = process.env.MINDGAINS_ENV || path.join(ROOT, '.env');
const SITE_URL = (process.env.BASE_URL || process.env.SITE_URL || 'https://mindgains.ai').replace(/\/$/, '');

// Round-2 SEO title/H1/description overrides (scripts/seo/apply-round2-overrides.cjs).
// Keyed by canonical pathname. Applied on top of the generated defaults so a rebuild
// does not revert the keyword-mapped metadata. Metadata only — no route/canonical change.
let SEO_OVERRIDES = {};
try {
  SEO_OVERRIDES = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/seo/round2-title-overrides.json'), 'utf8'));
} catch { SEO_OVERRIDES = {}; }

function readEnv(file) {
  const out = {};
  if (!fs.existsSync(file)) return out;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (!line || line.trim().startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i > 0) out[line.slice(0, i)] = line.slice(i + 1);
  }
  return out;
}

const env = { ...readEnv(ENV_PATH), ...process.env };
const REDIS_URL = env.UPSTASH_REDIS_REST_URL || env.EXPO_PUBLIC_UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = env.UPSTASH_REDIS_REST_TOKEN || env.EXPO_PUBLIC_UPSTASH_REDIS_REST_TOKEN;
const EXAMS = {
  upsc: { name: 'UPSC', desc: 'Union Public Service Commission prelims practice', color: '#37e0ff' },
  tnpsc: { name: 'TNPSC', desc: 'Tamil Nadu Public Service Commission practice', color: '#00d4c7' },
  ssc: { name: 'SSC', desc: 'CGL, CHSL, MTS, CPO and GD practice', color: '#f59e0b' },
  rrb: { name: 'Railway', desc: 'RRB NTPC, Group D, ALP and JE practice', color: '#f43f5e' },
  samacheer: { name: 'Samacheer', desc: 'Tamil Nadu school curriculum quizzes', color: '#6366f1' },
  ncert: { name: 'NCERT', desc: 'Class 6 to 12 NCERT foundation quizzes', color: '#f97316' },
};

const EXAM_HUBS = {
  upsc: '/upsc/',
  tnpsc: '/tnpsc/',
  ssc: '/ssc/',
  ncert: '/ncert/',
  samacheer: '/samacheer/',
};

function canonicalPracticePath(examId, subjectId = null, topicSlug = null) {
  const parts = [examId];
  if (subjectId) parts.push(subjectId);
  if (topicSlug) parts.push(topicSlug);
  return `/${parts.join('/')}/`;
}

function legacyQuizPath(examId, subjectId = null, topicSlug = null) {
  const parts = ['quiz', examId];
  if (subjectId) parts.push(subjectId);
  if (topicSlug) parts.push(topicSlug);
  return `/${parts.join('/')}/`;
}

const SUBJECT_NAMES = {
  maths: 'Mathematics',
  quant: 'Quantitative Aptitude',
  history: 'History',
  geography: 'Geography',
  polity: 'Polity',
  economics: 'Economy',
  economy: 'Economy',
  science: 'Science',
  environment: 'Environment',
  english: 'English',
  tamil: 'Tamil',
  reasoning: 'Reasoning',
  current_affairs: 'Current Affairs',
  physics: 'Physics',
  chemistry: 'Chemistry',
  biology: 'Biology',
  computer: 'Computer Science',
  banking: 'Banking Awareness',
  csat_quant: 'CSAT Quantitative Aptitude',
  csat_english: 'CSAT Comprehension',
};

function htmlEscape(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function attr(value) {
  return htmlEscape(value).replace(/\n/g, ' ');
}

function slugText(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'quiz';
}

function titleize(value) {
  return String(value || '')
    .replace(/_/g, '-')
    .split('-')
    .filter(Boolean)
    .map((word) => {
      const upper = { dpsp: 'DPSP', gk: 'GK', rbi: 'RBI', isro: 'ISRO', ncert: 'NCERT', tnpsc: 'TNPSC', upsc: 'UPSC', ssc: 'SSC', rrb: 'RRB', si: 'SI', ci: 'CI', di: 'DI' };
      return upper[word] || word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join(' ');
}

function cleanSubject(key) {
  const normalized = String(key || '').replace(/-/g, '_');
  return SUBJECT_NAMES[normalized] || titleize(key);
}


// Match-the-following questions keep their left column in `pairs`; the options alone are just the right column.
// Build a real "List I / List II" question with code options (one correct order, three near-miss orders),
// or return null when the pairs cannot be scored cleanly (repeated answers, fewer than 2 or more than 5 pairs).
function matchToQuestion(parsed) {
  const P = (Array.isArray(parsed.pairs) ? parsed.pairs : []).filter((p) => p && p.left && p.right)
    .map((p) => [String(p.left).trim(), String(p.right).trim().replace(/\.$/, '')]);
  if (!/\bmatch|\bpair/i.test(String(parsed.question || parsed.question_text || ''))) return null; // pairs that belong to some other question
  if (/pairs\s*:|\[\s*\{|options\s*:\s*\[/i.test(String(parsed.question || parsed.question_text || ''))) return null; // raw data pasted into the question
  const n = P.length, low = (a) => a.map((x) => x.toLowerCase());
  if (n < 2 || n > 5 || new Set(low(P.map((p) => p[0]))).size !== n || new Set(low(P.map((p) => p[1]))).size !== n) return null;
  if (P.some(([a, b]) => a.length > 80 || b.length > 80)) return null;
  // text the game would read as a list marker ("e.g.", "Inc.", "(a)", "2.5") cannot be shown safely
  const MARK = /(^|[\s\/(;,:|])([A-Fa-f]|[1-6])[.)]/;
  if (P.some(([a, b]) => MARK.test(a) || MARK.test(b))) return null;
  let h = 2166136261; for (const ch of String(parsed.question || parsed.question_text || '')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const rnd = () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296);
  const order = [...Array(n).keys()].sort(() => rnd() - 0.5);            // order[j] = pair shown at List II position j
  const key = P.map((_, i) => order.indexOf(i));
  const perms = (a) => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])));
  const diff = (p) => p.filter((v, i) => v !== key[i]).length;
  const wrong = perms([...Array(n).keys()]).filter((p) => diff(p) > 0).sort((a, b) => diff(a) - diff(b) || rnd() - 0.5).slice(0, n > 2 ? 3 : 1);
  const at = h % (wrong.length + 1), choices = [...wrong.slice(0, at), key, ...wrong.slice(at)];
  const L = 'ABCDE', code = (perm) => perm.map((v, i) => `${L[i]}-${v + 1}`).join(', ');
  // keep only the instruction: anything from an embedded list onwards ("1. Metallurgy …", "Column I …") is rebuilt below
  const stem = (String(parsed.question || parsed.question_text || '').split(/\s(?:\(?[1-6A-Fa-f][.)]|\((?:i{1,3}|iv|v)\)|list\s*-?\s*i\b|column\s*-?\s*(?:i|[a-f])\b)/i)[0].trim().replace(/[\s.:,;|-]+$/, '') || 'Match List I with List II') + ':';
  return {
    question: `${stem} List I ${P.map((p, i) => `${L[i]}. ${p[0]}`).join(' ')} List II ${order.map((k, j) => `${j + 1}. ${P[k][1]}`).join(' ')}`,
    options: choices.map(code), answer_index: at,
    explanation: P.map(([a, b]) => `${a} – ${b}`).join('; ') + '.',
    difficulty: String(parsed.difficulty || '').trim(),
  };
}

function normalizeQuestion(raw) {
  let parsed = raw;
  try {
    parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    throw new Error('Malformed question JSON');
  }
  if (!parsed || typeof parsed !== 'object') throw new Error('Missing question object');
  if (String(parsed.question_type || '').toLowerCase() === 'match') return matchToQuestion(parsed);
  const question = parsed.question_text || parsed.question || parsed.prompt || parsed.passage;
  const options = Array.isArray(parsed.options) ? parsed.options : [];
  // Not a multiple-choice row (fill_blank, short answer, ...): the website player cannot serve it.
  if (!options.length) return null;
  // Same precedence as the app (utils/redisService.ts): numeric correct_answer, then answer_index.
  // The snapshot of 26 Nov 2026 has no row where both are numeric and disagree (REDIS_DRIFT.json).
  const answerIndex = Number.isInteger(parsed.correct_answer) ? parsed.correct_answer : Number.isInteger(parsed.answer_index) ? parsed.answer_index : Number.isInteger(parsed.correctIndex) ? parsed.correctIndex : -1;
  if (!question || options.length < 2 || answerIndex < 0 || answerIndex >= options.length) throw new Error('Incomplete question or invalid answer index');
  if (options.some(x => !(typeof x === 'string' || Number.isFinite(x)) || !String(x).trim())) throw new Error('Empty or invalid option: ' + question);
  const text = String(question).trim();
  if (!text || /textbook|publisher|qr code|answer key|preface|foreword/i.test(text)) return null;
  return {
    question: text,
    options: options.map((x) => String(x).trim()),
    answer_index: answerIndex,
    explanation: String(parsed.explanation || parsed.reason || parsed.solution || '').trim(),
    difficulty: String(parsed.difficulty || '').trim(),
  };
}

async function redis(...args) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + REDIS_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) throw new Error('Redis ' + res.status + ': ' + text);
  const json = JSON.parse(text);
  return json.result;
}

async function scanKeys(pattern) {
  if (SNAPSHOT) return Object.keys(SNAPSHOT.keys).filter((k) => k.startsWith(pattern.replace(/\*$/, ''))).sort();
  const keys = [];
  let cursor = '0';
  do {
    const result = await redis('SCAN', cursor, 'MATCH', pattern, 'COUNT', '1000');
    cursor = String(result[0]);
    keys.push(...result[1]);
  } while (cursor !== '0');
  return [...new Set(keys)].sort();
}

function parseQuizKey(key) {
  const prefix = 'quiz:subject:';
  if (!key.startsWith(prefix)) return null;
  const parts = key.slice(prefix.length).split(':');
  if (parts.length < 3) return null;
  const subjectKey = parts[0];
  const exam = parts[1];
  const topicId = parts.slice(2).join('-');
  if (!EXAMS[exam]) return null;
  return { key, subjectKey, exam, topicId };
}

function canonical(pathname) {
  return SITE_URL + pathname;
}

function iconMeta() {
  return `<link rel="icon" href="/favicon.ico" sizes="any" />
<link rel="icon" type="image/png" sizes="16x16" href="/assets/icons/favicon-16.png" />
<link rel="icon" type="image/png" sizes="32x32" href="/assets/icons/favicon-32.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="manifest" href="/site.webmanifest" />
<meta name="theme-color" content="#37e0ff" />`;
}

function pageShell({ title, description, pathname, body, crumbs = [] }) {
  const url = canonical(pathname);
  const crumbItems = [{ name: 'Home', url: SITE_URL + '/' }, { name: 'Quiz Hub', url: SITE_URL + '/quiz/' }, ...crumbs];
  const breadcrumbJson = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbItems.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  };
  const orgJson = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'MindGains',
    url: SITE_URL,
    slogan: "India's daily learning habit",
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${htmlEscape(title)}</title>
<meta name="description" content="${attr(description)}" />
<link rel="canonical" href="${attr(url)}" />
<meta property="og:type" content="website" />
<meta property="og:title" content="${attr(title)}" />
<meta property="og:description" content="${attr(description)}" />
<meta property="og:url" content="${attr(url)}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${attr(title)}" />
<meta name="twitter:description" content="${attr(description)}" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Barlow:wght@300;400;500;600&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet" />
<link rel="stylesheet" href="/assets/quiz-hub.css" />
${iconMeta()}
<script type="application/ld+json">${JSON.stringify(orgJson)}</script>
<script type="application/ld+json">${JSON.stringify(breadcrumbJson)}</script>
</head>
<body>
<div class="bg"></div>
<header class="site-nav">
  <a class="brand" href="/">MindGains</a>
  <nav><a href="/quiz/">Quiz Hub</a><a href="/#join">Waitlist</a></nav>
</header>
<main>${body}</main>
<script src="/assets/quiz-search.js" defer></script>
</body>
</html>`;
}

function writePage(pathname, html, urls) {
  const out = path.join(ROOT, pathname.replace(/^\//, ''), 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html, 'utf8');
  urls.push(pathname.endsWith('/') ? pathname : pathname + '/');
}

function redirectPage(pathname, target) {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>MindGains</title>
<meta http-equiv="refresh" content="0; url=${attr(target)}" />
<link rel="canonical" href="${attr(target)}" />
<script>location.replace(${JSON.stringify(target)});</script>
</head>
<body>
<p>Redirecting to <a href="${attr(target)}">${htmlEscape(target)}</a>...</p>
</body>
</html>`;
  const out = path.join(ROOT, pathname.replace(/^\//, ''), 'index.html');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html, 'utf8');
}

function writeCanonicalAndLegacy(urls, canonicalPath, legacyPath, html, legacyTarget) {
  writePage(canonicalPath, html, urls);
  if (legacyPath && legacyTarget) redirectPage(legacyPath, legacyTarget);
}

function statLine(items) {
  const topics = items.length;
  const questions = items.reduce((sum, item) => sum + item.questions.length, 0);
  return { topics, questions };
}

function searchBox() {
  return `<section class="search-panel">
    <label for="quiz-search">Search exams, subjects, topics</label>
    <input id="quiz-search" type="search" autocomplete="off" placeholder="Try DPSP, photosynthesis, percentage, class 10 science" />
    <div id="quiz-search-results" class="search-results" hidden></div>
  </section>`;
}

function cards(items) {
  return `<div class="grid">${items.map((item) => `<a class="card" href="${attr(item.href)}">
    <span class="pill">${htmlEscape(item.kicker || '')}</span>
    <h2>${htmlEscape(item.title)}</h2>
    <p>${htmlEscape(item.copy || '')}</p>
    <div class="meta">${htmlEscape(item.meta || '')}</div>
  </a>`).join('')}</div>`;
}

function writeQuizData(examId, subjectId, topicSlug, topic, questions) {
  const rel = `/assets/quiz-data/${examId}/${subjectId}/${topicSlug}.json`;
  const out = path.join(ROOT, rel.replace(/^\//, ''));
  if (reviewed[`${examId}/${subjectId}/${topicSlug}`] && fs.existsSync(out)) {
    // Reviewed sets: `questions` are the curated rows of this very file (same order and length) with the ledger and
    // gated upstream keys replayed (see main). Write back only those rows; every other field of the file is kept.
    // Before 2026-12-02 this returned early, so ledger and verified Redis key fixes never reached reviewed banks.
    const cur = JSON.parse(fs.readFileSync(out, 'utf8'));
    if (!Array.isArray(cur.questions) || cur.questions.length !== questions.length) throw new Error('reviewed set changed shape: ' + rel);
    if (JSON.stringify(cur.questions) !== JSON.stringify(questions)) { fs.writeFileSync(out, JSON.stringify({ ...cur, questions }), 'utf8'); console.log('reviewed set: keys replayed', rel); }
    else console.log('keep reviewed set', rel);
    return rel;
  }
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify({
    title: `${topic.topicName} Quiz`,
    exam: EXAMS[examId].name,
    subject: topic.subjectName,
    topic: topic.topicName,
    questions,
  }), 'utf8');
  return rel;
}

function updateHomeLink() {
  const home = path.join(ROOT, 'index.html');
  if (!fs.existsSync(home)) return;
  let html = fs.readFileSync(home, 'utf8');
  if (!html.includes('.nav-links')) {
    html = html.replace("  .tag{font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#c9d2e3;border:1px solid rgba(255,255,255,.16);padding:7px 13px;border-radius:999px}", "  .tag{font-size:11px;letter-spacing:1.5px;text-transform:uppercase;color:#c9d2e3;border:1px solid rgba(255,255,255,.16);padding:7px 13px;border-radius:999px}\n  .nav-links{display:flex;align-items:center;gap:12px;font-size:13px;color:#c9d2e3}\n  .nav-links a{color:#dffbff;text-decoration:none;border:1px solid rgba(55,224,255,.28);background:rgba(55,224,255,.08);padding:8px 12px;border-radius:999px;transition:.18s}\n  .nav-links a:hover{border-color:rgba(55,224,255,.65);background:rgba(55,224,255,.14)}");
  }
  if (!html.includes('href="/quiz/"')) {
    html = html.replace('<nav>\n  <div class="brand">MindGains</div>\n</nav>', '<nav>\n  <div class="brand">MindGains</div>\n  <div class="nav-links"><a href="/quiz/">Quiz Hub</a></div>\n</nav>');
  }
  fs.writeFileSync(home, html, 'utf8');
}

async function main() {
  if (!SNAPSHOT && (!REDIS_URL || !REDIS_TOKEN)) throw new Error('Missing Upstash Redis REST URL/token');
  const urls = [];
  const keys = (await scanKeys('quiz:subject:*')).map(parseQuizKey).filter(Boolean);
  const topicEntries = [];
  for (const item of keys) {
    const subjectId = slugText(item.subjectKey);
    const topicSlug = slugText(item.topicId);
    const bank = `assets/quiz-data/${item.exam}/${subjectId}/${topicSlug}.json`;
    const snapshot = path.join(ROOT, bank);
    const keep = reviewed[`${item.exam}/${subjectId}/${topicSlug}`] && fs.existsSync(snapshot);
    const upstream = SNAPSHOT ? SNAPSHOT.keys[item.key].rows : await redis('LRANGE',item.key,0,-1);
    // Reviewed sets keep their curated rows (order, ids, explanations), but a key re-verified upstream by the math
    // recompute (fact_check math-recompute-*) must still reach the site. Only rows that pass the shared gate in
    // scripts/audit/redis_factcheck.cjs are taken; the ledger wins over Redis and held questions are never touched.
    const verifiedUpstream = new Map();
    upstream.forEach((raw, index) => {
      const v = verifiedRedisKey(raw);
      if (!v) return;
      REDIS_FACTCHECK.push({ redis_key: item.key, redis_index: index, stem: v.question, options: JSON.stringify(v.options), answer_text: v.answer_text, explanation: v.explanation, fact_check: v.fact_check });
      if (keep) verifiedUpstream.set(corrections.signature({ question: v.question, options: v.options }), v);
    });
    const questions = keep ? JSON.parse(fs.readFileSync(snapshot,'utf8')).questions.map((q) => (q && !q.retired ? correct(fromVerifiedUpstream(q, verifiedUpstream), bank) : q))
      : upstream.map((row,index) => {
          try {
            const parsed = normalizeQuestion(row);
            return parsed && correct(parsed, bank);
          } catch (error) {
            // A row with no usable answer key cannot be served or scored; record it and leave it out.
            if (/invalid answer index/.test(error.message)) { INGEST_REJECTS.push({ bank, upstream_row: index + 1, reason: error.message }); return null; }
            throw new Error(`${bank} upstream row ${index+1}: ${error.message}`);
          }
        }).filter(Boolean);
    if (!questions.length) continue;
    topicEntries.push({
      ...item,
      subjectId,
      subjectName: cleanSubject(item.subjectKey),
      topicSlug,
      topicName: titleize(item.topicId),
      questions,
      difficulty: questions.find((q) => q.difficulty)?.difficulty || 'mixed',
    });
  }

  // Every verified upstream key seen in a reviewed set; build_ledger.cjs (source 6) turns these into ledger entries
  // so verify_history.cjs can explain each published change.
  fs.writeFileSync(path.join(ROOT, 'scripts/audit/REDIS_FACTCHECK.csv'), require('./audit/csv.cjs').stringify(REDIS_FACTCHECK, ['redis_key', 'redis_index', 'stem', 'options', 'answer_text', 'explanation', 'fact_check']));
  fs.writeFileSync(path.join(ROOT, 'scripts/audit/INGEST_REJECTS.csv'), require('./audit/csv.cjs').stringify(INGEST_REJECTS, ['bank', 'upstream_row', 'reason']));
  // Fail before writing anything if a verified correction no longer fits its upstream row.
  if (CONFLICTS.length) {
    fs.writeFileSync(path.join(ROOT, 'scripts/audit/CORRECTION_CONFLICTS.csv'), require('./audit/csv.cjs').stringify(CONFLICTS, ['bank', 'entry', 'reason', 'stem']));
    throw new Error(`${CONFLICTS.length} correction conflicts; see scripts/audit/CORRECTION_CONFLICTS.csv. Nothing was written.`);
  }

  const byExam = new Map();
  for (const t of topicEntries) {
    if (!byExam.has(t.exam)) byExam.set(t.exam, []);
    byExam.get(t.exam).push(t);
  }

  const searchIndex = [];

  const totalQuestions = topicEntries.reduce((sum, t) => sum + t.questions.length, 0);
  const homeCards = Object.entries(EXAMS)
    .filter(([id]) => byExam.has(id))
    .map(([id, exam]) => {
      const s = statLine(byExam.get(id));
      return { title: exam.name, kicker: 'Exam', copy: exam.desc, meta: `${s.topics.toLocaleString('en-IN')} topics · ${s.questions.toLocaleString('en-IN')} questions`, href: EXAM_HUBS[id] || `/${id}/` };
    });

  urls.push('/quiz/');
  searchIndex.push({ title: 'Quiz Hub', type: 'Hub', url: '/quiz/', copy: 'Search exams, subjects and topics.' });

  for (const [examId, entries] of byExam) {
    const exam = EXAMS[examId];
    const subjectMap = new Map();
    for (const t of entries) {
      if (!subjectMap.has(t.subjectId)) subjectMap.set(t.subjectId, []);
      subjectMap.get(t.subjectId).push(t);
    }
    const s = statLine(entries);
    const subjectCards = [...subjectMap.entries()].map(([subjectId, list]) => {
      const st = statLine(list);
      const first = list[0];
      return { title: first.subjectName, kicker: exam.name, copy: `${first.subjectName} practice for ${exam.name}.`, meta: `${st.topics} topics · ${st.questions.toLocaleString('en-IN')} questions`, href: canonicalPracticePath(examId, subjectId) };
    });
    searchIndex.push({ title: exam.name, type: 'Exam', url: EXAM_HUBS[examId] || `/${examId}/`, copy: exam.desc });

    for (const [subjectId, list] of subjectMap) {
      const subjectName = list[0].subjectName;
      const topicCards = list.map((t) => ({
        title: t.topicName,
        kicker: subjectName,
        copy: `${t.topicName} quiz questions for ${exam.name}.`,
        meta: 'Start practice',
        href: canonicalPracticePath(examId, subjectId, t.topicSlug),
      }));
      const st = statLine(list);
      const canonicalSubjectPath = canonicalPracticePath(examId, subjectId);
      const legacySubjectPath = legacyQuizPath(examId, subjectId);
      const sOv = SEO_OVERRIDES[canonicalSubjectPath] || {};
      writeCanonicalAndLegacy(urls, canonicalSubjectPath, legacySubjectPath, pageShell({
        title: sOv.title || `${exam.name} ${subjectName} Quizzes | MindGains`,
        description: sOv.description || `${st.questions.toLocaleString('en-IN')} ${exam.name} ${subjectName} MCQs across ${st.topics} topics.`,
        pathname: canonicalSubjectPath,
        crumbs: [{ name: exam.name, url: canonical(EXAM_HUBS[examId] || `/${examId}/`) }, { name: subjectName, url: canonical(canonicalSubjectPath) }],
        body: `<section class="hero compact"><p class="eyebrow">${htmlEscape(exam.name)} · ${htmlEscape(subjectName)}</p><h1>${htmlEscape(sOv.h1 || `${subjectName} Quizzes`)}</h1><p>Choose a focused topic and practice all available questions.</p></section>${searchBox()}<section>${cards(topicCards)}</section>`,
      }), canonicalSubjectPath);
      searchIndex.push({ title: `${exam.name} ${subjectName}`, type: 'Subject', url: canonicalSubjectPath, copy: `${st.topics} topics.` });

      for (const t of list) {
        const related = list.filter((x) => x !== t).slice(0, 6).map((x) => ({ title: x.topicName, href: canonicalPracticePath(examId, subjectId, x.topicSlug) }));
        const dataPath = writeQuizData(examId, subjectId, t.topicSlug, t, t.questions);
        const canonicalTopicPath = canonicalPracticePath(examId, subjectId, t.topicSlug);
        const legacyTopicPath = legacyQuizPath(examId, subjectId, t.topicSlug);
        const tOv = SEO_OVERRIDES[canonicalTopicPath] || {};
        writeCanonicalAndLegacy(urls, canonicalTopicPath, legacyTopicPath, pageShell({
          title: tOv.title || require('./seo/mcq-quiz-titles.cjs').mcqQuizTitle(t.topicName, exam.name, subjectName).title,
          description: tOv.description || `Practice ${t.questions.length.toLocaleString('en-IN')} ${t.topicName} MCQs for ${exam.name}. Shuffle questions, answer one at a time, and review explanations.`,
          pathname: canonicalTopicPath,
          crumbs: [
            { name: exam.name, url: canonical(EXAM_HUBS[examId] || `/${examId}/`) },
            { name: subjectName, url: canonical(canonicalSubjectPath) },
            { name: t.topicName, url: canonical(canonicalTopicPath) },
          ],
          body: `<section class="topic-hero"><p class="eyebrow">${htmlEscape(exam.name)} · ${htmlEscape(subjectName)}</p><h1>${htmlEscape(tOv.h1 || require('./seo/mcq-quiz-titles.cjs').mcqQuizTitle(t.topicName, exam.name, subjectName).h1)}</h1><p>Practice ${htmlEscape(t.topicName)} one question at a time. Every attempt is shuffled, explanations appear after you answer, and mistakes are saved for review in this session.</p><button class="start" type="button" data-start-quiz>Start Quiz</button></section><section class="quiz-player" id="quiz-player" data-quiz-src="${attr(dataPath)}" hidden><div class="quiz-shell"><div class="quiz-status"><span data-progress>Question 1 / ${t.questions.length}</span><span data-score>Score 0</span></div><div class="quiz-meter"><span data-meter></span></div><h2 data-question></h2><div class="quiz-options" data-options></div><div class="quiz-feedback" data-feedback hidden></div><div class="quiz-actions"><button type="button" data-next disabled>Next</button></div></div></section>${related.length ? `<section><div class="section-head"><h2>Related Topics</h2></div><div class="related">${related.map((r) => `<a href="${attr(r.href)}">${htmlEscape(r.title)}</a>`).join('')}</div></section>` : ''}<section class="app-bridge"><h2>Finished this quiz?</h2><p>Imagine doing this every day with personalized lessons, revision, streaks, AI guidance and a growing community of learners across India.</p><p>Join the MindGains Early Access Waitlist and be among the first to experience India's daily learning habit platform.</p><ul><li>Daily Dose - one focused lesson every day</li><li>Personalized AI-generated learning from any PDF, YouTube video or topic</li><li>AI companion MIGA in 5 Indian languages</li><li>200,000+ quizzes with mistake revision</li><li>XP, streaks and state leaderboards</li><li>Current affairs, flashcards and smart practice</li></ul><a class="start" href="/#join">Join the Waitlist</a></section>`,
        }), canonicalTopicPath);
        searchIndex.push({ title: `${t.topicName} Quiz`, type: 'Topic', url: canonicalTopicPath, copy: `${exam.name} ${subjectName} · ${t.questions.length} questions` });
      }
    }
  }

  // The maintained player uses signed Worker rounds and owns its JS and CSS.
  fs.writeFileSync(path.join(ROOT, 'assets', 'quiz-index.json'), JSON.stringify(searchIndex, null, 2), 'utf8');

  // robots.txt and the section-owned sitemap blocks are maintained separately.
  updateHomeLink();
  // Add server-visible question previews and distinct MCQ landing pages after
  // canonical pages/data are written. This helper preserves manually curated
  // title/H1/description overrides; it only owns marked SEO content blocks.
  require('./build-static-seo-content.cjs');
  require('./seo/topic-pyq-block.cjs');
  require('./audit/sync-counts.cjs');
  require('./hide-app-links.cjs');
  console.log(`Generated ${urls.length} practice pages from ${topicEntries.length} Redis topics with ${totalQuestions} questions.`);
}

module.exports = {normalizeQuestion};
if (require.main === module) main().catch((error) => {
  console.error(error);
  process.exit(1);
});
