#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/physics/class12');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/physics-class12.json')));
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const expected=[['alternating-current','leph107.pdf',1],['electromagnetic-waves','leph108.pdf',1],['ray-optics-and-optical-instruments','leph201.pdf',2]];
const ids=new Set(),stems=new Set();let total=0;
for(let k=0;k<expected.length;k++){
 const [slug,pdf,part]=expected[k],c=manifest.chapters.find(x=>x.n===k+7);assert(c);assert.equal(c.slug,slug);assert.equal(c.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);if(part===2){assert.equal(c.part,2);assert.equal(c.pn,1)}else assert.equal(c.part,undefined);
 const b=JSON.parse(fs.readFileSync(path.join(dir,`${slug}.json`)));assert.equal(b.questions.length,30);assert.match(b.source,/Reprint 2026-27/);assert.match(b.source,/Not previous-year questions/);
 for(const q of b.questions){total++;assert.match(q.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(q.id));ids.add(q.id);assert(!stems.has(q.question.toLowerCase()),q.question);stems.add(q.question.toLowerCase());assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(x=>x.toLowerCase())).size,4);assert(Number.isInteger(q.answer_index)&&q.answer_index>=0&&q.answer_index<4);assert(q.explanation.length>=25);assert.equal(q.qa,'new_physics_ncert_pdf');assert(exampleReady(q),`ineligible: ${q.question}`);}
}
function ans(s,part,v){const b=JSON.parse(fs.readFileSync(path.join(dir,`${s}.json`))),q=b.questions.find(x=>x.question.includes(part));assert(q,part);assert.equal(q.options[q.answer_index],v,part);}
ans('alternating-current','220 V AC supply is specified by its rms value','About 311 V');assert(Math.abs(220*Math.sqrt(2)-311.127)<.01);
ans('alternating-current','0.20 H inductor is connected to 50 Hz','62.8 Ω');assert(Math.abs(2*Math.PI*50*.2-62.8)<.1);
ans('alternating-current','100 μF capacitor is connected to 50 Hz','31.8 Ω');assert(Math.abs(1/(2*Math.PI*50*100e-6)-31.8)<.1);
ans('alternating-current','R=40 Ω, XL=50 Ω and XC=20 Ω','50 Ω');assert.equal(Math.hypot(40,50-20),50);
ans('alternating-current','period T of a 50 Hz','0.020 s');assert.equal(1/50,.02);
ans('alternating-current','1000 primary turns and 100 secondary turns','20 V');assert.equal(200*100/1000,20);
ans('electromagnetic-waves','frequency 100 MHz','3 m');assert.equal(3e8/100e6,3);
ans('electromagnetic-waves','600 V/m','2 × 10⁻⁶ T');assert.equal(600/3e8,2e-6);
ans('electromagnetic-waves','3 GHz electromagnetic signal','0.10 m');assert.equal(3e8/3e9,.1);
ans('ray-optics-and-optical-instruments','glass of refractive index 1.5 into air','42°');assert(Math.abs(Math.asin(1/1.5)*180/Math.PI-42)<.3);
ans('ray-optics-and-optical-instruments','concave mirror has focal length −15 cm','At v=−30 cm');assert(Math.abs((1/(-15)-1/(-30))**-1+30)<1e-9);
ans('ray-optics-and-optical-instruments','converging lens has f=+20 cm','+60 cm');assert(Math.abs(1/(1/20+1/(-30))-60)<1e-9);
ans('ray-optics-and-optical-instruments','focal length +0.50 m','+2 D');assert.equal(1/.5,2);
ans('ray-optics-and-optical-instruments','focal length −0.25 m','−4 D');assert.equal(1/-.25,-4);
ans('ray-optics-and-optical-instruments','12 cm below water','9 cm');assert.equal(12/(4/3),9);
assert.equal(total,90);for(const n of [1,2,3,4,5,6])assert(manifest.chapters.some(c=>c.n===n),`prior chapter ${n} lost`);
console.log(`Class 12 Physics Chapters 7-9: ${total}/${total} structurally valid, eligible and unique; AC, EM-wave and ray-optics regressions passed; Chapters 1-6 retained.`);
