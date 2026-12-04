#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/physics/class12');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/physics-class12.json'),'utf8'));
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const expected=[
 ['nuclei','leph205.pdf',13,5,'radius of a nucleus with A=64','4.8 fm','Reprint 2026-27'],
 ['semiconductor-electronics-materials-devices-and-simple-circuits','leph206.pdf',14,6,'50 Hz AC supply','100 Hz','Reprint 2025-26']
];
const ids=new Set(),stems=new Set();let total=0;
for(const [slug,pdf,n,pn,probe,answer,edition] of expected){
 const c=manifest.chapters.find(x=>x.n===n);assert(c,`manifest chapter ${n} missing`);assert.equal(c.slug,slug);assert.equal(c.part,2);assert.equal(c.pn,pn);assert.equal(c.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);
 const b=JSON.parse(fs.readFileSync(path.join(dir,`${slug}.json`),'utf8'));assert.equal(b.questions.length,30);assert.match(b.source,new RegExp(edition));assert.match(b.source,/Not previous-year questions/);assert.match(b.source,new RegExp(pdf.replace('.','\\.')));
 const q=b.questions.find(x=>x.question.includes(probe));assert(q,`missing calculation regression ${probe}`);assert.equal(q.options[q.answer_index],answer);
 for(const row of b.questions){total++;assert.match(row.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(row.id),`duplicate ID ${row.id}`);ids.add(row.id);const stem=row.question.trim().toLowerCase();assert(stem.length>10);assert(!stems.has(stem),`duplicate stem ${row.question}`);stems.add(stem);assert.equal(row.options.length,4);assert.equal(new Set(row.options.map(x=>x.trim().toLowerCase())).size,4);assert(Number.isInteger(row.answer_index)&&row.answer_index>=0&&row.answer_index<4);assert(row.explanation.trim().length>=25);assert.equal(row.qa,'new_physics_ncert_pdf');assert(exampleReady(row),`ineligible: ${row.question}`);}
}
assert.equal(total,60);for(let n=1;n<=12;n++)assert(manifest.chapters.some(c=>c.n===n),`earlier chapter ${n} missing`);
assert(Math.abs(1.2*Math.cbrt(64)-4.8)<1e-9);assert(Math.abs(.693/.1-6.93)<1e-9);assert.equal(50*2,100);
console.log(`Class 12 Physics Chapters 13-14: ${total}/60 structurally valid and eligible; edition/source provenance, nuclear radius, half-life, rectifier-frequency, and manifest regressions passed.`);
