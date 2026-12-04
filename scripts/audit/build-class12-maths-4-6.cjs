#!/usr/bin/env node
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.resolve(__dirname, '../..');
const dir = path.join(root, 'assets/quiz-data/ncertv2/maths/class12');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
function make(question, answer, wrong, explanation, difficulty = 'medium') {
  const show = n => Number.isInteger(n) && n < 0 ? `negative ${Math.abs(n)} (-${Math.abs(n)})` : String(n);
  answer = show(answer);
  const options = [answer];
  for (const item of wrong) { const value = show(item); if (!options.includes(value) && options.length < 4) options.push(value); }
  for (let n = 1; options.length < 4 && Number.isFinite(Number(answer)); n++) {
    const value = show(Number(answer) + n); if (!options.includes(value)) options.push(value);
  }
  if (options.length !== 4) throw new Error(`Need 4 unique options: ${question}`);
  const shift = parseInt(hash(question).slice(0, 2), 16) % 4;
  const shuffled = options.slice(shift).concat(options.slice(0, shift));
  return { id: `ncq_${hash(question).slice(0, 12)}`, question, options: shuffled,
    answer_index: shuffled.indexOf(answer), explanation, difficulty, qa: 'new_maths_ncert_pdf' };
}
const numeric = (q, answer, explanation, wrong = [answer + 1, answer - 1, answer + 2], difficulty = 'medium') =>
  make(q, answer, wrong, explanation, difficulty);

// Chapter 4: Determinants. All arithmetic below is generated from the displayed entries.
const determinants = [];
for (const [a,b,c,d] of [[1,2,3,4],[4,1,2,3],[2,-3,5,1],[0,4,-2,3],[-1,3,2,5],[3,2,1,-4]]) {
  const det = a*d - b*c;
  determinants.push(numeric(`Find the determinant of [${a}, ${b}; ${c}, ${d}].`, det,
    `For a 2 x 2 matrix, det = ad - bc = ${a}(${d}) - ${b}(${c}) = ${det}.`, [a*d+b*c, a*d+1, -b*c-2], 'easy'));
}
const det3 = m => m[0][0]*(m[1][1]*m[2][2]-m[1][2]*m[2][1]) - m[0][1]*(m[1][0]*m[2][2]-m[1][2]*m[2][0]) + m[0][2]*(m[1][0]*m[2][1]-m[1][1]*m[2][0]);
for (const m of [
  [[1,2,3],[0,1,4],[5,6,0]], [[2,1,0],[3,-1,2],[1,4,5]], [[1,0,2],[-1,3,1],[2,1,0]],
  [[3,2,1],[2,1,0],[1,0,2]], [[2,0,1],[1,3,2],[4,1,0]], [[1,2,1],[3,1,0],[2,4,1]],
]) {
  const [a,b,c] = m, ans = det3(m);
  determinants.push(numeric(`Find the determinant of [${a.join(', ')}; ${b.join(', ')}; ${c.join(', ')}].`, ans,
    `Expand along the first row: ${a[0]}(${b[1]}*${c[2]} - ${b[2]}*${c[1]}) - ${a[1]}(${b[0]}*${c[2]} - ${b[2]}*${c[0]}) + ${a[2]}(${b[0]}*${c[1]} - ${b[1]}*${c[0]}) = ${ans}.`, [ans+2,ans-3,ans+5]));
}
const A = [[1,2,3],[0,4,5],[1,0,6]];
for (const [i,j,type] of [[1,2,'minor'],[1,2,'cofactor'],[2,3,'minor'],[3,1,'cofactor'],[1,1,'minor']]) {
  const rows = A.filter((_,r)=>r!==i-1).map(row=>row.filter((_,c)=>c!==j-1));
  const m = rows[0][0]*rows[1][1]-rows[0][1]*rows[1][0];
  const answer = type==='cofactor' && (i+j)%2 ? -m : m;
  determinants.push(numeric(`For A = [1, 2, 3; 0, 4, 5; 1, 0, 6], find the ${type} of the entry in row ${i}, column ${j}.`, answer,
    `Delete row ${i} and column ${j}; the remaining 2 x 2 determinant is ${m}.${type==='cofactor'?` Apply the sign (-1)^(${i}+${j}), giving ${answer}.`:''}`,
    [m+3,m-2,-m-5], 'medium'));
}
for (const pts of [
  [[0,0],[4,0],[0,6]], [[1,1],[5,1],[1,4]], [[0,0],[2,3],[4,0]],
  [[2,1],[5,1],[3,5]], [[0,0],[3,0],[0,4]],
]) {
  const [[x1,y1],[x2,y2],[x3,y3]] = pts;
  const signed = x1*(y2-y3)+x2*(y3-y1)+x3*(y1-y2), area = Math.abs(signed)/2;
  determinants.push(numeric(`Find the area of the triangle with vertices (${x1}, ${y1}), (${x2}, ${y2}) and (${x3}, ${y3}).`, area,
    `The coordinate determinant is ${signed}; the triangle's area is half its absolute value, |${signed}| / 2 = ${area} square units.`, [area+2,Math.max(0,area-2),area*2], 'easy'));
}
determinants.push(make('If det(A) = 0, does A have an inverse?', 'No; a square matrix is invertible only when its determinant is non-zero.',
  ['Yes; every square matrix has an inverse.','Yes; its inverse is its adjoint.','Only when A is symmetric.'],
  'A square matrix is invertible exactly when its determinant is non-zero.'));
