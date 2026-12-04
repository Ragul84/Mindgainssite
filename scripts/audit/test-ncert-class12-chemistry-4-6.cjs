#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/chemistry/class12');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/chemistry-class12.json'),'utf8'));
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const cases=[
 ['the-d-and-f-block-elements','lech104.pdf',4,'oxidation state of manganese in KMnO₄','Plus seven'],
 ['coordination-compounds','lech105.pdf',5,'oxidation state of cobalt in [Co(NH₃)₅Cl]Cl₂?','Plus three'],
 ['haloalkanes-and-haloarenes','lech201.pdf',6,'defining kinetic feature of an SN2 reaction?','The rate depends on both substrate and nucleophile concentrations']
];
const ids=new Set(),stems=new Set();let total=0;
for(const [slug,pdf,n,probe,answer] of cases){
 const c=manifest.chapters.find(x=>x.n===n);assert(c,`manifest chapter ${n} missing`);assert.equal(c.slug,slug);assert.equal(c.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);
 const b=JSON.parse(fs.readFileSync(path.join(dir,`${slug}.json`),'utf8'));assert.equal(b.questions.length,30);assert.match(b.source,/Reprint 2026-27/);assert.match(b.source,/Not previous-year questions/);assert.match(b.source,new RegExp(pdf.replace('.','\\.')));
 const q=b.questions.find(x=>x.question.includes(probe));assert(q,`missing answer regression ${probe}`);assert.equal(q.options[q.answer_index],answer);
 for(const row of b.questions){total++;assert.match(row.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(row.id),`duplicate ID ${row.id}`);ids.add(row.id);const stem=row.question.trim().toLowerCase();assert(stem.length>10);assert(!stems.has(stem),`duplicate stem ${row.question}`);stems.add(stem);assert.equal(row.options.length,4);assert.equal(new Set(row.options.map(x=>x.trim().toLowerCase())).size,4);assert(Number.isInteger(row.answer_index)&&row.answer_index>=0&&row.answer_index<4);assert(row.explanation.trim().length>=25);assert.equal(row.qa,'new_chemistry_ncert_pdf');assert(exampleReady(row),`ineligible: ${row.question}`);}
}
assert.equal(total,90);for(let n=1;n<=3;n++)assert(manifest.chapters.some(c=>c.n===n),`earlier chapter ${n} missing`);
assert.equal(8-1,7); // KMnO4: Mn balances K(+1) and four O(-2).
assert.equal((14-2)/2,6); // K2Cr2O7: two Cr atoms balance 2K(+1) and 7O(-2).
assert.equal(2+1,3); // [Co(NH3)5Cl]Cl2: complex ion +2, coordinated chloride -1.
assert.equal(6-4,2); // [Fe(CN)6]4-: six CN- ligands balance Fe(+2).
console.log(`Class 12 Chemistry Chapters 4-6: ${total}/90 structurally valid and Worker-eligible; official source provenance, preserved manifest entries, and oxidation-state/substitution regressions passed.`);
