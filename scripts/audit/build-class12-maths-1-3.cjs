#!/usr/bin/env node
'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'../..'),bankDir=path.join(root,'assets/quiz-data/ncertv2/maths/class12');
fs.mkdirSync(bankDir,{recursive:true});
const digest=s=>crypto.createHash('sha256').update(s).digest('hex');
function make(question,answer,wrong,explanation,difficulty='medium'){
 const display=v=>{const s=String(v);return /^-[0-9]+$/.test(s)?`${s} (negative ${s.slice(1)})`:s;};
 const options=[display(answer)];for(const x of wrong.map(display))if(!options.includes(x)&&options.length<4)options.push(x);
 for(let n=1;options.length<4&&Number.isFinite(Number(answer));n++){const v=display(Number(answer)+n);if(!options.includes(v))options.push(v);}
 if(options.length<4 && /pi|sqrt/.test(String(answer))){for(const v of ['-pi/2','-pi/3','-pi/4','-pi/6','0','pi/6','pi/4','pi/3','pi/2','2pi/3','3pi/4','pi radians'])if(options.length<4&&!options.includes(v))options.push(v);}
 if(options.length<4 && / x /.test(String(answer))){for(const v of ['1 x 1','1 x 2','2 x 1','2 x 2','2 x 3','3 x 2','3 x 3','4 x 4'])if(options.length<4&&!options.includes(v))options.push(v);}
 if(options.length!==4)throw Error(`Invalid options for ${question}: ${options}`);
 const shift=parseInt(digest(question).slice(0,2),16)%4,shuffled=options.slice(shift).concat(options.slice(0,shift));
 return {question,options:shuffled,answer_index:shuffled.indexOf(display(answer)),explanation,difficulty,qa:'new_maths_ncert_pdf',id:`ncq_${digest(question).slice(0,12)}`};
}
const relations=[];
for(const [m,n] of [[2,2],[2,3],[3,2],[1,4],[3,3]]){const count=2**(m*n);relations.push(make(`How many relations are possible from a set with ${m} elements to a set with ${n} elements?`,count,[m**n,count/2,count+1],`A relation is any subset of A x B. The product has ${m*n} ordered pairs, so it has 2^${m*n}=${count} subsets.`,'medium'));}
for(const [m,n] of [[2,3],[3,2],[1,4],[4,2],[2,4]]){const count=n**m;relations.push(make(`How many functions are possible from a set with ${m} elements to a set with ${n} elements?`,count,[m**n,count-1,count+1],`Each of the ${m} domain elements can be assigned independently to any of ${n} codomain elements, giving ${n}^${m}=${count} functions.`,'medium'));}
const R=(q,a,w,e,d)=>relations.push(make(q,a,w,e,d));
R('For A={1,2}, B={a,b}, and R={(1,a),(2,b)}, what type of function is R?','bijective',['one-one but not onto','onto but not one-one','neither one-one nor onto'],'Each domain element has a different image and both codomain elements are reached, so the function is bijective.','easy');
R('A function maps 1 to p and 2 to q from domain {1,2} to codomain {p,q,r}. Which description is correct?','one-one but not onto',['onto but not one-one','bijective','neither one-one nor onto'],'The two inputs have distinct images, but r is not reached; it is one-one and not onto.','easy');
R('A function maps three distinct domain elements into a codomain with two elements. Can it be one-one?','No, by the pigeonhole principle',['Yes, every such function is one-one','Only if it is onto','It has no range'],'At least two domain elements must share an image because there are more inputs than available outputs.','easy');
R('For a function f:A->B, what is the range?','The set of outputs actually attained',['The entire domain','Every subset of the codomain','The set of all possible functions'],'The range consists of the images f(x) for x in A and is a subset of the codomain.','easy');
R('Which condition guarantees that a function f:A->B has an inverse function from B to A?','f is both one-one and onto',['f is only one-one','f is only onto','A and B have different numbers of elements'],'Every codomain element needs exactly one preimage, which is equivalent to f being one-one and onto.');
R('On A={1,2,3}, R={(1,1),(2,2),(3,3),(1,2),(2,1)}. Is R reflexive?','Yes, every element is related to itself',['No, (1,1) is missing','No, (2,2) is missing','No, (3,3) is missing'],'All three diagonal pairs are present, so the relation is reflexive.','easy');
R('On A={1,2,3}, R={(1,2),(2,1),(2,3)}. Is R symmetric?','No, (3,2) is missing',['Yes, every pair has its reverse','No, (1,2) is missing','Yes, because it is reflexive'],'Symmetry requires the reverse of every ordered pair; (2,3) is present but (3,2) is absent.');
R('On the integers, define aRb when a-b is even. Which property makes this an equivalence relation?','It is reflexive, symmetric and transitive',['It is only reflexive','It is only symmetric','It is neither symmetric nor transitive'],'a-a=0 is even; reversing a-b preserves evenness; and sums of two even differences are even. Thus it is reflexive, symmetric and transitive.');
R('Under the relation aRb when a-b is divisible by 3, which integers are equivalent to 1?','All integers congruent to 1 modulo 3',['All even integers','All integers divisible by 3','All integers congruent to 2 modulo 3'],'The equivalence class of 1 contains integers whose difference from 1 is a multiple of 3: ..., -5, -2, 1, 4, 7, ... .');
R('If f(x)=2x+1 and g(x)=x-3, find (f after g)(4).',3,[5,7,9],'First g(4)=1, then f(1)=2(1)+1=3.','easy');
R('If f(x)=x^2 and g(x)=x+2, find (g after f)(3).',11,[13,25,7],'First f(3)=9, then g(9)=9+2=11.','easy');
R('For f(x)=3x-6 on the real numbers, what is f inverse (x)?','(x+6)/3',['(x-6)/3','3x+6','(6-x)/3'],'Set y=3x-6 and solve for x: x=(y+6)/3. Replacing y by x gives the inverse.');
R('For f(x)=(x-2)/4 on the real numbers, what is f inverse (x)?','4x+2',['4x-2','(x+2)/4','x/4+2'],'Set y=(x-2)/4 and solve for x: x=4y+2, so f inverse (x)=4x+2.');
R('If f(x)=x+1 and g(x)=2x, which is (f after g)(x)?','2x+1',['2x+2','x+2','2(x+1)'],'Apply g first and then f: f(g(x))=f(2x)=2x+1.','easy');
R('Let f:{1,2,3}->{a,b} with f(1)=a, f(2)=b, f(3)=a. What is the range?','{a,b}',['{1,2,3}','{a}','{b}'],'The attained outputs are a and b, so the range is {a,b}.','easy');
R('If f and g are invertible, which expression equals the inverse of their composition f after g?','g inverse after f inverse',['f inverse after g inverse','f after g','g after f'],'Undo the composition in reverse order: (f after g) inverse = g inverse after f inverse.');
R('A relation on A={1,2,3} contains (1,1),(2,2),(3,3) and no other pairs. Which property does it have?','reflexive',['not reflexive','not a relation','onto'],'Every element is paired with itself, which is the definition of reflexivity.','easy');
R('If f(x)=x^2 from real numbers to real numbers, is f one-one?','No, since f(1)=f(-1)',['Yes, because every output is positive','Yes, because it is onto','No, because it is not a function'],'Distinct inputs 1 and -1 have the same image 1, so f is not one-one.');
R('For f(x)=2x+5 and g(x)=x-1, find (g after f)(2).',8,[6,9,10],'First f(2)=9; then g(9)=9-1=8.','easy');
R('A function f:A->B is one-one when which statement is true?','Equal outputs imply equal inputs',['Every codomain element is reached','Every input maps to itself','The domain equals the range'],'One-one means f(a)=f(b) implies a=b; distinct inputs cannot share an output.','easy');
if(relations.length!==30)throw Error(`Relations count ${relations.length}`);

