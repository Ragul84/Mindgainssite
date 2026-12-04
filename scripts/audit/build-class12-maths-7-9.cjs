#!/usr/bin/env node
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const root = path.resolve(__dirname, '../..');
const dir = path.join(root, 'assets/quiz-data/ncertv2/maths/class12');
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
function make(question, answer, wrong, explanation, difficulty = 'medium') {
  const options = [String(answer), ...wrong.map(String)];
  if (new Set(options).size !== 4) throw new Error(`Need four distinct options: ${question}`);
  const shift = parseInt(hash(question).slice(0, 2), 16) % 4;
  const shuffled = options.slice(shift).concat(options.slice(0, shift));
  return { id: `ncq_${hash(question).slice(0, 12)}`, question, options: shuffled,
    answer_index: shuffled.indexOf(String(answer)), explanation, difficulty, qa: 'new_maths_ncert_pdf' };
}
const I = (q,a,w,e,d) => make(q,a,w,e,d);

// Chapter 7: inverse differentiation, standard integrals, substitution, partial fractions,
// integration by parts, definite integrals and fundamental properties.
const integrals = [
  I('Find the indefinite integral of x^2.', 'x^3/3 + C', ['x^2/2 + C','2x + C','x^3 + C'], 'Apply the power rule: increase the exponent by one and divide by the new exponent.', 'easy'),
  I('Find the indefinite integral of 3x^2 + 2x - 4.', 'x^3 + x^2 - 4x + C', ['3x^3 + x^2 - 4x + C','x^3 + 2x^2 - 4 + C','x^3 + x^2 + 4x + C'], 'Integrate each term: 3x^2 gives x^3, 2x gives x^2, and -4 gives -4x.', 'easy'),
  I('Find the indefinite integral of 1/x for x not equal to zero.', 'ln|x| + C', ['1/x^2 + C','x ln|x| + C','-ln|x| + C'], 'The standard antiderivative of 1/x on either side of zero is ln|x| + C.', 'easy'),
  I('Find the indefinite integral of e^(2x).', 'e^(2x)/2 + C', ['2e^(2x) + C','e^x/2 + C','e^(2x) + C'], 'Since the derivative of e^(2x) is 2e^(2x), divide by 2.', 'easy'),
  I('Find the indefinite integral of sin x.', '-cos x + C', ['cos x + C','-sin x + C','sin x + C'], 'The derivative of -cos x is sin x.', 'easy'),
  I('Find the indefinite integral of cos x.', 'sin x + C', ['-sin x + C','cos x + C','-cos x + C'], 'The derivative of sin x is cos x.', 'easy'),
  I('Find the indefinite integral of sec^2 x.', 'tan x + C', ['sec x + C','cot x + C','-tan x + C'], 'The derivative of tan x is sec^2 x.', 'easy'),
  I('Find the indefinite integral of 1/(1 + x^2).', 'tan^-1 x + C', ['sin^-1 x + C','ln(1 + x^2) + C','-tan^-1 x + C'], 'The derivative of tan^-1 x is 1/(1 + x^2).', 'easy'),
  I('Find the indefinite integral of 1/sqrt(1 - x^2), for |x| < 1.', 'sin^-1 x + C', ['cos^-1 x + C','tan^-1 x + C','sqrt(1 - x^2) + C'], 'This is the standard derivative form for sin^-1 x.', 'easy'),
  I('Find the indefinite integral of 1/sqrt(x), for x > 0.', '2sqrt(x) + C', ['sqrt(x) + C','2x^(3/2)/3 + C','ln(x) + C'], 'Rewrite the integrand as x^(-1/2); its antiderivative is x^(1/2)/(1/2).', 'easy'),
  I('Find the indefinite integral of 2x(x^2 + 1)^3.', '(x^2 + 1)^4/4 + C', '(x^2 + 1)^4 + C|(x^2 + 1)^3/4 + C|2(x^2 + 1)^4 + C'.split('|'), 'Let u = x^2 + 1, so du = 2x dx; integrating u^3 gives u^4/4 + C.'),
  I('Find the indefinite integral of 3(3x + 2)^4.', '(3x + 2)^5/5 + C', ['(3x + 2)^5 + C','(3x + 2)^4/4 + C','3(3x + 2)^5/5 + C'], 'Let u = 3x + 2, so du = 3 dx; integrating u^4 gives u^5/5 + C.'),
  I('Find the indefinite integral of 2x e^(x^2).', 'e^(x^2) + C', ['2e^(x^2) + C','x e^(x^2) + C','e^(2x) + C'], 'With u = x^2, du = 2x dx, so the integral is e^u + C.'),
  I('Find the indefinite integral of 2x/(x^2 + 4).', 'ln(x^2 + 4) + C', ['2ln(x^2 + 4) + C','1/(x^2 + 4) + C','tan^-1(x/2) + C'], 'The numerator is the derivative of the denominator, so the integral is ln(x^2 + 4) + C.'),
  I('Find the indefinite integral of cos x/(1 + sin x), on an interval where it is defined.', 'ln|1 + sin x| + C', ['sin x/(1 + cos x) + C','1/(1 + sin x) + C','-ln|1 + sin x| + C'], 'Set u = 1 + sin x; then du = cos x dx and the integral is ln|u| + C.'),
  I('Find the indefinite integral of sin x cos x.', 'sin^2 x/2 + C', ['cos^2 x/2 + C','sin(2x) + C','-sin^2 x/2 + C'], 'Use u = sin x and du = cos x dx; the integral becomes u^2/2 + C.'),
  I('Find the indefinite integral of sin^2 x.', 'x/2 - sin(2x)/4 + C', ['x/2 + sin(2x)/4 + C','sin^3 x/3 + C','x - sin(2x)/2 + C'], 'Use sin^2 x = (1 - cos 2x)/2, then integrate each term.'),
  I('Find the indefinite integral of cos^2 x.', 'x/2 + sin(2x)/4 + C', ['x/2 - sin(2x)/4 + C','cos^3 x/3 + C','x + sin(2x)/2 + C'], 'Use cos^2 x = (1 + cos 2x)/2, then integrate each term.'),
  I('Find the indefinite integral of 1/(x^2 - 1), for x not equal to plus or minus 1.', 'ln|(x - 1)/(x + 1)|/2 + C', ['ln|x^2 - 1| + C','ln|(x + 1)/(x - 1)|/2 + C','1/(x - 1) + C'], 'Use partial fractions: 1/(x^2 - 1) = 1/2[1/(x - 1) - 1/(x + 1)].'),
  I('Find the indefinite integral of 1/((x + 1)(x + 2)).', 'ln|x + 1| - ln|x + 2| + C', ['ln|x + 1| + ln|x + 2| + C','1/(x + 1) - 1/(x + 2) + C','ln|x + 2| - ln|x + 1| + C'], 'Partial fractions give 1/(x + 1) - 1/(x + 2); integrate the two terms.'),
  I('Find the indefinite integral of 1/(x^2 + 4).', 'tan^-1(x/2)/2 + C', ['tan^-1(x/2) + C','2tan^-1(x/2) + C','ln(x^2 + 4) + C'], 'Use the standard form integral dx/(x^2 + a^2) = (1/a)tan^-1(x/a) + C, with a = 2.'),
  I('Find the indefinite integral of x e^x.', 'e^x(x - 1) + C', ['xe^x + C','e^x(x + 1) + C','e^x - x + C'], 'Integration by parts with u = x and dv = e^x dx gives xe^x - integral(e^x dx).'),
  I('Find the indefinite integral of x sin x.', '-x cos x + sin x + C', ['x cos x - sin x + C','-x sin x - cos x + C','x sin x + cos x + C'], 'Integration by parts with u = x and dv = sin x dx gives -x cos x + integral(cos x dx).'),
  I('Find the indefinite integral of ln x, for x > 0.', 'x ln x - x + C', ['ln x + C','x/ln x + C','x ln x + x + C'], 'By parts, take u = ln x and dv = dx; the result is x ln x - integral(1 dx).'),
  I('Find the indefinite integral of x ln x, for x > 0.', 'x^2 ln x/2 - x^2/4 + C', ['x^2 ln x - x^2/2 + C','x ln x - x + C','x^2 ln x/2 + x^2/4 + C'], 'By parts with u = ln x and dv = x dx, the result is (x^2/2)ln x - x^2/4 + C.'),
  I('Evaluate the definite integral of x from 0 to 2.', '2', ['1','4','8'], 'An antiderivative is x^2/2; its values at 2 and 0 differ by 2.', 'easy'),
  I('Evaluate the definite integral of 2x from 1 to 3.', '8', ['6','4','10'], 'An antiderivative is x^2; 3^2 - 1^2 = 8.', 'easy'),
  I('Evaluate the definite integral of sin x from 0 to pi.', '2', ['0','1','pi units'], 'An antiderivative is -cos x; -cos(pi) - [-cos(0)] = 2.', 'easy'),
  I('What is the definite integral of x^3 from -1 to 1?', '0', ['1/2','2','-1/2'], 'x^3 is an odd function and the limits are symmetric about zero, so the integral is zero.', 'easy'),
  I('What is the definite integral of x^2 from -2 to 2?', '16/3', ['8/3','4','16/9'], 'x^2 is even, so the integral is 2 times integral from 0 to 2: 2(8/3) = 16/3.')
];

