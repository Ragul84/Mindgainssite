// Shared markup for the .mg-seo-study header (eyebrow + H2 + short stats).
// Used by scripts/build-static-seo-content.cjs (new builds) and scripts/apply-polish.cjs (idempotent rewrite of existing pages).
'use strict';

// "class10" / "Class10" / "Class 10" -> "Class 10". Other topic names are unchanged.
function classTopic(topic) {
  return String(topic).replace(/^(class)\s*(\d+)$/i, 'Class $2');
}

function studyMeta(shown, total) {
  return `<p class="mg-seo-meta"><span><b>${shown}</b> solved</span><i aria-hidden="true"> · </i><span><b>${total}</b> in the full set</span><i aria-hidden="true"> · </i><span>Explanations</span></p>`;
}

// CSS appended to the existing MG_SEO_STYLE block (dark-theme fallback; inner-v2 overrides on class hubs).
const META_CSS = '.mg-seo-meta{display:flex;flex-wrap:wrap;align-items:baseline;margin:0 0 4px;color:#dbeafe;font:400 15px/1.6 Inter,sans-serif}.mg-seo-meta b{font-weight:600}.mg-seo-meta i{font-style:normal;margin:0 12px;opacity:.7}';

const INTRO = /<p>Use these (\d+) worked [\s\S]*? questions to revise the [\s\S]*? syllabus\. Each answer includes an explanation; the full practice set contains ([\d,]+) questions\.<\/p>/;

function polish(html) {
  if (!html.includes('class="mg-seo-study"')) return html;
  let s = html.replace(
    /(<h2 id="mg-study-title">)Class(\d+)( MCQs with answers<\/h2>)/g,
    '$1Class $2$3'
  );
  s = s.replace(
    /(<h2 id="mg-study-title">[\s\S]*?<\/h2>)\s*<p>Use these (\d+) worked [\s\S]*? questions to revise the [\s\S]*? syllabus\. Each answer includes an explanation; the full practice set contains ([\d,]+) questions\.<\/p>/g,
    (_, h2, shown, total) => `${h2}\n  ${studyMeta(shown, total)}`
  );
  if (s.includes('<!-- MG_SEO_STYLE_START -->') && !s.includes('.mg-seo-meta{')) {
    s = s.replace('</style><!-- MG_SEO_STYLE_END -->', `${META_CSS}</style><!-- MG_SEO_STYLE_END -->`);
  }
  return s;
}

module.exports = { classTopic, studyMeta, polish, META_CSS, INTRO };
