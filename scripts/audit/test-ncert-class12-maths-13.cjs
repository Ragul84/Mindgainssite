#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {exampleReady}=require('../../worker/practice-eligibility.cjs');
const file=path.resolve(__dirname,'../../assets/quiz-data/ncertv2/maths/class12/probability.json');
const bank=JSON.parse(fs.readFileSync(file,'utf8')),errors=[];
if(bank.questions.length!==30)errors.push(`expected 30 questions, got ${bank.questions.length}`);
if(!bank.source.includes('ncert.nic.in/textbook/pdf/lemh207.pdf'))errors.push('official NCERT Chapter 13 source missing');
const manifest=JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/ncert-chapters/maths-class12.json'),'utf8'));
if(manifest.chapters.length!==13||!manifest.chapters.some(c=>c.n===13&&c.slug==='probability'))errors.push('Class 12 hub manifest must contain all 13 chapters');
const page=path.resolve(__dirname,'../../ncert/maths/class12/probability/index.html');
if(!fs.existsSync(page)||!fs.readFileSync(page,'utf8').includes('data-quiz-src'))errors.push('interactive Probability chapter page is missing');
const ids=new Set(),stems=new Set();
for(const q of bank.questions){
 if(!exampleReady(q))errors.push(`publication-ineligible ${q.id}`);
 if(ids.has(q.id)||stems.has(q.question.trim().toLowerCase()))errors.push(`duplicate ID/stem ${q.id}`);
 if(q.options.length!==4||new Set(q.options).size!==4)errors.push(`invalid options ${q.id}`);
 if(!Number.isInteger(q.answer_index)||q.answer_index<0||q.answer_index>3)errors.push(`invalid answer index ${q.id}`);
 if(!q.explanation||q.explanation.length<20)errors.push(`missing explanation ${q.id}`);
 ids.add(q.id);stems.add(q.question.trim().toLowerCase());
}
function answer(fragment,expected){const q=bank.questions.find(x=>x.question.toLowerCase().includes(fragment.toLowerCase()));if(!q)errors.push(`missing check case: ${fragment}`);else if(q.options[q.answer_index]!==expected)errors.push(`${fragment}: expected ${expected}, got ${q.options[q.answer_index]}`);}
answer('P(A intersection B)=1/5','2/5');
answer('Three fair coins are tossed','1/4');
answer('Find the probability of drawing a red ball','3/5');
answer('probability it came from urn B','2/3');
answer('probability a randomly selected item is defective','9/500');
answer('probability a defective item came from factory B','2/3');
answer('Given a positive result','1/12');
answer('find its expected value','1');
answer('find its variance','1/2');
answer('find P(X=2)','3/8');
answer('n=8 and p=1/4, find its variance','3/2');
// Independent arithmetic checks for conditional/total probability, Bayes, moments and binomial formulas.
const close=(x,y)=>Math.abs(x-y)<1e-12;
if(!close((1/5)/(1/2),2/5))errors.push('conditional probability calculation failed');
const red=(.5*2/5)+(.5*4/5),fromB=(.5*4/5)/red;
if(!close(red,3/5)||!close(fromB,2/3))errors.push('urn total-probability/Bayes calculation failed');
const defect=.6*.01+.4*.03;if(!close(defect,9/500)||!close((.4*.03)/defect,2/3))errors.push('factory Bayes calculation failed');
const positive=.01*.9+.99*.1;if(!close((.01*.9)/positive,1/12))errors.push('diagnostic-test Bayes calculation failed');
const mean=0*.25+1*.5+2*.25,second=0*.25+1*.5+4*.25;
if(!close(mean,1)||!close(second-mean*mean,.5))errors.push('random-variable mean/variance calculation failed');
const choose=(n,r)=>{let v=1;for(let i=1;i<=r;i++)v=v*(n-i+1)/i;return v;};
if(!close(choose(4,1)*.25*Math.pow(.75,3),27/64)||!close(Math.pow(.75,4),81/256)||!close(choose(3,2)*Math.pow(.5,3),3/8))errors.push('binomial probability calculation failed');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Class 12 Maths Chapter 13 Probability: 30/30 eligible; structural, Bayes, moments and binomial regression checks passed.');