// Chapter 8: areas using vertical/horizontal strips and standard curves.
const areas = [
  I('Find the area under y = x from x = 0 to x = 2.', '2 square units', ['1 square unit','4 square units','8 square units'], 'Area = integral from 0 to 2 of x dx = [x^2/2] from 0 to 2 = 2.', 'easy'),
  I('Find the area under y = x^2 from x = 0 to x = 2.', '8/3 square units', ['4/3 square units','2 square units','8 square units'], 'Area = integral from 0 to 2 of x^2 dx = [x^3/3] from 0 to 2 = 8/3.'),
  I('Find the area under y = 2x + 1 from x = 0 to x = 3.', '12 square units', ['9 square units','10 square units','15 square units'], 'Integrate 2x + 1: [x^2 + x] from 0 to 3 = 9 + 3 = 12.'),
  I('Find the area under the constant curve y = 3 from x = 1 to x = 5.', '12 square units', ['15 square units','9 square units','4 square units'], 'The region is a rectangle of width 4 and height 3, so its area is 12.', 'easy'),
  I('Find the area under y = 4 - x from x = 0 to x = 4.', '8 square units', ['4 square units','12 square units','16 square units'], 'The graph and x-axis form a triangle with base 4 and height 4; area = 8.', 'easy'),
  I('Find the area under y = sin x from x = 0 to x = pi.', '2 square units', ['1 square unit','pi square units','0 square units'], 'The integral is [-cos x] from 0 to pi = 2.'),
  I('Find the area under y = cos x from x = 0 to x = pi/2.', '1 square unit', ['pi/2 square units','0 square units','2 square units'], 'The integral is [sin x] from 0 to pi/2 = 1.'),
  I('Find the area under y = 1/x from x = 1 to x = 2.', 'ln 2 square units', ['2 square units','ln 3 square units','1/2 square unit'], 'The area is [ln x] from 1 to 2 = ln 2.'),
  I('Find the area under y = sqrt(x) from x = 0 to x = 4.', '16/3 square units', ['8/3 square units','4 square units','16 square units'], 'Integrate x^(1/2): (2/3)x^(3/2); at x = 4 this is 16/3.'),
  I('Find the area under y = 2sqrt(x) from x = 0 to x = 4.', '32/3 square units', ['16/3 square units','8 square units','32 square units'], 'Twice the preceding integral gives 2(16/3) = 32/3.'),
  I('Find the area under y = 4 - x^2 from x = 0 to x = 2.', '16/3 square units', ['8/3 square units','32/3 square units','4 square units'], 'Integrate 4 - x^2: [4x - x^3/3] from 0 to 2 = 8 - 8/3 = 16/3.'),
  I('Find the area under y = 1 - x^2 from x = -1 to x = 1.', '4/3 square units', ['2/3 square units','1 square unit','4 square units'], 'Integrate 1 - x^2: [x - x^3/3] from -1 to 1 = 4/3.'),
  I('Find the area under y = 4x - x^2 from x = 0 to x = 4.', '32/3 square units', ['16/3 square units','8 square units','32 square units'], 'Integrate 4x - x^2: [2x^2 - x^3/3] from 0 to 4 = 32 - 64/3 = 32/3.'),
  I('Find the area between y = x and y = x^2 from x = 0 to x = 1.', '1/6 square unit', ['1/3 square unit','1/2 square unit','2/3 square unit'], 'On this interval x is above x^2; integrate x - x^2 from 0 to 1 to get 1/2 - 1/3 = 1/6.'),
  I('Find the area between y = 2x and y = x^2 from x = 0 to x = 2.', '4/3 square units', ['2/3 square unit','8/3 square units','4 square units'], 'On this interval 2x is above x^2; integrate 2x - x^2 from 0 to 2 to get 4 - 8/3 = 4/3.'),
  I('Find the area between y = 4 and y = x^2 from x = 0 to x = 2.', '16/3 square units', ['32/3 square units','8/3 square units','8 square units'], 'Integrate 4 - x^2 from 0 to 2 to obtain 8 - 8/3 = 16/3.'),
  I('Find the area between y = 4 and y = x^2 from x = -2 to x = 2.', '32/3 square units', ['16/3 square units','8 square units','16 square units'], 'The integrand 4 - x^2 is even; double its integral from 0 to 2, giving 32/3.'),
  I('Find the area between y = 2x and y = x from x = 0 to x = 3.', '9/2 square units', ['9 square units','3 square units','6 square units'], 'The vertical gap is x; integrate x from 0 to 3 to get 9/2.'),
  I('Find the area between y = x + 1 and the x-axis from x = -1 to x = 1.', '2 square units', ['1 square unit','3 square units','4 square units'], 'The line meets the x-axis at -1 and reaches height 2 at x = 1; the triangular area is 2.'),
  I('Find the area under the upper semicircle y = sqrt(4 - x^2) from x = -2 to x = 2.', '2pi square units', ['pi square units','4pi square units','pi/2 square unit'], 'This region is a semicircle of radius 2, so its area is half of pi(2^2) = 2pi.'),
  I('Find the area under y = sqrt(4 - x^2) from x = 0 to x = 2.', 'pi square units', ['2pi square units','pi/2 square unit','4pi square units'], 'This is a quarter circle of radius 2, with area pi(2^2)/4 = pi.'),
  I('Find the area under the upper semicircle y = sqrt(9 - x^2) from x = -3 to x = 3.', '9pi/2 square units', ['9pi square units','3pi square units','9pi/4 square units'], 'The region is half a circle of radius 3; area = pi(3^2)/2 = 9pi/2.'),
  I('Find the area under y = sqrt(1 - x^2) from x = -1 to x = 1.', 'pi/2 square unit', ['pi square units','1/2 square unit','2pi square units'], 'The curve is the upper half of a unit circle, so its area is pi/2.'),
  I('Find the area enclosed by x^2/9 + y^2/4 = 1 in the first quadrant.', '3pi/2 square units', ['6pi square units','3pi square units','3pi/4 square unit'], 'The first-quadrant region is one quarter of an ellipse with semiaxes 3 and 2; area = pi(3)(2)/4 = 3pi/2.'),
  I('Using horizontal strips, find the area for x = 2y from y = 0 to y = 3.', '9 square units', ['6 square units','12 square units','18 square units'], 'A horizontal strip has width x = 2y; integrate 2y from 0 to 3 to get 9.'),
  I('Using horizontal strips, find the area for x = y^2 from y = 0 to y = 2.', '8/3 square units', ['4/3 square units','2 square units','4 square units'], 'Integrate the horizontal width y^2 from 0 to 2: [y^3/3] = 8/3.'),
  I('Find the area enclosed by y = 2x, x = 0 and x = 2, above the x-axis.', '4 square units', ['2 square units','6 square units','8 square units'], 'Integrate 2x from 0 to 2, or use a triangle with base 2 and height 4: area = 4.'),
  I('Find the area between y = 4 and y = 2x from x = 0 to x = 2.', '4 square units', ['2 square units','6 square units','8 square units'], 'The vertical gap is 4 - 2x; its integral from 0 to 2 is 8 - 4 = 4.'),
  I('Find the area under y = 3x + 2 from x = 1 to x = 3.', '16 square units', ['12 square units','18 square units','20 square units'], 'Integrate 3x + 2: [3x^2/2 + 2x] from 1 to 3 = 19.5 - 3.5 = 16.'),
  I('For a nonnegative curve y = f(x) on [a,b], which definite integral gives the area between the curve and the x-axis?', 'The integral of f(x) dx from a to b.', ['The integral of x dx from a to b.','The integral of f\'(x) dx from a to b.','The integral of f(x) dy from a to b.'], 'Vertical strips have height f(x) and width dx, so adding their areas gives the integral of f(x) dx.', 'easy')
];

