#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'../..'),dir=path.join(root,'assets/quiz-data/ncertv2/maths/class12');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function I(question,answer,wrong,explanation,difficulty='medium'){
 const options=[String(answer),...wrong.map(String)];if(new Set(options).size!==4)throw Error(`Duplicate option: ${question}`);
 const shift=parseInt(hash(question).slice(0,2),16)%4,shuffled=options.slice(shift).concat(options.slice(0,shift));
 return{id:`ncq_${hash(question).slice(0,12)}`,question,options:shuffled,answer_index:shuffled.indexOf(String(answer)),explanation,difficulty,qa:'new_maths_ncert_pdf'};
}
const vector=[
I('Find the magnitude of the vector (3, 4, 0).','5',['4','6','7'],'Use the three-dimensional magnitude formula: sqrt(3^2 + 4^2 + 0^2) = 5.','easy'),
I('Find a unit vector in the direction of (2, -2, 1).','(2/3, -2/3, 1/3)',['(2, -2, 1)','(1/3, -1/3, 2/3)','(2/5, -2/5, 1/5)'],'The vector has magnitude 3, so divide each component by 3.'),
I('Calculate (1, 2, 3) · (2, 0, -1).','negative one',['1','5','negative five'],'Multiply corresponding components and add: 1(2) + 2(0) + 3(-1) = -1.'),
I('What is the angle between (1, 1, 0) and (1, -1, 0)?','90 degrees',['0 degrees','45 degrees','180 degrees'],'Their dot product is 1 - 1 = 0, so the nonzero vectors are perpendicular.'),
I('If a and b are unit vectors with a · b = 1/2, what is the angle between them?','60 degrees',['30 degrees','90 degrees','120 degrees'],'a · b = |a||b| cos(theta) = cos(theta), so cos(theta)=1/2.'),
I('Find the scalar projection of (3, 4, 0) on the positive x-axis.','3',['4','5','7'],'The scalar projection on the unit x-direction is the x-component, 3.'),
I('For nonzero vectors a and b, which condition is equivalent to a · b = 0?','a and b are perpendicular',['a and b are parallel','a and b have equal magnitudes','a and b point in the same direction'],'The dot-product formula is |a||b|cos(theta); it is zero when theta is 90 degrees.'),
I('If |a| = 2, |b| = 3 and the angle between them is 60 degrees, find a · b.','3',['6','5','sqrt(3)'],'Use a · b = |a||b|cos(theta) = 2(3)(1/2) = 3.'),
I('Find |(1, 0, 0) + (0, 1, 0)|.','sqrt(2)',['1','2','sqrt(3)'],'The sum is (1,1,0), whose magnitude is sqrt(1+1)=sqrt(2).'),
I('Find the vector 2(1, -3, 2) - (0, 1, 4).','(2, -7, 0)',['(2, -5, 8)','(2, -6, 4)','(1, -7, 0)'],'First double the vector to get (2,-6,4), then subtract componentwise.'),
I('If a vector has direction cosines l, m, n, which identity must hold?','l^2 + m^2 + n^2 = 1',['l + m + n = 1','lm + mn + nl = 1','l^2 + m^2 + n^2 = 0'],'Direction cosines are components of a unit direction vector.'),
I('A vector has direction ratios (2, -1, 2). Find its magnitude.','3',['5','sqrt(5)','2'],'Magnitude is sqrt(2^2 + (-1)^2 + 2^2) = 3.'),
I('Evaluate (i + j) · (i - j), where i and j are perpendicular unit vectors.','0',['1','negative one','2'],'Expand: i·i - i·j + j·i - j·j. Since i·j=j·i=0 and each unit vector has squared magnitude 1, the result is 1-1=0.'),
I('If a and b are perpendicular, simplify |a + b|^2.','|a|^2 + |b|^2',['|a|^2 - |b|^2','|a| + |b|','2|a||b|'],'Expand (a+b)·(a+b); the cross terms vanish because a·b=0.'),
I('What is the direction of a × b relative to both nonzero nonparallel vectors a and b?','Perpendicular to both a and b',['Parallel to a','Parallel to b','In the plane containing a and b'],'The vector product is directed normal to the plane of its two factors.'),
I('Find i × j for the standard right-handed unit vectors i, j, k.','unit vector k',['negative unit vector k','unit vector i','unit vector j'],'The right-hand rule gives i × j = k.'),
I('Find j × i for the standard right-handed unit vectors.','negative unit vector k',['unit vector k','unit vector i','negative unit vector j'],'The vector product is anti-commutative: j × i = -(i × j) = -k.'),
I('Find the magnitude of a × b when |a|=4, |b|=5 and their angle is 30 degrees.','10',['20','5','10sqrt(3)'],'|a × b|=|a||b|sin(theta)=4(5)(1/2)=10.'),
I('What is a × a for any vector a?','The zero vector',['the original vector a','|a|^2','A unit vector'],'The angle between a vector and itself is zero, so the cross-product magnitude has sin(0)=0.'),
I('Evaluate i × k.','negative unit vector j',['unit vector j','unit vector k','negative unit vector i'],'Since k × i = j and the vector product changes sign when order is reversed, i × k = -j.'),
I('Find the area of the parallelogram with adjacent sides a=(1,0,0) and b=(0,3,0).','3 square units',['1 square unit','4 square units','6 square units'],'The sides are perpendicular and have lengths 1 and 3, so area is 3.'),
I('Find the area of the triangle formed by adjacent vectors a=(2,0,0) and b=(0,4,0).','4 square units',['8 square units','6 square units','2 square units'],'The parallelogram area is |a×b|=8; triangle area is half of that.'),
I('Compute (1,2,0) × (0,1,0).','(0, 0, 1)',['(0, 0, -1)','(1, 0, 0)','(0, 1, 0)'],'The determinant components are (0,0,1).'),
I('If a × b is the zero vector and both vectors are nonzero, what can be concluded?','The vectors are parallel or anti-parallel',['They are perpendicular','They have equal magnitudes','Their sum is zero'],'The cross-product magnitude is |a||b|sin(theta); it vanishes at 0 or pi.'),
I('For a=(1,2,3) and b=(2,1,0), find the first component of a × b.','negative 3',['3','negative 5','5'],'The first component is a2b3 - a3b2 = 2(0)-3(1)=-3.'),
I('A vector has magnitude 6 and makes an angle of 90 degrees with b, where |b|=2. Find |a × b|.','12',['8','6','3'],'Use |a×b|=6(2)sin(90 degrees)=12.'),
I('If the area of a parallelogram formed by a and b is 14, what is the area of the triangle formed by the same adjacent vectors?','7',['14','28','3.5'],'The diagonal divides a parallelogram into two equal-area triangles.'),
I('For vectors a and b, which identity is always true?','a × b = -(b × a)',['a × b = b × a','a × b = a · b','a × b is parallel to both vectors'],'The vector product is anti-commutative.'),
I('If a=(1,0,0) and b=(0,0,2), find |a × b|.','2',['0','1','4'],'The vectors are perpendicular; the cross-product magnitude is 1(2)=2.'),
I('For nonzero vectors a and b, |a × b| = |a||b|. What is their angle?','90 degrees',['0 degrees','30 degrees','180 degrees'],'Divide by |a||b| to get sin(theta)=1, and the angle between vectors lies from 0 to pi.')
];
const geometry=[
I('Find the distance between P(1,2,3) and Q(4,6,3).','5',['4','6','7'],'Distance is sqrt((4-1)^2+(6-2)^2+(3-3)^2)=5.'),
I('Find the midpoint of A(2,-1,4) and B(6,3,0).','(4, 1, 2)',['(8, 2, 4)','(2, 4, -4)','(4, -1, 2)'],'Average corresponding coordinates: ((2+6)/2, (-1+3)/2, (4+0)/2) = (4,1,2).'),
I('Find the direction ratios of the line from A(1,2,3) to B(4,0,5).','(3, -2, 2)',['(3, 2, 2)','(4, 0, 5)','(-3, 2, -2)'],'Subtract A coordinates from B coordinates.'),
I('Find the direction cosines of a line with direction ratios (2, 3, 6).','(2/7, 3/7, 6/7)',['(2/6, 3/6, 6/6)','(2/9, 3/9, 6/9)','(2/49, 3/49, 6/49)'],'The ratio magnitude is 7; divide each component by 7.'),
I('Which equation describes a line through point a with direction vector b in vector form?','r = a + lambda b',['r = lambda a + b','r · a = b','r × b = a'],'Every point on the line is the fixed point vector plus a scalar multiple of its direction vector.'),
I('What is the angle between direction vectors (1,0,0) and (0,1,0)?','90 degrees',['0 degrees','45 degrees','180 degrees'],'Their dot product is zero, so they are perpendicular.'),
I('Find the angle between direction vectors (1,0,0) and (1,1,0).','45 degrees',['30 degrees','60 degrees','90 degrees'],'Cos(theta)=1/sqrt(2), hence theta=45 degrees.'),
I('Find the direction ratios of a line parallel to (2,-3,1).','(4, -6, 2)',['(2, -2, 1)','(3, -2, 1)','(2, -3, -1)'],'Any nonzero scalar multiple gives direction ratios for the same parallel direction.'),
I('What are the direction cosines of a line equally inclined to the positive coordinate axes?','(1/sqrt(3), 1/sqrt(3), 1/sqrt(3))',['(1/3,1/3,1/3)','(1/2,1/2,1/2)','(1,1,1)'],'Equal direction cosines l satisfy 3l^2=1; positive inclination gives l=1/sqrt(3).'),
I('Find the distance from (1,2,3) to the xy-plane.','3',['1','2','sqrt(5)'],'The xy-plane has z=0; the perpendicular distance is |z|.'),
I('Find the distance from (1,2,3) to the plane x=0.','1',['2','3','sqrt(14)'],'The plane x=0 is the yz-plane; the distance is |x|.'),
I('Find the angle between the planes x+y+z=1 and x-y=0.','90 degrees',['cos^-1(1/sqrt(6))','cos^-1(1/6)','cos^-1(2/sqrt(6))'],'Their normals (1,1,1) and (1,-1,0) have dot product 1-1+0=0, so they are perpendicular.','easy'),
I('Find the direction ratios of a line joining (0,0,0) to (0,3,4).','(0, 3, 4)',['(0,4,3)','(3,0,4)','(0,3,-4)'],'Subtract the first point coordinates from the second.'),
I('Find the distance between (0,0,0) and (2,3,6).','7',['6','9','11'],'Distance is sqrt(2^2+3^2+6^2)=sqrt(49)=7.'),
I('For the line r=(1,2,3)+lambda(2,0,-1), what point is obtained at lambda=2?','(5, 2, 1)',['(3,2,2)','(5,4,1)','(1,2,1)'],'Substitute lambda=2 componentwise.'),
I('What are the direction ratios of the x-axis?','(1, 0, 0)',['(0, 1, 0)','(0, 0, 1)','(1, 1, 0)'],'The x-coordinate changes while y and z remain fixed.'),
I('Find the distance from (2, -1, 4) to the xz-plane.','1',['2','4','sqrt(21)'],'The xz-plane is y=0; the perpendicular distance is |y|.'),
I('Find the angle between the line directions (1,2,2) and (2,1,-2).','cos^-1(0) = 90 degrees',['0 degrees','60 degrees','cos^-1(1/3)'],'Their dot product is 2+2-4=0.'),
I('What is the distance between parallel planes z=2 and z=7?','5',['2','7','9'],'The planes are parallel and their z-coordinates differ by 5.'),
I('Find the distance from the origin to the plane x+y+z=3.','sqrt(3)',['3','1/sqrt(3)','3sqrt(3)'],'Distance is |0+0+0-3|/sqrt(1^2+1^2+1^2)=sqrt(3).'),
I('Find the angle between the planes x+y=2 and x-y=1.','90 degrees',['0 degrees','45 degrees','60 degrees'],'Their normals (1,1,0) and (1,-1,0) are perpendicular.'),
I('A line has direction ratios (0, 3, 4). Find its direction cosine along y.','3/5',['4/5','3/4','1/5'],'The magnitude is 5, so its y direction cosine is 3/5.'),
I('Find the distance from (1,2,2) to the origin.','3',['5','sqrt(5)','2'],'Apply the distance formula from the origin: sqrt(1^2 + 2^2 + 2^2) = sqrt(9) = 3.'),
I('If a line has direction cosines l=2/3 and m=1/3, what is n^2?','4/9',['1/9','2/9','8/9'],'l^2+m^2+n^2=1, so n^2=1-4/9-1/9=4/9.'),
I('The direction ratios of two lines are (1,2,2) and (2,1,2). Find their dot product.','8',['6','7','9'],'Compute 1(2)+2(1)+2(2)=8.'),
I('Find the distance between (1,1,1) and (1,1,6).','5',['4','6','sqrt(27)'],'Only the z-coordinate differs; distance is 5.'),
I('Which coordinate plane contains every point with y=0?','XZ-plane',['XY-plane','YZ-plane','None of the coordinate planes'],'The xz-plane is defined by y=0.'),
I('What is the angle between a line parallel to (1,0,0) and the plane z=0?','0 degrees',['45 degrees','90 degrees','180 degrees'],'The direction lies within the plane z=0.'),
I('What is the perpendicular distance from (0,0,4) to the xy-plane?','4',['0','2','sqrt(8)'],'The xy-plane is z=0, so the distance is |4|.'),
I('For a line with direction ratios (1,2,2), what is the sum of the squares of its direction cosines?','1',['3','9','1/9'],'Direction cosines are normalized direction ratios, and their squared sum is one.')
];
const lpp=[
I('In a two-variable linear programming problem, what is the objective function?','The linear expression to be maximised or minimised',['A boundary line only','A non-negativity restriction','The list of corner points'],'The objective function represents the quantity being optimized.'),
I('Which inequalities express non-negativity for decision variables x and y?','x >= 0 and y >= 0',['x <= 0 and y <= 0','x+y=0','x>0 and y>0 only'],'Non-negativity constraints allow zero production as well as positive values.'),
I('What geometric region represents all points satisfying every LPP constraint?','Feasible region',['Objective line','Unbounded ray only','Infeasible region'],'The feasible region is the intersection of all constraint half-planes and non-negativity conditions.'),
I('For a bounded graphical LPP, where does an optimum occur if it exists?','At a corner point of the feasible region',['At every interior point','Only on the x-axis','At a point outside the feasible region'],'The corner-point principle evaluates the linear objective at feasible vertices.'),
I('Maximise Z=3x+2y subject to x>=0, y>=0, x+y<=4. What is the maximum?','12',['10','8','6'],'The vertices are (0,0), (4,0), (0,4); Z values are 0, 12, 8.'),
I('Minimise Z=x+y subject to x>=0, y>=0, x+y>=5. What is the minimum?','5',['0','10','25'],'Every feasible point has x+y at least 5, and points on x+y=5 with nonnegative coordinates attain 5.'),
I('Which point is feasible for x>=0, y>=0, x+y<=6?','(2, 3)',['(4, 3)','(-1, 2)','(2, -1)'],'The coordinates are nonnegative and 2+3=5<=6.'),
I('Which point lies on the boundary line 2x+y=8?','(3, 2)',['(2, 2)','(3, 3)','(4, 2)'],'Substituting (3,2) gives 2(3)+2=8.'),
I('What does a non-negativity constraint x>=0 mean in an applications problem?','The decision variable cannot take a negative value',['x must equal zero','x is strictly positive','The objective must be nonnegative'],'The variable represents a quantity such as production or allocation.'),
I('Maximise Z=2x+3y over vertices (0,0), (4,0), (2,2), (0,3). What is the maximum?','10',['8','12','9'],'The objective values are 0, 8, 10 and 9, so the maximum is 10.','easy'),
I('For constraints x+y<=4, x>=0 and y>=0, is the feasible region bounded?','Yes',['No, it extends indefinitely','Only if x=y','It is empty'],'The inequalities describe a triangle with vertices (0,0), (4,0), and (0,4).'),
I('Which pair of constraints makes the feasible region empty?','x>=2 and x<=1',['x>=0 and x<=3','x>=1 and x<=2','x+y<=5 and x,y>=0'],'No real x can be at least 2 and at most 1 simultaneously.'),
I('For a maximisation problem, what is the objective value at (2,1) when Z=4x+5y?','13',['9','14','15'],'Substitute x=2 and y=1: Z=8+5=13.'),
I('The line x+y=6 meets the axes at which points?','(6,0) and (0,6)',['(3,3) and (0,0)','(6,6) and (0,0)','(1,6) and (6,1)'],'Set y=0 and then x=0 to find the intercepts.'),
I('Which point is a corner point of the region x>=0, y>=0, x+y<=5?','(0, 5)',['(2, 2)','(1, 1)','(0, 3)'],'The vertices are (0,0), (5,0), and (0,5).'),
I('For x>=0, y>=0, x+y<=5 and objective Z=x+2y, find the maximum.','10',['5','8','12'],'At the vertices (0,0), (5,0), (0,5), the values are 0, 5 and 10.'),
I('A feasible region is unbounded. What follows about its objective value?','It may still have a finite optimum, or the optimum may be unbounded',['It always has no feasible points','It always has a unique finite maximum','Every objective is constant'],'Unbounded feasibility alone does not determine the objective behavior.'),
I('Which statement describes a redundant constraint?','Removing it does not change the feasible region',['It makes the feasible region empty','It is the objective function','It changes a maximisation into minimisation'],'A redundant inequality is already implied by the other constraints.'),
I('If two adjacent corner points both give the same maximum objective value, what is true along their joining edge?','Every point on that edge gives the same maximum',['Only the midpoint is feasible','No point on the edge is optimal','The objective is undefined there'],'A linear function has the same interpolated value along an edge whose endpoints tie.'),
I('Maximise Z=5x+2y for x,y>=0 and x+y<=3. What is the maximum?','15',['9','10','6'],'At (3,0), Z=15; at (0,3), Z=6; at origin it is 0.'),
I('Minimise Z=2x+y subject to x+y>=4, x>=0, y>=0. What is the minimum?','4',['2','6','8'],'On the boundary, Z=2x+y=4+x, minimized at (0,4) with value 4.'),
I('For a constraint 3x+2y<=12, which point satisfies the inequality?','(2, 2)',['(4, 1)','(3, 2)','(0, 7)'],'At (2,2), 3(2)+2(2)=10<=12; the other listed points exceed 12.'),
I('What line is the boundary of the inequality 2x+3y<=12?','2x+3y=12',['2x+3y=0','2x+3y>=12','x+y=12'],'Replace the inequality sign by equality to obtain the boundary.'),
I('Maximise Z=2x+y at the vertices (0,0), (4,0), (0,3). What is the maximum?','8',['6','3','4'],'The objective values are 0, 8 and 3.'),
I('When graphing 2x+y<=6, which side of the boundary line contains the origin?','The feasible side, since (0,0) satisfies the inequality',['The infeasible side','Neither side','Only the boundary line'],'Substitution gives 0<=6, so the half-plane containing the origin is feasible.'),
I('In the graphical method, what is tested at each feasible corner point?','The objective-function value',['The slope of every constraint only','A new variable','The textbook chapter number'],'The optimum is found by comparing objective values across feasible vertices.'),
I('If the same objective value is obtained at two distinct feasible points of a line segment, what is true for a linear objective on that segment?','The objective is constant along the segment',['It strictly increases between them','It strictly decreases between them','The middle points are infeasible'],'A linear function interpolates between equal endpoint values with the same constant value.'),
I('Which objective represents minimising total cost when item costs are c1 and c2 and quantities are x and y?','Minimise Z=c1x+c2y',['Maximise x+y','Minimise c1+c2','Maximise Z=c1x-c2y'],'Total cost is the sum of each unit cost multiplied by its quantity.'),
I('A feasible point must satisfy which conditions?','Every constraint and the non-negativity restrictions',['Only the objective equation','At least one constraint','None of the inequalities'],'Feasibility means satisfying all constraints simultaneously.'),
I('For constraints x>=0, y>=0 and x+y<=2, what is the feasible-region area?','2 square units',['4 square units','1 square unit','8 square units'],'The region is a right triangle with legs 2 and 2, so area is (1/2)(2)(2)=2.')
];
for(const [title,items] of [['Vector Algebra',vector],['Three Dimensional Geometry',geometry],['Linear Programming',lpp]])if(items.length!==30)throw Error(`${title}: ${items.length} questions`);
const chapters=[
 {n:10,slug:'vector-algebra',title:'Vector Algebra',questions:vector,pdf:'lemh204.pdf'},
 {n:11,slug:'three-dimensional-geometry',title:'Three Dimensional Geometry',questions:geometry,pdf:'lemh205.pdf'},
 {n:12,slug:'linear-programming',title:'Linear Programming',questions:lpp,pdf:'lemh206.pdf'}
];
const manifestFile=path.join(root,'scripts/data/ncert-chapters/maths-class12.json');
const manifest=JSON.parse(fs.readFileSync(manifestFile,'utf8'));
const definitions={
 'vector-algebra':{summary:'Represent vectors in component form, use scalar and vector products, and apply them to angles, perpendicularity and area.',facts:['A vector has magnitude and direction; its scalar components are projections along the coordinate axes.','The magnitude of (a,b,c) is sqrt(a^2+b^2+c^2), and dividing a nonzero vector by its magnitude gives a unit vector.','For vectors a and b, a·b=|a||b|cos(theta); a zero dot product means perpendicular vectors.','The vector product has magnitude |a||b|sin(theta), is perpendicular to both factors, and reverses sign when factor order is swapped.','The area of the parallelogram on adjacent vectors a,b is |a×b|; the triangle area is half that value.']},
 'three-dimensional-geometry':{summary:'Work with direction ratios and cosines, locate points and lines in space, and calculate angles and distances in three dimensions.',facts:['A point in space is represented by an ordered triple (x,y,z).','Direction ratios of the line from P to Q are obtained by subtracting P coordinates from Q coordinates.','Direction cosines l,m,n satisfy l^2+m^2+n^2=1.','The distance between two points follows the three-dimensional distance formula; the midpoint averages corresponding coordinates.','A line with point vector a and direction vector b is r=a+lambda b; angles between lines follow their direction vectors.']},
 'linear-programming':{summary:'Translate a two-variable optimisation problem into linear constraints, graph the feasible region, and compare the objective at its corner points.',facts:['Decision variables are commonly constrained to be nonnegative.','The feasible region is the intersection of the half-planes satisfying all constraints.','The objective function is the linear expression to maximise or minimise.','For a feasible region with corner points, test the objective value at each relevant corner to identify an optimum.','An unbounded feasible region does not by itself imply that every objective is unbounded.']}
};
for(const c of chapters){
 const bank={title:`Class 12 Maths: ${c.title}`,exam:'NCERT',subject:'maths',topic:c.title,chapter:c.n,cls:12,redis_key:`quiz:ncertv2:maths:class12:ch${String(c.n).padStart(2,'0')}-${c.slug}`,source:`Original MindGains practice based on NCERT Mathematics Part II, Class XII, Reprint 2026-27, Chapter ${c.n} (${c.title}; official chapter PDF https://ncert.nic.in/textbook/pdf/${c.pdf}). Not previous-year questions.`,questions:c.questions};
 fs.writeFileSync(path.join(dir,`${c.slug}.json`),JSON.stringify(bank,null,2)+'\n');
 manifest.chapters=manifest.chapters.filter(x=>x.n!==c.n);manifest.chapters.push({n:c.n,slug:c.slug,title:c.title,...definitions[c.slug]});
}
manifest.chapters.sort((a,b)=>a.n-b.n);fs.writeFileSync(manifestFile,JSON.stringify(manifest,null,2)+'\n');
console.log('Wrote 90 original questions and Class 12 chapter metadata for Chapters 10-12.');
