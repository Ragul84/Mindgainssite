#!/usr/bin/env node
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.resolve(__dirname, '../..');
const bankDir = path.join(root, 'assets/quiz-data/ncertv2/maths/class11');
const key = stem => crypto.createHash('sha256').update(stem).digest('hex');
function make(stem, answer, wrong, explanation, difficulty = 'medium') {
  const display = value => {
    const text = String(value);
    if (/^-[0-9]+$/.test(text)) return `${text} (negative ${text.slice(1)})`;
    if (/^[IVX]+$/.test(text)) return `Octant ${text}`;
    return text;
  };
  const options = [display(answer)];
  for (const value of wrong.map(display)) if (!options.includes(value) && options.length < 4) options.push(value);
  for (let step = 1; options.length < 4 && Number.isFinite(Number(answer)); step++) {
    const candidate = display(Number(answer) + step);
    if (!options.includes(candidate)) options.push(candidate);
  }
  if (options.length !== 4) throw Error(`Bad options for ${stem}: ${options}`);
  const offset = parseInt(key(stem).slice(0, 2), 16) % 4;
  const shuffled = options.slice(offset).concat(options.slice(0, offset));
  return { question: stem, options: shuffled, answer_index: shuffled.indexOf(display(answer)), explanation, difficulty, qa: 'new_maths_ncert_pdf', id: `ncq_${key(stem).slice(0, 12)}` };
}

const conics = [];
const C = (s,a,w,e,d) => conics.push(make(s,a,w,e,d));
for (const [h,k,r] of [[2,-1,3],[-3,4,2],[1,5,5]]) C(`Find the centre of the circle (x ${h<0?'+':'-'} ${Math.abs(h)})^2 + (y ${k<0?'+':'-'} ${Math.abs(k)})^2 = ${r*r}.`,`(${h}, ${k})`,[`(${-h}, ${k})`,`(${h}, ${-k})`,`(${r}, ${r})`],`A circle in this form has centre (h,k), so its centre is (${h}, ${k}).`,'easy');
for (const [h,k,r] of [[1,2,4],[-2,3,5],[0,-1,3]]) C(`What is the radius of (x ${h<0?'+':'-'} ${Math.abs(h)})^2 + (y ${k<0?'+':'-'} ${Math.abs(k)})^2 = ${r*r}?`,r,[r*r,r+1,2*r],`The right side is r^2 = ${r*r}; therefore the radius is ${r}.`,'easy');
for (const [a,b] of [[5,3],[13,5],[10,8],[17,8]]) { const c=Math.sqrt(a*a-b*b); C(`For the ellipse x^2/${a*a} + y^2/${b*b} = 1, what is the focal distance c?`,c,[a-b,b,c+1],`For this ellipse, c^2 = a^2-b^2 = ${a*a}-${b*b}=${c*c}; hence c=${c}.`); }
for (const [a,b] of [[5,3],[10,6],[13,5],[17,15]]) { const c=Math.sqrt(a*a-b*b); C(`What is the eccentricity of the ellipse x^2/${a*a} + y^2/${b*b} = 1?`,String(c/a),[String(b/a),String(a/c),String((c+1)/a)],`The focal distance is c=sqrt(${a*a}-${b*b})=${c}; eccentricity e=c/a=${c}/${a}=${c/a}.`); }
for (const a of [1,2,3,5]) C(`The parabola y^2 = ${4*a}x opens to the right. What are the coordinates of its focus?`,`(${a}, 0)`,[`(-${a}, 0)`,`(0, ${a})`,`(0, -${a})`],`Comparing with y^2=4ax gives a=${a}; the focus is (${a},0).`,'easy');
for (const a of [2,3,4,6]) C(`For the parabola x^2 = ${4*a}y, where is its directrix?`,`y = -${a}`,[`y = ${a}`,`x = -${a}`,`x = ${a}`],`Comparing with x^2=4ay gives a=${a}; the directrix is y=-a, or y=-${a}.`,'medium');
for (const [a,b,c] of [[3,4,5],[5,12,13],[8,15,17],[7,24,25]]) C(`Find c for the hyperbola x^2/${a*a} - y^2/${b*b} = 1.`,c,[a+b,c-1,a-b],`For a hyperbola, c^2=a^2+b^2=${a*a}+${b*b}=${c*c}, so c=${c}.`);
for (const [a,b,c] of [[3,4,5],[5,12,13],[8,15,17],[7,24,25]]) C(`What is the eccentricity of x^2/${a*a} - y^2/${b*b} = 1?`,String(c/a),[String(b/a),String(a/c),String((c-1)/a)],`Here c=sqrt(${a*a}+${b*b})=${c}; e=c/a=${c}/${a}=${c/a}.`);
if (conics.length !== 30) throw Error(`Conics count ${conics.length}`);

