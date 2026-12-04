#!/usr/bin/env node
/* Builds the /quiz search index:  assets/mg-search-index.<hash>.json   (consumed by assets/mg-search.js).
 * Sources: assets/quiz-index.json (exams / subjects / topics, written by build-public-quiz.cjs), the topic banks in assets/quiz-data
 * (build-time TF-IDF keywords so "photosynthesis" / "DPSP" land on the right topic - questions are NOT searched at runtime),
 * the PYQ pages in pyq/, scripts/data/thirukkural.json and the hand-written scripts/data/search-aliases.json (abbreviations, Tamil glossary).
 *   node scripts/build-search-index.cjs            write the index (removes older hashed copies)
 *   node scripts/build-search-index.cjs --check    fail when assets/mg-search-index.*.json is stale (CI)
 * Exported: build() -> { json, hash, index }.   Record = [kind, title, url, sub, aliases, keywords, exam, class, group, year, n]
 *   kind: e exam, s subject, q quiz (topic), p previous-year paper, t thirukkural adhikaram, h page.  n = questions (t: adhikaram number). */
const MGS = require('../assets/mg-search.js');
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const ROOT = path.join(__dirname, '..');
const A = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/search-aliases.json'), 'utf8'));
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&rsquo;/g, "'").replace(/&middot;/g, '·');
const TA = /[\u0B80-\u0BFF]/;
const EN_STOP = new Set(('the of and a an in on at to for from by with as is are was were be been being this that these those it its their his her which what who whom whose when where why how following statement statements correct incorrect true false option options answer answers question questions consider given choose select which also not none all both only above below given most least than then there here have has had will would can could may might must shall should about into over under between among during after before each other such more some any one two three four five six seven eight nine ten per out up down off very much many used use using called known name named refers according').split(' '));

