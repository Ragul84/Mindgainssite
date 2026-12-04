#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),base=path.join(root,'assets/quiz-data/ncertv2/biology/class12');
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/biology-class12.json'),'utf8'));
const refs={5:'lebo105.pdf',6:'lebo106.pdf',7:'lebo107.pdf',8:'lebo108.pdf'};
const expected=[
 ['molecular-basis-of-inheritance','Guanine and cytosine','Which base pair has three hydrogen bonds'],
 ['molecular-basis-of-inheritance','The lac z (lacZ) gene','Which lac-operon structural gene encodes β-galactosidase'],
 ['molecular-basis-of-inheritance','Each daughter DNA molecule contains one parental strand and one newly made strand','What is the defining outcome of semiconservative DNA replication'],
 ['evolution','0.04','If a recessive allele has frequency q = 0.2'],
 ['evolution','2 × p × q','Under Hardy–Weinberg equilibrium, what is the expected heterozygote frequency'],
 ['evolution','Convergent evolution under similar functional demands','What do analogous structures usually indicate'],
 ['human-health-and-disease','CD4 helper T cells','Which lymphocytes are central targets of HIV'],
 ['human-health-and-disease','A primary response of relatively low intensity','What is the usual character of the immune response'],
 ['human-health-and-disease','Temporary protection from antibodies transferred from another source','What is passive immunity'],
 ['microbes-in-human-welfare','Lactic acid bacteria such as Lactobacillus','Which microbes help convert milk into curd'],
 ['microbes-in-human-welfare','Penicillium notatum','Which mould is named in the NCERT account'],
 ['microbes-in-human-welfare','Alexander Fleming','Who identified penicillin after observing'],
 ['microbes-in-human-welfare','It decreases as organic matter is reduced','What generally happens to BOD as sewage is effectively treated biologically']
];
const errors=[],ids=new Set(),stems=new Set();
for(let n=5;n<=8;n++){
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
if(manifest.chapters.filter(c=>c.n>=5&&c.n<=8).length!==4)errors.push('Class 12 Biology chapters 5-8 manifest incomplete');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Class 12 Biology Chapters 5-8: 120/120 structurally eligible; source metadata, unique stems/IDs, options, explanations and selected answer regressions passed.');
