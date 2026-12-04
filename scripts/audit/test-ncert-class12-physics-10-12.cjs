#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/physics/class12');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/physics-class12.json'),'utf8'));
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const expected=[
 ['wave-optics','leph202.pdf',10,2,'YDSE setup uses λ=600 nm','2.4 mm'],
 ['dual-nature-of-radiation-and-matter','leph203.pdf',11,3,'work function 2.0 eV','3.0 eV'],
 ['atoms','leph204.pdf',12,4,'falls from n=3 to n=2','1.89 eV']
];
const ids=new Set(),stems=new Set();let total=0;
for(const [slug,pdf,n,pn,formula,answer] of expected){
 const c=manifest.chapters.find(x=>x.n===n);assert(c,`manifest chapter ${n} missing`);
 assert.equal(c.slug,slug);assert.equal(c.part,2);assert.equal(c.pn,pn);assert.equal(c.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);
 const b=JSON.parse(fs.readFileSync(path.join(dir,`${slug}.json`),'utf8'));assert.equal(b.questions.length,30);
 assert.match(b.source,/Reprint 2026-27/);assert.match(b.source,/Not previous-year questions/);assert.match(b.source,new RegExp(pdf.replace('.','\\.')));
 const q=b.questions.find(x=>x.question.includes(formula));assert(q,`missing formula regression: ${formula}`);assert.equal(q.options[q.answer_index],answer);
 for(const row of b.questions){
  total++;assert.match(row.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(row.id),`duplicate ID ${row.id}`);ids.add(row.id);
  const stem=row.question.trim().toLocaleLowerCase();assert(stem.length>10);assert(!stems.has(stem),`duplicate stem ${row.question}`);stems.add(stem);
  assert.equal(row.options.length,4);assert.equal(new Set(row.options.map(x=>x.trim().toLocaleLowerCase())).size,4);
  assert(Number.isInteger(row.answer_index)&&row.answer_index>=0&&row.answer_index<4);assert(row.explanation.trim().length>=25);
  assert.equal(row.qa,'new_physics_ncert_pdf');assert(exampleReady(row),`ineligible option: ${row.question}`);
 }
}
assert.equal(total,90);for(let n=1;n<=9;n++)assert(manifest.chapters.some(c=>c.n===n),`earlier chapter ${n} removed`);
console.log(`Class 12 Physics Chapters 10-12: ${total}/90 structurally valid and eligible; manifest, source provenance and Wave Optics, photoelectric, and Bohr-energy calculations passed.`);
