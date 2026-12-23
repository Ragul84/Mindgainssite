/**
 * Adds one honest line under the intro of every quiz page saying where its questions come from,
 * linking to /how-we-make-questions/. Idempotent (class mg-prov).   node scripts/add-question-source-line.cjs
 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const LINK = '<a href="/how-we-make-questions/">How we make and check questions</a>';
const TEXT = {
  ncert: 'Questions follow the NCERT textbook chapters.',
  samacheer: 'Questions follow the Samacheer Kalvi textbook chapters.',
  tnpsc: 'Practice questions written to the TNPSC syllabus, not past papers.',
  upsc: 'Practice questions written to the UPSC Prelims syllabus, not past papers.',
  ssc: 'Practice questions written to the SSC exam pattern, not past papers.',
  rrb: 'Practice questions written to the RRB exam pattern, not past papers.',
};
let n = 0, skip = [];
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(node_modules|\.git|\.claude|scripts|assets|quiz|mcq-questions)$/.test(e.name)) walk(p); continue; }
    if (e.name !== 'index.html') continue;
    const rel = path.relative(ROOT, path.dirname(p)).split(path.sep);
    const t = TEXT[rel[0]]; if (!t || rel.length < 3) continue;
    let s = fs.readFileSync(p, 'utf8');
    if (!s.includes('data-start-quiz')) continue;
    const line = `<p class="mg-prov" style="font-size:14px;opacity:.85;margin:6px 0 0">${t} ${LINK}</p>`;
    if (s.includes('class="mg-prov"')) s = s.replace(/<p class="mg-prov"[^>]*>[\s\S]*?<\/p>/, line);
    else {
      const m = s.match(/<\/h1>\s*<p>[\s\S]*?<\/p>/);
      if (!m) { skip.push(rel.join('/')); continue; }
      s = s.replace(m[0], m[0] + line);
    }
    fs.writeFileSync(p, s); n++;
  }
}
walk(ROOT);
console.log('source line on', n, 'pages; no anchor:', skip.length, skip.slice(0, 8).join(' '));
