const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const book = 'Practical Work in Geography, Part I';
const manifestPath = path.join(root, 'scripts/data/ncert-chapters/geography-class11.json');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/geography/class11');
const definitions = [
  ['introduction-to-maps','Introduction to Maps','Read map symbols and choose a map that serves a particular purpose.',['Maps represent selected information on a reduced surface.','A legend explains symbols.','Thematic maps emphasise a selected topic.']],
  ['map-scale','Map Scale','Convert ratios, scale statements and ground distances using consistent units.',['The representative fraction uses the same unit on both sides.','A larger scale shows a smaller area at greater detail.','A graphic scale resizes with a proportionally enlarged or reduced map.']],
  ['latitude-longitude-and-time','Latitude, Longitude and Time','Use parallels and meridians to locate places and calculate differences in local time.',['Latitude is measured north or south of the Equator.','Longitude is measured east or west of the prime meridian.','A longitude difference of 15 degrees corresponds to one hour of local solar time.']],
  ['map-projections','Map Projections','Choose suitable projections and recognise how they change area, direction or shape.',['A curved surface cannot be flattened without some distortion.','Equal-area projections support area comparisons.','The Mercator projection displays lines of constant compass bearing as straight lines.']],
  ['topographical-maps','Topographical Maps','Read contours, elevation profiles, drainage and settlements from map evidence.',['Contours connect points of equal elevation.','Close spacing suggests steep terrain.','A cross-section shows the shape of the ground along a selected line.']],
  ['remote-sensing','Introduction to Remote Sensing','Interpret remotely sensed images using bands, spatial detail and ground evidence.',['Remote sensors detect energy from a distance.','Materials can differ in their spectral responses.','Image interpretation combines several cues and can be checked in the field.']]
];
const banks = definitions.map(() => []);
function add(n, question, answer, alternatives, explanation) {
  const hash = createHash('sha256').update(question).digest('hex').slice(0,12);
  const answer_index = parseInt(hash.slice(0,2),16) % 4;
  const options = alternatives.map(String);
  options.splice(answer_index,0,String(answer));
  const q = {id:'ncq_'+hash,question,options,answer_index,explanation,difficulty:'medium'};
  assert(exampleReady(q), question);
  banks[n-1].push(q);
}
const ordinary = [
  ['What is a map?', 'A reduced representation of an area on a flat surface', 'A view with no chosen extent', 'A list of place names only', 'A table without spatial relations', 'A map selects and represents geographic features on a flat surface.'],
  ['What does a legend explain?', 'The meaning of symbols and colours', 'Only the date the map was first sold', 'The age of all roads shown', 'The ground length of each road individually', 'A legend provides the key for reading how features are encoded.'],
  ['Which element links distances on paper to ground distances?', 'The scale', 'The border colour', 'The map’s subtitle alone', 'The source date alone', 'Scale expresses the relationship between a map measurement and its real-world counterpart.'],
  ['A map uses an arrow marked N. What does it provide?', 'A reference for north', 'A key for road surface materials', 'The location of every village', 'The unit for elevation above sea level', 'The north arrow helps orient the map and infer other directions.'],
  ['Why does a map omit many objects that are present on the ground?', 'Selection prevents clutter and fits the map’s purpose and scale', 'Maps no longer convey spatial information', 'Only features near the Equator can be represented', 'A legend means there are no omitted objects', 'Reducing an area requires selecting what to show and generalising some features.'],
  ['Why is a source date useful on a map of settlements?', 'Settlements and roads can change over time', 'Names and roads never change', 'All maps show the date they are read', 'The date can replace all geographic coordinates', 'Source dates help establish which conditions the map represents.']
];
for (const [q,a,b,c,d,e] of ordinary) add(1,q,a,[b,c,d],e);
for (const [goal, feature, purpose, place] of [
  ['compare rainfall by district','rainfall','Show how rainfall differs between districts','district school atlas'],
  ['find routes from a village to a nearby town','roads','Trace connected routes between settlements','regional transport guide'],
  ['compare population density across states','population density','Distinguish densely and sparsely populated states','population report'],
  ['locate the national boundary and capitals','boundaries and capitals','Identify political units and administrative centres','political atlas'],
  ['recognise mountains and plains across a region','landforms','Distinguish major relief features','physical geography atlas'],
  ['locate parcels and property boundaries','land parcels','Identify individual parcels at a local scale','cadastral survey']
]) {
  add(1,'A '+place+' should help readers '+goal+'. What should it prioritise?',feature,
    ['Unrelated photographs with no locations','Blank category colours without explanation','Only the publisher’s address'],
    purpose+'. The map should make this information easy to find.');
  add(1,'A '+place+' represents '+feature+' with marks that readers do not recognise. What should the designer add?',
    'A key explaining the marks',['A clock beside the title','Unlabelled decorative marks','The price printed over every feature'],'A legend connects the graphic marks to their meanings.');
}
for(const [object,answer,reason] of [
  ['one well on a regional map','A point symbol','The well is treated as a location at this scale.'],
  ['the course of a small stream','A line symbol','The stream’s route is important, while its width may be too small to draw to scale.'],
  ['the boundary of an administrative district','A line symbol','The boundary separates adjacent areas and can be shown by a line.'],
  ['the extent of a reserved forest','A shaded area','The mapped feature covers a surface whose extent can be shown with area shading.'],
  ['an individual lighthouse on a coastal map','A point symbol','The lighthouse is represented as a position at the map scale.'],
  ['an agricultural zone extending across several villages','A shaded area','A filled area shows the spatial extent of the zone.'],
  ['a railway route between stations','A line symbol','A line records the location and direction of the route.'],
  ['a single post office in a town directory','A point symbol','The post office can be mapped as an individual location.'],
  ['the surface occupied by a large lake','A shaded area','A lake can be drawn as an area if its shore and extent are visible at the scale.'],
  ['a long canal whose width is too narrow to draw to scale','A line symbol','A line conveys the path where the real width cannot be drawn clearly.'],
  ['one named summit in a national atlas','A point symbol','The individual summit is a position rather than a full representation of its footprint.'],
  ['a conservation area covering several square kilometres','A shaded area','An area symbol makes the extent visible on an appropriate map.']
]) add(1,'Which representation usually fits '+object+'?',answer,
  ['A point symbol','A line symbol','A shaded area','A paragraph with no geographic marks'].filter(x=>x!==answer),reason);