const space = [];
const S = (s,a,w,e,d) => space.push(make(s,a,w,e,d));
for (const [p,axis] of [[`(4, 0, 0)`,'x'],[`(0, -3, 0)`,'y'],[`(0, 0, 7)`,'z'],[`(-2, 0, 0)`,'x']]) S(`The point ${p} lies on which coordinate axis?`,`${axis}-axis`,['x-axis','y-axis','z-axis'].filter(x=>x!==`${axis}-axis`).concat(['XY-plane']).slice(0,3),`A point on the ${axis}-axis has only its ${axis}-coordinate possibly non-zero.`,'easy');
for (const [p,plane] of [[`(2, 3, 0)`,'XY-plane'],[`(-1, 0, 5)`,'XZ-plane'],[`(0, -4, 2)`,'YZ-plane'],[`(7, -2, 0)`,'XY-plane']]) S(`Which coordinate plane contains ${p}?`,plane,['XY-plane','YZ-plane','XZ-plane'].filter(x=>x!==plane).concat(['origin']).slice(0,3),`The ${plane.slice(0,2)}-plane has the remaining coordinate equal to zero; here the point's ${plane==='XY-plane'?'z':plane==='YZ-plane'?'x':'y'}-coordinate is zero.`,'easy');
for (const [p,q,d] of [[`(0, 0, 0)`,`(2, 3, 6)`,7],[`(1, 2, 3)`,`(4, 6, 3)`,5],[`(-1, 0, 2)`,`(2, 4, 2)`,5],[`(1, -2, 0)`,`(1, 4, 8)`,10],[`(-2, 1, 5)`,`(4, 1, -3)`,10],[`(3, 2, -1)`,`(6, 6, 7)`,9],[`(2, -1, 4)`,`(2, 2, 8)`,5],[`(-3, 4, 1)`,`(1, 4, 4)`,5]]) { const [x1,y1,z1]=p.slice(1,-1).split(', ').map(Number),[x2,y2,z2]=q.slice(1,-1).split(', ').map(Number); S(`Find the distance between ${p} and ${q}.`,d,[d+1,d-1,Math.abs(x2-x1)+Math.abs(y2-y1)+Math.abs(z2-z1)],`Distance = sqrt((${x2}-${x1})^2+(${y2}-${y1})^2+(${z2}-${z1})^2) = sqrt(${d*d}) = ${d}.`); }
for (const [p,q,ans] of [[`(1, 2, 3)`,`(5, 6, 7)`,`(3, 4, 5)`],[`(-2, 4, 0)`,`(6, 0, 8)`,`(2, 2, 4)`],[`(0, -3, 5)`,`(4, 1, -1)`,`(2, -1, 2)`],[`(-5, -1, 2)`,`(3, 7, 6)`,`(-1, 3, 4)`],[`(2, 0, -4)`,`(8, 6, 2)`,`(5, 3, -1)`],[`(-4, 2, 1)`,`(0, -2, 9)`,`(-2, 0, 5)`]]) { const vals=ans.slice(1,-1).split(', ').map(Number); S(`What is the midpoint of the segment joining ${p} and ${q}?`,ans,[`(${vals[0]+1}, ${vals[1]}, ${vals[2]})`,`(${vals[0]}, ${vals[1]+1}, ${vals[2]})`,`(${vals[0]}, ${vals[1]}, ${vals[2]+1})`],`Average corresponding coordinates: the midpoint is ${ans}.`,'easy'); }
for (const [x,y,z,oct] of [[2,3,4,'I'],[-2,3,4,'II'],[-2,-3,4,'III'],[2,-3,4,'IV'],[2,3,-4,'V'],[-2,3,-4,'VI'],[-2,-3,-4,'VII'],[2,-3,-4,'VIII']]) S(`In which octant is the point (${x}, ${y}, ${z})?`,oct,['I','II','III','IV','V','VI','VII','VIII'].filter(v=>v!==oct).slice(0,3),`The signs (${x>0?'+':'-'}, ${y>0?'+':'-'}, ${z>0?'+':'-'}) correspond to octant ${oct}.`,'easy');
if (space.length !== 30) throw Error(`3D geometry count ${space.length}`);