determinants.push(make('If det(A) = 4, what is det(A inverse)?', '1/4',
  ['4','negative 4','0'], 'For an invertible matrix, det(A inverse) = 1/det(A) = 1/4.'));
determinants.push(numeric('If det(A) = 3 and det(B) = -2, find det(AB).', -6,
  'For square matrices of the same order, det(AB) = det(A)det(B) = 3(-2) = -6.', [-5,6,5]));
determinants.push(make('A 2 x 2 matrix has determinant -5. What is the determinant of its adjugate?', '-5 (negative 5)',
  ['5','25','1/5'], 'For a 2 x 2 matrix, det(adj A) = det(A), so the adjugate determinant is -5.'));
for (const [a,b,c,d,x,y] of [[1,1,2,-1,7,2],[2,1,1,-1,7,2],[1,2,3,-1,8,3],[3,1,1,-1,11,1]]) {
  const det = a*d-b*c, dx = x*d-b*y, dy = a*y-x*c, sx=dx/det, sy=dy/det;
  const linear = (coefficient, variable) => coefficient === 1 ? variable : coefficient === -1 ? `-${variable}` : `${coefficient}${variable}`;
  determinants.push(make(`Solve ${linear(a,'x')} ${b < 0 ? '-' : '+'} ${linear(Math.abs(b),'y')} = ${x} and ${linear(c,'x')} ${d < 0 ? '-' : '+'} ${linear(Math.abs(d),'y')} = ${y}. Give (x, y).`, `(${sx}, ${sy})`,
    [`(${sx+1}, ${sy})`,`(${sx}, ${sy+1})`,`(${sy}, ${sx})`],
    `The coefficient determinant is ${det}; replacing the first and second columns gives ${dx} and ${dy}. Thus x=${dx}/${det}=${sx} and y=${dy}/${det}=${sy}.`));
}
if (determinants.length !== 30) throw new Error(`Determinants count ${determinants.length}`);

