#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path');
const {exampleReady}=require('../../worker/practice-eligibility.cjs');
const dir=path.resolve(__dirname,'../../assets/quiz-data/ncertv2/maths/class12');
const files=['determinants.json','continuity-and-differentiability.json','application-of-derivatives.json'];
const banks=new Map(),errors=[];
const show=n=>Number.isInteger(n)&&n<0?`negative ${Math.abs(n)} (-${Math.abs(n)})`:String(n);
for(const file of files){
 const bank=JSON.parse(fs.readFileSync(path.join(dir,file),'utf8'));banks.set(file,bank);
 if(bank.questions.length!==30)errors.push(`${file}: expected 30 questions; got ${bank.questions.length}`);
 if(!bank.source.includes('ncert.nic.in/textbook/pdf/'))errors.push(`${file}: official-source metadata missing`);
 const ids=new Set(),stems=new Set();
 for(const q of bank.questions){
  if(!exampleReady(q))errors.push(`${file}: ineligible ${q.id}`);
  if(ids.has(q.id)||stems.has(q.question.trim().toLowerCase()))errors.push(`${file}: duplicate ID/stem ${q.id}`);
  if(q.options.length!==4||new Set(q.options).size!==4||!q.explanation.trim()||q.answer_index<0||q.answer_index>3)errors.push(`${file}: malformed question ${q.id}`);
  if(/fprime|fsecond derivative|\+ -|\u00c3|\u00e2|\u00c2/.test(q.question))errors.push(`${file}: malformed display text ${q.question}`);
  ids.add(q.id);stems.add(q.question.trim().toLowerCase());
 }
}
const ans=(file,contains,expected)=>{const q=banks.get(file).questions.find(x=>x.question.toLowerCase().includes(contains.toLowerCase()));if(!q||q.options[q.answer_index]!==expected)errors.push(`${file}: ${contains} expected ${expected}`)};
const d=banks.get('determinants.json');
const det3=m=>m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1])-m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0])+m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
for(const q of d.questions){
 let m=q.question.match(/Find the determinant of \[(-?\d+), (-?\d+); (-?\d+), (-?\d+)\]/);
 if(m){const [a,b,c,e]=m.slice(1).map(Number);if(q.options[q.answer_index]!==show(a*e-b*c))errors.push(`wrong 2x2 determinant: ${q.question}`);}
 m=q.question.match(/Find the determinant of \[(-?\d+), (-?\d+), (-?\d+); (-?\d+), (-?\d+), (-?\d+); (-?\d+), (-?\d+), (-?\d+)\]/);
 if(m){const ns=m.slice(1).map(Number),v=det3([ns.slice(0,3),ns.slice(3,6),ns.slice(6,9)]);if(q.options[q.answer_index]!==show(v))errors.push(`wrong 3x3 determinant: ${q.question}`);}
 m=q.question.match(/vertices \((-?\d+), (-?\d+)\), \((-?\d+), (-?\d+)\) and \((-?\d+), (-?\d+)\)/);
 if(m){const [x1,y1,x2,y2,x3,y3]=m.slice(1).map(Number),v=Math.abs(x1*(y2-y3)+x2*(y3-y1)+x3*(y1-y2))/2;if(q.options[q.answer_index]!==show(v))errors.push(`wrong triangle area: ${q.question}`);}
}
ans('determinants.json','minor of the entry in row 1, column 2','negative 5 (-5)');
ans('determinants.json','cofactor of the entry in row 1, column 2','5');
ans('determinants.json','det(A inverse)','1/4');
ans('determinants.json','Solve x + y = 7 and 2x - y = 2','(3, 4)');
ans('determinants.json','Solve 2x + y = 7 and x - y = 2','(3, 1)');
ans('determinants.json','Solve x + 2y = 8 and 3x - y = 3','(2, 3)');
ans('determinants.json','Solve 3x + y = 11 and x - y = 1','(3, 2)');
const c='continuity-and-differentiability.json';
for(const [prefix,value] of [
 ['continuity at x = 2', '2'],['continuity at x = 1, f(x) = 3x + k','negative 1 (-1)'],
 ['f(x) = (x^2 - 1)/(x - 1)','2'],['Differentiate f(x) = x^3 - 2x','10'],
 ['Differentiate f(x) = 4x^3 + 3x^2 - x','5'],['Differentiate f(x) = 2x^3 - 3x','3'],
 ['Differentiate f(x) = x^3 + 2x','5'],['Differentiate f(x) = 3x^3 - 4x^2 + x','21'],
 ['(2x+1)^3','54'],['(x^2+1)^4','64'],['(x^2-2x+3)^2','12'],['(3x+1)^(1/2)','0.75'],
 ['(x^2+4)^3','0'],['(x^2+1)(x+2)','8'],['(x^2-1)(x+3)','23'],
 ['(3x+1)/(x+1)','0.5'],['(x^2+2)/x','0.5'],['e^(3x)','3'],['ln(2x + 1)','2'],
 ['2^x at x = 1','2 ln(2)'],['ln(x) at x = 2','1/2'],['x^2 + y^2 = 25','negative 3/4'],
 ['xy = 12','negative 4/3'],['x^2 + xy + y^2 = 7','negative 4/5'],
 ['x = t^2 + 1 and y = t^3 - 2t','5/2'],['x = 2t + 1 and y = t^2','3'],
 ['second derivative at x = 2','8']]) ans(c,prefix,value);
const a='application-of-derivatives.json';
for(const [prefix,value] of [
 ['s(t)=t^2+3t','7'],['y(t)=3t^2-2t','16'],['area increasing?','12pi'],['Find dV/dt','16pi'],
 ['cube has side 4 cm','24'],['If y=5x^2','60'],['minimum value of f(x)=2x^2-8x+3','negative 5 (-5)'],
 ['maximum value of f(x)=-3x^2+12x-7','5'],['minimum value of f(x)=x^2+6x+11','2'],
 ['maximum value of f(x)=-x^2-4x+1','5'],['local maximum value','2'],['local minimum value','negative 2 (-2)'],
 ['absolute maximum of f(x)=x^2-4x+5','10'],['absolute minimum of f(x)=-x^2+2x+3','0'],
 ['absolute maximum of f(x)=x^3','8'],['maximum value of x(10-x)','25'],
 ['rectangle has perimeter 24','36'],['sum 18','81'],['maximum revenue','2500'],['maximum profit','125'],
 ['fencing on three sides','200'],['minimum of x^2-6x+13','4'],['maximum volume?','10/3 cm']]) ans(a,prefix,value);
if(errors.length){console.error(errors.join('\n'));process.exit(1)}
console.log('Class 12 Maths Chapters 4-6: 90/90 eligible; determinant, calculus, extrema and answer-key regression checks passed.');
