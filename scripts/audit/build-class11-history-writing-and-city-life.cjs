const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const title = 'Writing and City Life';
const book = 'Themes in World History';
const slug = 'writing-and-city-life';
const source = 'https://ncert.nic.in/textbook/pdf/kehs101.pdf';
const rows = [
  [
    "Which two rivers frame Mesopotamia?",
    "The Tigris and Euphrates",
    "The Nile and Congo",
    "The Indus and Ganges",
    "The Rhine and Danube"
  ],
  [
    "Which modern country contains most of the area discussed in the chapter?",
    "Iraq",
    "Egypt",
    "Greece",
    "Italy"
  ],
  [
    "Why were canals useful for southern Mesopotamian cultivation?",
    "They brought river water to fields beyond the immediate banks",
    "They eliminated the need for drainage",
    "They guaranteed rainfall over all fields",
    "They allowed crops to grow without water"
  ],
  [
    "Which condition could produce disagreements over irrigation?",
    "Upstream users could divert water needed farther down the canal",
    "All farmers received water independently of canals",
    "River water could never be redirected",
    "Cultivation took place exclusively in the hills"
  ],
  [
    "How did an agricultural surplus support urban life?",
    "It helped feed people employed in specialised occupations",
    "It made every resident farm full-time",
    "It prevented craft production",
    "It stopped rural and urban exchange"
  ],
  [
    "Which activity illustrates urban occupational specialisation?",
    "A potter making vessels for buyers while others produce food",
    "Every household practising each trade independently",
    "A community refusing all exchanges",
    "All residents taking the same farming task"
  ],
  [
    "Why did southern cities import materials such as timber and metal?",
    "The alluvial region lacked many local supplies of these materials",
    "Southern cities were forbidden to export grain",
    "The cities had no demand for raw materials",
    "Boats could only carry imported items"
  ],
  [
    "What made river transport useful for trade?",
    "Boats could carry bulky cargo more easily than many land journeys",
    "Boats could travel without access to water",
    "Rivers removed the need for trading partners",
    "Only written documents could be moved by river"
  ],
  [
    "What was one early use of Mesopotamian writing?",
    "Recording goods and transactions",
    "Printing newspapers mechanically",
    "Sending electronic messages",
    "Composing modern electoral registers"
  ],
  [
    "What material supported many written records?",
    "Clay tablets",
    "Wood pulp newsprint",
    "Metal foil for every document",
    "Plastic sheets"
  ],
  [
    "How were cuneiform marks made on a tablet?",
    "By pressing a stylus into damp clay",
    "By printing letters with movable metal type",
    "By painting on factory-made paper",
    "By etching symbols with a laser"
  ],
  [
    "What is the distinction between cuneiform and Akkadian?",
    "Cuneiform is a writing system and Akkadian is a language",
    "Both are names of rivers",
    "Cuneiform is a city and Akkadian is a ruler",
    "Akkadian is a writing material and cuneiform is a clay mine"
  ],
  [
    "Why was learning to write a specialised task?",
    "Scribes had to learn numerous signs and how to use them",
    "The system used only one sign",
    "Every object automatically produced its own written label",
    "Working with clay required no instruction in signs"
  ],
  [
    "Which find is direct evidence for written bookkeeping?",
    "A clay tablet listing quantities of goods",
    "A pot with no inscription",
    "An unmarked wall foundation",
    "A stone that has no deliberate marks"
  ],
  [
    "What can damage to a clay tablet prevent a historian from doing?",
    "Reading some of the original record",
    "Identifying every piece of surviving clay",
    "Finding any other evidence from the region",
    "Knowing that clay was used"
  ],
  [
    "How did a cylinder seal leave an impression?",
    "It was rolled across damp clay",
    "It was dipped in metal and burned into wood",
    "It was folded around a stone",
    "It was pressed only into dry granite"
  ],
  [
    "What could a seal impression on a container show?",
    "That a particular official or owner authenticated its sealing",
    "The exact contents and weight in all cases",
    "The rate of local rainfall",
    "The name of every worker who made it"
  ],
  [
    "What was one economic role of temples?",
    "They coordinated some production and received goods or offerings",
    "They were used only for movement between ports",
    "They had no dealings with labour or goods",
    "They made coins for all surrounding kingdoms"
  ],
  [
    "What might monumental construction suggest about urban organisation?",
    "Some institutions could mobilise labour and materials",
    "Every worker acted independently without coordination",
    "No division of labour existed",
    "The buildings were always assembled by households acting alone"
  ],
  [
    "Why is the wealth found in royal graves at Ur important evidence?",
    "It shows that some people controlled substantial wealth",
    "It proves all residents had equal property",
    "It gives a complete census of the city",
    "It shows all graves contained the same items"
  ],
  [
    "Why should royal burials be used cautiously to infer ordinary life?",
    "Elite burials may not represent most residents",
    "All burials contain identical objects",
    "Archaeology can only study living residents",
    "Royal graves show exactly how every craft worker lived"
  ],
  [
    "What kind of evidence can show ancient marriage or inheritance practices?",
    "Legal records and related tablets",
    "A modern road map by itself",
    "Undecorated timber by itself",
    "A weather forecast for the region"
  ],
  [
    "Which city illustrates an important settlement along the Euphrates trade route?",
    "Mari",
    "Athens",
    "Memphis",
    "Rome"
  ],
  [
    "Why was Mari?s location valuable to rulers?",
    "Goods moving along the river could pass its trading point",
    "It was cut off from every trade route",
    "It controlled access to the English Channel",
    "It was surrounded by ocean on every side"
  ],
  [
    "How could herders and farmers complement each other?",
    "They could trade livestock products for crops and other goods",
    "They produced identical goods under identical conditions",
    "They had no resources to exchange",
    "They were legally barred from meeting anywhere"
  ],
  [
    "Why could herders and settled cultivators also come into conflict?",
    "Animals might enter fields or groups might compete over water",
    "Both groups always used separate resources",
    "Groups sharing a landscape can never disagree",
    "Crops needed no water and animals could not move"
  ],
  [
    "Which site is associated with early urban development in southern Mesopotamia?",
    "Uruk",
    "Sparta",
    "Mohenjo-daro",
    "Alexandria"
  ],
  [
    "What makes a clay tablet and a building plan different sources?",
    "One preserves written information and the other records spatial organisation",
    "Both necessarily give a complete list of workers",
    "Neither can support historical inference",
    "Both show only literary stories"
  ],
  [
    "What does the Epic of Gilgamesh help a reader examine?",
    "Ideas expressed about kingship and city life",
    "Exact annual population counts for every city",
    "Complete shipping accounts for all merchant vessels",
    "The measurements of every canal"
  ],
  [
    "Which combination best supports a study of Mesopotamian city life?",
    "Settlement remains, administrative tablets and material objects",
    "A single legend treated as proof of every event",
    "A modern map without ancient evidence",
    "An unverified estimate without supporting records"
  ]
];
const notes = [
  "Mesopotamia refers to the land between the Tigris and Euphrates.",
  "Much of ancient Mesopotamia lies within present-day Iraq.",
  "Irrigation made cultivation possible over a wider area.",
  "Shared canals required coordination over water distribution.",
  "Surplus food could support workers concentrating on other activities.",
  "Specialisation involves concentrating on particular tasks and obtaining other goods through exchange.",
  "Trade provided materials difficult to obtain near the southern cities.",
  "Waterways helped move crops and materials in substantial quantities.",
  "Early tablets kept records of quantities and exchanges.",
  "Scribes used damp clay, which could harden and preserve impressions.",
  "The stylus produced marks that included wedge shapes.",
  "A script can be used to record more than one language.",
  "Mastering and interpreting the signs required sustained training.",
  "A list of items and quantities provides direct evidence of record keeping.",
  "A break can remove marks that recorded details such as quantities or names.",
  "Rolling transferred the engraved design onto a clay surface.",
  "Seals helped identify responsibility for goods or transactions.",
  "Temple institutions collected and managed resources alongside their religious functions.",
  "Large projects require organising people and resources.",
  "Exceptional burials illustrate the concentration of wealth among elites.",
  "Evidence from a wealthy minority cannot stand in for the whole population.",
  "Legal documents can record family agreements, disputes and inheritance.",
  "Mari was located on the Euphrates and benefited from regional trade.",
  "Its river position connected traders and could generate revenue through trade.",
  "Their different activities could yield goods useful to one another.",
  "Shared access to fields, grazing and water could cause disputes.",
  "Uruk was among the large early southern Mesopotamian urban centres.",
  "Different kinds of evidence can answer different historical questions.",
  "Literature can reveal values and images of the city while requiring interpretation.",
  "Comparing archaeological and written evidence helps historians test interpretations."
];
const questions = rows.map(([question, answer, ...options], index) => {
  const hash = createHash('sha256').update(question).digest('hex').slice(0,12);
  const answer_index = parseInt(hash.slice(0,2),16) % 4;
  options.splice(answer_index,0,answer);
  return { id: 'ncq_' + hash, question, options, answer_index, explanation: notes[index], difficulty: 'easy' };
});
if (questions.length !== 30 || !questions.every(exampleReady) || new Set(questions.map(q => q.id)).size !== 30) throw new Error('Invalid chapter bank');
const bankDir = path.join(root,'assets/quiz-data/ncertv2/history/class11');
const manifestFile = path.join(root,'scripts/data/ncert-chapters/history-class11.json');
const manifest = fs.existsSync(manifestFile) ? JSON.parse(fs.readFileSync(manifestFile,'utf8')) : {
  subject:'history', name:'History', cls:11, hub:'/ncert/history/class11/', up:'/ncert/history/', icon:'chart', alsoHubs:[], chapters:[]
};
const chapter = {
  n:1, bookChapter:1, book, title, slug, source,
  summary:'Investigate how cities, trade and writing developed in Mesopotamia and how historians use surviving evidence.',
  facts:['The Tigris and Euphrates shaped settlement and transport.','Agricultural surpluses supported urban specialisation.','Clay tablets and seals preserve evidence of administration and trade.','Material remains and written sources reveal different aspects of urban life.']
};
manifest.chapters = [...manifest.chapters.filter(c => c.slug !== slug), chapter].sort((a,b) => a.n-b.n);
fs.mkdirSync(bankDir,{recursive:true});
fs.writeFileSync(path.join(bankDir,slug+'.json'),JSON.stringify({ title, book, chapter:1, cls:11, exam:'NCERT', subject:'history', topic:title, source, questions },null,2)+'\n');
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