const inverseTrig=[];const T=(q,a,w,e,d)=>inverseTrig.push(make(q,a,w,e,d));
for(const [x,a] of [['0','0'],['1/2','pi/6'],['sqrt(2)/2','pi/4'],['sqrt(3)/2','pi/3'],['1','pi/2']])T(`Evaluate sin inverse (${x}).`,a,['0','pi/3','pi/2'],`The principal value in [-pi/2, pi/2] whose sine is ${x} is ${a}.`,'easy');
for(const [x,a] of [['1','0'],['sqrt(3)/2','pi/6'],['sqrt(2)/2','pi/4'],['1/2','pi/3'],['0','pi/2']])T(`Evaluate cos inverse (${x}).`,a,['0','pi/3','pi radians'],`The principal value in [0, pi] whose cosine is ${x} is ${a}.`,'easy');
for(const [x,a] of [['0','0'],['1','pi/4'],['sqrt(3)','pi/3'],['-1','-pi/4'],['sqrt(3)/3','pi/6']])T(`Evaluate tan inverse (${x}).`,a,['0','pi/4','pi/2'],`The principal value in (-pi/2, pi/2) whose tangent is ${x} is ${a}.`,'easy');
for(const [theta,ans] of [['2pi/3','pi/3'],['3pi/4','pi/4'],['-3pi/4','-pi/4'],['5pi/6','pi/6'],['-5pi/6','-pi/6']])T(`Evaluate sin inverse(sin(${theta})).`,ans,['pi/2','0','-pi/2'],`The output must lie in [-pi/2, pi/2]. Reducing ${theta} to that principal interval gives ${ans}.`);
for(const [theta,ans] of [['-pi/3','pi/3'],['2pi/3','2pi/3'],['4pi/3','2pi/3'],['5pi/6','5pi/6'],['-2pi/3','2pi/3']])T(`Evaluate cos inverse(cos(${theta})).`,ans,['pi/3','pi/2','pi radians'],`The principal range of cos inverse is [0, pi]. The angle in that interval with the same cosine is ${ans}.`);
for(const x of ['0','1/2','sqrt(2)/2','sqrt(3)/2','1'])T(`Find sin inverse(${x}) + cos inverse(${x}).`,'pi/2',['0','pi/4','pi radians'],`For x in [-1,1], sin inverse(x)+cos inverse(x)=pi/2, so the sum is pi/2.`);
if(inverseTrig.length!==30)throw Error(`Inverse trig count ${inverseTrig.length}`);

