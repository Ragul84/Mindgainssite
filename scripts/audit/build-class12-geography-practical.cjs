const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Practical Work in Geography, Part II';
const definitions = [
  ['geography-data-source-and-compilation','Data: Its Source and Compilation','Choose suitable data sources and organise observations for comparison.', ['Primary data are collected for an investigation.', 'Existing datasets provide secondary data.', 'Units and definitions must be recorded when compiling data.']],
  ['geography-data-processing','Data Processing','Summarise geographic observations using the mean, median and mode.', ['The mean uses all observations.', 'The median depends on position after ordering.', 'The mode is the most frequently observed value.']],
  ['geography-graphical-representation','Graphical Representation of Data','Select and interpret diagrams and thematic maps.', ['Bars can compare categories and line graphs can display trends.', 'Pie sectors represent shares of a whole.', 'Choropleth maps show a measure within defined areas.']],
  ['spatial-information-technology','Spatial Information Technology','Use points, lines, areas and grids to store and analyse geographic data.', ['Spatial information describes the locations of features.', 'Attribute information describes their properties.', 'Overlay and buffer operations answer spatial questions.']]
];
const sets = definitions.map(() => []);
const ids = new Set();
function add(n, question, answer, other, explanation) {
  const hash = createHash('sha256').update(question).digest('hex').slice(0,12);
  const id = 'ncq_' + hash;
  const answer_index = parseInt(hash.slice(0,2),16) % 4;
  const options = other.map(String);
  options.splice(answer_index,0,String(answer));
  const q = {id,question,options,answer_index,explanation,difficulty:'medium'};
  assert(exampleReady(q) && !ids.has(id),question);
  ids.add(id);
  sets[n-1].push(q);
}
function numeric(n, question, answer, explanation, unit='units') {
  const show = v => (Math.round(v*100)/100) + ' ' + unit;
  add(n,question,show(answer),[answer+1,answer+5,answer+10].map(show),explanation);
}
const contexts = [
  ['commuter waiting times','a city transport study','minutes'],
  ['rainfall totals','a regional climate study','millimetres'],
  ['household sizes','a village services study','persons'],
  ['crop output','a farm marketing study','tonnes per season'],
  ['river discharge','a catchment study','cubic metres per second'],
  ['shop employment','a town labour study','number of workers']
];
for(const [measure, study, unit] of contexts){
  const prefix = 'A team is compiling '+measure+' for '+study+'. ';
  add(1,prefix+'Which source is primary for this project?','Observations newly collected by the team',
    ['Values copied from an earlier publication','A pre-existing statistical yearbook','Previous measurements from a different study'],
    'A source is primary when the investigator collects the data for the present purpose.');
  add(1,prefix+'Which source is secondary?','Previously published statistics used by the team',
    ['New interviews arranged for this study','New instrument readings taken for this project','Observations the researchers collect for this project'],
    'Existing records collected before or outside the present investigation are secondary for this use.');
  add(1,prefix+'Which entry must accompany each numeric value to make its size interpretable?',unit,
    ['The order of the records','Only the row number regardless of meaning','The number of sampled locations'],
    'Units tell readers what the number measures and allow meaningful comparison or conversion.');
  add(1,prefix+'Two organisations counted the measure differently. What should the team compare before pooling them?',
    'The definitions and coverage of the sources',['The publication dates alone','The overall mean of each published series alone','Nothing, because identical headings guarantee identical measurements'],
    'Combining sources without checking their definitions can introduce a false difference or duplicate coverage.');
  add(1,prefix+'What should an observation table retain so a number can be traced to its origin?',
    'Place, date, unit and source',['The range of values across all rows','The original row number alone','The total number of recorded observations'],
    'Context and provenance make the observations interpretable and verifiable.');
}
const data = [
  ['station counts',[14,10,12,14,20]],['rainfall readings',[22,26,24,22,31]],
  ['household counts',[15,10,19,22,15]],['daily shipments',[12,16,21,28,16]],
  ['visitor counts',[27,18,31,27,22]],['field observations',[41,35,50,41,44]]
];
const sum = a => a.reduce((total,value)=>total+value,0);
for(const [label, values] of data){
  const prefix = 'The '+label+' are '+values.join(', ')+'. ';
  const sorted=[...values].sort((a,b)=>a-b);
  const mode=values.find(v=>values.filter(other=>other===v).length===2);
  numeric(2,prefix+'What is the arithmetic mean, rounded to two decimals if needed?',sum(values)/values.length,
    'Add the five observations to get '+sum(values)+', then divide by five.');
  numeric(2,prefix+'What is the median?',sorted[2],
    'After ordering the observations as '+sorted.join(', ')+', take the third.');
  numeric(2,prefix+'What is the mode?',mode,'The value '+mode+' is the only one that occurs twice.');
  numeric(2,prefix+'If a recorder adds 5 to every observation by mistake, what median would the altered list show?',sorted[2]+5,
    'Adding a constant preserves the order and increases the original middle value by that constant.');
  add(2,prefix+'Which measure directly identifies the most frequently recorded value?','The mode',
    ['The arithmetic mean','The median','The sample size'],'The mode depends on frequency rather than position or sum.');
}
for (const [topic,first,second,third] of [
  ['farm output',12,18,30],['bus journeys',10,20,30],['school enrolment',18,30,24],
  ['warehouse shipments',21,24,15],['library loans',8,12,16],['field survey responses',16,24,32]
]) {
  const prefix='Three categories of '+topic+' have counts '+first+', '+second+' and '+third+'. ';
  numeric(3,prefix+'What is the angle of the first category in a pie diagram?',360*first/(first+second+third),
    'Divide the first count by the total and multiply by 360.','degrees');
  add(3,prefix+'Which graph shows separated rectangles proportional to the three counts?','A simple bar diagram',
    ['A frequency histogram of continuous classes','A line graph requiring dated values','An isopleth map'],
    'Separated bars can compare distinct categories on a common scale.');
  add(3,'There are monthly totals for '+topic+' over two years. Which diagram best shows changes in chronological order?',
    'A time series line graph',['An undated pie diagram','A map of only administrative boundaries','A table sorted by size with dates removed'],
    'A time series line graph orders observations by time on the horizontal axis.');
  add(3,'A map shades each district according to its rate for '+topic+' per 1,000 residents. What is this method?',
    'Choropleth mapping',['A uniform dot diagram without boundaries','A line graph','An isopleth map joining equal points'],
    'A choropleth assigns colour or shading to areas using a comparable rate.');
  add(3,'A choropleth map compares '+topic+' among districts with very different population sizes. Which measure helps compare intensities?',
    'The count per standard number of residents',['The largest absolute count without a denominator','The alphabetic order of district names','A count copied from an unrelated region'],
    'A rate controls for different population sizes when comparing an intensity or incidence.');
}
for(const [asset,network,region] of [
 ['clinics','roads','flood zones'],['schools','routes','catchment boundaries'],['wells','streams','soil areas'],
 ['fire stations','rail lines','districts'],['bus stops','bus routes','wards'],['rain gauges','drainage channels','land cover zones']
]){
  const prefix='In a digital map project for '+asset+', '+network+' and '+region+', ';
  add(4,prefix+'which geometry can represent each individual site as one location?','Point geometry',
    ['Line geometry only','Polygon geometry only','A non-spatial spreadsheet row without coordinates'],
    'A point records the position of a discrete location when its size is not needed at the map scale.');
  add(4,prefix+'which geometry would normally represent the path network?','Line geometry',
    ['A single point for each entire network','Polygon geometry for every segment regardless of purpose','An entry without any position'],
    'Connected line segments represent routes and other linear features.');
  add(4,prefix+'which geometry normally represents areas with boundaries?','Polygon geometry',
    ['A single point for every complete area','An unconnected point set with no extent','Only a textual name without geometry'],
    'A polygon can store a closed boundary and the enclosed area.');
  add(4,prefix+'which operation identifies the locations falling within 500 metres of the network?','Create a buffer and select locations intersecting it',
    ['Select only sites touching the exact centreline','Clip all sites to the project boundary only','Select sites in the same administrative district as any segment'],
    'A buffer represents the zone within a chosen distance and can be intersected with other layers.');
  add(4,prefix+'what must be checked before overlaying mapped layers from different sources?','That their coordinate reference systems are known and correctly aligned',
    ['That their attribute fields have the same names','That they contain the same number of features','That their map symbols use the same colours'],
    'Reprojection or a common coordinate system is needed for features to line up correctly.');
}
const manifestFile = path.join(root,'scripts/data/ncert-chapters/geography-class12.json');
const bankDir = path.join(root,'assets/quiz-data/ncertv2/geography/class12');
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile,'utf8')) : {
  subject:'geography', name:'Geography', cls:12, hub:'/ncert/geography/class12/', up:'/ncert/geography/', icon:'globe', alsoHubs:[], chapters:[]
};
const entries = definitions.map(([slug,title,summary,facts],index)=>{
  const n = index + 1;
  const source = 'https://ncert.nic.in/textbook/pdf/legy30'+n+'.pdf';
  const questions = sets[index];
  assert.equal(questions.length,30,title);
  return {chapter:{n,bookChapter:n,book,title,slug,source,summary,facts},
    bank:{title,book,chapter:n,cls:12,exam:'NCERT',subject:'geography',topic:title,source,questions}};
});
const wanted = new Set(entries.map(e=>e.chapter.slug));
manifest.chapters = [...manifest.chapters.filter(c=>!wanted.has(c.slug)),...entries.map(e=>e.chapter)].sort((a,b)=>a.n-b.n);
fs.mkdirSync(bankDir,{recursive:true});
for(const {chapter,bank} of entries) fs.writeFileSync(path.join(bankDir,chapter.slug+'.json'),JSON.stringify(bank,null,2)+'\n');
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('Built '+ids.size+' eligible Class 12 Practical Geography questions.');
