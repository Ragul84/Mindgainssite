#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),base=path.join(root,'assets/quiz-data/ncertv2/biology/class12');
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/biology-class12.json'),'utf8'));
const refs={9:'lebo109.pdf',10:'lebo110.pdf',11:'lebo111.pdf',12:'lebo112.pdf',13:'lebo113.pdf'};
const expected=[
 ['biotechnology-principles-and-processes','GAATTC','Which sequence is recognised by EcoRI'],
 ['biotechnology-principles-and-processes','Denaturation, primer annealing, extension','Which sequence gives the usual order of PCR stages'],
 ['biotechnology-and-its-applications','It is removed from proinsulin','What happens to the C-peptide'],
 ['biotechnology-and-its-applications','Meloidogyne incognita','Which pest was targeted using RNA interference'],
 ['organisms-and-populations','dN/dt = rN(K − N)/K','Which equation represents logistic population growth'],
 ['organisms-and-populations','Mutualism','Which interaction is represented by +/+'],
 ['ecosystem','NPP = GPP − plant respiration','How is net primary productivity'],
 ['ecosystem','Fragmentation, leaching, catabolism, humification, mineralisation','Which order matches the common stages of decomposition'],
 ['biodiversity-and-conservation','log S = log C + Z log A','Which equation represents the species-area relationship'],
 ['biodiversity-and-conservation','Habitat loss and fragmentation, overexploitation, alien species invasion and co-extinction','Which set contains major causes of biodiversity loss']
];
const errors=[],ids=new Set(),stems=new Set();
for(let n=9;n<=13;n++){
 const c=manifest.chapters.find(x=>x.n===n),file=path.join(base,`${c?.slug}.json`);
 if(!c||!fs.existsSync(file)){errors.push(`chapter ${n}: manifest or bank missing`);continue;}
 const b=JSON.parse(fs.readFileSync(file,'utf8'));
 if(b.questions.length!==30)errors.push(`${c.title}: expected 30, got ${b.questions.length}`);
 if(!b.source.includes(`https://ncert.nic.in/textbook/pdf/${refs[n]}`))errors.push(`${c.title}: official source URL missing`);
 for(const q of b.questions){
  const stem=q.question.trim().toLowerCase();
  if(ids.has(q.id)||stems.has(stem))errors.push(`duplicate ID or stem ${q.id}`);
  if(!q.id||!q.question||q.options?.length!==4||new Set(q.options).size!==4)errors.push(`invalid structure ${q.id}`);
  if(!Number.isInteger(q.answer_index)||q.answer_index<0||q.answer_index>3)errors.push(`invalid answer index ${q.id}`);
  if((q.explanation||'').length<24)errors.push(`short explanation ${q.id}`);
  if(!exampleReady(q))errors.push(`not publication-eligible ${q.id}: ${q.question}`);
  ids.add(q.id);stems.add(stem);
 }
}
for(const [slug,answer,stem] of expected){
 const b=JSON.parse(fs.readFileSync(path.join(base,`${slug}.json`),'utf8'));
 const q=b.questions.find(x=>x.question.toLowerCase().includes(stem.toLowerCase()));
 if(!q)errors.push(`missing regression question ${stem}`);else if(q.options[q.answer_index]!==answer)errors.push(`${stem}: expected ${answer}, got ${q.options[q.answer_index]}`);
}
if(manifest.chapters.filter(c=>c.n>=9&&c.n<=13).length!==5)errors.push('Class 12 Biology chapters 9-13 manifest incomplete');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Class 12 Biology Chapters 9-13: 150/150 publication-eligible; sources, unique IDs/stems, structure and selected answer regressions passed.');