const matrices=[];const M=(q,a,w,e,d)=>matrices.push(make(q,a,w,e,d));
for(const [a,b,c,d] of [[1,2,3,4],[2,-1,0,5],[-3,4,2,1],[5,0,-2,3],[3,1,4,-2]]){const sum=[a+c,b+d],ans=`[${sum[0]}, ${sum[1]}]`;M(`Add the row matrices [${a}, ${b}] and [${c}, ${d}].`,ans,[`[${a+c}, ${b-d}]`,`[${a+c+1}, ${b+d}]`,`[${a*c}, ${b*d}]`],`Add corresponding entries: [${a}+${c}, ${b}+${d}] = ${ans}.`,'easy');}
for(const [k,a,b,c,d] of [[2,1,3,2,4],[-1,2,5,1,3],[3,-2,1,4,0],[4,1,-1,2,3],[2,3,0,-2,5]])M(`Multiply the matrix [${a}, ${b}; ${c}, ${d}] by the scalar ${k}.`,`[${k*a}, ${k*b}; ${k*c}, ${k*d}]`,[`[${k*a}, ${b}; ${c}, ${k*d}]`,`[${a+k}, ${b+k}; ${c+k}, ${d+k}]`,`[${k*c}, ${k*d}; ${k*a}, ${k*b}]`],`Multiply every entry by ${k} to obtain [${k*a}, ${k*b}; ${k*c}, ${k*d}].`);
for(const [a,b,c,d] of [[1,2,3,4],[2,0,-1,5],[-3,1,4,2],[5,-2,0,3],[4,1,2,-1]])M(`What is the transpose of [${a}, ${b}; ${c}, ${d}]?`,`[${a}, ${c}; ${b}, ${d}]`,[`[${d}, ${b}; ${c}, ${a}]`,`[${a}, ${b}; ${c}, ${d}]`,`[${b}, ${a}; ${d}, ${c}]`],`Transpose interchanges rows and columns, giving [${a}, ${c}; ${b}, ${d}].`,'easy');
for(const [a,b,c,d,e,f,g,h] of [[1,2,3,4,2,0,1,3],[2,1,0,3,1,4,2,0],[1,0,2,3,3,1,2,1],[2,3,1,4,0,1,3,2],[3,1,2,0,1,2,4,1]]){const p=a*e+b*g,q=a*f+b*h,r=c*e+d*g,s=c*f+d*h;M(`Multiply [${a}, ${b}; ${c}, ${d}] by [${e}, ${f}; ${g}, ${h}].`,`[${p}, ${q}; ${r}, ${s}]`,[`[${a*e}, ${b*f}; ${c*g}, ${d*h}]`,`[${p+1}, ${q}; ${r}, ${s}]`,`[${p}, ${q+1}; ${r}, ${s}]`],`Use row-by-column products: the entries are ${a}(${e})+${b}(${g})=${p}, ${a}(${f})+${b}(${h})=${q}, ${c}(${e})+${d}(${g})=${r}, and ${c}(${f})+${d}(${h})=${s}.`);}
for(const [a,b] of [[2,1],[3,-2],[0,4],[-1,5],[6,2]])M(`Is the matrix [${a}, ${b}; ${b}, ${a}] symmetric?`,'Yes, its transpose equals itself',['No, it is skew-symmetric','No, it is not square','Only when a equals zero'],'The off-diagonal entries match, so the matrix equals its transpose.','easy');
for(const [a,b] of [[0,2],[0,-3],[0,5],[0,1],[0,4]])M(`Is [${a}, ${b}; ${-b}, ${a}] skew-symmetric?`,'Yes, its transpose is its negative',['No, it is symmetric','No, it is not square','Only when b equals zero'],'The diagonal entries are zero and the off-diagonal entries are negatives of one another, so A^T=-A.');
if(matrices.length!==30)throw Error(`Matrices count ${matrices.length}`);

const chapters=[
 {n:1,slug:'relations-and-functions',title:'Relations and Functions',questions:relations,source:'lemh101.pdf'},
 {n:2,slug:'inverse-trigonometric-functions',title:'Inverse Trigonometric Functions',questions:inverseTrig,source:'lemh102.pdf'},
 {n:3,slug:'matrices',title:'Matrices',questions:matrices,source:'lemh103.pdf'}
];
for(const c of chapters){const bank={title:`Class 12 Maths: ${c.title}`,exam:'NCERT',subject:'maths',topic:c.title,chapter:c.n,cls:12,redis_key:`quiz:ncertv2:maths:class12:ch${String(c.n).padStart(2,'0')}-${c.slug}`,source:`MindGains original practice questions based on NCERT Mathematics Part I, Class XII, Reprint 2026-27, Chapter ${c.n} (${c.title}; official chapter PDF https://ncert.nic.in/textbook/pdf/${c.source}). Not previous-year questions.`,questions:c.questions};fs.writeFileSync(path.join(bankDir,`${c.slug}.json`),JSON.stringify(bank,null,2)+'\n');delete c.questions;delete c.source;}
console.log('Wrote 90 original questions across NCERT Class 12 Maths Chapters 1-3.');