// Chapter 9: order/degree, solution families, formation, separable, homogeneous and linear equations.
const de = [
  I('What is the order of y\'\' + (y\')^2 + 2y = 0?', '2', ['1','3','4'], 'The highest derivative present is the second derivative y\'\'.', 'easy'),
  I('What is the degree of (y\'\')^3 + (y\')^2 + y = 0?', '3', ['1','2','5'], 'The equation is polynomial in derivatives; the highest-order derivative y\'\' has power 3.', 'easy'),
  I('What is the order of y\'\'\' + y = 0?', '3', ['1','2','4'], 'The highest derivative present is the third derivative.', 'easy'),
  I('What is the degree of (y\')^2 + y = 0?', '2', ['1','0','3'], 'The highest-order derivative is y\' and its power is 2.', 'easy'),
  I('For sin(dy/dx) + y = 0, can the degree be defined in the usual polynomial form?', 'No; the equation is not polynomial in the derivative.', ['Yes; the degree is 1.','Yes; the degree is 2.','Yes; the degree is 1/2.'], 'Degree is defined for an equation polynomial in its derivatives; the sine of the derivative is not polynomial in it.', 'easy'),
  I('A differential equation is an equation involving which quantities?', 'A dependent variable and one or more of its derivatives.', ['Only constants and independent variables.','Only algebraic powers of the independent variable.','A function value but never its derivatives.'], 'A differential equation relates a dependent variable to one or more derivatives with respect to an independent variable.', 'easy'),
  I('What does a general solution of a differential equation usually contain?', 'Arbitrary constants.', ['Only fixed numerical values.','No functions or constants.','Only the independent variable.'], 'A general solution represents a family of solutions and contains arbitrary constants.', 'easy'),
  I('What makes a solution particular rather than general?', 'Conditions fix the arbitrary constants.', ['It has a higher derivative order.','It contains no dependent variable.','It must be a polynomial.'], 'Initial or boundary conditions determine the constants in the general solution.', 'easy'),
  I('Solve dy/dx = 3x^2.', 'y = x^3 + C', ['y = 3x^3 + C','y = x^2 + C','y = x^3/3 + C'], 'Integrate both sides with respect to x: integral of 3x^2 is x^3 + C.'),
  I('Solve dy/dx = 2x.', 'y = x^2 + C', ['y = 2x^2 + C','y = x + C','y = x^2/2 + C'], 'Integrating 2x with respect to x gives x^2 + C.'),
  I('Solve dy/dx = 2y.', 'y = Ce^(2x)', ['y = Ce^(-2x)','y = 2x + C','y = C + 2e^x'], 'Separate variables: dy/y = 2 dx; integrating gives ln|y| = 2x + constant, so y = Ce^(2x).'),
  I('Solve dy/dx = -3y.', 'y = Ce^(-3x)', ['y = Ce^(3x)','y = -3x + C','y = C - 3e^x'], 'Separate variables: dy/y = -3 dx; exponentiating gives y = Ce^(-3x).'),
  I('Solve dy/dx = y/x, for x not equal to zero.', 'y = Cx', ['y = C/x','y = x + C','y = Ce^x'], 'Separate variables: dy/y = dx/x; hence ln|y| = ln|x| + constant and y = Cx.'),
  I('Solve dy/dx = x/y.', 'y^2 = x^2 + C', ['y = x + C','y^2 = 2x + C','y = x^2 + C'], 'Separate variables: y dy = x dx; integrating gives y^2/2 = x^2/2 + constant.'),
  I('For dy/dx = x(1 + y^2), what relation follows after separating variables?', 'dy/(1 + y^2) = x dx', ['(1 + y^2)dy = dx/x','dy/y = x dx','dy = x(1 + y^2)'], 'Divide both sides by 1 + y^2 and multiply by dx to separate y and x.'),
  I('Solve dy/dx = x(1 + y^2).', 'tan^-1(y) = x^2/2 + C', ['tan^-1(y) = x + C','y = x^2/2 + C','ln(1 + y^2) = x^2 + C'], 'Separate variables and integrate: integral dy/(1+y^2) = integral x dx.'),
  I('Solve y\' + 2y = 0.', 'y = Ce^(-2x)', ['y = Ce^(2x)','y = 2x + C','y = C - 2x'], 'Separate variables to get dy/y = -2 dx, giving y = Ce^(-2x).'),
  I('Solve y\' + 2y = 4.', 'y = 2 + Ce^(-2x)', ['y = 4 + Ce^(-2x)','y = 2 + Ce^(2x)','y = 2x + C'], 'The constant particular solution is y = 2; the homogeneous solution is Ce^(-2x).'),
  I('Solve y\' - y = 0.', 'y = Ce^x', ['y = Ce^(-x)','y = x + C','y = C - x'], 'Rearrange to y\' = y; its solutions are y = Ce^x.'),
  I('Solve y\' + y = e^x.', 'y = e^x/2 + Ce^(-x)', ['y = e^x + Ce^(-x)','y = e^x/2 + Ce^x','y = xe^x + C'], 'The integrating factor is e^x. Then (e^x y)\' = e^(2x); integrating and dividing by e^x gives the stated family.'),
  I('Solve y\' + 3y = x.', 'y = x/3 - 1/9 + Ce^(-3x)', ['y = x/3 + 1/9 + Ce^(3x)','y = x - 3 + Ce^(-3x)','y = x/3 - 1/9 + C'], 'With integrating factor e^(3x), integrate x e^(3x), then divide by e^(3x) to obtain x/3 - 1/9 + Ce^(-3x).'),
  I('Solve x(dy/dx) + y = 0, for x not equal to zero.', 'y = C/x', ['y = Cx','y = Cx^2','y = Ce^x'], 'Divide by x: y\' + y/x = 0. The integrating factor is x, so (xy)\' = 0 and y = C/x.'),
  I('The family y = Cx^2 satisfies which differential equation?', 'x(dy/dx) - 2y = 0', ['x(dy/dx) + 2y = 0','dy/dx - 2y = 0','d^2y/dx^2 + y = 0'], 'Differentiate y = Cx^2 to get y\' = 2Cx; substituting gives xy\' - 2y = 0.'),
  I('The family y = A cos x + B sin x satisfies which differential equation?', 'd^2y/dx^2 + y = 0', ['dy/dx + y = 0','d^2y/dx^2 - y = 0','dy/dx - y = 0'], 'The second derivative of both sin x and cos x is the negative of the original function.'),
  I('Solve dy/dx = 2x with y(0) = 3.', 'y = x^2 + 3', ['y = x^2 - 3','y = 2x + 3','y = x^2 + 1'], 'The general solution is y = x^2 + C; substituting x = 0 and y = 3 gives C = 3.'),
  I('Solve dy/dx = 2y with y(1) = 2.', 'y = 2e^(2x - 2)', ['y = 2e^(2x)','y = 2e^(-2x + 2)','y = 2x'], 'The general solution is y = Ce^(2x). The condition at x = 1 gives C = 2e^(-2).'),
  I('What is the standard first-order linear differential-equation form?', 'dy/dx + P(x)y = Q(x)', ['dy/dx + P(x)Q(x) = y','y + P(x) = Q(x)','d^2y/dx^2 + P(x)y = Q(x)'], 'A first-order linear equation is written with y and its first derivative to the first power: y\' + P(x)y = Q(x).', 'easy'),
  I('What is an integrating factor for dy/dx + P(x)y = Q(x)?', 'e^(integral of P(x) dx)', ['e^(integral of Q(x) dx)','P(x)Q(x)','integral of P(x)Q(x) dx'], 'The integrating factor is exp(integral P(x) dx); multiplying by it turns the left side into a product derivative.', 'easy'),
  I('For a differential equation of order n, what is the maximum number of independent arbitrary constants in its general solution?', 'n arbitrary constants', ['n plus one constants','two n constants','one constant'], 'The general solution of an nth-order differential equation typically contains n independent arbitrary constants.', 'easy'),
  I('Solve dy/dx = y/x with y(1) = 2.', 'y = 2x', ['y = x/2','y = 2/x','y = 2e^x'], 'The general solution is y = Cx; substituting (x,y)=(1,2) gives C=2.')
];