const calculus = [];
const L = (s,a,w,e,d) => calculus.push(make(s,a,w,e,d));
for (const [a,b] of [[1,3],[2,-4],[-3,5],[4,2],[0,-7]]) { const v=a*a+b; L(`Evaluate lim(x -> ${a}) (x^2 + ${b})`,v,[a+b+1,a*a-b,v+2],`Polynomials are continuous, so substitute x=${a}: ${a}^2+(${b})=${v}.`,'easy'); }
for (const [a,b] of [[2,3],[3,-2],[4,5],[-1,6],[5,-1]]) { const v=2*a+b; L(`Evaluate lim(x -> ${a}) (2x + ${b})`,v,[a+b,2*a-b,v+2],`Substitute x=${a} in this linear polynomial: 2(${a})+(${b})=${v}.`,'easy'); }
for (const [a] of [[1],[2],[3],[5],[7]]) L(`Evaluate lim(x -> ${a}) (x^2 - ${a*a})/(x - ${a})`,2*a,[a,2*a+1,a*a+2],`Factor x^2-${a*a}=(x-${a})(x+${a}). For x not equal to ${a}, the quotient is x+${a}; its limit is ${2*a}.`);
for (const [k] of [[2],[3],[4],[5],[7]]) L(`Evaluate lim(x -> 0) sin(${k}x)/x, with angles in radians.`,k,[1,0,k*k],`Rewrite as ${k} times sin(${k}x)/(${k}x). Since lim(u -> 0) sin(u)/u=1, the result is ${k}.`);
for (const [a] of [[2],[3],[4],[5],[6]]) L(`If f(x)=x^2, what is f'(${a})?`,2*a,[a*a,a,2*a+1],`Using the power rule f'(x)=2x, so f'(${a})=${2*a}.`,'easy');
for (const [a,b] of [[3,2],[4,-1],[5,6],[7,-3],[2,9]]) L(`If f(x)=x^3 + ${b}x, find f'(${a}).`,3*a*a+b,[a*a+b,3*a+b,3*a*a-b],`Differentiate term by term: f'(x)=3x^2+${b}; therefore f'(${a})=3(${a})^2+(${b})=${3*a*a+b}.`);
if (calculus.length !== 30) throw Error(`Limits and derivatives count ${calculus.length}`);

const chapters = [
 {n:10,slug:'conic-sections',title:'Conic Sections',summary:'Compare circles, parabolas, ellipses and hyperbolas through their standard equations, centres or foci, eccentricities and key coordinate properties.',facts:['A circle with centre (h,k) and radius r has equation (x-h)^2+(y-k)^2=r^2.','For an ellipse with a>b, c^2=a^2-b^2 and eccentricity is c/a.','The parabola y^2=4ax has focus (a,0), directrix x=-a and latus rectum length 4a.','For a hyperbola, c^2=a^2+b^2 and eccentricity c/a is greater than 1.','Standard equations describe orientation; changing signs or swapping axes changes the transverse or major axis.'],questions:conics,source:'kemh110.pdf'},
 {n:11,slug:'introduction-to-three-dimensional-geometry',title:'Introduction to Three Dimensional Geometry',summary:'Locate points in space using ordered triples, identify axes, coordinate planes and octants, and calculate distances and midpoints in three dimensions.',facts:['A point in space is represented by an ordered triple (x,y,z).','The coordinate planes are obtained by setting one coordinate to zero: XY has z=0, XZ has y=0, and YZ has x=0.','The distance formula extends the Pythagorean theorem to three coordinate differences.','The midpoint is found by averaging x-, y- and z-coordinates separately.','The signs of the three coordinates identify one of eight octants when no coordinate is zero.'],questions:space,source:'kemh111.pdf'},
 {n:12,slug:'limits-and-derivatives',title:'Limits and Derivatives',summary:'Evaluate limits by substitution, factorisation and standard trigonometric limits, then interpret derivatives as instantaneous rates of change and apply basic differentiation rules.',facts:['For a polynomial, the limit at x=a equals its value at a.','Factoring can simplify a quotient whose direct substitution gives 0/0, while the limit point itself remains excluded during cancellation.','The standard limit sin(x)/x=1 applies when x is measured in radians.','The power rule gives d(x^n)/dx = n x^(n-1).','A derivative at a point gives the instantaneous rate of change or tangent slope when the derivative exists.'],questions:calculus,source:'kemh112.pdf'}
];

for (const c of chapters) {
  const bank={title:`Class 11 Maths: ${c.title}`,exam:'NCERT',subject:'maths',topic:c.title,chapter:c.n,cls:11,redis_key:`quiz:ncertv2:maths:class11:ch${String(c.n).padStart(2,'0')}-${c.slug}`,source:`MindGains original practice questions based on NCERT Mathematics, Class XI, Reprint 2026-27, Chapter ${c.n} (${c.title}; official chapter PDF https://ncert.nic.in/textbook/pdf/${c.source}). Not previous-year questions.`,questions:c.questions};
  fs.writeFileSync(path.join(bankDir,`${c.slug}.json`),JSON.stringify(bank,null,2)+'\n'); delete c.questions; delete c.source;
}
const manifestPath=path.join(root,'scripts/data/ncert-chapters/maths-class11.json');
const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
manifest.chapters=manifest.chapters.filter(e=>!chapters.some(c=>c.n===e.n||c.slug===e.slug));
manifest.chapters.push(...chapters);
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
console.log(`Wrote ${chapters.reduce((n,c)=>n+({10:conics.length,11:space.length,12:calculus.length}[c.n]),0)} original questions across NCERT Class 11 Maths Chapters 10-12.`);
