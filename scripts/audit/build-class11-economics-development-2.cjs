const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const title = 'Indian Economy 1950?1990';
const book = 'Indian Economic Development';
const slug = 'indian-economy-1950-1990';
const source = 'https://ncert.nic.in/textbook/pdf/keec102.pdf';
const rows = [
  [
    "What does planning specify?",
    "Objectives and the use of resources over a period",
    "Only last year's output",
    "Only the prices of imported goods",
    "The employment contract of one worker"
  ],
  [
    "Which planning goal concerns increasing productive capacity?",
    "Growth",
    "Equity",
    "Self-reliance",
    "Import licensing"
  ],
  [
    "Which goal concerns a fairer distribution of the gains from development?",
    "Equity",
    "Growth alone",
    "Import substitution alone",
    "Mechanisation alone"
  ],
  [
    "What was a purpose of self-reliance in the early plans?",
    "Reducing dependence on foreign supplies",
    "Prohibiting every export",
    "Eliminating domestic firms",
    "Using only imported machinery"
  ],
  [
    "What does modernisation include beyond the adoption of new technology?",
    "Changes in social outlook such as equal opportunities for women",
    "Ending every public investment",
    "Removing all education spending",
    "Replacing most employment with imports"
  ],
  [
    "Why is India's framework described as a mixed economy?",
    "Public and private enterprises coexist",
    "Every enterprise is state owned",
    "No public enterprise exists",
    "Only foreign companies supply markets"
  ],
  [
    "What was the purpose of abolishing intermediaries in agriculture?",
    "To bring many cultivators into a more direct relationship with the state",
    "To expand rent collection by intermediaries",
    "To prohibit cultivation by landowners",
    "To set the price of every crop"
  ],
  [
    "What is a land ceiling?",
    "A legal upper limit on land holdings",
    "A maximum price for a sack of wheat",
    "A minimum interest rate for farms",
    "A target for fertiliser use"
  ],
  [
    "How could loopholes undermine land ceilings?",
    "Owners could divide holdings among relatives on paper",
    "Tenants automatically received full title",
    "Every owner paid the same rent",
    "All laws were enacted identically"
  ],
  [
    "What does marketable surplus measure?",
    "Farm output available for sale after the producer's own use",
    "All crops grown in a district",
    "Farm income after taxes",
    "The price difference between two markets"
  ],
  [
    "Why did high yielding seeds work best with reliable irrigation?",
    "They needed complementary inputs to realise higher yields",
    "They produced the same harvest under all conditions",
    "They replaced every need for water",
    "They were used only for dryland trees"
  ],
  [
    "Which crops were central to the early Green Revolution?",
    "Wheat and rice",
    "Tea and coffee",
    "Cotton and jute only",
    "Coconut and rubber"
  ],
  [
    "Why did early Green Revolution gains vary by region?",
    "Access to water, inputs and credit differed",
    "All farms used exactly the same inputs",
    "Every region grew only wheat",
    "Agriculture had the same output everywhere"
  ],
  [
    "How could cheaper farm credit support Green Revolution adoption?",
    "It helped farmers pay for seeds and complementary inputs",
    "It removed the need for irrigation",
    "It prevented fertiliser purchases",
    "It converted farm output into imports"
  ],
  [
    "Why did higher output of food grains matter for consumers?",
    "It could increase supplies reaching markets",
    "It automatically reduced supplies",
    "It eliminated household demand for food",
    "It prohibited sales of grain"
  ],
  [
    "What concern did continued farm employment raise despite agriculture's falling GDP share?",
    "Workers were slow to move into other sectors",
    "Agriculture no longer employed anyone",
    "Industry immediately employed all workers",
    "Employment shares must equal GDP shares"
  ],
  [
    "Why did the state lead investment in several heavy industries?",
    "Private capital and demand were limited relative to the scale of projects",
    "The state had no role in infrastructure",
    "All heavy industry was already fully developed",
    "Every household could finance a steel mill"
  ],
  [
    "What role did the Industrial Policy Resolution of 1956 give the state?",
    "A leading role in key industries",
    "Responsibility only for retail shops",
    "No role in industrial ownership",
    "Ownership of all foreign agriculture"
  ],
  [
    "What did industrial licensing regulate?",
    "Decisions such as opening or expanding certain industrial capacity",
    "The choice of meals in households",
    "The rainfall received by farms",
    "The names assigned to villages"
  ],
  [
    "How could licensing encourage geographically balanced development?",
    "Authorities could favour projects in less developed areas",
    "It required every project to locate in one city",
    "It stopped industrialisation outside ports",
    "It controlled only farm prices"
  ],
  [
    "Why did planners support small-scale industries?",
    "They could use relatively more labour and create employment",
    "They required the greatest capital per worker",
    "They necessarily imported every input",
    "They employed workers only abroad"
  ],
  [
    "What did reservation for small-scale industry involve?",
    "Earmarking production of selected goods for small enterprises",
    "Prohibiting small firms from producing goods",
    "Allowing only imports of selected goods",
    "Removing all distinctions between producers"
  ],
  [
    "What does import substitution aim to do?",
    "Replace some imported goods with domestic production",
    "Replace domestic products entirely with imports",
    "End all local manufacturing",
    "Shift all production to services"
  ],
  [
    "How can an import tariff protect a domestic producer?",
    "It raises the price of competing imported goods",
    "It pays foreign sellers to lower their prices",
    "It reduces imported prices in every case",
    "It prohibits all domestic production"
  ],
  [
    "How does an import quota differ from a tariff?",
    "It limits import quantity directly",
    "It is a duty charged on import value",
    "It raises household income tax",
    "It controls exports only"
  ],
  [
    "Why might temporary protection help a young industry?",
    "It gives firms time to build capabilities before facing strong foreign competition",
    "It makes skill and investment permanently unnecessary",
    "It guarantees all firms remain efficient",
    "It prevents any domestic sale"
  ],
  [
    "What risk can prolonged protection create?",
    "Weak incentives to improve quality and reduce costs",
    "Immediate exposure to too much competition",
    "Guaranteed lower prices in every market",
    "Automatic export competitiveness"
  ],
  [
    "What outcome followed the early decades of industrial development?",
    "Industrial production became more diversified",
    "Modern industry returned to textiles alone",
    "Capital goods disappeared from domestic production",
    "The economy ceased producing industrial goods"
  ],
  [
    "Why was public ownership alone insufficient to guarantee good performance?",
    "Results also depended on management, costs and the purpose of the enterprise",
    "Public ownership eliminates all production costs",
    "A public enterprise cannot produce industrial goods",
    "Every public firm faced identical market conditions"
  ],
  [
    "What is a balanced assessment of the 1950-1990 strategy?",
    "It built production capacity while some controls reduced competition and efficiency",
    "It brought no change in productive capacity",
    "Every control achieved all its objectives",
    "Industrial growth made policy review unnecessary"
  ]
];
const notes = [
  "A plan sets goals and describes how available resources will be used to pursue them.",
  "Growth aims to increase the economy's capacity to produce goods and services.",
  "Equity considers who benefits from growth and whether basic needs are met.",
  "Domestic capacity could reduce reliance on imports in important areas.",
  "The planning goal embraces social change as well as technology.",
  "The state and private producers both organise economic activity.",
  "Abolition sought to remove layers of rent collectors between cultivators and government.",
  "Ceilings aimed to make excessive holdings available for redistribution.",
  "Paper transfers could help owners keep effective control over land.",
  "What farmers retain for their own needs is excluded from the surplus available to market.",
  "Water and other inputs were part of the package that raised productivity.",
  "The early spread of high yielding varieties centred on major food grains.",
  "Regions with reliable irrigation and access to inputs could adopt the package sooner.",
  "Lower borrowing costs reduced a financial barrier to buying the inputs.",
  "When surplus output is sold, consumers have access to more grain.",
  "Output composition changed faster than the distribution of jobs.",
  "Costly industrial projects required financing and coordination beyond much of the private sector at the time.",
  "The resolution reserved or prioritised important industrial activities for the public sector.",
  "Licences were used to direct private industrial investment and expansion.",
  "Location conditions and incentives were used to influence where investment went.",
  "Small firms were regarded as relatively labour intensive.",
  "Reservation sheltered selected product lines for small firms.",
  "Domestic industry is encouraged to supply goods previously bought abroad.",
  "A tariff increases the landed cost of imported goods and changes relative prices.",
  "A quota caps quantities, whereas a tariff is a tax.",
  "A new industry may need time to develop production experience and scale.",
  "Sheltered firms may face less pressure to improve performance.",
  "New capabilities expanded the range of goods India could make.",
  "Ownership by itself does not determine efficiency or social value.",
  "The chapter discusses achievements alongside the limitations that prompted policy reform."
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
  n:2, bookChapter:2, book, title, slug, source,
  summary:'Study the goals and trade-offs of early Indian planning through agriculture, public industry and trade policy.',
  facts:['Plans pursued growth, modernisation, self-reliance and equity.','Land reform and new farm inputs changed agriculture.','Public investment helped build industrial capacity.','Import substitution protected domestic firms and could weaken competition.']
};
manifest.chapters = [...manifest.chapters.filter(c => c.slug !== slug), chapter].sort((a,b) => a.n-b.n);
fs.mkdirSync(bankDir,{recursive:true});
fs.writeFileSync(path.join(bankDir,slug+'.json'),JSON.stringify({ title, book, chapter:2, cls:11, exam:'NCERT', subject:'economics', topic:title, source, questions },null,2)+'\n');
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
