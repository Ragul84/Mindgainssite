#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const mf=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/economics-class12.json'),'utf8'));
const dir=path.join(root,'assets/quiz-data/ncertv2/economics/class12');
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const chapters=[
 ['micro-introduction','leec201.pdf','Introduction','Which three questions must every economy answer'],
 ['consumer-behaviour','leec202.pdf','Theory of Consumer Behaviour','What is the consumer’s budget equation'],
 ['production-and-costs','leec203.pdf','Production and Costs','What does the law of diminishing marginal product describe'],
 ['firm-under-perfect-competition','leec204.pdf','The Theory of the Firm under Perfect Competition','A competitive firm sells 10 units'],
 ['micro-market-equilibrium','leec205.pdf','Market Equilibrium','What condition defines market equilibrium']
];
const ids=new Set(),stems=new Set();let total=0;
for(let i=0;i<chapters.length;i++){
 const [slug,pdf,title,probe]=chapters[i],n=i+1;
 const c=mf.chapters.find(x=>x.slug===slug);assert(c,`missing ${title} manifest`);assert.equal(c.n,n);assert.equal(c.book,'Introductory Microeconomics');assert.equal(c.bookChapter,n);assert.equal(c.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);
 const b=JSON.parse(fs.readFileSync(path.join(dir,`${slug}.json`),'utf8'));
 assert.equal(b.questions.length,30,`${title} should have 30 usable questions`);assert.match(b.source,/Not previous-year questions/);assert.match(b.source,new RegExp(pdf.replace('.','\\.')));
 const q=b.questions.find(x=>x.question.toLowerCase().includes(probe.toLowerCase()));assert(q,`missing regression: ${probe}`);
 for(const row of b.questions){total++;assert.match(row.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(row.id),`duplicate ID ${row.id}`);ids.add(row.id);const stem=row.question.trim().toLowerCase();assert(!stems.has(stem),`duplicate question ${row.question}`);stems.add(stem);assert.equal(row.options.length,4);assert.equal(new Set(row.options.map(x=>x.trim().toLowerCase())).size,4);assert(Number.isInteger(row.answer_index)&&row.answer_index>=0&&row.answer_index<4);assert(row.explanation.trim().length>=25);assert(exampleReady(row),`not eligible for practice: ${row.question}`);}
}
assert.equal(total,150);
const b4=JSON.parse(fs.readFileSync(path.join(dir,'firm-under-perfect-competition.json'),'utf8'));
const tr=b4.questions.find(q=>q.question.startsWith('A competitive firm sells 10 units'));assert.equal(tr.options[tr.answer_index],'₹80');
const mr=b4.questions.find(q=>q.question.startsWith('If a competitive firm’s price is ₹12'));assert.equal(mr.options[mr.answer_index],'₹12');
const eq=JSON.parse(fs.readFileSync(path.join(dir,'micro-market-equilibrium.json'),'utf8'));
assert.equal(eq.questions.find(q=>q.question.includes('What is the equilibrium price?')).options[eq.questions.find(q=>q.question.includes('What is the equilibrium price?')).answer_index],'10 monetary units');
assert.equal(eq.questions.find(q=>q.question.includes('what is equilibrium quantity?')).options[eq.questions.find(q=>q.question.includes('what is equilibrium quantity?')).answer_index],'30 units');
const hub=fs.readFileSync(path.join(root,'ncert/economics/class12/index.html'),'utf8');
const totalPractise = JSON.parse(fs.readFileSync(path.join(dir,'all-practice.json'),'utf8')).questions.length;
assert(hub.includes('Practice '+totalPractise+' Class12 MCQs for NCERT.'));
assert(hub.includes('<b>'+totalPractise+'</b> in the full set'));
assert(hub.includes('"numberOfItems":'+totalPractise));
console.log(`Class 12 Introductory Microeconomics Chapters 1-5: ${total}/150 structurally valid, usable and Worker-eligible; source metadata and calculation regressions passed.`);
