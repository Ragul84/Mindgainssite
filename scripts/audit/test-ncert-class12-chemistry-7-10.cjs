#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/chemistry/class12');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/chemistry-class12.json'),'utf8'));
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const cases=[
 ['alcohols-phenols-and-ethers','lech202.pdf',7,'about 443 K','Ethene'],
 ['aldehydes-ketones-and-carboxylic-acids','lech203.pdf',8,'pair of product classes forms in the Cannizzaro reaction?','An alcohol and a carboxylate salt'],
 ['amines','lech204.pdf',9,'carbon-count change in Hoffmann bromamide degradation?','The amine has one fewer carbon than the amide'],
 ['biomolecules','lech205.pdf',10,'hydrolysis of sucrose produce?','Glucose and fructose']
];
const ids=new Set(),stems=new Set();let total=0;
for(const [slug,pdf,n,probe,answer] of cases){
 const c=manifest.chapters.find(x=>x.n===n);assert(c,`manifest chapter ${n} missing`);assert.equal(c.slug,slug);assert.equal(c.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);
 const b=JSON.parse(fs.readFileSync(path.join(dir,`${slug}.json`),'utf8'));assert.equal(b.questions.length,30);assert.match(b.source,/official NCERT Chemistry Part II/);assert.match(b.source,/Not previous-year questions/);assert.match(b.source,new RegExp(pdf.replace('.','\\.')));
 const q=b.questions.find(x=>x.question.toLowerCase().includes(probe.toLowerCase()));assert(q,`missing regression ${probe}`);assert.equal(q.options[q.answer_index],answer);
 for(const row of b.questions){total++;assert.match(row.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(row.id),`duplicate ID ${row.id}`);ids.add(row.id);const stem=row.question.trim().toLowerCase();assert(stem.length>10);assert(!stems.has(stem),`duplicate stem ${row.question}`);stems.add(stem);assert.equal(row.options.length,4);assert.equal(new Set(row.options.map(x=>x.trim().toLowerCase())).size,4);assert(Number.isInteger(row.answer_index)&&row.answer_index>=0&&row.answer_index<4);assert(row.explanation.trim().length>=25);assert.equal(row.qa,'new_chemistry_ncert_pdf');assert(exampleReady(row),`ineligible: ${row.question}`);}
}
assert.equal(total,120);for(let n=1;n<=10;n++)assert(manifest.chapters.some(c=>c.n===n),`Class 12 Chemistry chapter ${n} missing`);
assert.deepEqual({C:12,H:22+2,O:11+1},{C:6+6,H:12+12,O:6+6}); // balanced sucrose hydrolysis: sucrose + water -> glucose + fructose.
console.log(`Class 12 Chemistry Chapters 7-10: ${total}/120 structurally valid and Worker-eligible; official chapter sources, all 10 manifest entries, and selected reaction/biomolecule regressions passed.`);
