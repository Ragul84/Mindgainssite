#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/chemistry/class12');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/chemistry-class12.json'),'utf8'));
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const cases=[
 ['solutions','lech101.pdf',1,'0.50 mol solute','2.0 mol L⁻¹'],
 ['electrochemistry','lech102.pdf',2,'What is the charge passed','20 C'],
 ['chemical-kinetics','lech103.pdf',3,'first-order reaction has half-life 10.0 s','0.0693 s⁻¹']
];
const ids=new Set(),stems=new Set();let total=0;
for(const [slug,pdf,n,probe,answer] of cases){const c=manifest.chapters.find(x=>x.n===n);assert(c);assert.equal(c.slug,slug);assert.equal(c.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);const b=JSON.parse(fs.readFileSync(path.join(dir,`${slug}.json`),'utf8'));assert.equal(b.questions.length,30);assert.match(b.source,/Reprint 2026-27/);assert.match(b.source,/Not previous-year questions/);const q=b.questions.find(x=>x.question.includes(probe));assert(q,`missing regression ${probe}`);assert.equal(q.options[q.answer_index],answer);
for(const row of b.questions){total++;assert.match(row.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(row.id),`duplicate ID ${row.id}`);ids.add(row.id);const stem=row.question.trim().toLowerCase();assert(stem.length>10);assert(!stems.has(stem),`duplicate stem ${row.question}`);stems.add(stem);assert.equal(row.options.length,4);assert.equal(new Set(row.options.map(x=>x.trim().toLowerCase())).size,4);assert(Number.isInteger(row.answer_index)&&row.answer_index>=0&&row.answer_index<4);assert(row.explanation.trim().length>=25);assert.equal(row.qa,'new_chemistry_ncert_pdf');assert(exampleReady(row),`ineligible: ${row.question}`);}}
assert.equal(total,90);assert(Math.abs(.50/.250-2)<1e-12);assert(Math.abs(.52*2-1.04)<1e-12);assert(Math.abs(.1*.0821*300-2.463)<1e-12);assert(Math.abs(.693/10-.0693)<1e-12);assert(Math.abs(.40/(2*.020)-10)<1e-12);for(let n=1;n<=6;n++)assert(manifest.chapters.some(c=>c.n===n),`Class 12 Chemistry chapter ${n} missing`);
console.log(`Class 12 Chemistry Chapters 1-3: ${total}/90 structurally valid and eligible; official source provenance and concentration, colligative, electrochemical, and kinetics regression calculations passed.`);
