#!/usr/bin/env node
/* /quiz search: ranking cases (every query that failed before, typos, abbreviations, Tamil, facets), index sanity (fresh, urls exist,
 * titles readable, size budget), speed, and that every search page links the current engine/index.   node scripts/audit/test-search.cjs
 * Engine: assets/mg-search.js   Index: assets/mg-search-index.<hash>.json (scripts/build-search-index.cjs)   Glossary: scripts/data/search-aliases.json */
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', '..');
const M = require(path.join(ROOT, 'assets/mg-search.js'));
const B = require(path.join(ROOT, 'scripts/build-search-index.cjs'));
let pass = 0, fail = 0; const fails = [];
const ok = (name, cond, detail) => { if (cond) pass++; else { fail++; fails.push(name + (detail ? '  -> ' + detail : '')); } };

// ── index: fresh, sane, within budget
const built = B.build(), have = B.existing();
ok('index is fresh (run: node scripts/build-search-index.cjs)', have.length === 1 && have[0] === `mg-search-index.${built.hash}.json`, `have ${have.join(',')} want ${built.hash}`);
const raw = fs.readFileSync(path.join(ROOT, 'assets', have[0] || ''), 'utf8').toString();
const index = M.expand(JSON.parse(raw)); // chapter pages are stored compactly in index.c
const gz = zlib.gzipSync(raw).length, jsGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'assets/mg-search.js'))).length, cssGz = zlib.gzipSync(fs.readFileSync(path.join(ROOT, 'assets/mg-search.css'))).length;
// budget: 40 KB base + 64 B gzip per compact NCERT chapter row (index.c.r), so the chapter rollout scales predictably
const chRows = (JSON.parse(raw).c && JSON.parse(raw).c.r || []).length, idxBudget = 40 * 1024 + 64 * chRows;
ok(`index <= ${(idxBudget / 1024).toFixed(1)} KB gzip (40 KB + 64 B x ${chRows} chapters; is ${(gz / 1024).toFixed(1)} KB)`, gz <= idxBudget);
ok(`engine+ui <= 10 KB gzip, unminified (is ${(jsGz / 1024).toFixed(1)} KB)`, jsGz <= 10 * 1024);
ok(`css <= 4 KB gzip (is ${(cssGz / 1024).toFixed(1)} KB)`, cssGz <= 4 * 1024);
ok('index has 500+ entries', index.e.length >= 500, String(index.e.length));
const urls = index.e.map((r) => r[2]);
ok('no duplicate urls', new Set(urls).size === urls.length);
const missing = urls.filter((u) => !fs.existsSync(path.join(ROOT, u.replace(/^\//, ''), 'index.html')));
ok('every indexed url has a page', !missing.length, missing.slice(0, 3).join(' '));
ok('no generic "ClassN Quiz" titles', !index.e.some((r) => /^Class\d+ Quiz$/.test(r[1])));
ok('titles are NFC and non-empty', index.e.every((r) => r[1] && r[1] === r[1].normalize('NFC')));
ok('every topic in quiz-index.json is searchable', JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/quiz-index.json'), 'utf8')).filter((e) => e.type === 'Topic').every((e) => urls.includes(e.url)));
const kinds = {}; index.e.forEach((r) => { kinds[r[0]] = (kinds[r[0]] || 0) + 1; });
ok('133 Thirukkural adhikarams indexed', kinds.t === 133, String(kinds.t));

const E = M.create(index);
const flat = (q, cap) => { const r = E.search(q, { cap: cap === undefined ? 0 : cap }); return [].concat(...r.groups.map((g) => g.items)).sort((a, b) => b.score - a.score).map((i) => i.e); };
const U = (q, n) => flat(q).slice(0, n || 99).map((e) => e.url);

// ── ranking cases. top = first result overall; in = all of these within the first n; none = no results; only = every result satisfies
const cases = [
  // the queries that failed on the old substring search
  ['photosynthesis', { in: ['/ncert/biology/class11/', '/ncert/biology/class12/', '/tnpsc/science/biology-plants/'], n: 8 }],
  ['photosynthesis', { only: (e) => e.k === 'q' }],
  ['the living world class 11', { top: ['/ncert/biology/class11/the-living-world/'] }],
  ['biological classification class 11', { top: ['/ncert/biology/class11/biological-classification/'] }],
  ['plant kingdom class 11', { top: ['/ncert/biology/class11/plant-kingdom/'] }],
  ['structural organisation in animals class 11', { top: ['/ncert/biology/class11/structural-organisation-in-animals/'] }],
  ['cell the unit of life class 11', { top: ['/ncert/biology/class11/cell-the-unit-of-life/'] }],
  ['biomolecules class 11', { top: ['/ncert/biology/class11/biomolecules/'] }],
  ['animal kingdom class 11', { top: ['/ncert/biology/class11/animal-kingdom/'] }],
  ['morphology of flowering plants class 11', { top: ['/ncert/biology/class11/morphology-of-flowering-plants/'] }],
  ['anatomy of flowering plants class 11', { top: ['/ncert/biology/class11/anatomy-of-flowering-plants/'] }],
  ['cell cycle and cell division class 11', { top: ['/ncert/biology/class11/cell-cycle-and-cell-division/'] }],
  ['photosynthesis in higher plants class 11', { top: ['/ncert/biology/class11/photosynthesis-in-higher-plants/'] }],
  ['respiration in plants class 11', { top: ['/ncert/biology/class11/respiration-in-plants/'] }],
  ['plant growth and development class 11', { top: ['/ncert/biology/class11/plant-growth-and-development/'] }],
  ['breathing and exchange of gases class 11', { top: ['/ncert/biology/class11/breathing-and-exchange-of-gases/'] }],
  ['body fluids and circulation class 11', { top: ['/ncert/biology/class11/body-fluids-and-circulation/'] }],
  ['excretory products and their elimination class 11', { top: ['/ncert/biology/class11/excretory-products-and-their-elimination/'] }],
  ['locomotion and movement class 11', { top: ['/ncert/biology/class11/locomotion-and-movement/'] }],
  ['neural control and coordination class 11', { top: ['/ncert/biology/class11/neural-control-and-coordination/'] }],
  ['chemical coordination and integration class 11', { top: ['/ncert/biology/class11/chemical-coordination-and-integration/'] }],
  ['units and measurements class 11 physics', { top: ['/ncert/physics/class11/units-and-measurements/'] }],
  ['motion in a straight line class 11 physics', { top: ['/ncert/physics/class11/motion-in-a-straight-line/'] }],
  ['motion in a plane class 11 physics', { top: ['/ncert/physics/class11/motion-in-a-plane/'] }],
  ['laws of motion class 11 physics', { top: ['/ncert/physics/class11/laws-of-motion/'] }],
  ['work energy and power class 11 physics', { top: ['/ncert/physics/class11/work-energy-and-power/'] }],
  ['rotational motion class 11 physics', { top: ['/ncert/physics/class11/systems-of-particles-and-rotational-motion/'] }],
  ['gravitation class 11 physics', { top: ['/ncert/physics/class11/gravitation/'] }],
  ['mechanical properties of solids class 11 physics', { top: ['/ncert/physics/class11/mechanical-properties-of-solids/'] }],
  ['mechanical properties of fluids class 11 physics', { top: ['/ncert/physics/class11/mechanical-properties-of-fluids/'] }],
  ['thermal properties of matter class 11 physics', { top: ['/ncert/physics/class11/thermal-properties-of-matter/'] }],
  ['thermodynamics class 11 physics', { top: ['/ncert/physics/class11/thermodynamics/'] }],
  ['kinetic theory class 11 physics', { top: ['/ncert/physics/class11/kinetic-theory/'] }],
  ['oscillations class 11 physics', { top: ['/ncert/physics/class11/oscillations/'] }],
  ['waves class 11 physics', { in: ['/ncert/physics/class11/waves/', '/ncert/physics/class11/'], n: 2 }],
  ['some basic concepts of chemistry class 11', { top: ['/ncert/chemistry/class11/some-basic-concepts-of-chemistry/'] }],
  ['structure of atom class 11 chemistry', { top: ['/ncert/chemistry/class11/structure-of-atom/'] }],
  ['classification of elements and periodicity in properties class 11', { top: ['/ncert/chemistry/class11/classification-of-elements-and-periodicity-in-properties/'] }],
  ['chemical bonding and molecular structure class 11 chemistry', { top: ['/ncert/chemistry/class11/chemical-bonding-and-molecular-structure/'] }],
  ['class 11 chemistry thermodynamics', { top: ['/ncert/chemistry/class11/thermodynamics/'] }],
  ['chemical equilibrium class 11 chemistry', { in: ['/ncert/chemistry/class11/equilibrium/', '/ncert/chemistry/class11/'], n: 2 }],
  ['redox reactions class 11 chemistry', { top: ['/ncert/chemistry/class11/redox-reactions/'] }],
  ['organic chemistry basic principles class 11', { top: ['/ncert/chemistry/class11/organic-chemistry-some-basic-principles-and-techniques/'] }],
  ['hydrocarbons class 11 chemistry', { top: ['/ncert/chemistry/class11/hydrocarbons/'] }],
  ['class 10 maths', { top: ['/ncert/maths/class10/', '/samacheer/maths/class10/'] }],
  ['class 10 maths', { only: (e) => e.c === 10 || e.k === 's' }],
  // 2 class-10 maths hubs + 14 NCERT chapter practice pages (and any subject hubs)
  ['class 10 maths', { max: 22 }],
  ['class 10 triangles', { top: ['/ncert/maths/class10/triangles/'] }],
  ['class 10 electricity', { top: ['/ncert/science/class10/electricity/'] }],
  ['real numbers class 10', { top: ['/ncert/maths/class10/real-numbers/'] }],
  ['oceans and continents class 6', { top: ['/ncert/social-science/class6/oceans-and-continents/'] }],
  ['class 6 india that is bharat', { top: ['/ncert/social-science/class6/india-that-is-bharat/'] }],
  ['class 7 the story of indian farming', { top: ['/ncert/social-science/class7/the-story-of-indian-farming/'] }],
  ['banks and the magic of finance class 7', { top: ['/ncert/social-science/class7/banks-and-the-magic-of-finance/'] }],
  ['class 8 rise of the marathas', { top: ['/ncert/social-science/class8/the-rise-of-the-marathas/'] }],
  ['dynamics of population class 8', { top: ['/ncert/social-science/class8/dynamics-of-population/'] }],
  ['class 6 exploring magnets', { top: ['/ncert/science/class6/exploring-magnets/'] }],
  ['temperature and its measurement class 6', { top: ['/ncert/science/class6/temperature-and-its-measurement/'] }],
  ['heat transfer in nature class 7', { top: ['/ncert/science/class7/heat-transfer-in-nature/'] }],
  ['life processes in plants class 7', { top: ['/ncert/science/class7/life-processes-in-plants/'] }],
  ['particulate nature of matter class 8', { top: ['/ncert/science/class8/particulate-nature-of-matter/'] }],
  ['keeping time with the skies class 8', { top: ['/ncert/science/class8/keeping-time-with-the-skies/'] }],
  ['journey inside the atom class 9', { top: ['/ncert/science/class9/journey-inside-the-atom/'] }],
  ['sound waves characteristics and applications class 9', { top: ['/ncert/science/class9/sound-waves-characteristics-and-applications/'] }],
  ['the other side of zero class 6 maths', { top: ['/ncert/maths/class6/the-other-side-of-zero/'] }],
  ['prime time class 6', { top: ['/ncert/maths/class6/prime-time/'] }],
  ['geometric twins class 7', { top: ['/ncert/maths/class7/geometric-twins/'] }],
  ['finding the unknown class 7 maths', { top: ['/ncert/maths/class7/finding-the-unknown/'] }],
  ['baudhayana pythagoras theorem class 8', { top: ['/ncert/maths/class8/the-baudhayana-pythagoras-theorem/'] }],
  ['a square and a cube class 8', { top: ['/ncert/maths/class8/a-square-and-a-cube/'] }],
  ['propositions and their converses', { top: ['/ncert/maths/class9/propositions-and-their-converses/'] }],
  ['two variables one line class 9', { top: ['/ncert/maths/class9/two-variables-one-line/'] }],
  ['a bottle of dew', { top: ['/ncert/english/class6/a-bottle-of-dew/'] }],
  ['neem baba class 6 english', { top: ['/ncert/english/class6/neem-baba/'] }],
  ['the day the river spoke', { top: ['/ncert/english/class7/the-day-the-river-spoke/'] }],
  ['three days to see class 7', { top: ['/ncert/english/class7/three-days-to-see/'] }],
  ['the case of the fifth word', { top: ['/ncert/english/class8/the-case-of-the-fifth-word/'] }],
  ['feathered friend class 8', { top: ['/ncert/english/class8/feathered-friend/'] }],
  ['how i taught my grandmother to read', { top: ['/ncert/english/class9/how-i-taught-my-grandmother-to-read/'] }],
  ['vitamin-m class 9', { top: ['/ncert/english/class9/vitamin-m/'] }],
  ['tnpsc group 4', { only: (e) => e.ex === 'tnpsc' && (e.g === '4' || e.k === 'e' || e.k === 'p') }],
  ['tnpsc group 4', { top: ['/pyq/tnpsc/2025/group-4/', '/pyq/tnpsc/2025/group-4-tamil/', '/pyq/tnpsc/2025/group-4-english/'] }],
  ['upsc polity', { top: ['/upsc/polity/'] }],
  ['upsc polity', { only: (e) => e.ex === 'upsc' || e.k === 'h' }],
  ['thirukkural', { top: ['/thirukkural/'] }],
  ['thirukkural', { in: ['/thirukkural/', '/tnpsc/tamil/thirukkural/', '/thirukkural/1/'], n: 6 }],
  ['ncert science 8', { top: ['/ncert/science/class8/'] }],
  ['ncert science 8', { only: (e) => e.ex === 'ncert' && (e.c === 8 || e.k === 's' || e.k === 'e') }],
  ['samacheer 6 tamil', { top: ['/samacheer/tamil/class6/'] }],
  ['rrb', { top: ['/rrb/'] }],
  ['rrb', { only: (e) => e.ex === 'rrb' }],
  ['ssc gk', { in: ['/ssc/general-awareness/', '/ssc/polity/current-gk/'], n: 3 }],
  ['ssc gk', { only: (e) => e.ex === 'ssc' || e.k === 'h' }],
  ['photosynthsis', { in: ['/ncert/biology/class11/', '/tnpsc/science/biology-plants/'], n: 8 }],
  ['திருக்குறள்', { top: ['/thirukkural/'] }],
  ['polit', { in: ['/upsc/polity/', '/tnpsc/polity/', '/ncert/polity/'], n: 12 }],
  ['perc', { top: ['/ssc/quant/percentage/', '/tnpsc/maths/percentage/', '/upsc/csat-quant/percentage/'] }],
  ['dpsp', { top: ['/upsc/polity/dpsp/', '/tnpsc/polity/dpsp/'] }],
  ['dpsp', { max: 4 }],
  ['gk', { in: ['/ssc/general-awareness/', '/rrb/general-aware/', '/ssc/polity/current-gk/'], n: 6 }],
  ['tn', { top: ['/tnpsc/', '/samacheer/'] }],
  ['std 10 maths', { top: ['/ncert/maths/class10/', '/samacheer/maths/class10/'] }],
  // abbreviations, class / group / year phrasing
  ['class10maths', { top: ['/ncert/maths/class10/', '/samacheer/maths/class10/'] }],
  ['10th maths', { top: ['/ncert/maths/class10/', '/samacheer/maths/class10/'] }],
  ['grade 10 maths', { top: ['/ncert/maths/class10/', '/samacheer/maths/class10/'] }],
  ['std10 science', { top: ['/samacheer/science/class10/', '/ncert/science/class10/'] }],
  ['class 12 biology', { top: ['/ncert/biology/class12/', '/samacheer/biology/class12/'] }],
  ['class 12 maths integrals', { top: ['/ncert/maths/class12/integrals/'] }],
  ['differential equations class 12', { top: ['/ncert/maths/class12/differential-equations/'] }],
  ['gr4', { only: (e) => e.g === '4' }],
  ['g4', { only: (e) => e.g === '4' }],
  ['group iv', { only: (e) => e.g === '4' }],
  ['tnpsc group 2a', { only: (e) => e.g === '2a' || e.k === 'e' || e.k === 'p' }],
  ['upsc 2024', { top: ['/pyq/upsc/2024/', '/pyq/upsc/2024/csat/'] }],
  ['upsc prelims 2023', { top: ['/pyq/upsc/2023/', '/pyq/upsc/2023/csat/'] }],
  ['tnpsc 2019', { only: (e) => e.y === 2019 || e.k === 'e' }],
  ['ias', { top: ['/upsc/'] }],
  ['csat', { top: ['/upsc/csat-quant/', '/upsc/csat-english/'] }],
  ['quant', { top: ['/ssc/quant/', '/upsc/csat-quant/'] }],
  ['railway maths', { top: ['/rrb/maths/'] }],
  ['ssc reasoning', { top: ['/ssc/reasoning/'] }],
  ['pyq', { in: ['/pyq/'], n: 3 }],
  ['previous year papers', { in: ['/pyq/'], n: 5 }],
  ['current affairs', { top: ['/current-affairs/', '/rrb/general-aware/current-affairs/'] }],
  ['daily dose', { top: ['/daily-dose/'] }],
  ['tamil nadu history', { top: ['/tnpsc/history/', '/samacheer/history/'] }],
  ['general awareness', { in: ['/ssc/general-awareness/'], n: 4 }],
  ['time and work', { top: ['/rrb/maths/time-work/', '/ssc/quant/time-work/', '/tnpsc/maths/time-work/', '/upsc/csat-quant/time-work/'] }],
  ['english grammar', { top: ['/ssc/english/grammar/'] }],
  ['indus valley', { top: ['/upsc/history/indus-valley/', '/tnpsc/history/indus-valley/'] }],
  ['si ci', { top: ['/ssc/quant/si-ci/'] }],
  ['fundamental rights', { top: ['/upsc/polity/fundamental-rights/', '/tnpsc/polity/fundamental-rights/'] }],
  ['directive principles', { top: ['/upsc/polity/dpsp/', '/tnpsc/polity/dpsp/'] }],
  // typos
  ['poltiy', { in: ['/upsc/polity/', '/tnpsc/polity/'], n: 8 }],
  ['geografy', { in: ['/upsc/geography/', '/tnpsc/geography/'], n: 8 }],
  ['mathamatics', { in: ['/ncert/maths/', '/tnpsc/maths/'], n: 8 }],
  ['inflaton', { top: ['/upsc/economics/inflation/'] }],
  ['gramar', { top: ['/ssc/english/grammar/'] }],
  ['thirukural', { in: ['/thirukkural/', '/tnpsc/tamil/thirukkural/'], n: 3 }],
  ['federlism', { top: ['/upsc/polity/federalism/'] }],
  // Thirukkural by number / chapter / paal
  ['kural 5', { top: ['/thirukkural/5/'] }],
  ['thirukkural 100', { top: ['/thirukkural/100/'] }],
  ['adhikaram 20', { top: ['/thirukkural/20/'] }],
  ['அறத்துப்பால்', { only: (e) => e.k === 't' || e.url === '/tnpsc/tamil/thirukkural/' }],
  ['virtue', { only: (e) => e.k === 't' }],
  ['கடவுள் வாழ்த்து', { top: ['/thirukkural/1/'] }],
  ['வான்சிறப்பு', { top: ['/thirukkural/2/'] }],
  ['valluvar', { in: ['/thirukkural/'], n: 3 }],
  // Tamil glossary
  ['கணிதம்', { top: ['/tnpsc/maths/', '/rrb/maths/', '/ncert/maths/', '/samacheer/maths/'] }],
  ['அறிவியல்', { top: ['/upsc/science/', '/ssc/science/', '/samacheer/science/', '/ncert/science/', '/tnpsc/science/', '/rrb/science/'] }],
  ['வரலாறு', { top: ['/tnpsc/history/', '/upsc/history/', '/samacheer/history/', '/ncert/history/', '/ssc/history/'] }],
  ['புவியியல்', { top: ['/upsc/geography/', '/tnpsc/geography/', '/ncert/geography/', '/samacheer/geography/', '/ssc/geography/'] }],
  ['தமிழ்', { top: ['/samacheer/tamil/', '/tnpsc/tamil/'] }],
  ['பொருளாதாரம்', { only: (e) => /Econom/.test(e.title + e.sub) || e.k === 'q' }],
  ['அரசியலமைப்பு', { top: ['/ssc/polity/constitution/', '/upsc/polity/', '/tnpsc/polity/', '/ncert/polity/', '/ssc/polity/', '/samacheer/polity/'] }],
  ['சங்க இலக்கியம்', { top: ['/tnpsc/tamil/sangam/'] }],
  ['தொல்காப்பியம்', { top: ['/tnpsc/tamil/tolkappiyam/'] }],
  ['எழுத்து இலக்கணம்', { top: ['/tnpsc/tamil/ezhuthu-ilakkanam/'] }],
  ['6ஆம் வகுப்பு தமிழ்', { max: 40 }],
  ['சமச்சீர் 6 தமிழ்', { top: ['/samacheer/tamil/class6/'] }],
  ['டிஎன்பிஎஸ்சி', { top: ['/tnpsc/'] }],
  ['யுபிஎஸ்சி வரலாறு', { top: ['/upsc/history/'] }],
  // robustness
  ['xyzzyx', { none: true }],
  ['q', { none: true }],
  ['  ', { none: true }],
  ['quiz', { none: true }],
  ['<script>alert(1)</script>', { none: true }],
  ['class 99', { partial: true }],
  ['DPSP', { top: ['/upsc/polity/dpsp/', '/tnpsc/polity/dpsp/'] }],
  ['  Class   10   MATHS ', { top: ['/ncert/maths/class10/', '/samacheer/maths/class10/'] }],
  ['upsc-polity', { top: ['/upsc/polity/'] }],
];
for (const [q, ex] of cases) {
  const r = flat(q), n = ex.n || 1, label = `"${q.trim()}"`;
  if (ex.partial) ok(`${label} -> only flagged "closest matches", never a confident hit`, E.search(q).partial === true || r.length === 0);
  else if (ex.none) ok(`${label} -> no results`, r.length === 0, r.slice(0, 2).map((e) => e.title).join(' | '));
  else if (ex.top) ok(`${label} -> top is ${ex.top[0]}${ex.top.length > 1 ? ' (or sibling)' : ''}`, r.length && ex.top.includes(r[0].url), r.slice(0, 3).map((e) => e.url).join(' '));
  else if (ex.in) ok(`${label} -> ${ex.in.length} expected in first ${ex.n}`, ex.in.every((u) => r.slice(0, ex.n).some((e) => e.url === u)), r.slice(0, ex.n).map((e) => e.url).join(' '));
  else if (ex.only) ok(`${label} -> every result passes the facet rule (${r.length})`, r.length > 0 && r.every(ex.only), (r.find((e) => !ex.only(e)) || {}).url);
  else if (ex.max) ok(`${label} -> at most ${ex.max} results (${r.length})`, r.length <= ex.max);
}
// facet parsing
const pf = (q) => E.parse(q).facets;
ok('parse: class10 / 10th / std / grade', [pf('class10 maths').cls, pf('10th maths').cls, pf('std 10 maths').cls, pf('grade 10').cls].every((c) => c === 10));
ok('parse: group 4 / gr4 / g4 / group iv', [pf('group 4').grp, pf('gr4').grp, pf('g4').grp, pf('group iv').grp].every((g) => g === '4'));
ok('parse: year + exam', pf('upsc 2024').yr === 2024 && pf('upsc 2024').exam === 'upsc');
ok('parse: counts like 198 are never facets or tokens of the old kind', E.parse('198').facets.cls == null && E.parse('198').tokens[0] === '198');
ok('parse: "kural 5" is an adhikaram number, "ncert science 8" is a class', pf('kural 5').num === 5 && pf('ncert science 8').cls === 8);
ok('suggest: "photosyntesys" -> photosynthesis', (E.suggest('photosyntesys') || '').includes('photosynthesis'));
ok('suggest: nothing for gibberish', E.suggest('xyzzyx') === null);
ok('xss: titles never contain raw angle brackets', !index.e.some((r) => /[<>]/.test(r[1] + r[3])));

// ── speed: every case, warm, per keystroke
const qs = cases.map((c) => c[0]); const prefixes = []; ['photosynthesis', 'class 10 maths', 'tnpsc group 4', 'திருக்குறள்'].forEach((w) => { for (let i = 1; i <= w.length; i++) prefixes.push(w.slice(0, i)); });
qs.concat(prefixes).forEach((q) => E.search(q));       // warm up
const t0 = process.hrtime.bigint(); let runs = 0; for (let k = 0; k < 5; k++) for (const q of qs.concat(prefixes)) { E.search(q); runs++; }
const per = Number(process.hrtime.bigint() - t0) / 1e6 / runs;
ok(`search < 10 ms per keystroke (avg ${per.toFixed(2)} ms over ${runs} runs, ${index.e.length} entries)`, per < 10);

// ── pages: every search page links the current engine + index; the player file no longer holds a search
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => { const p = path.join(d, e.name); return e.isDirectory() ? (['node_modules', '.git', 'scripts', 'worker', 'assets', 'art', 'docs', '.claude', '.wrangler'].includes(e.name) ? [] : walk(p)) : e.name === 'index.html' ? [p] : []; });
let searchPages = 0, badPages = [];
for (const f of walk(ROOT)) {
  const h = fs.readFileSync(f, 'utf8'); if (!h.includes('id="quiz-search"')) continue; searchPages++;
  const okp = h.includes(`<script defer src="/assets/mg-search.js?v=`) && h.includes(`data-index="/assets/${have[0]}"`) && h.includes('/assets/mg-search.css?v=') && h.includes('id="quiz-search-results"');
  if (!okp) badPages.push(path.relative(ROOT, f));
}
ok(`all ${searchPages} search pages link mg-search.js/.css and the current index`, searchPages >= 100 && !badPages.length, badPages.slice(0, 3).join(' '));
const hub = fs.readFileSync(path.join(ROOT, 'quiz/index.html'), 'utf8');
ok('/quiz/ has the combobox form, results section and SearchAction JSON-LD', hub.includes('id="mgs-page"') && hub.includes('class="search mgs"') && hub.includes('"SearchAction"') && hub.includes('quiz/?q={search_term_string}'));
ok('homepage WebSite node declares the SearchAction', /"@type": "WebSite"[\s\S]*?"SearchAction"/.test(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')));
const player = fs.readFileSync(path.join(ROOT, 'assets/quiz-search.js'), 'utf8');
ok('quiz-search.js (player) no longer contains the old search', !/runSearch|quiz-index\.json|searchable\(/.test(player));
ok('quiz-search.js still has the player', player.includes('quiz-player') && player.includes('data-start-quiz'));

console.log(`search tests: ${pass} passed, ${fail} failed (${cases.length} ranking cases; index ${index.e.length} entries, ${(raw.length / 1024).toFixed(0)} KB raw / ${(gz / 1024).toFixed(1)} KB gz; engine ${(jsGz / 1024).toFixed(1)} KB gz)`);
if (fail) { console.log('FAILED:\n  ' + fails.join('\n  ')); process.exit(1); }
