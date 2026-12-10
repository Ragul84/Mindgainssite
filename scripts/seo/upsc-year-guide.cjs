// Adds a subject-wise guide to each /pyq/upsc/<year>/ page (GS Paper I): how many questions each subject had that year,
// with links to the questions, the multi-year average and the matching practice pages. Unique, factual text per year page.
// Subjects are assigned by keyword rules (first match wins); the block says so. Re-run safely: it replaces its own marked block.
//   node scripts/seo/upsc-year-guide.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const PYQ = require('../data/pyq.json');
const S = '<!-- MG_UPSC_YEAR_GUIDE_START -->', E = '<!-- MG_UPSC_YEAR_GUIDE_END -->';

const SUBJECTS = [
  { name: 'History, art and culture', url: '/upsc/history/',
    re: /ancient|medieval|harappa|indus valley|vedic|maurya|ashoka|gupta|buddh|\bjain|mahavira|sangam|chola|pallava|chalukya|hoysala|vijayanagar|mughal|sultan|akbar|bhakti|\bsufi|east india company|governor[- ]general|viceroy|1857|indian national congress|gandhi|nationalist|satyagraha|freedom struggle|dynast|temple|architecture|painting|dance form|classical dance|\bmusic|sculpture|inscription|\brulers?\b|kingdom|empire|archaeolog|excavat|monument|\bcaves?\b|stupa|philosoph|literary work|travell?ers?\b|colonial|history|religious|\bsects?\b|festival|\bcrafts?\b|heritage|tradition|biograph|dispatch|charter act|english education|events? happened earliest|mazdoor|\bsabha\b|reformer|saint/i },
  { name: 'Polity and governance', url: '/upsc/polity/',
    re: /constitution|parliament|lok sabha|rajya sabha|president of india|\bgovernor\b|supreme court|high court|fundamental (right|dut)|directive principle|preamble|amendment|panchayat|gram sabha|nyayalaya|\belection|\bschedule|article \d|\bspeaker\b|council of ministers|chief secretary|attorney general|comptroller|finance commission|legislat|judicia|money bill|ordinance|federal|citizenship|tribunal|lokpal|right to information|municipal|due process|\bprisons?\b|statutory|national flag|home guards|rule of law|liberty|right to education|food safety|\bact,? \d{4}|\bthe act\b|\bcourts?\b|\bpolice\b|aadhaar/i },
  { name: 'Environment and ecology', url: '/upsc/environment/',
    re: /biodiversity|ecolog|ecosystem|wetland|biosphere|national park|sanctuar|tiger reserve|endangered|endemic|invasive|species|\bfauna|\bflora\b|climate change|greenhouse|carbon (credit|sink|market|emission)|global warming|\bozone|pollut|ramsar|\biucn\b|\bcites\b|unfccc|kyoto|paris agreement|nationally determined|mangrove|\bcoral|wildlife|\bforests?\b|organic farming|biofertili|pesticide|\btrees?\b|\banimals?\b|\bbirds?\b|\binsects?\b|squirrel|mushroom|\borganisms?\b|extinction|carbon fertili[sz]ation|\bplants?\b|\bcrops?\b|\bwater\b/i },
  { name: 'Economy', url: '/upsc/economics/',
    re: /\bgdp\b|\bgnp\b|national income|inflation|monetary|fiscal|\bbudget|reserve bank|\brbi\b|\brepo\b|\bbanks?\b|banking|interest (rate|income)|\btax|\bgst\b|balance of payment|current account|foreign exchange|exchange rate|\brupee|\bexports?\b|\bimports?\b|import cover|\bwto\b|\bimf\b|world bank|amber box|subsid|disinvest|\bbonds?\b|securities|share market|\bstocks?\b|poverty|unemploy|\bmsme|minimum support price|\bfdi\b|investment|\beconomy|economic|\bfinance\b|financial|currenc|self-help group|infrastructure|\burea\b|fertili[sz]er|agricultur|\bfarmers?\b|ease of doing business|\btrade\b|\bprices?\b|\bwages?\b|labour|insurance|pension|start-?up|stand up india|hunger index|merchant discount|\batms?\b|legal tender|commodit|human capital|edible oil|\bimported\b|\bmarkets?\b|\bcapital\b|\bloans?\b|credit/i },
  { name: 'Science and technology', url: '/upsc/science/',
    re: /\bdna\b|\brna\b|\bgenes?\b|genetic|\bcells?\b|\bvirus|bacteri|microorganism|vaccin|disease|protein|vitamin|\bblood\b|human body|satellite|\bisro\b|\bspace\b|rocket|missile|nuclear|uranium|radiation|\blaser|\bnano|semiconductor|batter(y|ies)|hydrogen|\bsolar\b|electric|magnet|chemical|\bacids?\b|\bmetals?\b|technolog|computer|internet|blockchain|artificial intelligence|\brobot|telescope|\bplanet|seismograph|carbon fibre|aerosol|\bwaves?\b|bioinformatic|transcriptome|cyber|wannacry|malware|\bdefen[cs]e\b|thaad|drone|\bapi\b|software|\bdigital\b|\bdata\b/i },
  { name: 'Geography', url: '/upsc/geography/',
    re: /\brivers?\b|plateau|\bsoils?\b|monsoon|rainfall|latitude|longitude|\bclimate|mountain|\bhills?\b|mineral|\bocean|tributar|\bdelta\b|\bdams?\b|\bghats?\b|himalaya|\bdeserts?\b|cyclone|earthquake|volcan|\bstraits?\b|\bports?\b|\blakes?\b|\bislands?\b|glacier|\btropic|equator|atmosphere|sea level|\bbasin\b|coastal|\barable\b/i },
];
const OTHER = { name: 'Current affairs, schemes and international relations', url: '/current-affairs/' };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const subjectOf = (q) => SUBJECTS.find((s) => s.re.test(q.q)) || OTHER;

