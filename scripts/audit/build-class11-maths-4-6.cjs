#!/usr/bin/env node
'use strict';

// Reproducible builder for Class XI Maths chapters 4-6. Question content is
// original MindGains practice based on official NCERT Reprint 2026-27 chapters.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.resolve(__dirname, '../..');
const target = path.join(root, 'assets/quiz-data/ncertv2/maths/class11');
const mk = (stem, answer, wrong, explanation, difficulty='medium') => {
  const raw = [String(answer), ...wrong.map(String)];
  const shift = parseInt(crypto.createHash('sha256').update(stem).digest('hex').slice(0,2),16) % 4;
  const opts = raw.slice(shift).concat(raw.slice(0,shift));
  if (new Set(opts).size !== 4) throw new Error(`Non-unique options: ${stem}`);
  return { question: stem, options: opts, answer_index: opts.indexOf(String(answer)), explanation, difficulty,
    qa: 'new_maths_ncert_pdf', id: `ncq_${crypto.createHash('sha256').update(stem).digest('hex').slice(0,12)}` };
};
const complex = [];
const cx = (a,b) => `${a}${b<0?' - ':' + '}${Math.abs(b)}i`;
for (const [a,b,c,d] of [[2,3,4,-5],[-7,2,3,6],[11,-4,-5,9],[1,-8,-6,-2]]) {
  const ans=cx(a+c,b+d); complex.push(mk(`Find (${cx(a,b)}) + (${cx(c,d)}).`,ans,[cx(a-c,b-d),cx(a+c,b-d),cx(c-a,d-b)],`Add real parts and imaginary parts separately: (${a}) + (${c}) = ${a+c}, and (${b}) + (${d}) = ${b+d}.`,'easy'));
}
for (const [a,b,c,d] of [[8,5,3,2],[-4,7,6,-1],[10,-3,-2,9],[2,-6,8,-4]]) {
  const ans=cx(a-c,b-d); complex.push(mk(`Find (${cx(a,b)}) - (${cx(c,d)}).`,ans,[cx(a+c,b+d),cx(a-c,b+d),cx(c-a,d-b)],`Subtract corresponding parts: (${a}) - (${c}) = ${a-c}, and (${b}) - (${d}) = ${b-d}.`,'easy'));
}
for (const [a,b,c,d] of [[2,3,4,1],[-1,5,3,-2],[6,-2,-1,4],[3,7,2,5]]) {
  const ans=cx(a*c-b*d,a*d+b*c); complex.push(mk(`Evaluate (${cx(a,b)})(${cx(c,d)}).`,ans,[cx(a*c+b*d,a*d-b*c),cx(a*c-b*d,a*d-b*c),cx(a*c+b*d,a*d+b*c)],`Use (a+bi)(c+di) = (ac-bd) + (ad+bc)i. The parts are ${a*c-b*d} and ${a*d+b*c}.`,'medium'));
}
for (const [a,b] of [[3,4],[5,12],[8,15]]) {
  const m=Math.sqrt(a*a+b*b); complex.push(mk(`What is the modulus of ${cx(a,b)}?`,m,[a+b,m+1,Math.abs(a-b)],`The modulus is √(${a}² + ${b}²) = √${a*a+b*b} = ${m}.`,'easy'));
}
for (const [a,b] of [[4,7],[-3,8],[9,-2]]) {
  complex.push(mk(`What is the conjugate of ${cx(a,b)}?`,cx(a,-b),[cx(-a,b),cx(-a,-b),cx(b,a)],`The conjugate keeps the real part and changes the sign of the imaginary part.`,'easy'));
}
for (const n of [27,38,54]) {
  const vals=['1','i (imaginary unit)','-1 (negative one)','-i (negative imaginary unit)']; const ans=vals[n%4];
  complex.push(mk(`Evaluate i^${n}.`,ans,vals.filter(x=>x!==ans),`Powers of i repeat every four: ${n} = 4×${Math.floor(n/4)} + ${n%4}, so i^${n} = i^${n%4} = ${ans}.`,'medium'));
}
for (const [r1,r2] of [[2,5],[-3,4],[1,-6]]) {
  const b=-(r1+r2), c=r1*r2, ans=`${r1}, ${r2}`;
  complex.push(mk(`Find the roots of x² ${b<0?'-':'+'} ${Math.abs(b)}x ${c<0?'-':'+'} ${Math.abs(c)} = 0.`,ans,[`${-r1}, ${-r2}`,`${r1}, ${-r2}`,`${-r1}, ${r2}`],`The quadratic factors as (x - (${r1}))(x - (${r2})) = 0, giving roots ${r1} and ${r2}.`,'medium'));
}
for (const [a,b,c] of [[1,2,5],[1,-4,13],[2,4,5]]) {
  const disc=b*b-4*a*c; const real=-b/(2*a), imag=Math.sqrt(-disc)/(2*a); const ans=`${real} + ${imag}i, ${real} - ${imag}i`;
  complex.push(mk(`Solve ${a}x² ${b<0?'-':'+'} ${Math.abs(b)}x + ${c} = 0 over the complex numbers.`,ans,[`${real+imag} and ${real-imag}`,`${-real} + ${imag}i, ${-real} - ${imag}i`,`No roots`],`The discriminant is ${disc} < 0. Applying the quadratic formula gives x = (${ -b} ± √${disc})/${2*a} = ${ans}.`,'hard'));
}
for (const [a,b] of [[1,2],[2,-3],[-3,4]]) {
 const den=a*a+b*b, ans=`(${a} ${b<0?'+':'-'} ${Math.abs(b)}i)/${den}`;
 complex.push(mk(`What is the multiplicative inverse of ${cx(a,b)}?`,ans,[`(${a} ${b<0?'-':'+'} ${Math.abs(b)}i)/${den}`,`(${a} ${b<0?'+':'-'} ${Math.abs(b)}i)/${Math.abs(a)+Math.abs(b)}`,`${a} ${b<0?'+':'-'} ${Math.abs(b)}i`],`Multiply numerator and denominator by the conjugate. The denominator becomes ${a}² + (${b})² = ${den}, and the numerator is ${a} ${b<0?'+':'-'} ${Math.abs(b)}i.`,'medium'));
}
if(complex.length!==30) throw new Error(`Complex chapter count ${complex.length}`);