const distance = (n,q,ans,unit,why) => {
  const label=x=>x+' '+unit;
  add(n,q,label(ans),[ans+1,ans+3,ans+7].map(label),why);
};
for(const [cm, kmPerCm] of [[3,2],[7,5],[8,6],[4,10],[6,4],[9,3]]) {
  const denom=kmPerCm*100000;
  distance(2,'On a map at 1:'+denom+', two points are '+cm+' cm apart. What is the ground distance?',
    cm*kmPerCm,'kilometres','One map centimetre is '+kmPerCm+' kilometres. Multiply by '+cm+'.');
  distance(2,'The ground distance is '+cm*kmPerCm+' km. On a map where 1 cm represents '+kmPerCm+' km, what is the distance on the map?',
    cm,'centimetres','Divide the ground distance by the kilometres that one map centimetre represents.');
  add(2,'A map states that 1 cm represents '+kmPerCm+' km. What is the representative fraction?',
    '1:'+denom,['1:'+(denom/10),'1:'+(denom/100),'1:'+(denom*10)],'Convert kilometres to centimetres using 100,000 cm per kilometre.');
  add(2,'A map originally at 1:'+denom+' is enlarged so all its lengths double. What is the resulting scale?',
    '1:'+(denom/2),['1:'+denom,'1:'+(denom*2),'1:'+(denom*4)],'Each measured centimetre on the enlarged map represents half the ground distance it did originally.');
  add(2,'Which of these scales is the largest, when one of the choices is 1:'+denom+'?',
    '1:'+(denom/5),['1:'+denom,'1:'+(denom*2),'1:'+(denom*5)],'The smallest denominator gives the largest fraction and the most detail for the same sheet size.');
}
const formatTime = mins => String(Math.floor(mins/60)).padStart(2,'0')+':'+String(mins%60).padStart(2,'0');
for(const [east, west] of [[30,15],[45,0],[75,20],[90,30],[60,10],[50,25]]) {
  const delta = east-west;
  distance(3,'Two places lie on '+west+'° E and '+east+'° E. What is their longitude difference?',
    delta,'degrees','Both lie east of Greenwich, so subtract the smaller reading from the larger.');
  distance(3,'How many minutes apart is local solar time at '+west+'° E and '+east+'° E?',
    delta*4,'minutes','Each degree of longitude represents four minutes of local solar time.');
  const time=720+delta*4;
  add(3,'Local solar time is 12:00 at '+west+'° E. What is local solar time at '+east+'° E?',
    formatTime(time),[formatTime(720-delta*4),formatTime(time+20),formatTime(time+40)],
    'The eastern point is ahead by '+delta*4+' minutes.');
  const cross=east+west;
  distance(3,'A place at '+(west+5)+'° W is compared with a place at '+east+'° E. What is their longitude difference through Greenwich?',
    cross+5,'degrees','Add the angular distances on opposite sides of Greenwich.');
  add(3,'One point is at '+(west+5)+'° N and another at '+(west+5)+'° S. What is their relation to the Equator?',
    'They are equally far from it on opposite sides',['They lie on the same parallel north of it','They are equally far from Greenwich on opposite sides','They share the same latitude including direction'],
    'Latitude is the angular distance north or south of the Equator.');
}
let chapterNumber;
for (const line of fs.readFileSync(path.join(__dirname,'ncert-geography-practical-4-6.txt'),'utf8').trim().split(/\r?\n/)) {
  if (/^[456]$/.test(line)) { chapterNumber=Number(line); continue; }
  const fields=line.split('|');
  assert.equal(fields.length,6,line);
  const [question,answer,a,b,c,why]=fields;
  add(chapterNumber,question,answer,[a,b,c],why);
}
for (const [low,high,steps,ground] of [[80,140,3,600],[150,250,5,1000],[210,270,3,1200],[300,450,5,1500],[400,520,4,2400]]) {
  const relief=high-low;
  distance(5,'A line on a topographic map runs from an elevation of '+low+' m to '+high+' m. What is the rise?',
    relief,'metres','Subtract the lower elevation from the higher one.');
  distance(5,'A contour sequence goes from '+low+' m to '+high+' m in '+steps+' equal intervals. What is the contour interval?',
    relief/steps,'metres','Divide the total change in elevation by the number of contour intervals.');
  const gradient=ground/relief;
  add(5,'Elevation rises from '+low+' m to '+high+' m over '+ground+' m horizontally. What is the gradient expressed as rise to run?',
    '1:'+gradient,['1:'+(gradient+1),'1:'+(gradient+5),'1:'+(gradient*2)],
    'The rise is '+relief+' m. Divide horizontal run by rise to express the ratio as one unit of rise.');
}

