#!/usr/bin/env node
'use strict';

// Add a class -> subject entry flow to the existing NCERT and Samacheer hubs.
// This uses only existing canonical subject/class routes; it never creates URLs.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const START = '<!-- MG_CLASS_FIRST_NAV_START -->';
const END = '<!-- MG_CLASS_FIRST_NAV_END -->';
const LABELS = {
  biology: 'Biology', chemistry: 'Chemistry', computer: 'Computer Science', economics: 'Economics',
  english: 'English', geography: 'Geography', history: 'History', maths: 'Mathematics',
  physics: 'Physics', polity: 'Civics & Polity', science: 'Science', 'social-science': 'Social Science', tamil: 'Tamil',
};
const ORDER = Object.keys(LABELS);
const COLORS = ['#0b7a72','#b45309','#4f46e5','#be185d','#0369a1','#15803d','#7c3aed','#c2410c'];
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function render(base) {
  const root = path.join(ROOT, base);
  const subjects = fs.readdirSync(root, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  const classes = [];
  for (let cls = 6; cls <= 12; cls++) {
    const available = subjects.filter((subject) => fs.existsSync(path.join(root, subject, `class${cls}`, 'index.html')));
    if (available.length) classes.push({ cls, available: available.sort((a,b) => ORDER.indexOf(a)-ORDER.indexOf(b)) });
  }
  const slug = base;
  const links = classes.map(({ cls }) => `<a class="mg-class-chip" href="#${slug}-class-${cls}">Class ${cls}</a>`).join('');
  const panels = classes.map(({ cls, available }) => `<section class="mg-class-panel" id="${slug}-class-${cls}" aria-labelledby="${slug}-class-${cls}-title"><header><h3 id="${slug}-class-${cls}-title">Class ${cls}</h3></header><div class="mg-class-subjects">${available.map((subject, i) => `<a class="mg-class-subject" href="/${base}/${subject}/class${cls}/" style="--mg-class-tint:${COLORS[i % COLORS.length]}"><span>${esc(LABELS[subject] || subject)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`).join('')}</div></section>`).join('');
  return `${START}<section class="wrap sec mg-class-first" aria-labelledby="${slug}-class-chooser"><style>.mg-class-first{scroll-margin-top:24px}.mg-class-first .mg-class-intro{max-width:760px;margin-bottom:12px}.mg-class-first h2{margin:0 0 7px}.mg-class-choices{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 20px}.mg-class-chip{display:inline-flex;align-items:center;justify-content:center;min-width:64px;padding:9px 13px;border:1px solid rgba(15,23,42,.1);border-radius:999px;background:#fff;color:#0d1b2a;font:650 13px/1 Inter,sans-serif;text-decoration:none;transition:border-color .15s ease,color .15s ease}.mg-class-chip:hover{border-color:#0b7a72;color:#0b7a72}.mg-class-panels{display:grid;gap:10px}.mg-class-panel{scroll-margin-top:24px;padding:14px 16px;border:1px solid rgba(15,23,42,.08);border-radius:14px;background:#fff}.mg-class-panel>header{margin-bottom:9px}.mg-class-panel h3{margin:0;font:700 17px/1.3 Inter,sans-serif}.mg-class-subjects{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}.mg-class-subject{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:42px;padding:9px 11px;border:1px solid rgba(15,23,42,.09);border-radius:10px;background:#f8fafc;color:#13202d;font:600 13px/1.3 Inter,sans-serif;text-decoration:none}.mg-class-subject:hover{border-color:var(--mg-class-tint);background:color-mix(in srgb,var(--mg-class-tint) 5%,white);color:var(--mg-class-tint)}.mg-class-subject svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;flex:none}@media(max-width:600px){.mg-class-panel{padding:12px}.mg-class-subjects{grid-template-columns:repeat(2,minmax(0,1fr))}.mg-class-subject{font-size:12px;padding:9px}}@media(prefers-reduced-motion:reduce){.mg-class-chip{transition:none}}</style><div id="${slug}-class-chooser" class="mg-class-intro"><h2>Choose your class</h2></div><nav class="mg-class-choices" aria-label="Choose a ${base === 'ncert' ? 'NCERT' : 'Samacheer'} class">${links}</nav><div class="mg-class-panels">${panels}</div></section>${END}`;
}

for (const base of ['ncert', 'samacheer']) {
  const file = path.join(ROOT, base, 'index.html');
  let html = fs.readFileSync(file, 'utf8');
  const block = render(base);
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a >= 0 && b > a) html = html.slice(0, a) + block + html.slice(b + END.length);
  else {
    const anchor = '<section class="wrap sec" id="subjects">';
    const at = html.indexOf(anchor);
    if (at < 0) throw new Error(`Subject-section anchor missing in ${file}`);
    html = html.slice(0, at) + block + '\n' + html.slice(at);
  }
  html = html.replace('<h2>Pick a subject</h2>', '<h2>Browse all subjects</h2>');
  html = html.replace('href="#subjects">Start practising', `href="#${base}-class-chooser">Choose your class`);
  fs.writeFileSync(file, html);
  console.log(`${base}: ${render(base).match(/class="mg-class-chip"/g)?.length || 0} class choices; class-first subject links generated`);
}
