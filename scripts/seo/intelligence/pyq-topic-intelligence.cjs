const fs = require('node:fs');
const path = require('node:path');

const GROUPS = [
  { subject: 'Polity', url: '/upsc/polity/', topics: [
    ['Fundamental Rights', /fundamental rights|right to equality|right to freedom|article 1[2456-9]|article 3[0-2]/i],
    ['Directive Principles', /directive principles|article 3[6-9]|article 4[0-9]|article 5[01]/i],
    ['Constitutional Preamble', /preamble to the constitution|preamble of the constitution/i],
    ['Parliament', /parliament of india|lok sabha|rajya sabha|speaker of the lok sabha/i],
    ['Constitutional Amendments', /constitutional amendment|amendment to the constitution/i],
    ['Fundamental Duties', /fundamental duties|article 51a/i],
  ] },
  { subject: 'History', url: '/upsc/history/', topics: [
    ['Ancient India', /indus valley|harappan|vedic period|maurya|ashoka|gupta|buddh(a|ism)|mahavira|sangam/i],
    ['Medieval India', /delhi sultanate|mughal|vijayanagara|bahmani|sufi|bhakti movement/i],
    ['Modern India', /indian national congress|quit india|non-cooperation|civil disobedience|swadeshi movement|1857 revolt|rowlatt/i],
    ['Art and Culture', /classical dance|bharatanatyam|kathak|temple architecture|stupa|gandhara|sangam literature/i],
  ] },
  { subject: 'Geography', url: '/upsc/geography/', topics: [
    ['Indian Rivers and Drainage', /ganga|brahmaputra|narmada|godavari|krishna river|indus river|river basin|drainage/i],
    ['Climate and Monsoon', /monsoon|rainfall|western disturbances|trade winds|cyclone|climate/i],
    ['Landforms and Earth Processes', /plate tectonic|earthquake|volcano|plateau|mountain range|glacier|erosion/i],
  ] },
  { subject: 'Economy', url: '/upsc/economics/', topics: [
    ['National Income', /\b(gdp|gnp|gva|ndp|nnp)\b|national income|per capita income/i],
    ['Banking and Monetary Policy', /reserve bank of india|\brbi\b|repo rate|reverse repo|cash reserve ratio|monetary policy/i],
    ['Public Finance', /fiscal deficit|revenue deficit|union budget|goods and services tax|\bgst\b|taxation/i],
    ['External Sector', /balance of payments|foreign exchange|exchange rate|current account deficit|trade deficit/i],
  ] },
  { subject: 'Environment', url: '/upsc/environment/', tnpscUrl: '/tnpsc/science/environment/', topics: [
    ['Biodiversity and Conservation', /biodiversity|biosphere reserve|national park|wildlife sanctuary|endemic species|wetland/i],
    ['Climate Change', /climate change|greenhouse gas|carbon emission|global warming|\bco2\b/i],
    ['Pollution and Environmental Protection', /air pollution|water pollution|particulate matter|environmental impact|ozone depletion/i],
  ] },
  { subject: 'Science and Technology', url: '/upsc/science/', topics: [
    ['Biology and Health', /\bdna\b|\brna\b|vaccine|virus|bacteria|gene editing|cell division/i],
    ['Space and Satellites', /\bisro\b|satellite|launch vehicle|orbital|space mission/i],
    ['Energy and Materials', /solar energy|wind energy|nuclear energy|semiconductor|nanotechnology|fuel cell/i],
  ] },
];

