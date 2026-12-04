#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'scripts/data/ncert-chapters/physics-class12.json')));
const {exampleReady}=require(path.join(root,'worker/practice-eligibility.cjs'));
const expected=[
 ['electric-charges-and-fields','leph101.pdf'],
 ['electrostatic-potential-and-capacitance','leph102.pdf'],
 ['current-electricity','leph103.pdf']
];
assert.equal(manifest.subject,'physics');assert.equal(manifest.cls,12);
assert.deepEqual(manifest.chapters.slice(0,3).map(c=>c.n),[1,2,3]);
const ids=new Set(),stems=new Set();let count=0;
for(let i=0;i<expected.length;i++){
 const [slug,pdf]=expected[i],chapter=manifest.chapters[i];
 assert.equal(chapter.slug,slug);assert.equal(chapter.source,`https://ncert.nic.in/textbook/pdf/${pdf}`);
 const bank=JSON.parse(fs.readFileSync(path.join(root,`assets/quiz-data/ncertv2/physics/class12/${slug}.json`)));
 assert.equal(bank.questions.length,30,`${slug}: expected 30 questions`);
 assert.match(bank.source,/NCERT Physics Part I, Class XII, Reprint 2026-27/);
 assert.match(bank.source,/Not previous-year questions/);
 for(const q of bank.questions){
  count++;assert.match(q.id,/^ncq_[a-f0-9]{12}$/);assert(!ids.has(q.id),`duplicate id ${q.id}`);ids.add(q.id);
  assert(!stems.has(q.question.toLowerCase()),`duplicate stem: ${q.question}`);stems.add(q.question.toLowerCase());
  assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(x=>x.toLowerCase())).size,4);
  assert(Number.isInteger(q.answer_index)&&q.answer_index>=0&&q.answer_index<4);
  assert(q.explanation.length>=25);assert.equal(q.qa,'new_physics_ncert_pdf');assert(exampleReady(q),`ineligible question: ${q.question}`);
 }
}
function answer(slug,fragment,value){const b=JSON.parse(fs.readFileSync(path.join(root,`assets/quiz-data/ncertv2/physics/class12/${slug}.json`)));const q=b.questions.find(x=>x.question.includes(fragment));assert(q,`missing regression item ${fragment}`);assert.equal(q.options[q.answer_index],value,fragment);}
answer('electric-charges-and-fields','2 μC and 3 μC','0.60 N');
assert.equal(9e9*2e-6*3e-6/(0.3**2),0.6);
answer('electric-charges-and-fields','2 μC is at the origin','2.0 × 10⁵ N/C');
assert.equal(9e9*2e-6/(0.3**2),2e5);
answer('electric-charges-and-fields','charges ±3 μC separated by 4 mm','1.2 × 10⁻⁸ C m');
assert.equal(3e-6*4e-3,1.2e-8);
answer('electric-charges-and-fields','p = 4 × 10⁻⁸ C m','6 × 10⁻⁴ N m');
assert.equal(4e-8*3e4*Math.sin(Math.PI/6),6e-4);
answer('electric-charges-and-fields','0.20 m² flat surface','10 N m²/C');
answer('electrostatic-potential-and-capacitance','+2 μC point charge is 0.30 m','60 kV');
assert.equal(9e9*2e-6/0.3,6e4);
answer('electrostatic-potential-and-capacitance','holds 6 μC at a potential difference of 12 V','0.50 μF');
answer('electrostatic-potential-and-capacitance','3 μF and 6 μF capacitors connected in series','2 μF');
assert.equal(3*6/(3+6),2);
answer('electrostatic-potential-and-capacitance','4 μF capacitor is charged to 10 V','200 μJ');
assert(Math.abs(0.5*4e-6*100-200e-6)<1e-15);
answer('current-electricity','5 C passes through a wire cross-section in 2 s','2.5 A');
answer('current-electricity','2 mm² cross-section and carries 3 A','1.5 × 10⁶ A/m²');
assert.equal(3/(2e-6),1.5e6);
answer('current-electricity','2 Ω and 4 Ω resistors in parallel','1.33 Ω');
assert.equal(Number(((2*4)/(2+4)).toFixed(2)),1.33);
answer('current-electricity','emf 12 V and internal resistance 1 Ω','2 A');
answer('current-electricity','R₁=2 Ω, R₂=4 Ω and R₃=3 Ω','6 Ω');
assert.equal(4*3/2,6);
assert.equal(count,90);console.log(`Class 12 Physics Chapters 1-3: ${count}/${count} structurally valid, eligible, unique; numerical regression checks passed.`);
