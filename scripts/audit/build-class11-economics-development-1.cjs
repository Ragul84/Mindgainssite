const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const title = 'Indian Economy on the Eve of Independence';
const book = 'Indian Economic Development';
const slug = 'indian-economy-on-the-eve-of-independence';
const source = 'https://ncert.nic.in/textbook/pdf/keec101.pdf';
const rows = [
  ['Whose economic interests chiefly shaped British colonial policy in India?', 'Britain’s', 'Those of Indian artisans', 'Those of Indian tenant farmers', 'Those of Indian consumers'],
  ['How did India’s trade role change under colonial rule?', 'It supplied raw materials and bought finished manufactures', 'It supplied chiefly machinery and bought only raw materials', 'It traded solely in services', 'It stopped exporting raw produce'],
  ['Why should early colonial national income estimates be read cautiously?', 'They were made by individual researchers without a systematic official series', 'They used complete monthly household surveys', 'They all reported identical results', 'They measured only expenditure in Britain'],
  ['Who is associated with an early estimate of India’s national income?', 'Dadabhai Naoroji', 'Verghese Kurien', 'M. S. Swaminathan', 'Amartya Sen'],
  ['Which sector employed the largest share of India’s workforce at independence?', 'Agriculture', 'Modern manufacturing', 'Transport services', 'Banking'],
  ['Which land settlement inserted landlords between the colonial state and many cultivators?', 'The zamindari system', 'A cooperative farming system', 'A crop insurance scheme', 'An industrial licensing system'],
  ['Why could high rent weaken a tenant’s ability to improve farmland?', 'It left less income available for investment', 'It gave tenants free ownership of the land', 'It automatically financed irrigation', 'It eliminated uncertainty about crops'],
  ['What does commercialisation of agriculture mean in this chapter?', 'Growing crops chiefly for sale', 'Replacing all crop sales with barter', 'Abandoning markets for household production', 'Replacing rent with industrial wages'],
  ['Why did expanding cash-crop production fail to guarantee better living standards for cultivators?', 'The benefits depended on who captured the gains and how production was financed', 'Cash crops always improved irrigation', 'Cultivators no longer owed rent', 'All cash-crop profits went to tenants'],
  ['Which combination constrained agricultural productivity?', 'Limited irrigation and weak investment in improved inputs', 'Widespread mechanisation and abundant irrigation', 'Universal access to cheap farm credit', 'High spending on agricultural research'],
  ['What does deindustrialisation describe in this chapter?', 'Decline of traditional manufacturing without enough modern industry to replace it', 'Expansion of machine tool production across India', 'A shift from farming into factory jobs for most workers', 'Growth of skilled craft exports across all regions'],
  ['Why did the decline of handicrafts hurt employment?', 'Traditional jobs disappeared faster than alternative industrial jobs grew', 'All displaced artisans immediately obtained factory work', 'Farming absorbed workers at higher wages everywhere', 'Demand for factory labour vanished only after independence'],
  ['Which two industries were early centres of modern manufacturing?', 'Cotton textiles and jute textiles', 'Electronics and aircraft assembly', 'Computer hardware and telecommunications', 'Petrochemicals and car manufacturing'],
  ['Which textile industry developed prominently in Bengal?', 'Jute textiles', 'Woollen textiles', 'Cotton textiles centred in Bombay', 'Synthetic fibre manufacturing'],
  ['Which development illustrates early modern steel production?', 'The establishment of Tata Iron and Steel Company', 'The launch of the Green Revolution', 'The creation of farm cooperatives', 'The opening of computer assembly plants'],
  ['Why was a weak capital goods sector a constraint?', 'It limited domestic production of machinery needed by other industries', 'It prevented farmers from selling any crops', 'It eliminated any need for imported machinery', 'It made consumer goods impossible to import'],
  ['Which item fits the pattern of colonial Indian exports?', 'Raw cotton', 'Finished machinery', 'Imported pharmaceuticals', 'British factory cloth'],
  ['Which goods were prominent in colonial India’s import basket?', 'Manufactured consumer goods from Britain', 'Only food crops grown locally', 'Only cotton grown in India', 'Handmade Indian textiles'],
  ['How did opening the Suez Canal affect colonial trade?', 'It shortened the sea route between Britain and India', 'It ended maritime trade between Britain and India', 'It prevented European ships from reaching Asia', 'It made railways the only export route'],
  ['Why did a merchandise export surplus bring limited benefits to India under colonial rule?', 'Some earnings paid colonial expenses rather than financing domestic development', 'Export earnings automatically went to local schools', 'The surplus was distributed directly to farmers', 'Every surplus financed only machinery imports'],
  ['What demographic change makes 1921 a landmark in the chapter?', 'It marks the divide before a sustained increase in population', 'It was the year the first railway opened', 'It marks the end of all epidemics', 'It was the year India gained independence'],
  ['What does a high infant mortality rate indicate?', 'Many children died before reaching their first birthday', 'Most people migrated before retirement', 'Very few births took place in rural areas', 'Few adults worked in agriculture'],
  ['Which indicator captures expected length of life at birth?', 'Life expectancy at birth', 'Literacy rate', 'Occupational distribution', 'Merchandise trade balance'],
  ['What does low female literacy at independence reveal?', 'Girls and women had limited access to education', 'Girls and women had universal schooling', 'Every woman worked in manufacturing', 'Most women lived in cities'],
  ['What does occupational structure measure?', 'How workers are distributed across types of economic activity', 'How rainfall varies across seasons', 'How goods are priced across markets', 'How taxes are divided between years'],
  ['What qualification is needed when describing colonial occupational change?', 'Some regions shifted away from agriculture even though national change was limited', 'Every region followed the same path', 'The entire country left agriculture at once', 'No region had workers outside agriculture'],
  ['What was a colonial purpose of railway construction?', 'Moving raw materials to ports and supporting administrative control', 'Eliminating all exports of raw materials', 'Building machinery in every village', 'Replacing all ocean shipping'],
  ['What was a broader economic effect of railways?', 'They made travel and trade between regions easier', 'They separated every regional market', 'They eliminated agriculture from the economy', 'They made ports unnecessary'],
  ['Why did roads often leave villages poorly connected?', 'Road investment prioritised administration and movement of goods towards ports', 'The government focused chiefly on every village road', 'All villages already had modern rail connections', 'Ports did not depend on any inland transport'],
  ['Which starting condition faced India’s planners after independence?', 'Low agricultural productivity and a narrow modern industrial base', 'Universal literacy and strong manufacturing across all regions', 'High farm productivity and extensive machinery production', 'An economy already dominated by high-income services']
];
const notes = [
  'Colonial economic policy made India serve the needs of the British economy.',
  'Imports of manufactured goods and exports of primary products reflected the colonial trade pattern.',
  'The chapter identifies private estimates rather than a regular official measurement programme.',
  'Naoroji is among the early estimators discussed in the chapter.',
  'Agriculture remained the principal occupation for the workforce.',
  'Zamindars collected rent from cultivators and paid revenue to the state.',
  'Heavy rent claims restricted resources cultivators could invest in land improvement.',
  'Commercial crops are produced for market exchange, often instead of for local consumption.',
  'Commercialisation could favour intermediaries and export interests without improving cultivators’ conditions.',
  'Weak irrigation, limited technology and low investment helped keep farm productivity low.',
  'Traditional industry shrank and the modern industrial sector was too narrow to offset the loss.',
  'Modern factories did not provide enough jobs to replace lost artisan livelihoods.',
  'Cotton and jute textiles were among the earliest modern industries described.',
  'The chapter identifies Bengal as the chief location of jute mills.',
  'Tata Iron and Steel Company was an early example of modern heavy industry.',
  'Capital goods industries provide machinery and equipment for producing other goods.',
  'Primary products such as cotton featured in India’s export trade.',
  'India imported manufactured goods while exporting many primary products.',
  'The shorter route facilitated trade and strengthened Britain’s access to India.',
  'The surplus financed items such as colonial administrative and war expenses.',
  'The chapter treats 1921 as the dividing year between demographic phases.',
  'Infant mortality records deaths within the first year of life relative to live births.',
  'Life expectancy summarises expected years of life under prevailing mortality rates.',
  'Female literacy was particularly low, indicating unequal educational access.',
  'Occupational shares describe where people work, such as agriculture, manufacturing and services.',
  'The chapter notes regional differences despite the limited national shift.',
  'Railways also served colonial commercial and strategic objectives.',
  'Railways helped connect distant markets and increased mobility.',
  'Colonial infrastructure spending was shaped by administration and trade priorities.',
  'Low productivity and limited modern industry were part of the inherited economic structure.'
];
const questions = rows.map(([question, answer, ...options], index) => {
  const hash = createHash('sha256').update(question).digest('hex').slice(0,12);
  const answer_index = parseInt(hash.slice(0,2),16) % 4;
  options.splice(answer_index,0,answer);
  return { id: 'ncq_' + hash, question, options, answer_index, explanation: notes[index], difficulty: 'easy' };
});
if (questions.length !== 30 || !questions.every(exampleReady) || new Set(questions.map(q => q.id)).size !== 30) throw new Error('Invalid chapter bank');
const bankDir = path.join(root,'assets/quiz-data/ncertv2/economics/class11');
const manifestFile = path.join(root,'scripts/data/ncert-chapters/economics-class11.json');
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile,'utf8')) : {
  subject:'economics', name:'Economics', cls:11, hub:'/ncert/economics/class11/', up:'/ncert/economics/', icon:'chart', alsoHubs:[], chapters:[]
};
const chapter = {
  n:1, bookChapter:1, book, title, slug, source,
  summary:'Examine how colonial policies shaped agriculture, industry, trade, employment and infrastructure before independence.',
  facts:['Agriculture employed most workers, while weak investment constrained productivity.','Traditional manufacturing declined faster than modern industry expanded.','India exported many primary products and imported finished manufactures.','Infrastructure served colonial priorities while also linking some domestic markets.']
};
manifest.chapters = [...manifest.chapters.filter(c => c.slug !== slug), chapter].sort((a,b) => a.n-b.n);
fs.mkdirSync(bankDir,{recursive:true});
fs.writeFileSync(path.join(bankDir,slug+'.json'),JSON.stringify({ title, book, chapter:1, cls:11, exam:'NCERT', subject:'economics', topic:title, source, questions },null,2)+'\n');
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
