// Students search "X mcq" as often as "X quiz". Topic pages that still carry the generator's default
// "X Quiz | Exam Subject | MindGains" title get "MCQ Quiz with Answers" instead, so both words match.
// Curated (overridden) titles are left alone: only the exact default pattern is rewritten.
// build-public-quiz.cjs uses the same mcqQuizTitle() for new pages. Run: node scripts/seo/mcq-quiz-titles.cjs [--dry]
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const DRY = process.argv.includes('--dry');

function mcqQuizTitle(topic, exam, subject) {
  const cls = /^Class\s?(\d+)$/i.exec(topic);
  if (cls) return { title: `${exam} Class ${cls[1]} ${subject} MCQ Quiz with Answers | MindGains`, h1: `Class ${cls[1]} ${subject} MCQ Quiz` };
  return { title: `${topic} MCQ Quiz with Answers | ${exam} ${subject} | MindGains`, h1: `${topic} MCQ Quiz` };
}
module.exports = { mcqQuizTitle };

if (require.main === module) {
  const SKIP = new Set(['node_modules', '.git', '.wrangler', 'scripts', 'assets', '.claude', 'quiz', 'pyq', 'thirukkural']);
  const walk = (d, out = []) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) { if (!SKIP.has(e.name)) walk(path.join(d, e.name), out); } else if (e.name === 'index.html') out.push(path.join(d, e.name));
    }
    return out;
  };
  let changed = 0;
  for (const f of walk(ROOT)) {
    const html = fs.readFileSync(f, 'utf8');
    const m = /<title>([^<|]+) Quiz \| ([^<|]+) \| MindGains<\/title>/.exec(html);
    if (!m) continue;
    const [, topic, examSubject] = m;
    const sp = examSubject.indexOf(' ');
    if (sp < 0) continue;
    const exam = examSubject.slice(0, sp), subject = examSubject.slice(sp + 1);
    const { title, h1 } = mcqQuizTitle(topic, exam, subject);
    const oldTitle = `${topic} Quiz | ${examSubject} | MindGains`;
    let out = html.split(oldTitle).join(title);
    out = out.replace(`<h1>${topic} Quiz</h1>`, `<h1>${h1}</h1>`);
    if (out === html) continue;
    changed++;
    if (DRY) { if (changed <= 8) console.log(path.relative(ROOT, f), '=>', title); } else fs.writeFileSync(f, out);
  }
  console.log(DRY ? '(dry)' : '(written)', changed, 'pages');
}
