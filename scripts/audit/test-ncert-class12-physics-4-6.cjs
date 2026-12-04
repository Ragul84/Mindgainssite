#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/physics/class12');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/physics-class12.json')));
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const expected=[['moving-charges-and-magnetism','leph104.pdf'],['magnetism-and-matter','leph105.pdf'],['electromagnetic-induction','leph106.pdf']];
const ids=new Set(),stems=new Set();let total=0;
for(let k=0;k<expected.length;k++){
 const [slug,pdf]=expected[k],c=manifest.chapters.find(x=>x.n===k+4);assert(c);assert.equal(c.slug,slug);assert.equal(c.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);
 const b=JSON.parse(fs.readFileSync(path.join(dir,`${slug}.json`)));assert.equal(b.questions.length,30);assert.match(b.source,/Physics Part I, Class XII, Reprint 2026-27/);assert.match(b.source,/Not previous-year questions/);
 for(const q of b.questions){total++;assert.match(q.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(q.id));ids.add(q.id);assert(!stems.has(q.question.toLowerCase()),q.question);stems.add(q.question.toLowerCase());assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(x=>x.toLowerCase())).size,4);assert(Number.isInteger(q.answer_index)&&q.answer_index>=0&&q.answer_index<4);assert(q.explanation.length>=25);assert.equal(q.qa,'new_physics_ncert_pdf');assert(exampleReady(q),`ineligible: ${q.question}`);}
}
function ans(s,part,v){const b=JSON.parse(fs.readFileSync(path.join(dir,`${s}.json`))),q=b.questions.find(x=>x.question.includes(part));assert(q,part);assert.equal(q.options[q.answer_index],v,part);}
ans('moving-charges-and-magnetism','50 turns, area 0.020 m² and current 0.40 A','0.40 A m²');assert.equal(50*.02*.4,.4);
ans('moving-charges-and-magnetism','moves east while a magnetic field points north','Vertically upward');
ans('magnetism-and-matter','moment 0.20 A m² in a 0.50 T field','0.050 N m');assert(Math.abs(.2*.5*Math.sin(Math.PI/6)-.05)<1e-12);
ans('electromagnetic-induction','0.40 m² loop is in a 0.50 T field','0.20 Wb');assert.equal(.4*.5,.2);
ans('electromagnetic-induction','200-turn coil has flux per turn change by 0.015 Wb','30 V');assert.equal(200*.015/.1,30);
ans('electromagnetic-induction','0.50 m rod moves at 4.0 m/s','0.40 V');assert.equal(.2*.5*4,.4);
ans('electromagnetic-induction','0.25 m rod moves at 8 m/s','0.50 A');assert.equal(.5*.25*8/2,.5);
ans('electromagnetic-induction','0.40 H inductor carries 3.0 A','1.8 J');assert.equal(.5*.4*9,1.8);
ans('electromagnetic-induction','inductance 2 H and current rises uniformly by 3 A','12 V');assert.equal(2*3/.5,12);
ans('electromagnetic-induction','L=0.80 H and its current falls from 5 A to 1 A','16 V');assert.equal(.8*4/.2,16);
ans('electromagnetic-induction','100-turn loop’s flux per turn decreases','10 V');assert.equal(100*.02/.2,10);
assert.equal(total,90);for(const n of [1,2,3])assert(manifest.chapters.some(c=>c.n===n),`prior chapter ${n} lost`);
console.log(`Class 12 Physics Chapters 4-6: ${total}/${total} structurally valid, eligible and unique; formula regressions passed; Chapters 1-3 retained.`);
