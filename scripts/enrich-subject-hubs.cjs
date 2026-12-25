/**
 * Gives the thin subject hub pages (cards-only "Choose a focused topic" pages) a short, page-specific
 * intro: what the board/exam is, which topics the page covers and how many questions each has
 * (read from the child pages), plus a link to /how-we-make-questions/. Also fixes card labels like
 * "Class11" -> "Class 11". Idempotent (MG_HUB_INTRO markers).   node scripts/enrich-subject-hubs.cjs
 */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const MARK = /<!-- MG_HUB_INTRO_START -->[\s\S]*?<!-- MG_HUB_INTRO_END -->/;
const EXAM = {
  ncert: { name: 'NCERT', about: s => `NCERT textbooks are the CBSE school syllabus and the base most UPSC aspirants start from. These ${s} questions follow the NCERT textbook chapters, so you can revise each one from the chapter it tests.` },
  samacheer: { name: 'Samacheer Kalvi', about: s => `Samacheer Kalvi is the Tamil Nadu State Board syllabus, and its textbooks are the main source for TNPSC exams. These ${s} questions follow the Samacheer Kalvi textbook chapters.` },
  tnpsc: { name: 'TNPSC', about: s => `Practice questions for the ${s} part of the TNPSC Group 1, 2 and 4 syllabus. They are practice questions, not past papers; for real TNPSC questions with official answers see the <a href="/pyq/">previous year papers</a>.` },
  upsc: { name: 'UPSC', about: s => `Practice questions for ${s} in the UPSC Civil Services Prelims syllabus. They are practice questions, not past papers; for real UPSC questions with official answers see the <a href="/pyq/">previous year papers</a>.` },
  ssc: { name: 'SSC', about: s => `Practice questions for ${s} as tested in SSC exams such as CGL and CHSL. They are practice questions written to the SSC pattern, not past papers.` },
  rrb: { name: 'Railway (RRB)', about: s => `Practice questions for ${s} as tested in Railway (RRB) exams such as NTPC and Group D. They are practice questions written to the RRB pattern, not past papers.` },
};
const label = t => t.replace(/^Class(\d+)$/, 'Class $1');
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
let n = 0;
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/^(node_modules|\.git|\.claude|scripts|assets|quiz|mcq-questions)$/.test(e.name)) walk(p); continue; }
    if (e.name !== 'index.html') continue;
    let s = fs.readFileSync(p, 'utf8');
    if (!s.includes('Choose a focused topic and practice all available questions.')) continue;
    const rel = path.relative(ROOT, path.dirname(p)).split(path.sep);
    const ex = EXAM[rel[0]]; if (!ex || rel.length !== 2) continue;
    const subject = (s.match(/<p class="eyebrow">[^·<]*·\s*([^<]+)<\/p>/) || [])[1]?.trim() || rel[1];
    const kids = [];
    s = s.replace(/<a class="card" href="([^"]+)">([\s\S]*?)<\/a>/g, (all, href, inner) => {
      const f = path.join(ROOT, href, 'index.html');
      const h2 = (inner.match(/<h2>([^<]*)<\/h2>/) || [])[1] || '';
      const name = label(h2.trim());
      let count = 0;
      if (fs.existsSync(f)) {
        const d = (fs.readFileSync(f, 'utf8').match(/<meta name="description" content="([^"]*)/) || [])[1] || '';
        count = +(((d.match(/^Practice ([\d,]+)/) || d.match(/([\d,]+) practice questions/) || [])[1] || '0').replace(/,/g, ''));
      }
      kids.push({ href, name, count });
      return all.replace(`<h2>${h2}</h2>`, `<h2>${name}</h2>`)
        .replace(/<p>(?:[^<]*quiz questions for [^<]*|(?:[\d,]+ p|P)ractice questions · [^<]*)<\/p>/, `<p>${count ? count.toLocaleString('en-IN') + ' practice questions' : 'Practice questions'} · ${esc(name)} ${esc(subject)}</p>`);
    });
    if (!kids.length) continue;
    const total = kids.reduce((a, k) => a + k.count, 0);
    const list = kids.map(k => `<li><a href="${k.href}">${esc(k.name)}</a>${k.count ? ` — ${k.count.toLocaleString('en-IN')} questions` : ''}</li>`).join('');
    const intro = `<!-- MG_HUB_INTRO_START --><section class="mg-hub-intro" style="margin:28px 0 8px;line-height:1.6"><h2 style="margin:0 0 8px">About these ${esc(ex.name)} ${esc(subject)} quizzes</h2><p>${ex.about(esc(subject))}</p><p>${kids.length === 1 ? 'This page has one topic' : `This page has ${kids.length} topics`}${total ? ` with ${total.toLocaleString('en-IN')} questions in all` : ''}:</p><ul>${list}</ul><p>Each quiz shuffles its questions and shows an explanation after every answer. <a href="/how-we-make-questions/">How these questions are made and checked</a>.</p></section><!-- MG_HUB_INTRO_END -->`;
    if (MARK.test(s)) s = s.replace(MARK, intro);
    else s = s.replace(/(<\/div><\/section>(?:<!-- MG_CLUSTER_LINK_[^>]*-->)?)(<!-- inner-bento:start -->|\s*<\/main>)/, `$1${intro}$2`);
    if (!s.includes('MG_HUB_INTRO_START')) { console.warn('no anchor', rel.join('/')); continue; }
    fs.writeFileSync(p, s); n++;
  }
}
walk(ROOT);
console.log('enriched', n, 'hubs');