function years(rows) { return [...new Set(rows.map((row) => Number(row.year)).filter(Number.isFinite))].sort((a, b) => a - b); }
function questionText(row) { return `${row.q || ''} ${(row.opts || []).join(' ')}`; }
function analyzeExam(records, exam, { excludeTamil = false } = {}) {
  const official = records.filter((row) => row.exam === exam && row.src === 'key' && (exam !== 'upsc' || row.slug === 'gs1') && (!excludeTamil || !/tamil/i.test(row.slug || '')));
  const yearlyCounts = years(official).map((year) => ({ year, questions: official.filter((row) => Number(row.year) === year).length }));
  const topics = GROUPS.flatMap((group) => group.topics.map(([topic, pattern]) => {
    const matched = official.filter((row) => pattern.test(questionText(row)));
    const url = exam === 'tnpsc' && group.tnpscUrl
      ? group.tnpscUrl
      : `/${exam}${group.url.replace('/upsc', '')}`;
    return { subject: group.subject, topic, url, count: matched.length, years: years(matched) };
  })).filter((row) => row.count > 0);
  return { exam: exam.toUpperCase(), languageScope: excludeTamil ? 'Non-Tamil slugged records; literal English phrase matching only' : 'Available official-key records', officialKeyQuestionCount: official.length, years: years(official), yearlyCounts, topics };
}
function build(records) {
  return {
    generatedFrom: 'scripts/data/pyq.json',
    answerProvenance: 'Only records tagged src=key are included in the official-key analysis.',
    method: 'Case-insensitive literal regular-expression matches over question stems and options. This is exploratory phrase matching, not validated topic classification or comprehensive syllabus weightage. A question can match several topics. Matching can miss synonyms, translations and implicit concepts.',
    textbookReferenceCoverage: 'Not calculated: the PYQ export does not contain verified textbook chapter identifiers.',
    exams: [analyzeExam(records, 'upsc'), analyzeExam(records, 'tnpsc', { excludeTamil: true })],
  };
}
function render(analysis) {
  const examBlocks = analysis.exams.map((exam) => {
    const topics = exam.topics.map((row) => `<li><a href="${row.url}">${row.subject}: ${row.topic}</a><span>${row.count} literal matches · ${row.years.join(', ')}</span></li>`).join('');
    const years = exam.yearlyCounts.map((row) => `<li>${row.year}<span>${row.questions} official-key questions</span></li>`).join('');
    return `<h3>${exam.exam}${exam.exam === 'TNPSC' ? ' · English phrase matches' : ' · GS Paper I'}</h3><p>${exam.officialKeyQuestionCount.toLocaleString('en-IN')} official-key records across ${exam.years[0]}–${exam.years.at(-1)} in this analysis scope.</p><h4>Year-wise official-key coverage</h4><ul>${years}</ul><h4>Literal topic phrase matches</h4><ul>${topics || '<li>No phrase matches in this sample.</li>'}</ul>`;
  }).join('');
  return `<section class="topic-frequency" id="pyq-topic-intelligence"><h2>Explore topic mentions in verified previous-year questions</h2><p>Counts below use question records carrying official answer-key provenance. They are literal phrase matches in stems and options, not a validated topic classification or complete topic weightage. One question can appear in multiple topic counts; translations and questions that express a concept without these phrases may be missed. TNPSC topic matches are limited to non-Tamil-slugged records and English phrase patterns. Use the linked subject pages for interactive practice.</p>${examBlocks}</section>`;
}
function writeReport(root, analysis) {
  const output = path.join(root, 'scripts/seo/intelligence/pyq-topic-frequency.json');
  fs.writeFileSync(output, `${JSON.stringify(analysis, null, 2)}\n`, 'utf8');
}

module.exports = { GROUPS, analyzeExam, build, render, writeReport };

if (require.main === module) {
  const root = path.resolve(__dirname, '../../..');
  const records = JSON.parse(fs.readFileSync(path.join(root, 'scripts/data/pyq.json'), 'utf8'));
  const analysis = build(records);
  writeReport(root, analysis);
  const file = path.join(root, 'pyq/index.html');
  let html = fs.readFileSync(file, 'utf8');
  const block = `<!-- PYQ_TOPIC_INTELLIGENCE_START -->${render(analysis)}<!-- PYQ_TOPIC_INTELLIGENCE_END -->`;
  const pattern = /<!-- PYQ_TOPIC_INTELLIGENCE_START -->[\s\S]*?<!-- PYQ_TOPIC_INTELLIGENCE_END -->/;
  if (pattern.test(html)) html = html.replace(pattern, block);
  else {
    const at = html.indexOf('<h2>TNPSC</h2>');
    if (at < 0) throw new Error('Could not find PYQ hub insertion point');
    html = html.slice(0, at) + block + html.slice(at);
  }
  fs.writeFileSync(file, html, 'utf8');
  console.log(`Generated literal-match analysis for ${analysis.exams.map((exam) => `${exam.exam}:${exam.officialKeyQuestionCount}`).join(', ')} official-key records.`);
}