for (const [name, list] of [['Integrals', integrals], ['Application of Integrals', areas], ['Differential Equations', de]]) {
  if (list.length !== 30) throw new Error(`${name}: expected 30 questions, got ${list.length}`);
}
const chapters = [
  {n:7, slug:'integrals', title:'Integrals', questions:integrals, pdf:'lemh201.pdf'},
  {n:8, slug:'application-of-integrals', title:'Application of Integrals', questions:areas, pdf:'lemh202.pdf'},
  {n:9, slug:'differential-equations', title:'Differential Equations', questions:de, pdf:'lemh203.pdf'}
];
for (const c of chapters) {
  const bank = {title:`Class 12 Maths: ${c.title}`, exam:'NCERT', subject:'maths', topic:c.title, chapter:c.n, cls:12,
    redis_key:`quiz:ncertv2:maths:class12:ch${String(c.n).padStart(2,'0')}-${c.slug}`,
    source:`Original MindGains practice based on NCERT Mathematics Part II, Class XII, Reprint 2026-27, Chapter ${c.n} (${c.title}; official chapter PDF https://ncert.nic.in/textbook/pdf/${c.pdf}). Not previous-year questions.`, questions:c.questions};
  fs.writeFileSync(path.join(dir, `${c.slug}.json`), JSON.stringify(bank, null, 2) + '\n');
}
console.log('Wrote 90 original questions across NCERT Class 12 Maths Chapters 7-9.');