const inequalities=[];
const frac=(n,d)=>{ if(n%d===0)return String(n/d); const g=(a,b)=>b?g(b,a%b):Math.abs(a); const k=g(n,d); return `${n/k}/${d/k}`; };
for (const [a,b,c,op] of [[2,3,13,'<'],[3,-4,8,'≤'],[-2,5,11,'>'],[-3,7,-2,'≥'],[4,-9,3,'<'],[-5,-2,18,'≤'],[6,1,19,'>'],[-4,11,3,'≥'],[7,5,26,'<'],[-6,13,1,'>'],[5,-8,7,'≤'],[-7,4,25,'≥'],[3,10,1,'>'],[-2,-9,5,'<'],[8,3,19,'≥'],[-9,2,-16,'≤'],[4,7,31,'<'],[-5,12,2,'>'],[6,-11,13,'≤'],[-8,-3,21,'≥']]) {
  const bound=frac(c-b,a), dir=a<0?({'<':'>','>':'<','≤':'≥','≥':'≤'}[op]):op;
  const ans=`x ${dir} ${bound}`; const alt=dir==='<'?'≤':dir==='≤'?'<':dir==='>'?'≥':'>';
  inequalities.push(mk(`Solve ${a}x ${b<0?'-':'+'} ${Math.abs(b)} ${op} ${c}.`,ans,[`x ${alt} ${bound}`,`x ${dir} ${frac(c+b,a)}`,`x ${dir} ${frac(b-c,a)}`],`Move the constant and divide by ${a}. ${a<0?'Because the divisor is negative, reverse the inequality sign. ':''}The boundary is x = (${c} - (${b}))/${a} = ${bound}.`,'medium'));
}
for (const [a,b,c,x,y,truth] of [[2,3,12,2,2,true],[4,-1,5,1,1,false],[-2,5,7,1,2,true],[3,2,8,2,1,false],[1,4,10,3,2,true]]) {
  const val=a*x+b*y;
  const ok=truth; const correct=ok?'satisfies the inequality':'does not satisfy the inequality';
  const actual=(a*x+b*y<=c); const answer=actual?'Yes':'No';
  inequalities.push(mk(`Does (${x}, ${y}) satisfy ${a}x ${b<0?'-':'+'} ${Math.abs(b)}y ≤ ${c}?`,actual?'Yes, it satisfies the inequality':'No, it is outside the solution region',[actual?'No, it is outside the solution region':'Yes, it satisfies the inequality','Only points with x = y can satisfy it','This inequality has no solution'],`Substitution gives ${a}(${x}) + (${b})(${y}) = ${val}; compare ${val} with ${c}. The point ${correct}.`,'easy'));
}
for (const [lo,hi] of [[-2,5],[1,8],[-7,-1],[0,6],[3,11]]) {
  const ans=`${lo} < x < ${hi}`;
  inequalities.push(mk(`Which interval describes numbers greater than ${lo} and less than ${hi}?`,ans,[`${lo} ≤ x ≤ ${hi}`,`x < ${lo} or x > ${hi}`,`${lo} < x ≤ ${hi}`],`Both boundaries are excluded because the description says strictly greater than ${lo} and strictly less than ${hi}.`,'easy'));
}
if(inequalities.length!==30) throw new Error(`Inequality count ${inequalities.length}`);

