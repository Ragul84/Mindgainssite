// Adds a "Questions asked in TNPSC" block to a topic quiz page, built only from verified PYQs
// (scripts/data/pyq.json rows with src 'key' = official final key, or 'ticked' = TNPSC answer-ticked booklet).
// Question IDs are hand-reviewed per page (year/slug/n); a missing or unverified ID fails the run.
// Idempotent: replaces the block between its markers. Run: node scripts/seo/topic-pyq-block.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const PYQ = require('../data/pyq.json');

const PAGES = {
  'tnpsc/maths/percentage': {
    topic: 'percentage',
    ids: ['2025/group-1/100', '2025/group-1/101', '2025/group-1/191', '2025/group-4/146', '2025/group-4/147',
      '2024/group-1/41', '2024/group-1/46', '2024/group-1/142', '2024/group-2/39', '2024/group-2/45',
      '2023/acf/110', '2022/group-1/66', '2022/group-2/197', '2022/group-2/198', '2022/group-4/133',
      '2021/group-1/177', '2019/group-1/62', '2019/group-1/63', '2018/group-2/132', '2017/group-1/70',
      '2016/group-4/137', '2015/group-1/42', '2015/group-2/195', '2015/group-2/197', '2014/group-1/41',
      '2014/group-1/43', '2013/group-1/195', '2013/group-2/133', '2013/group-2/147'],
  },
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const PAPER = { 'group-1': 'Group 1', 'group-2': 'Group 2', 'group-2a': 'Group 2A', 'group-4': 'Group 4', acf: 'ACF' };
const S = '<!-- MG_TOPIC_PYQ_START -->', E = '<!-- MG_TOPIC_PYQ_END -->';

for (const [page, cfg] of Object.entries(PAGES)) {
  const rows = cfg.ids.map((id) => {
    const [year, slug, n] = id.split('/');
    const q = PYQ.find((x) => x.exam === 'tnpsc' && String(x.year) === year && x.slug === slug && String(x.n) === n);
    if (!q || !['key', 'ticked'].includes(q.src) || !Array.isArray(q.opts) || !Number.isInteger(q.a)) throw new Error(`unverified or missing: ${id}`);
    return { year, slug, n, q: q.q.trim(), ans: q.opts[q.a].replace(/^\([A-D]\)\s*/, '').trim(), paper: PAPER[slug] || q.paper, src: q.src };
  });
  const years = [...new Set(rows.map((r) => r.year))];
  const repeats = rows.filter((r, i) => rows.findIndex((x) => x.q.slice(0, 60) === r.q.slice(0, 60)) !== i).length;
  const items = rows.map((r) => `<article class="mg-seo-question"><h3>${esc(r.q)}</h3><p><strong>Answer:</strong> ${esc(r.ans)}</p><p class="mg-seo-meta"><a href="/pyq/tnpsc/${r.year}/${r.slug}/">TNPSC ${esc(r.paper)} ${r.year}, Q${r.n}</a></p></article>`).join('');
  const block = `${S}<section class="mg-seo-study" id="asked-in-tnpsc" aria-labelledby="mg-pyq-title"><p class="mg-seo-kicker">Previous year questions</p><h2 id="mg-pyq-title">${esc(cfg.topic[0].toUpperCase() + cfg.topic.slice(1))} questions asked in TNPSC (${years[years.length - 1]}–${years[0]})</h2><p>${rows.length} ${esc(cfg.topic)} questions from TNPSC ${[...new Set(rows.map((r) => r.paper))].join(', ')} papers, with answers from TNPSC's official keys${rows.some((r) => r.src === 'ticked') ? ' and answer-marked booklets' : ''}.${repeats ? ` ${repeats} question${repeats > 1 ? 's were' : ' was'} asked again in a later year.` : ''} Each links to the full paper.</p><div class="mg-seo-questions">${items}</div><p class="gl-row"><a href="/pyq/tnpsc/">All TNPSC previous year papers</a></p></section>${E}`;
  const f = path.join(ROOT, page, 'index.html');
  let html = fs.readFileSync(f, 'utf8');
  if (html.includes(S)) html = html.replace(new RegExp(`${S}[\\s\\S]*?${E}`), () => block);
  else {
    const at = html.indexOf('<section class="mg-seo-study"');
    if (at < 0) throw new Error(`no anchor in ${page}`);
    html = html.slice(0, at) + block + html.slice(at);
  }
  fs.writeFileSync(f, html);
  console.log(page, rows.length, 'PYQs,', repeats, 'repeat(s)');
}
