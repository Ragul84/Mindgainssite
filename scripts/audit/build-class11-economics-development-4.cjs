const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { exampleReady } = require('../../worker/practice-eligibility.cjs');
const root = path.resolve(__dirname, '../..');
const title = 'Human Capital Formation in India';
const book = 'Indian Economic Development';
const slug = 'human-capital-formation-in-india';
const source = 'https://ncert.nic.in/textbook/pdf/keec104.pdf';
const rows = [
  [
    "What does human capital capture?",
    "Skills and capacities embodied in people",
    "Currency held by banks",
    "Machines owned by firms",
    "Land under cultivation"
  ],
  [
    "Which action directly builds human capital?",
    "Training workers to maintain equipment",
    "Buying more land for speculation",
    "Changing the exchange rate",
    "Replacing a loan with another loan"
  ],
  [
    "Why is education treated as an investment in human capital?",
    "It can build capabilities used throughout a person's life",
    "It guarantees that everyone earns the same wage",
    "It is counted as building machinery",
    "It removes the need for experience"
  ],
  [
    "How can better health raise a worker's productive capacity?",
    "It can reduce illness and support sustained work",
    "It mechanically raises the price of products",
    "It increases the physical size of a factory",
    "It eliminates the need for any training"
  ],
  [
    "Which health expenditure can build human capital before anyone falls ill?",
    "Vaccination",
    "Buying machine tools",
    "Interest on old debt",
    "A tariff on farm goods"
  ],
  [
    "What is a direct cost of attending a fee-charging course?",
    "Tuition paid for the course",
    "Wages the student could otherwise earn",
    "An unrelated household tax",
    "The wages an instructor might earn elsewhere"
  ],
  [
    "What is an opportunity cost of leaving paid work to study full time?",
    "Income forgone while studying",
    "The course enrolment fee",
    "The price of textbooks purchased",
    "The bus fare to the college"
  ],
  [
    "Why might someone migrate for work as a human capital decision?",
    "Expected earnings may justify the cost of moving",
    "Moving always guarantees a job",
    "Travel eliminates skill differences",
    "Migration necessarily lowers wages"
  ],
  [
    "Which expense helps a person assess education or job alternatives?",
    "Obtaining reliable information about courses and vacancies",
    "Buying more production machinery",
    "Paying interest on public debt",
    "Purchasing extra inventory"
  ],
  [
    "Which example illustrates training provided by an employer?",
    "An experienced technician teaches a recruit during paid work",
    "A customer buys a finished good",
    "A firm buys a foreign bond",
    "A landlord collects rent"
  ],
  [
    "Why might a firm pay for worker training?",
    "It expects future productivity gains to justify the cost",
    "The training always has zero cost",
    "Worker productivity must fall after training",
    "Training can never benefit the firm"
  ],
  [
    "How does human capital differ from physical capital in ownership and use?",
    "It is embodied in the person who has the capabilities",
    "It can be detached and sold like a machine",
    "It consists only of buildings",
    "It is owned exclusively by the state"
  ],
  [
    "How do physical and human capital complement each other?",
    "Skilled workers can use equipment more effectively",
    "One always makes the other useless",
    "Training turns every machine into a natural resource",
    "Tools remove the need for knowledge in all jobs"
  ],
  [
    "What extra concern does human development add to a narrow productivity approach?",
    "Education and health improve well-being in their own right",
    "Only wages matter in any comparison",
    "Capabilities matter only if they raise factory output",
    "Health has value only when it lowers business costs"
  ],
  [
    "Why can public funding of basic education be justified even when some households can pay?",
    "Benefits extend beyond individual students and access can be unequal",
    "There are never any social benefits",
    "Private ability to pay guarantees universal access",
    "Public funding can only increase tuition fees"
  ],
  [
    "What is an example of a social benefit of education?",
    "A community gains from wider literacy and better access to information",
    "Only the student's fee changes",
    "Literacy makes communication harder",
    "Benefits must be exactly equal to a student's wage"
  ],
  [
    "Why can low-income families underinvest in education?",
    "They may lack cash or credit to pay even when long-term returns are high",
    "They necessarily face zero school costs",
    "They can always borrow against future wages",
    "Education returns are identical for everyone"
  ],
  [
    "What can unequal access to schools do to human capital formation?",
    "Leave capabilities underdeveloped among excluded groups",
    "Guarantee equal attainment across places",
    "Raise everyone's educational attainment by the same amount",
    "Make access irrelevant to participation"
  ],
  [
    "Why should spending per student be read alongside enrolment and learning outcomes?",
    "Spending shows resources used, while outcomes show some results",
    "Spending alone reports every student's learning",
    "Enrolment tells exactly how much each student learned",
    "Higher budgets make assessment unnecessary"
  ],
  [
    "What does a rise in primary enrolment alone fail to establish?",
    "That all enrolled learners complete school or learn well",
    "That more learners are enrolled",
    "That enrolment has changed",
    "That schools record enrolment"
  ],
  [
    "Which improvement most directly removes a barrier for a remote village?",
    "Providing reliable transport to a nearby school",
    "Building an unrelated export terminal",
    "Changing the base year for GDP",
    "Raising the cost of school supplies"
  ],
  [
    "Why can training lose some of its usefulness over time?",
    "Technology and job tasks can change",
    "Skills must improve without practice",
    "Every job keeps the same methods forever",
    "The worker's education becomes physical capital"
  ],
  [
    "Why do skilled people moving abroad raise concern about brain drain?",
    "The home economy may lose access to some of their skills",
    "Every emigrant loses all skills on departure",
    "Migration always removes education at home",
    "The destination country loses its skill supply"
  ],
  [
    "What may help compensate for some effects of skilled emigration?",
    "Return migration and knowledge links with the home country",
    "Prohibiting all communication with migrants",
    "Assuming all skills vanish at the border",
    "Ending all local training"
  ],
  [
    "Why is high economic growth alone insufficient to infer high human development?",
    "Health and education outcomes can lag behind income growth",
    "A higher GDP guarantees access for every person",
    "Human development measures only national output",
    "Education and health cannot vary across countries"
  ],
  [
    "How can higher income support human capital formation?",
    "It can make more spending on schooling and health affordable",
    "It removes any need for schools",
    "It guarantees equally good outcomes across households",
    "It prevents investment in clinics"
  ],
  [
    "What distinguishes literacy from years of schooling?",
    "Literacy concerns the ability to read and write, while years measure time in education",
    "They are identical in every person",
    "Years in education measure only health",
    "Literacy measures public expenditure"
  ],
  [
    "Why should education opportunities for women be assessed separately?",
    "A national average can conceal gender gaps in access or attainment",
    "All groups necessarily attain the average",
    "Literacy cannot be compared between groups",
    "Gender gaps cannot affect opportunity"
  ],
  [
    "How can access to sanitation contribute to human capital formation?",
    "It can prevent diseases that disrupt learning and work",
    "It replaces school instruction completely",
    "It directly raises the number of machines",
    "It increases the incidence of preventable illness"
  ],
  [
    "Which policy combination best covers several sources of human capital formation?",
    "School access, preventive care and workplace training",
    "A tariff, a trade quota and currency controls",
    "Machinery purchases, land purchases and new warehouses",
    "Higher interest charges, fewer schools and fewer clinics"
  ]
];
const notes = [
  "Knowledge, skills and health can increase what people are able to do.",
  "Training builds skills that can improve the worker's future productivity.",
  "Education can raise future capabilities and expand the work a person can do.",
  "Health affects the energy, attendance and ability that a worker brings to a job.",
  "Preventive care reduces avoidable illness and protects future capacity.",
  "Tuition is an out-of-pocket cost of participation.",
  "Forgone earnings measure the value of the paid work given up.",
  "People may relocate when the expected benefit of access to better jobs exceeds relocation costs.",
  "Information can improve decisions about where to train or work.",
  "Learning on the job increases skills relevant to production.",
  "A firm can recover the cost if improved performance creates enough value.",
  "Skills and health stay with people even when they change employers.",
  "Production often depends on both equipment and the ability to use it.",
  "Human development treats capabilities and quality of life as ends as well as means.",
  "Literacy creates wider benefits while public funding can improve access.",
  "The benefits of education can spill over to other people.",
  "Financial constraints can prevent investment despite expected future benefits.",
  "People need realistic access to education before they can gain its benefits.",
  "Inputs, access and results measure different things.",
  "Participation counts do not by themselves show completion or learning quality.",
  "Transport can reduce the time and practical cost of attending.",
  "Changing tasks can make old skills less relevant unless they are refreshed.",
  "Migration can shift where trained people work and where their skills are used.",
  "Some migrants return with experience or share knowledge through professional ties.",
  "Growth expands resources but outcomes also depend on access and how resources are used.",
  "Additional resources can help households and governments pay for capability-building services.",
  "Time spent in school is an input and does not guarantee a particular skill level.",
  "Disaggregated measures can reveal barriers hidden by overall averages.",
  "Healthier conditions can improve attendance and capacity to learn or work.",
  "Education, health and on-the-job learning build complementary capabilities."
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
  n:4, bookChapter:4, book, title, slug, source,
  summary:'Explain how education, health, training, migration and information develop people?s capabilities and distinguish human capital from human development.',
  facts:['Human capital is embodied in people.','Education and health can improve productivity and well-being.','Training, migration and information can increase access to productive opportunities.','Human development values capabilities as ends in their own right.']
};
manifest.chapters = [...manifest.chapters.filter(c => c.slug !== slug), chapter].sort((a,b) => a.n-b.n);
fs.mkdirSync(bankDir,{recursive:true});
fs.writeFileSync(path.join(bankDir,slug+'.json'),JSON.stringify({ title, book, chapter:4, cls:11, exam:'NCERT', subject:'economics', topic:title, source, questions },null,2)+'\n');
fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