// Chapter 5: continuity and differentiation, with exact values at the stated points.
const calculus = [];
const C=(q,a,w,e,d)=>calculus.push(make(q,a,w,e,d));
C('For continuity at x = 2, f(x) = x + a when x < 2 and f(x) = x^2 when x >= 2. Find a.',2,[0,1,4], 'The left-hand limit is 2+a and the function value at 2 is 4. Equality gives a=2.');
C('For continuity at x = 1, f(x) = 3x + k when x < 1 and f(x) = x^2 + 1 when x >= 1. Find k.',-1,[0,1,2], 'The left-hand limit is 3+k and the value at 1 is 2, so k=-1.');
C('For continuity at x = 1, f(x) = (x^2 - 1)/(x - 1) for x != 1 and f(1) = m. Find m.',2,[0,1,3], 'Factor x^2-1=(x-1)(x+1). The limit as x approaches 1 is 2, so m=2.');
C('Is f(x) = |x| continuous at x = 0?', 'Yes; its limit and value are both 0.', ['No; its left limit differs from its right limit.','No; f(0) is undefined.','Only for x > 0.'], 'The left and right limits at zero are both zero, equal to f(0).', 'easy');
C('If a function is differentiable at c, what must also be true?', 'It is continuous at c.', ['It must be constant near c.','It must have a local maximum at c.','It must be discontinuous at c.'], 'Differentiability at a point implies continuity there; the converse does not always hold.', 'easy');
const polynomialTerm = (coefficient, suffix, first=false) => coefficient === 0 ? '' : `${first ? (coefficient < 0 ? '-' : '') : (coefficient < 0 ? ' - ' : ' + ')}${Math.abs(coefficient) === 1 ? '' : Math.abs(coefficient)}${suffix}`;
for (const [a,b,c,x] of [[1,0,-2,2],[4,3,-1,-1],[2,0,-3,1],[1,0,2,-1],[3,-4,1,2]]) {
  const val=3*a*x*x+2*b*x+c;
  const polynomial=polynomialTerm(a,'x^3',true)+polynomialTerm(b,'x^2')+polynomialTerm(c,'x');
  const derivative=polynomialTerm(3*a,'x^2',true)+polynomialTerm(2*b,'x')+polynomialTerm(c,'');
  C(`Differentiate f(x) = ${polynomial} and evaluate the derivative at x = ${x}.`,val,[val+2,val-3,-val],
    `Term-by-term differentiation gives f'(x) = ${derivative}; substituting x=${x} gives ${val}.`);
}
for (const [inner,n,x] of [['2x+1',3,1],['x^2+1',4,1],['x^2-2x+3',2,2],['3x+1',1,1],['x^2+4',3,0]]) {
  let v, innerVal, deriv;
  if (inner==='2x+1') {innerVal=2*x+1;deriv=2;v=n*deriv*innerVal**(n-1);}
  else if (inner==='x^2+1') {innerVal=x*x+1;deriv=2*x;v=n*deriv*innerVal**(n-1);}
  else if (inner==='x^2-2x+3') {innerVal=x*x-2*x+3;deriv=2*x-2;v=n*deriv*innerVal**(n-1);}
  else if (inner==='3x+1') {innerVal=3*x+1;v=3/(2*Math.sqrt(innerVal));}
  else {innerVal=x*x+4;deriv=2*x;v=n*deriv*innerVal**(n-1);}
  const val=Number.isInteger(v)?v:Number(v.toFixed(2));
  C(`If f(x) = (${inner})${inner==='3x+1'?'^(1/2)':`^${n}`}, find the derivative at x = ${x}.`,val,[val+2,val-1,val+3],
    inner==='3x+1'?`Use the chain rule: f'(x)=3/(2sqrt(3x+1)); substituting x=1 gives 3/4.`:`Apply the chain rule: f'(x)=${n}(${inner})^${n-1} times the derivative of the inside. Substituting x=${x} gives ${val}.`);
}
for (const [kind,x,expected] of [['product',1,8],['product',2,23],['quotient',1,0.5],['quotient',2,0.5],['product',1,8]]) {
  const expressions = [
    ['(x^2+1)(x+2)', (2*x)*(x+2)+(x*x+1)],
    ['(x^2-1)(x+3)', (2*x)*(x+3)+(x*x-1)],
    ['(3x+1)/(x+1)', (3*(x+1)-(3*x+1))/(x+1)**2],
    ['(x^2+2)/x', (2*x*x-(x*x+2))/x**2],
    ['(x^2+1)^2', 4*x*(x*x+1)],
  ];
  // Use the fixed expression matching this item rather than inferring from the repeated rule label.
  const index = calculus.length - 15;
  const [display,val] = expressions[index];
  const answer=Number.isInteger(val)?val:Number(val.toFixed(2));
  if (answer !== expected) throw new Error(`Product/quotient calculation mismatch for ${display} at ${x}: ${answer} != ${expected}`);
  C(`Differentiate ${display} and evaluate at x = ${x}.`,answer,[answer+2,answer-1,answer+3],
    `Apply the ${display.includes('/')?'quotient':'product/chain'} rule, then substitute x=${x}; the derivative value is ${answer}.`);
}
C('Find the derivative of e^(3x) at x = 0.',3,[1,2,6], 'The chain rule gives d(e^(3x))/dx = 3e^(3x), which equals 3 at zero.');
C('Find the derivative of ln(2x + 1) at x = 0.',2,[1,0,3], 'By the chain rule, the derivative is 2/(2x+1); at zero it is 2.');
C('Find the derivative of 2^x at x = 1.', '2 ln(2)', ['ln(2)','4 ln(2)','2'], 'The derivative of a^x is a^x ln(a); at x=1 this is 2 ln(2).');
C('Find the derivative of ln(x) at x = 2.', '1/2', ['2','1','1/4'], 'The derivative of ln(x) is 1/x, which is 1/2 at x=2.');
for (const [equation,x,y] of [['x^2 + y^2 = 25',3,4],['xy = 12',3,4],['x^2 + xy + y^2 = 7',1,2]]) {
  let num,den;
  if(equation==='x^2 + y^2 = 25'){num=-x;den=y;}
  else if(equation==='xy = 12'){num=-y;den=x;}
  else {num=-(2*x+y);den=x+2*y;}
  const ans=`${num}/${den}`;
  const simple=ans.replace(/^-/, 'negative ').replace(/\/(\d+)$/, '/$1');
  C(`For ${equation}, find dy/dx at (${x}, ${y}).`,simple,
    [`${-num}/${den}`,`${num}/${den+1}`,`${den}/${num}`],
    `Differentiate implicitly with respect to x and solve for dy/dx; at (${x}, ${y}) the value is ${simple}.`);
}
C('For x = t^2 + 1 and y = t^3 - 2t, find dy/dx at t = 2.', '5/2', ['2','3','5'], 'dy/dx=(dy/dt)/(dx/dt)=(3t^2-2)/(2t); at t=2 this is 10/4=5/2.');
C('For x = 2t + 1 and y = t^2, find dy/dx at t = 3.',3,[2,4,6], 'dy/dx=(dy/dt)/(dx/dt)=2t/2=t, giving 3 at t=3.');
C('If f(x) = x^3 - 2x^2 + 5x, find the second derivative at x = 2.',8,[6,10,12], "f'(x)=3x^2-4x+5 and f''(x)=6x-4, so f''(2)=8.");
if (calculus.length !== 30) throw new Error(`Continuity/differentiability count ${calculus.length}`);