const pc=[];
const perm=(n,r)=>{let v=1;for(let i=0;i<r;i++)v*=n-i;return v;};
const comb=(n,r)=>{let v=1;for(let i=1;i<=r;i++)v=v*(n-r+i)/i;return Math.round(v);};
for(const [n,r] of [[5,2],[6,3],[7,2],[8,3],[9,2],[7,4],[10,3],[6,5]]){const v=perm(n,r);pc.push(mk(`How many ordered arrangements of ${r} objects can be chosen from ${n} distinct objects without repetition?`,v,[comb(n,r),v-n,v+n],`Order matters, so use ${n}P${r} = ${n}×(${n}-1)×… for ${r} factors = ${v}.`,'medium'));}
for(const [n,r] of [[5,2],[6,2],[7,3],[8,2],[9,4],[10,2],[8,5],[7,4]]){const v=comb(n,r);pc.push(mk(`How many groups of ${r} can be selected from ${n} distinct objects when order does not matter?`,v,[perm(n,r),v+1,v+2],`Order does not matter, so use ${n}C${r} = ${n}!/(${r}!(${n}-${r})!) = ${v}.`,'medium'));}
for(const [n,v] of [[4,24],[5,120],[6,720],[7,5040]])pc.push(mk(`Evaluate ${n}!.`,v,[v/n,v+n,n*n],`${n}! is the product ${Array.from({length:n},(_,i)=>i+1).join('×')} = ${v}.`,'easy'));
for(const [k,n,r] of [[3,4,2],[2,5,3],[4,3,2],[3,6,2],[2,4,3],[5,3,2]]){const v=k**n;pc.push(mk(`A code has ${n} positions, each filled independently using any of ${k} symbols. How many codes are possible?`,v,[v+1,v+2,v+3],`Each position has ${k} choices and repetition is allowed, giving ${k}^${n} = ${v}.`,'medium'));}
for(const [n,v] of [[5,10],[6,15],[8,28],[10,45]])pc.push(mk(`How many distinct handshakes occur when each of ${n} people shakes hands once with every other person?`,v,[n*(n-1),n*(n-1)/2+1,n*n],`A handshake is an unordered pair, so the count is ${n}C2 = ${n}(${n}-1)/2 = ${v}.`,'easy'));
if(pc.length!==30) throw new Error(`P&C count ${pc.length}`);

const chapters=[
 {slug:'complex-numbers-and-quadratic-equations',n:4,title:'Complex Numbers and Quadratic Equations',summary:'Extend real-number algebra to complex numbers, use conjugates and modulus, represent complex values geometrically, and solve quadratic equations with non-real roots.',facts:['A complex number has the form a + bi, where a and b are real and i² = −1.','Equality of complex numbers requires equality of both real and imaginary parts.','For z = a + bi, its conjugate is a − bi and its modulus is √(a² + b²).','Powers of i repeat in a cycle of four: 1, i, −1, −i.','The quadratic formula applies over the complex numbers even when the discriminant is negative.'],questions:complex,source:'kemh104.pdf'},
 {slug:'linear-inequalities',n:5,title:'Linear Inequalities',summary:'Solve one-variable linear inequalities carefully, represent solution sets on the number line, and interpret linear inequalities in two variables as half-planes.',facts:['Adding or subtracting the same number on both sides preserves an inequality.','Multiplying or dividing by a negative number reverses the inequality sign.','A strict inequality excludes its boundary; ≤ and ≥ include it.','A linear inequality in two variables has a boundary line that divides the plane into half-planes.','A point satisfies an inequality when its coordinates make the statement true.'],questions:inequalities,source:'kemh105.pdf'},
 {slug:'permutations-and-combinations',n:6,title:'Permutations and Combinations',summary:'Count arrangements when order matters and selections when it does not, using the multiplication principle, factorials, permutations and combinations.',facts:['The multiplication principle counts successive choices by multiplying their numbers of possibilities.','A permutation is an ordered arrangement; nPr = n!/(n−r)!.','A combination is an unordered selection; nCr = n!/(r!(n−r)!).','The number of arrangements changes when repetition is allowed.','For pair-counting problems such as handshakes, each unordered pair is counted once.'],questions:pc,source:'kemh106.pdf'}
];
for(const c of chapters){
 const title=`Class 11 Maths: ${c.title}`;
 const bank={title,exam:'NCERT',subject:'maths',topic:c.title,chapter:c.n,cls:11,redis_key:`quiz:ncertv2:maths:class11:ch${String(c.n).padStart(2,'0')}-${c.slug}`,source:`MindGains original practice questions based on NCERT Mathematics, Class XI, Reprint 2026-27, Chapter ${c.n} (${c.title}; official chapter PDF https://ncert.nic.in/textbook/pdf/${c.source}). Not previous-year questions.`,questions:c.questions};
 fs.writeFileSync(path.join(target,`${c.slug}.json`),JSON.stringify(bank,null,2)+'\n');
 delete c.questions; delete c.source;
}
const manifestPath=path.join(root,'scripts/data/ncert-chapters/maths-class11.json');
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 manifest.chapters = manifest.chapters.filter((existing) => !chapters.some((chapter) => chapter.n === existing.n || chapter.slug === existing.slug));
 manifest.chapters.push(...chapters);
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
console.log('Wrote 90 original questions across NCERT Class 11 Maths Chapters 4-6.');
