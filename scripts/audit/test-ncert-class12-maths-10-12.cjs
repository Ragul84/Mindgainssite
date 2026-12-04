#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {exampleReady}=require('../../worker/practice-eligibility.cjs');
const dir=path.resolve(__dirname,'../../assets/quiz-data/ncertv2/maths/class12');
const names=['vector-algebra','three-dimensional-geometry','linear-programming'],banks=new Map(),errors=[];
for(const name of names){
 const bank=JSON.parse(fs.readFileSync(path.join(dir,`${name}.json`),'utf8'));banks.set(name,bank);
 if(bank.questions.length!==30)errors.push(`${name}: expected 30 questions, got ${bank.questions.length}`);
 if(!bank.source.includes('ncert.nic.in/textbook/pdf/lemh20'))errors.push(`${name}: official NCERT source missing`);
 const ids=new Set(),stems=new Set();
 for(const q of bank.questions){
  if(!exampleReady(q))errors.push(`${name}: publication-ineligible ${q.id}`);
  if(ids.has(q.id)||stems.has(q.question.trim().toLowerCase()))errors.push(`${name}: duplicate question ${q.id}`);
  if(!Array.isArray(q.options)||q.options.length!==4||new Set(q.options).size!==4)errors.push(`${name}: invalid options ${q.id}`);
  if(!Number.isInteger(q.answer_index)||q.answer_index<0||q.answer_index>3)errors.push(`${name}: invalid answer index ${q.id}`);
  if(!q.explanation||q.explanation.length<20)errors.push(`${name}: missing explanation ${q.id}`);
  ids.add(q.id);stems.add(q.question.trim().toLowerCase());
 }
}
function answer(bank,fragment,expected){const q=banks.get(bank).questions.find(x=>x.question.toLowerCase().includes(fragment.toLowerCase()));if(!q)errors.push(`${bank}: missing regression question ${fragment}`);else if(q.options[q.answer_index]!==expected)errors.push(`${bank}: ${fragment} expected ${expected}, got ${q.options[q.answer_index]}`);}
answer('vector-algebra','magnitude of the vector (3, 4, 0)','5');
answer('vector-algebra','(1,2,0) × (0,1,0)','(0, 0, 1)');
answer('vector-algebra','area of the triangle formed by adjacent vectors','4 square units');
answer('three-dimensional-geometry','distance between P(1,2,3) and Q(4,6,3)','5');
answer('three-dimensional-geometry','angle between the planes x+y+z=1','90 degrees');
answer('three-dimensional-geometry','direction cosines of a line with direction ratios (2, 3, 6)','(2/7, 3/7, 6/7)');
answer('linear-programming','Maximise Z=3x+2y subject to x>=0, y>=0, x+y<=4','12');
answer('linear-programming','Maximise Z=2x+3y over vertices','10');
answer('linear-programming','Minimise Z=2x+y subject to x+y>=4','4');
// Recompute representative vector magnitudes, dot/cross products and LP corner values independently.
const mag=v=>Math.sqrt(v.reduce((s,x)=>s+x*x,0));
if(mag([3,4,0])!==5)errors.push('magnitude regression calculation failed');
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
if(dot([1,2,3],[2,0,-1])!==-1)errors.push('dot-product regression calculation failed');
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
if(JSON.stringify(cross([1,2,0],[0,1,0]))!==JSON.stringify([0,0,1]))errors.push('cross-product regression calculation failed');
const vertices=[[0,0],[4,0],[2,2],[0,3]],values=vertices.map(([x,y])=>2*x+3*y);
if(Math.max(...values)!==10)errors.push('linear-programming corner-point regression calculation failed');
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log('Class 12 Maths Chapters 10-12: 90/90 eligible; structure, uniqueness, sources, vector formula and LP corner-point regressions passed.');
