const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const title = 'Liberalisation, Privatisation and Globalisation: An Appraisal';
const book = 'Indian Economic Development';
const slug = 'liberalisation-privatisation-and-globalisation';
const source = 'https://ncert.nic.in/textbook/pdf/keec103.pdf';
const rows = [
  [
    "What made the 1991 external payments crisis urgent?",
    "Foreign exchange reserves were running low",
    "The country had too much foreign currency",
    "Imports no longer required payment",
    "All external debts had been cancelled"
  ],
  [
    "Which problem can a balance of payments crisis create for importers?",
    "Difficulty obtaining foreign currency to pay suppliers",
    "Automatic removal of shipping costs",
    "Guaranteed lower prices for all inputs",
    "A legal ban on domestic sales"
  ],
  [
    "How can persistent fiscal deficits contribute to macroeconomic pressure?",
    "Financing them can add to public debt and interest obligations",
    "They eliminate borrowing needs",
    "They guarantee a current account surplus",
    "They remove the cost of servicing debt"
  ],
  [
    "What is the immediate aim of a stabilisation measure?",
    "Address short-term macroeconomic imbalances",
    "Train a new generation of workers",
    "Build an entire new industrial sector",
    "Eliminate every trade restriction permanently"
  ],
  [
    "What distinguishes structural reforms from emergency stabilisation?",
    "They change the rules and institutions that shape long-term performance",
    "They consist only of a single emergency loan",
    "They apply only to one month of imports",
    "They seek no lasting change"
  ],
  [
    "Which policy is an example of industrial liberalisation?",
    "Removing licensing requirements for many industries",
    "Requiring approval for every factory expansion",
    "Restricting all investment to government firms",
    "Banning all competition among producers"
  ],
  [
    "What did lowering import tariffs generally do to protected firms?",
    "Exposed them to stronger import competition",
    "Guaranteed them higher market shares",
    "Prevented consumers buying imports",
    "Eliminated all commercial risk"
  ],
  [
    "Which policy reduces a quantitative barrier to trade?",
    "Removing an import quota",
    "Raising a rent ceiling",
    "Reducing a domestic income tax rate",
    "Changing how GDP is measured"
  ],
  [
    "What does privatisation involve?",
    "Greater private ownership or management of enterprises",
    "Converting every private business into a public enterprise",
    "Removing the need for trade statistics",
    "Lowering duties without changing ownership"
  ],
  [
    "What is disinvestment in a public enterprise?",
    "A sale of some or all government equity",
    "An increase in government ownership",
    "A duty on imported inputs",
    "A payment of wages by the enterprise"
  ],
  [
    "Why may minority disinvestment leave an enterprise publicly controlled?",
    "The government may retain a controlling stake",
    "Any sale cancels all remaining shares",
    "The buyers must automatically manage the firm",
    "Government ownership is unrelated to voting power"
  ],
  [
    "What does globalisation describe?",
    "Greater integration of national economies through cross-border activity",
    "Isolation from every foreign market",
    "A decline in all international communication",
    "The replacement of trade with local barter"
  ],
  [
    "What is outsourcing?",
    "Hiring an outside provider to perform a business activity",
    "Making every input inside one's own firm",
    "Prohibiting contracts with suppliers",
    "Selling the entire firm to government"
  ],
  [
    "How can information technology make services easier to outsource abroad?",
    "It lets firms send data and receive work across borders quickly",
    "It makes language skills irrelevant in every case",
    "It prevents time-sensitive communication",
    "It makes every service require physical transport"
  ],
  [
    "Which is an example of international outsourcing?",
    "An overseas firm hires an Indian provider to process support requests",
    "A household cooks its own lunch",
    "A factory manufactures an input in its own workshop",
    "A shop sells its own inventory locally"
  ],
  [
    "What is a purpose of the WTO framework?",
    "Provide rules for trade between member economies",
    "Set interest rates for all central banks",
    "Manage every member's government budget",
    "Give all members identical tax systems"
  ],
  [
    "Which organisation preceded the WTO as the main multilateral trade agreement?",
    "GATT",
    "The Reserve Bank of India",
    "The Planning Commission",
    "The International Labour Organization"
  ],
  [
    "What could a reduction in bureaucratic barriers encourage?",
    "Entry of new firms",
    "Automatic elimination of competition",
    "A ban on all domestic investment",
    "Identical output in every industry"
  ],
  [
    "What does direct foreign investment normally involve?",
    "An investment with a lasting interest in an enterprise abroad",
    "A tourist paying for a hotel abroad",
    "A household buying an imported grocery item",
    "A worker transferring part of a wage to relatives"
  ],
  [
    "What is a possible benefit of foreign investment?",
    "Access to new capital and technology",
    "A guarantee that every domestic firm grows",
    "The disappearance of market risk",
    "An automatic rise in every rural wage"
  ],
  [
    "What is a potential challenge of stronger foreign competition?",
    "Some domestic producers may struggle to adjust",
    "Every domestic firm gains a guaranteed market",
    "Consumers lose all access to imports by definition",
    "Domestic output must be identical before and after reform"
  ],
  [
    "Why can output growth and employment growth differ?",
    "The sectors expanding output may require relatively little additional labour",
    "Every unit of output requires the same labour everywhere",
    "Employment always grows at exactly the GDP growth rate",
    "Productivity cannot change"
  ],
  [
    "Why should reform outcomes be examined across sectors?",
    "Agriculture, industry and services can respond differently",
    "Aggregate GDP shows every sector's result in equal detail",
    "All reforms change each sector identically",
    "One sector's growth automatically measures the others"
  ],
  [
    "Why can a fall in public investment in irrigation matter to farmers?",
    "It may limit a common input that individual farmers cannot easily supply",
    "It increases rainfall automatically",
    "It guarantees higher yields",
    "It removes the need for farm credit"
  ],
  [
    "Why can imported goods put pressure on small producers even if consumers gain?",
    "Small firms may face lower-priced competition while shoppers get more choice",
    "Consumer choice guarantees every producer higher sales",
    "Imports prevent domestic firms from selling to anyone",
    "Import competition affects prices only abroad"
  ],
  [
    "Why might tariff cuts reduce government revenue from a particular import, holding its taxable value fixed?",
    "Less duty is collected per unit of taxable value",
    "The tax base automatically doubles",
    "The country has switched to a higher tariff",
    "All imports are counted twice"
  ],
  [
    "What can a currency devaluation do to the rupee cost of imports at unchanged foreign prices?",
    "Raise it",
    "Lower it",
    "Hold it fixed in every case",
    "Make imports costless"
  ],
  [
    "What was an aim of financial sector reform?",
    "Increase the role of market forces and competition in finance",
    "Make every bank loan interest-free",
    "Replace deposits with government taxes",
    "End all bank supervision"
  ],
  [
    "Why can averages alone conceal distributional effects of reform?",
    "Gains can be concentrated in some groups or regions",
    "Each household receives exactly the national average",
    "Income distribution cannot change after reform",
    "Regional differences are included in every reported average"
  ],
  [
    "Which approach best appraises the 1991 reforms?",
    "Compare growth, jobs, sectors and distribution together",
    "Judge them solely by one year's imports",
    "Treat all output changes as changes in employment",
    "Ignore policy trade-offs if GDP rises"
  ]
];
const notes = [
  "Limited reserves made it difficult to finance imports and meet obligations abroad.",
  "Foreign suppliers generally require payment in an agreed currency.",
  "Repeated gaps between receipts and spending can increase the stock of debt.",
  "Stabilisation seeks to contain urgent pressures such as inflation or an external payments imbalance.",
  "Structural changes reshape incentives and the way markets and institutions operate.",
  "Liberalisation reduces administrative restrictions on entry or expansion.",
  "Lower duties can make competing imports less expensive.",
  "A quota restricts how much of a product may be imported.",
  "Privatisation concerns the role of private owners or managers.",
  "Disinvestment reduces the stake the government holds.",
  "Selling a minority stake does not necessarily transfer control.",
  "Trade, investment and the international provision of services can increase integration.",
  "The activity is contracted to an external organisation rather than performed in-house.",
  "Digital communications allow some services to be delivered remotely.",
  "A firm contracts a service from an independent provider in another country.",
  "The WTO provides a multilateral framework for negotiating and administering trade rules.",
  "The WTO grew out of the framework established under the General Agreement on Tariffs and Trade.",
  "Easier entry can let new producers compete in markets previously restricted.",
  "Direct investment concerns an ongoing interest in an overseas business.",
  "Some investments bring finance and production knowledge, though results depend on the investment.",
  "Firms that cannot adapt on price or quality may lose sales.",
  "Growth in output does not translate mechanically into the same growth in jobs.",
  "Sector-level evidence reveals differences hidden in economy-wide averages.",
  "Public infrastructure can improve access to water and raise agricultural productivity.",
  "The gains and adjustment costs can fall on different groups.",
  "With a fixed taxable value, duty revenue falls when the rate falls.",
  "More rupees are required for each unit of foreign currency.",
  "Changing entry and operating rules can increase competition while supervision continues.",
  "A higher average can coexist with unequal gains across households or places.",
  "Using several outcomes gives a fuller picture of benefits, costs and remaining problems."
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
  n:3, bookChapter:3, book, title, slug, source,
  summary:'Trace the 1991 reforms and assess how changes in regulation, ownership and international integration affected different parts of the economy.',
  facts:['The external payments crisis prompted stabilisation and structural reforms.','Liberalisation reduced some administrative restrictions.','Disinvestment and privatisation can change the state?s role in enterprises.','Reform outcomes differ across sectors and groups.']
};
manifest.chapters = [...manifest.chapters.filter(c => c.slug !== slug), chapter].sort((a,b) => a.n-b.n);
fs.mkdirSync(bankDir,{recursive:true});
fs.writeFileSync(path.join(bankDir,slug+'.json'),JSON.stringify({ title, book, chapter:3, cls:11, exam:'NCERT', subject:'economics', topic:title, source, questions },null,2)+'\n');
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
