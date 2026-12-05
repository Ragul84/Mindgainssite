const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Statistics for Economics';
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/economics-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/economics/class11');
const headings = [
  [1, 'statistics-introduction', 'Introduction', 'Use statistics to ask and answer economic questions.', ['Resources are scarce relative to wants.', 'Statistics summarise data and support comparisons.', 'A statistical result must be interpreted in context.']],
  [2, 'statistics-collection-of-data', 'Collection of Data', 'Distinguish sources and choose appropriate data collection designs.', ['Primary data are collected for the current investigation.', 'A census covers every unit, while a sample covers part of the population.', 'Question wording and coverage affect data quality.']],
  [3, 'statistics-organisation-of-data', 'Organisation of Data', 'Classify observations and calculate frequencies for grouped data.', ['A frequency counts observations satisfying a rule.', 'Exclusive intervals place a shared boundary in the upper interval.', 'Cumulative frequency includes all relevant preceding classes.']],
  [4, 'statistics-presentation-of-data', 'Presentation of Data', 'Choose suitable tables and diagrams and interpret their quantities.', ['A pie chart divides 360 degrees among categories.', 'Time series plots show observations in chronological order.', 'A histogram represents continuous groups with contiguous rectangles.']],
  [8, 'use-of-statistical-tools', 'Use of Statistical Tools', 'Interpret the results of a small investigation and assess the evidence behind its conclusions.', ['Define the problem before collecting data.', 'Use tools appropriate to the question and the data.', 'Report limitations alongside conclusions.']]
];
const banks = new Map(headings.map(([n]) => [n, []]));
const ids = new Set();
function add(n, question, answer, alternatives, explanation) {
  const hash = createHash('sha256').update(question).digest('hex').slice(0, 12);
  const id = 'ncq_' + hash;
  const answer_index = parseInt(hash.slice(0, 2), 16) % 4;
  const options = alternatives.map(String);
  options.splice(answer_index, 0, String(answer));
  const q = { id, question, options, answer_index, explanation, difficulty: 'medium' };
  assert(exampleReady(q), question);
  assert(!ids.has(id), question);
  ids.add(id);
  banks.get(n).push(q);
}
function numeric(n, question, answer, explanation) {
  add(n, question, answer, [answer + 1, answer + 3, answer + 5], explanation);
}
const themes = [
  ['farm cooperative', 'seed purchases', 'harvest quantities', 'local water shortages', 'six recent growing seasons'],
  ['school canteen', 'meal preparation', 'lunch orders', 'students skipping lunch', 'four school weeks'],
  ['bus operator', 'extra bus journeys', 'passenger counts', 'crowding at busy stops', 'five consecutive weekdays'],
  ['repair shop', 'technician training', 'repairs completed', 'long customer waits', 'the previous calendar month'],
  ['public library', 'new study spaces', 'seat occupancy counts', 'shortages at exam time', 'the past six weekends'],
  ['market committee', 'cold-storage capacity', 'weekly produce losses', 'spoilage before sale', 'the last eight market weeks']
];
for (const [group, choice, observable, problem, period] of themes) {
  const who = 'A ' + group;
  add(1, who + ' has a limited budget and considers spending it on ' + choice + '. Why does this pose an economic choice?',
    'Using resources here can mean giving up other uses', ['Every use can receive the whole budget', 'Limited resources remove all alternatives', 'Only the name of the expense matters'],
    'A scarce budget must be allocated among competing uses.');
  add(1, who + ' wants an objective measure of ' + observable + ' for ' + period + '. What should it gather?',
    'A consistently defined numerical record for each relevant period', ['An isolated comment without observation dates','A list of unrelated organisations','A statement of preferences without measurements'],
    'Records must measure the same quantity consistently before the group can summarise it.');
  add(1, who + ' records ' + observable + ', but one period used a different counting rule. What should the analyst do before comparing periods?',
    'Check whether the records can be brought to a common definition', ['Treat all counts as comparable immediately','Discard the date from every record','Replace the data with a personal opinion'],
    'Comparisons can be misleading if a change in definition looks like a real change in activity.');
  add(1, who + ' suspects ' + problem + '. What is a sensible first step before choosing a statistical method?',
    'State what needs to be measured and for whom', ['Calculate an unspecified average','Choose a conclusion before collecting data','Remove all observations that seem inconvenient'],
    'A clear question guides the choice of observations and the eventual statistical method.');
  add(1, who + ' reports the average of ' + observable + ' across ' + period + '. What does this figure alone fail to reveal?',
    'How much the individual observations vary', ['That a summary was calculated','Which type of quantity was averaged','That the report uses a specified period'],
    'The arithmetic average summarises the centre. Different spreads can produce the same average.');
}
for (const [organiser, target, outcome, risk] of [
  ['A town council', 'households in the town', 'waste collection reliability', 'homes without internet access'],
  ['A transport authority', 'commuters on a bus route', 'waiting time', 'commuters who travel outside peak hours'],
  ['A school', 'students in all grades', 'access to books', 'grades missing from the contact list'],
  ['A farm cooperative', 'its registered growers', 'use of storage services', 'growers whose contact details are stale'],
  ['A library network', 'its active members', 'branch use', 'members who do not use email'],
  ['A market committee', 'all permanent stalls', 'weekly trading conditions', 'stalls open only at particular hours']
]) {
  const survey = organiser + ' studies ' + outcome + ' among ' + target + '. ';
  add(2, survey + 'Which is primary data for this study?', 'New interviews conducted for this investigation',
    ['A table published for an earlier study','An archived statistical yearbook','A previously compiled census table'],
    'Primary data are collected directly for the study at hand.');
  add(2, survey + 'Which design is a census?', 'Collect a response from every unit in the defined population',
    ['Select a randomly chosen fraction','Interview only the most convenient respondents','Use only the earliest ten returns'],
    'A census attempts to cover all units in its defined population.');
  add(2, survey + 'Which selection design uses random sampling?', 'Draw units by chance from a complete list',
    ['Choose the units nearest the office','Allow only the most interested units to volunteer','Choose acquaintances of the interviewers'],
    'Random selection uses chance rather than convenience or personal preference.');
  add(2, survey + 'The survey design fails to reach ' + risk + '. What is the main risk?',
    'Coverage bias', ['Errors from adding identical numbers','Automatic conversion into a census','A guaranteed improvement in representation'],
    'The survey may systematically exclude part of the population, even if many people respond.');
  add(2, survey + 'What is a useful reason to pilot the questionnaire?', 'Identify wording that people misunderstand',
    ['Replace all randomly selected respondents','Make results valid without collecting them','Require all participants to give the same answer'],
    'A small trial helps identify problems in questions and administration before the main survey.');
}
for (const [label, values] of [
  ['daily orders', [2, 4, 7, 8, 11, 12, 15, 17, 18]], ['parcels handled', [1, 3, 9, 12, 13, 14, 16, 19]],
  ['minutes per trip', [3, 6, 10, 11, 12, 14, 15, 16]], ['books issued', [0, 1, 2, 5, 9, 10, 14, 15, 19]],
  ['weekly sales', [4, 5, 8, 10, 12, 14, 17, 18, 19]], ['staff on duty', [2, 5, 6, 9, 11, 16, 17, 18]]
]) {
  const prefix = 'The values for ' + label + ' are ' + values.join(', ') + '. ';
  const below = limit => values.filter(x => x < limit).length;
  numeric(3, prefix + 'What is the frequency in the interval 5 ≤ x < 10?', below(10)-below(5), 'Count only observations from five through just below ten.');
  numeric(3, prefix + 'What is the cumulative frequency below 15?', below(15), 'Count every observation strictly below 15.');
  numeric(3, prefix + 'What is the frequency in the interval 15 ≤ x < 20?', below(20)-below(15), 'Count observations from 15 through just below 20.');
  numeric(3, prefix + 'What is the frequency in the interval 0 ≤ x < 5?', below(5), 'Count observations below five, including zero if present.');
  numeric(3, prefix + 'What is the range of these observations?', Math.max(...values)-Math.min(...values), 'Subtract the smallest observation from the largest.');
}
for (const [topic, first, second, third] of [
  ['library loans', 12, 18, 30], ['journeys', 15, 25, 20], ['baskets sold', 20, 30, 40],
  ['club responses', 18, 30, 24], ['repairs', 16, 32, 48], ['study sessions', 12, 42, 18]
]) {
  const prefix = 'Three categories of ' + topic + ' have counts ' + first + ', ' + second + ' and ' + third + ' respectively. ';
  const total = first + second + third;
  numeric(4, prefix + 'What angle represents the first category in a pie chart?', Math.round(360*first/total), 'Take the first category’s share of the total and multiply by 360 degrees.');
  numeric(4, prefix + 'What angle represents the second category in a pie chart?', Math.round(360*second/total), 'Take the second category’s share of the total and multiply by 360 degrees.');
  numeric(4, prefix + 'What angle represents the third category in a pie chart?', Math.round(360*third/total), 'Take the third category’s share of the total and multiply by 360 degrees.');
  add(4, prefix + 'Which display shows their counts as lengths of separated rectangles?', 'Simple bar chart',
    ['A frequency histogram with touching bars','A cumulative frequency curve','A pie chart with sectors'],
    'Bars of equal width and different lengths represent separate categories.');
  add(4, 'An analyst wants to chart the total number of ' + topic + ' for every month over two years. Which display emphasises chronological change?', 'A time series line graph',
    ['A single pie chart with no dates','A list of category names only','A table omitting the month'],
    'A time series graph places periods on the horizontal axis and connects observations in order.');
}
for (const [subject, initial, later, population] of [
  ['daily bus boardings', 80, 100, 'regular passengers'], ['weekly requests for repairs', 60, 75, 'customers'],
  ['monthly library visits', 120, 150, 'library users'], ['weekly cooperative orders', 40, 50, 'members'],
  ['canteen meal sales', 100, 125, 'students'], ['monthly sports centre bookings', 160, 200, 'centre users']
]) {
  const context = 'A project studies ' + subject + '. ';
  numeric(8, context + 'The count moves from ' + initial + ' to ' + later + '. What percentage increase should the report show?', 100*(later-initial)/initial,
    'Compare the increase of ' + (later-initial) + ' with the original count of ' + initial + '.');
  add(8, context + 'The aim is to understand why the count changed. Which evidence would strengthen the project?', 'Comparable records and a survey addressing possible reasons',
    ['One count with no date','An average copied from a different industry','Only a conclusion drawn before the investigation'],
    'Records establish patterns, while well-designed follow-up data can explore possible reasons.');
  add(8, context + 'Only the most active ' + population + ' responded. What limitation belongs in the report?', 'Respondents may not represent the whole group',
    ['The responses automatically constitute a census','The findings are unbiased by definition','The sample guarantees exact population values'],
    'Selective response can skew estimates when respondents differ systematically from other members.');
  add(8, context + 'A new policy began when the count rose. What can a before-and-after comparison alone establish?', 'The measured count rose after the policy began',
    ['That the policy caused the entire rise','That no other factor changed','That the rise will continue indefinitely'],
    'Observed timing does not rule out alternative causes.');
  add(8, context + 'Two surveys used different definitions of a count. What should the report do?', 'Explain the definition difference before combining or comparing results',
    ['Combine them as if definitions match','Use the larger number without inspection','Delete the methods from the report'],
    'A method change can create an apparent difference even if underlying behaviour did not change.');
}
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
const slugs = new Set(headings.map(([,slug]) => slug));
const updates = headings.map(([n, slug, title, summary, facts]) => {
  const questions = banks.get(n);
  assert.equal(questions.length, 30, title);
  const source = 'https://ncert.nic.in/textbook/pdf/kest10' + n + '.pdf';
  const bank = { title, book, chapter: n, exam: 'NCERT', subject: 'economics', cls: 11, topic: title, source, questions };
  return { chapter: { n: 8+n, bookChapter:n, book, slug, title, source, summary, facts }, bank };
});
manifest.chapters = [...manifest.chapters.filter(c => !slugs.has(c.slug)), ...updates.map(c=>c.chapter)].sort((a,b)=>a.n-b.n);
for (const {chapter, bank} of updates) fs.writeFileSync(path.join(bankDir,chapter.slug+'.json'), JSON.stringify(bank,null,2)+'\n');
fs.writeFileSync(manifestPath, JSON.stringify(manifest,null,2)+'\n');
console.log('Built 150 Statistics for Economics practice questions');