// Chapter 6: rates, monotonicity, local/absolute extrema, and applied optimisation.
const applications=[];const P=(q,a,w,e,d)=>applications.push(make(q,a,w,e,d));
P('A particle moves with s(t)=t^2+3t metres. Find ds/dt at t=2.',7,[5,8,10], 'The instantaneous rate is sprime(t)=2t+3; at t=2 it is 7 m/s.','easy');
P('A quantity is y(t)=3t^2-2t. Find dy/dt at t=3.',16,[14,18,20], 'Differentiate to get 6t-2; at t=3 the rate is 16 units per unit time.','easy');
P('A circle has radius 3 cm, increasing at 2 cm/s. How quickly is its area increasing?', '12pi', ['6pi','18pi','9pi'], 'A=pi r^2, so dA/dt=2pi r*dr/dt=2pi(3)(2)=12pi cm^2/s.');
P('A sphere has radius 2 cm, increasing at 1 cm/s. Find dV/dt.', '16pi', ['8pi','12pi','24pi'], 'V=(4/3)pi r^3, so dV/dt=4pi r^2*dr/dt=16pi cm^3/s.');
P('A cube has side 4 cm increasing at 0.5 cm/s. Find dV/dt.',24,[12,16,32], 'V=s^3, so dV/dt=3s^2*ds/dt=3(16)(0.5)=24 cm^3/s.');
P('If y=5x^2, x=2 and dx/dt=3, find dy/dt.',60,[30,45,75], 'dy/dt=(dy/dx)(dx/dt)=10x*3=60 units per unit time.');
P('On which interval is f(x)=x^2 increasing?', 'The interval (0, infinity).', ['The interval (negative infinity, 0).','The whole real line.','It is decreasing for all x.'], 'The derivative is 2x>0 for x>0, so f is increasing there.','easy');
P('On which interval is f(x)=x^2 decreasing?', 'The interval (negative infinity, 0).', ['The interval (0, infinity).','The whole real line.','It is increasing for all x.'], 'The derivative is 2x<0 for x<0, so f is decreasing there.','easy');
P('For f(x)=x^2-4x, how does f behave on (negative infinity, 2)?', 'It is decreasing.', ['It is increasing.','It is constant.','It has no derivative on the interval.'], 'The derivative is 2x-4<0 whenever x<2.','easy');
P('For f(x)=x^3, which statement is true on the real line?', 'It is increasing.', ['It is decreasing.','It is constant.','It has a local maximum at zero.'], 'The derivative is 3x^2 is non-negative, and x^3 is increasing on the real line.','easy');
P('If the derivative of f is negative throughout an interval, what follows?', 'f is decreasing on that interval.', ['f is increasing there.','f is constant there.','f has a maximum at every point.'], 'A negative derivative throughout an interval indicates a decreasing function.','easy');
P('For f(x)=-x^2+6x, on which interval is f increasing?', 'The interval (negative infinity, 3).', ['The interval (3, infinity).','The whole real line.','It is decreasing for all x.'], 'The derivative is -2x+6>0 for x<3.','easy');
P('Find the minimum value of f(x)=2x^2-8x+3.',-5,[3,-4,-7], 'The vertex is at x=-b/(2a)=2; f(2)=8-16+3=-5.');
P('Find the maximum value of f(x)=-3x^2+12x-7.',5,[7,4,3], 'The vertex is at x=2; f(2)=-12+24-7=5, a maximum because the parabola opens downwards.');
P('Find the minimum value of f(x)=x^2+6x+11.',2,[5,1,3], 'Complete the square: (x+3)^2+2, whose minimum is 2.');
P('Find the maximum value of f(x)=-x^2-4x+1.',5,[1,4,6], 'Complete the square: -(x+2)^2+5, whose maximum is 5.');
P('For f(x)=x^3-3x, find its local maximum value.',2,[0,1,3], 'The derivative is 3(x^2-1); the local maximum occurs at x=-1 and f(-1)=2.');
P('For f(x)=x^3-3x, find its local minimum value.',-2,[0,-1,-3], 'The derivative is 3(x^2-1); the local minimum occurs at x=1 and f(1)=-2.');
P('Find the absolute maximum of f(x)=x^2-4x+5 on [0, 5].',10,[5,9,11], 'Check the critical point x=2 and both endpoints: f(2)=1, f(0)=5, f(5)=10.');
P('Find the absolute minimum of f(x)=-x^2+2x+3 on [-1, 2].',0,[3,-1,1], 'The endpoint values are f(-1)=0 and f(2)=3; the interior critical point x=1 is a maximum.');
P('Find the absolute maximum of f(x)=x^3 on [-1, 2].',8,[2,4,6], 'The derivative is 3x^2>=0, so compare the endpoints: f(-1)=-1 and f(2)=8.');
P('What is the maximum value of x(10-x) for 0 <= x <= 10?',25,[20,24,30], 'The quadratic is -x^2+10x; its vertex is x=5 and the maximum product is 25.');
P('A rectangle has perimeter 24 units. What is its largest possible area?',36,[24,30,48], 'With sides x and 12-x, area is x(12-x), maximised at x=6, giving 36 square units.');
P('Two positive numbers have sum 18. What is the greatest possible value of their product?',81,[72,80,90], 'Write the product as x(18-x), a downward parabola whose maximum is at x=9: 9*9=81.');
P('A seller earns revenue R(x)=x(100-x). What is the maximum revenue?',2500,[2400,2000,5000], 'R(x)=-x^2+100x has its vertex at x=50; R(50)=2500.');
P('Profit is P(x)=30x-x^2-100. Find the maximum profit.',125,[100,120,150], 'Pprime(x)=30-2x=0 at x=15; P(15)=450-225-100=125.');
P('A rectangular field beside a straight river needs fencing on three sides. With 40 m of fence, find the greatest area.',200,[160,180,240], 'Let each perpendicular side be x and the third side 40-2x. A=x(40-2x) is maximised at x=10, giving 10*20=200 m^2.');
P('Find the minimum of x^2-6x+13 for real x.',4,[3,5,6], 'Complete the square: (x-3)^2+4, so the minimum is 4.');
P('An open box is made by cutting squares of side x from the corners of a 20 cm square sheet. Which x gives the maximum volume?', '10/3 cm', ['5 cm','20/3 cm','2 cm'], 'V=x(20-2x)^2; differentiating gives Vprime=(20-2x)(20-6x). The interior maximum occurs at x=10/3 cm.');
P('A continuous function on a closed interval reaches its absolute extrema where?', 'At an interior critical point or at an endpoint.', ['Only where the derivative is zero.','Only at the left endpoint.','Only where the derivative is positive.'], 'For a closed interval, compare values at critical points inside it and at both endpoints.','easy');
if (applications.length !== 30) throw new Error(`Application of derivatives count ${applications.length}`);

const chapters=[
  {n:4,slug:'determinants',title:'Determinants',questions:determinants,pdf:'lemh104.pdf'},
  {n:5,slug:'continuity-and-differentiability',title:'Continuity and Differentiability',questions:calculus,pdf:'lemh105.pdf'},
  {n:6,slug:'application-of-derivatives',title:'Application of Derivatives',questions:applications,pdf:'lemh106.pdf'},
];
for (const c of chapters) {
  const bank={title:`Class 12 Maths: ${c.title}`,exam:'NCERT',subject:'maths',topic:c.title,chapter:c.n,cls:12,
    redis_key:`quiz:ncertv2:maths:class12:ch${String(c.n).padStart(2,'0')}-${c.slug}`,
    source:`Original MindGains practice based on NCERT Mathematics Part I, Class XII, Reprint 2026-27, Chapter ${c.n} (${c.title}; official chapter PDF https://ncert.nic.in/textbook/pdf/${c.pdf}). Not previous-year questions.`,questions:c.questions};
  fs.writeFileSync(path.join(dir,`${c.slug}.json`),JSON.stringify(bank,null,2)+'\n');
}
console.log('Wrote 90 original questions across NCERT Class 12 Maths Chapters 4-6.');