const manifest=fs.existsSync(manifestPath)?JSON.parse(fs.readFileSync(manifestPath,'utf8')):{
  subject:'geography',name:'Geography',cls:11,hub:'/ncert/geography/class11/',up:'/ncert/geography/',icon:'globe',alsoHubs:[],chapters:[]
};
const seen=new Set();
const entries=definitions.map(([slug,title,summary,facts],i)=>{
  const questions=banks[i];
  assert.equal(questions.length,30,title);
  for(const q of questions){assert(!seen.has(q.id),q.question);seen.add(q.id);}
  const n=i+1,source='https://ncert.nic.in/textbook/pdf/kegy30'+n+'.pdf';
  return {chapter:{n,bookChapter:n,book,slug,title,source,summary,facts},bank:{title,book,chapter:n,cls:11,exam:'NCERT',subject:'geography',topic:title,source,questions}};
});
fs.mkdirSync(bankDir,{recursive:true});
const slugs=new Set(entries.map(x=>x.chapter.slug));
manifest.chapters=[...manifest.chapters.filter(c=>!slugs.has(c.slug)),...entries.map(x=>x.chapter)].sort((a,b)=>a.n-b.n);
for(const {chapter,bank} of entries) fs.writeFileSync(path.join(bankDir,chapter.slug+'.json'),JSON.stringify(bank,null,2)+'\n');
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
console.log('Built 180 eligible questions for all six Class 11 Practical Geography chapters.');