const rows = PYQ.filter((q) => q.exam === 'upsc' && q.slug === 'gs1');
const years = [...new Set(rows.map((q) => q.year))].sort((a, b) => a - b);
const ALL = [...SUBJECTS, OTHER];
const tally = Object.fromEntries(years.map((y) => [y, Object.fromEntries(ALL.map((s) => [s.name, []]))]));
for (const q of rows) tally[q.year][subjectOf(q).name].push(q.n);
const avg = Object.fromEntries(ALL.map((s) => [s.name, years.reduce((a, y) => a + tally[y][s.name].length, 0) / years.length]));

let done = 0;
for (const y of years) {
  const f = path.join(ROOT, 'pyq', 'upsc', String(y), 'index.html');
  if (!fs.existsSync(f)) continue;
  let html = fs.readFileSync(f, 'utf8');
  const t = tally[y];
  const total = ALL.reduce((a, s) => a + t[s.name].length, 0);
  const order = ALL.filter((s) => t[s.name].length).sort((a, b) => t[b.name].length - t[a.name].length);
  const top = order[0];
  const ups = order.filter((s) => s !== OTHER && t[s.name].length - avg[s.name] >= 3);
  const downs = order.filter((s) => s !== OTHER && avg[s.name] - t[s.name].length >= 3);
  const span = `${years[0]}–${years[years.length - 1]}`;
  const trend = [
    ups.length ? `${ups.map((s) => `${s.name.toLowerCase()} (${t[s.name].length}, against ${avg[s.name].toFixed(0)} a year on average)`).join(' and ')} got more questions than usual` : '',
    downs.length ? `${downs.map((s) => `${s.name.toLowerCase()} (${t[s.name].length} vs ${avg[s.name].toFixed(0)})`).join(' and ')} got fewer` : '',
  ].filter(Boolean).join(', while ');
  const rowsHtml = order.map((s) => {
    const ns = t[s.name];
    const links = ns.map((n) => `<a href="#q-${n}">Q${n}</a>`).join(' ');
    return `<li><b>${esc(s.name)}: ${ns.length}</b> <small>(${avg[s.name].toFixed(0)} a year on average, ${span})</small><br><span class="gl-qs">${links}</span>${s === OTHER ? '' : ` <a href="${s.url}">Practise ${esc(s.name.toLowerCase())} →</a>`}</li>`;
  }).join('');
  const prev = years.includes(y - 1) ? `<a href="/pyq/upsc/${y - 1}/">UPSC ${y - 1} paper</a>` : '';
  const next = years.includes(y + 1) ? `<a href="/pyq/upsc/${y + 1}/">UPSC ${y + 1} paper</a>` : '';
  const block = `<section class="sec" id="subjects"><h2>UPSC ${y} Prelims GS Paper I: subject-wise analysis</h2>` +
    `<p>Of the ${total} questions here, ${esc(top.name.toLowerCase())} had the most (${t[top.name].length}).${trend ? ` Compared with the ${span} average, ${trend}.` : ''} Tap a question number to jump to it.</p>` +
    `<ul class="gl-list">${rowsHtml}</ul>` +
    `<p class="sec-n">Subjects are assigned by MindGains from the question text; UPSC does not publish a subject split, so treat counts as a guide.</p>` +
    `<p>${[prev, next, fs.existsSync(path.join(ROOT, 'pyq', 'upsc', String(y), 'csat', 'index.html')) ? `<a href="/pyq/upsc/${y}/csat/">UPSC ${y} CSAT paper</a>` : '', '<a href="/pyq/upsc/">All UPSC papers</a>'].filter(Boolean).join(' · ')}</p></section>`;
  if (html.includes(S)) html = html.replace(new RegExp(`${S}[\\s\\S]*?${E}`), () => S + block + E);
  else {
    const at = html.indexOf('<p class="note" id="src">');
    if (at < 0) { console.warn('no anchor in', f); continue; }
    html = html.slice(0, at) + S + block + E + html.slice(at);
  }
  fs.writeFileSync(f, html);
  done++;
}
console.log(`upsc-year-guide: ${done} year pages`);
