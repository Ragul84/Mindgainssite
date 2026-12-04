#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {exampleReady}=require('../../worker/practice-eligibility.cjs');
const root=path.resolve(__dirname,'../..'),base=path.join(root,'assets/quiz-data/ncertv2/biology/class12');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/biology-class12.json'),'utf8'));
const expected=[
 ['sexual-reproduction-in-flowering-plants','Four','How many microsporangia','Three'],
 ['sexual-reproduction-in-flowering-plants','Seven cells and eight nuclei','How many cells and nuclei','Eight cells and seven nuclei'],
 ['sexual-reproduction-in-flowering-plants','Triploid','What usual ploidy','Haploid'],
 ['human-reproduction','Sertoli cells','Which testicular cells','Leydig cells'],
 ['human-reproduction','Four','How many spermatids','Two'],
 ['human-reproduction','Ampullary-isthmic junction of the oviduct','Where does fertilisation','Uterine cavity'],
 ['reproductive-health','A non-steroidal oral contraceptive','Saheli is described','A copper IUD'],
 ['reproductive-health','Transfer of a zygote or early embryo into the fallopian tube','What is ZIFT','Transfer of sperm into the uterus'],
 ['principles-of-inheritance-and-variation','3 dominant : 1 recessive','what phenotype ratio','1 dominant : 1 recessive'],
 ['principles-of-inheritance-and-variation','Valine replaces glutamic acid at the sixth position','Which amino-acid substitution','A whole extra chromosome 21'],
 ['principles-of-inheritance-and-variation','XXY (one extra X chromosome)','Which sex-chromosome constitution is associated with Klinefelter','XO (single X chromosome)']
];
const errors=[],ids=new Set(),stems=new Set();
for(let n=1;n<=4;n++){
 const chapter=manifest.chapters.find(c=>c.n===n),file=path.join(base,`${chapter?.slug}.json`);
 if(!chapter||!fs.existsSync(file)){errors.push(`chapter ${n} page bank or manifest missing`);continue;}
 const bank=JSON.parse(fs.readFileSync(file,'utf8'));
 if(bank.questions.length!==30)errors.push(`${chapter.title}: expected 30, got ${bank.questions.length}`);
 if(!bank.source.includes(`https://ncert.nic.in/textbook/pdf/lebo10${n}.pdf`))errors.push(`${chapter.title}: NCERT source missing`);
 for(const q of bank.questions){
  if(!exampleReady(q))errors.push(`${chapter.title}: ineligible ${q.id}`);
  if(ids.has(q.id)||stems.has(q.question.trim().toLowerCase()))errors.push(`duplicate ${q.id}`);
  if(q.options.length!==4||new Set(q.options).size!==4)errors.push(`invalid options ${q.id}`);
  if(!Number.isInteger(q.answer_index)||q.answer_index<0||q.answer_index>3)errors.push(`invalid key ${q.id}`);
  if((q.explanation||'').length<24)errors.push(`short explanation ${q.id}`);
  ids.add(q.id);stems.add(q.question.trim().toLowerCase());
 }
}
for(const [slug,fragment,stem,wrong] of expected){
 const b=JSON.parse(fs.readFileSync(path.join(base,`${slug}.json`),'utf8'));
 const q=b.questions.find(x=>x.question.toLowerCase().includes(stem.toLowerCase()));
 if(!q)errors.push(`missing answer-check case: ${stem}`);
 else if(q.options[q.answer_index]!==fragment)errors.push(`${stem}: expected ${fragment}, got ${q.options[q.answer_index]}`);
 else if(q.options[q.answer_index]===wrong)errors.push(`${stem}: distractor equals key`);
}
if(manifest.chapters.filter(c=>c.n<=4).length!==4)errors.push('Class 12 Biology manifest must include chapters 1-4');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Class 12 Biology Chapters 1-4: 120/120 eligible; unique stems, NCERT sources, structure and selected answer regressions passed.');