function words(text) { return (text.toLowerCase().match(/[a-z][a-z'-]{3,}|[\u0B80-\u0BFF]{3,}/g) || []).map((w) => w.replace(/^'+|'+$/g, '')).filter((w) => w.length >= (TA.test(w) ? 3 : 4)); }
function walk(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = path.join(d, e.name); return e.isDirectory() ? walk(p) : p.endsWith('.json') ? [p] : []; }); }
function niceTopic(raw) { return raw.replace(/ Quiz$/, '').split(' ').map((w) => A.titleWords[w.toLowerCase()] || w).join(' '); }
const uniq = (s) => [...new Set(s.split(/\s+/).filter(Boolean))].join(' ');

function build() {
  const qi = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/quiz-index.json'), 'utf8'));
  const entries = [];
  const subjectName = {}, examQ = {}, subjQ = {};
  // ── topic banks -> counts + TF-IDF keywords
  const topics = qi.filter((e) => e.type === 'Topic');
  const docs = topics.map((t) => {
    const p = t.url.split('/').filter(Boolean);
    const f = path.join(ROOT, 'assets/quiz-data', ...p) + '.json';
    const b = JSON.parse(fs.readFileSync(f, 'utf8'));
    const tf = new Map();
    for (const q of b.questions) {
      const txt = (q.question || '') + ' ' + (q.options || []).join(' ');
      for (const w of words(txt)) tf.set(w, (tf.get(w) || 0) + 1);
      for (const w of words(q.explanation || '')) tf.set(w, (tf.get(w) || 0) + 0.4);
    }
    return { t, p, n: b.questions.length, tf };
  });
  const df = new Map();
  for (const d of docs) for (const w of d.tf.keys()) df.set(w, (df.get(w) || 0) + 1);
  const N = docs.length;
  for (const s of qi.filter((e) => e.type === 'Subject')) { const p = s.url.split('/').filter(Boolean); subjectName[p[0] + '/' + p[1]] = s.title; }
  for (const x of A.extraSubjects) subjectName[x.exam + '/' + x.slug] = x.title;
  for (const d of docs) { const [ex, su] = d.p; examQ[ex] = (examQ[ex] || 0) + d.n; subjQ[ex + '/' + su] = (subjQ[ex + '/' + su] || 0) + d.n; }

  // ── exams
  for (const e of qi.filter((x) => x.type === 'Exam')) {
    const id = e.url.split('/').filter(Boolean)[0];
    entries.push(['e', e.title, e.url, e.copy.replace(/\.$/, ''), A.examAliases[id] || id, '', id, null, null, null, examQ[id] || 0]);
  }
  // ── subjects (+ subject pages that exist on disk but are not in quiz-index.json)
  const subs = qi.filter((x) => x.type === 'Subject').map((s) => ({ title: s.title, url: s.url }));
  for (const x of A.extraSubjects) if (!subs.some((s) => s.url === x.url)) subs.push({ title: x.title, url: x.url, extra: x });
  for (const s of subs) {
    const [ex, su] = s.url.split('/').filter(Boolean);
    entries.push(['s', s.title, s.url, A.examNames[ex] || ex, uniq((A.subjects[su] || '') + ' ' + (A.examAliases[ex] || '')), '', ex, null, null, null, subjQ[ex + '/' + su] || 0]);
  }
  // ── topics
  for (const d of docs) {
    const [ex, su, tp] = d.p; const sname = subjectName[ex + '/' + su] || (A.examNames[ex] + ' ' + su);
    const short = sname.replace(new RegExp('^' + (A.examNames[ex] || ex) + ' ', 'i'), '');
    const cm = tp.match(/^class(\d+)$/);
    const title = cm ? `Class ${cm[1]} ${short}` : niceTopic(d.t.title);
    const sub = cm ? `${A.examNames[ex]} ${short}` : sname;
    const own = new Set(words(`${title} ${sub} ${A.topics[tp] || ''} ${A.subjects[su] || ''}`));
    const rows = [];
    for (const [w, c] of d.tf) {
      if (own.has(w) || EN_STOP.has(w)) continue;
      const dfw = df.get(w); if (dfw > N * 0.3) continue;
      if (c < (d.n < 80 ? 2 : 3)) continue;
      rows.push([w, c * Math.log(N / dfw), TA.test(w)]);
    }
    rows.sort((a, b) => b[1] - a[1]);
    // specific words first (TF-IDF), plus any word the topic really talks about (>= 8 mentions) so "photosynthesis" finds every biology topic
    const pick = new Set(rows.filter((r) => !r[2]).slice(0, 11).map((r) => r[0]));
    rows.filter((r) => !r[2] && !pick.has(r[0]) && d.tf.get(r[0]) >= 4 && df.get(r[0]) <= N * 0.25).sort((a, b) => d.tf.get(b[0]) - d.tf.get(a[0])).slice(0, 7).forEach((r) => pick.add(r[0]));
    const kw = [...[...pick].sort((a, b) => d.tf.get(b) - d.tf.get(a)), ...rows.filter((r) => r[2]).slice(0, 4).map((r) => r[0])].join(' ');
    entries.push(['q', title, d.t.url, sub, uniq(`${A.topics[tp] || ''}${cm ? ` class ${cm[1]} ${cm[1]}th std` : ''}`), kw, ex, cm ? +cm[1] : null, null, null, d.n]);
  }
  // ── NCERT chapter practice pages (assets/quiz-data/ncertv2/<subject>/class<N>/<slug>.json -> /ncert/<subject>/class<N>/<slug>/)
  // Stored compactly in index.c (hundreds of chapters): [subject#, class, chapter, topic, slug (0 when it equals slugify(topic)),
  // questions, extra aliases, bank keywords]. MGSearch.expand() rebuilds the normal 'q' rows (url, title, sub, aliases) in the browser.
  const chRoot = path.join(ROOT, 'assets/quiz-data/ncertv2');
  const chap = { s: [], l: [], r: [] };
  if (fs.existsSync(chRoot)) {
    const subjName = { science: 'Science', maths: 'Maths', 'social-science': 'Social Science', english: 'English', history: 'History', geography: 'Geography', polity: 'Polity', economics: 'Economics', physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology' };
    for (const subject of fs.readdirSync(chRoot).sort()) {
      const si = chap.s.push(subject) - 1; chap.l.push(subjName[subject] || subject);
      for (const cdir of fs.readdirSync(path.join(chRoot, subject)).filter((d) => /^class\d+$/.test(d)).sort((a, b) => +a.slice(5) - +b.slice(5))) {
        const cls = +cdir.slice(5), dir = path.join(chRoot, subject, cdir);
        for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json') && f !== 'all-practice.json').sort()) {
          const b = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
          const slug = file.replace(/\.json$/, ''), topic = b.topic || niceTopic({ title: slug });
          const tf = new Map();
          for (const q of b.questions || []) {
            const txt = (q.question || '') + ' ' + (q.options || []).join(' ');
            for (const w of words(txt)) tf.set(w, (tf.get(w) || 0) + 1);
          }
          const tw = new Set(words(topic));
          const kw = [...tf.entries()].filter(([w, c]) => c >= 2 && w.length >= 4 && !EN_STOP.has(w) && !tw.has(w))
            .sort((a, b) => b[1] - a[1]).slice(0, 5).map(([w]) => w).join(' ');
          chap.r.push([si, cls, b.part ? `${b.chapter} (Part ${b.part})` : b.chapter || 0, topic, MGS.slugify(topic) === slug ? 0 : slug, (b.questions || []).length, A.topics[slug] || '', kw]);
        }
      }
    }
  }

  // ── previous-year papers
  const pyqFiles = walk2(path.join(ROOT, 'pyq'));
  for (const f of pyqFiles) {
    const rel = path.relative(ROOT, path.dirname(f)).replace(/\\/g, '/'); const url = '/' + rel + '/';
    const h = fs.readFileSync(f, 'utf8');
    const h1 = dec((h.match(/<h1[^>]*>([^<]*)/) || [])[1] || '').replace(/:?\s*Questions with Answers$/i, '').replace(/\s+with Answers$/i, '').trim();
    const cnt = +((dec((h.match(/<title>([^<]*)/) || [])[1] || '').match(/\((\d+)\s*(?:available|Qs)\)/) || [])[1] || 0);
    const seg = rel.split('/');
    if (seg.length === 1) { entries.push(['h', 'Previous Year Question Papers', url, 'TNPSC and UPSC papers with answers', 'pyq pyqs previous year question papers past papers பழைய வினாத்தாள்', '', null, null, null, null, 0]); continue; }
    const ex = seg[1], year = /^\d{4}$/.test(seg[2] || '') ? +seg[2] : null, gm = (seg[3] || '').match(/^group-(\d[a-z]?)/);
    const ttl = h1 || rel;
    entries.push(['p', ttl, url, `${A.examNames[ex] || ex} previous year paper`, uniq(`pyq pyqs previous year question paper ${gm ? 'group ' + gm[1] : ''}`), '', ex, null, gm ? gm[1] : null, year, cnt]);
  }
  // ── thirukkural adhikarams
  const tk = JSON.parse(fs.readFileSync(path.join(__dirname, 'data/thirukkural.json'), 'utf8'));
  for (const c of tk.chapters) {
    entries.push(['t', c.ta, `/thirukkural/${c.n}/`, c.en, uniq(`${c.tr} ${c.en} ${c.paal.tr} ${c.paal.en} ${c.paal.ta} ${c.iyal.tr} ${c.iyal.en} ${c.iyal.ta} thirukkural kural adhikaram athikaram valluvar thiruvalluvar அதிகாரம் திருக்குறள் குறள் வள்ளுவர் திருவள்ளுவர்`), '', null, null, null, null, c.n]);
  }
  // ── other pages
  for (const p of A.pages) entries.push(['h', p.title, p.url, p.sub, p.a, '', null, null, null, null, 0]);
  // de-dupe pages (pyq hub added above)
  const seen = new Set(); const out = [];
  for (const e of entries) { if (seen.has(e[2])) continue; seen.add(e[2]); while (e.length > 6 && (e[e.length - 1] === null || e[e.length - 1] === '')) e.pop(); out.push(e); }
  const kinds = {}; for (const e of out) kinds[e[0]] = (kinds[e[0]] || 0) + 1;
  const index = { g: A.groups, x: A.exams, s: A.stop, h: A.phrases, p: A.popular, e: out, c: chap };
  const body = JSON.stringify(index);
  const hash = crypto.createHash('sha1').update(body).digest('hex').slice(0, 8);
  return { json: body, hash, index, kinds };
}
function walk2(d) { return fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = path.join(d, e.name); return e.isDirectory() ? (e.name === 'img' ? [] : walk2(p)) : e.name === 'index.html' ? [p] : []; }); }

function existing() { return fs.readdirSync(path.join(ROOT, 'assets')).filter((f) => /^mg-search-index\.[0-9a-f]{8}\.json$/.test(f)); }
module.exports = { build, existing };
if (require.main === module) {
  const { json, hash, index, kinds } = build();
  const name = `mg-search-index.${hash}.json`, cur = existing();
  if (process.argv.includes('--check')) {
    if (cur.length !== 1 || cur[0] !== name) { console.error(`mg-search-index is stale: have ${cur.join(',') || 'none'}, expected ${name} - run: node scripts/build-search-index.cjs`); process.exit(1); }
    console.log(`mg-search-index fresh (${name})`); process.exit(0);
  }
  for (const f of cur) if (f !== name) fs.unlinkSync(path.join(ROOT, 'assets', f));
  fs.writeFileSync(path.join(ROOT, 'assets', name), json);
  const gz = require('zlib').gzipSync(json).length;
  console.log(`wrote assets/${name}: ${index.e.length} entries ${JSON.stringify(kinds)}; ${(json.length / 1024).toFixed(1)} KB raw, ${(gz / 1024).toFixed(1)} KB gzip`);
}
