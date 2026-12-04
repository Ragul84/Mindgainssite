#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '../..');
let failures = 0;
const check = (ok, message) => { if (!ok) { failures++; console.error(`FAIL ${message}`); } };

for (const base of ['ncert', 'samacheer']) {
  const html = fs.readFileSync(path.join(ROOT, base, 'index.html'), 'utf8');
  check(html.includes('Choose your class'), `${base} has class-first chooser`);
  check(!html.includes('Chapter practice available'), `${base} has no availability badge`);
  for (let cls = 6; cls <= 12; cls++) {
    check(html.includes(`id="${base}-class-${cls}"`), `${base} has Class ${cls} section`);
    check(html.includes(`href="#${base}-class-${cls}"`), `${base} has Class ${cls} jump link`);
  }
  const routeRe = new RegExp(`href="/${base}/([^/]+)/class(\\d+)/"`, 'g');
  for (const match of html.matchAll(routeRe)) {
    check(fs.existsSync(path.join(ROOT, base, match[1], `class${match[2]}`, 'index.html')), `${base} route exists: ${match[0]}`);
  }
}

let hubs = 0;
function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(file);
    else if (ent.name === 'index.html' && /^class\d+$/.test(path.basename(path.dirname(file)))) {
      const rel = path.relative(ROOT, file).replaceAll(path.sep, '/');
      if (!rel.startsWith('ncert/')) continue;
      const html = fs.readFileSync(file, 'utf8');
      if (!html.includes('class="start-wrapper mg-ncert-actions"')) continue;
      hubs++;
      check(html.includes('data-start-label>Practice all Class '), `${rel} has persistent all-practice label`);
      check(html.includes('class="mg-start-icon"'), `${rel} has stable inline icon`);
      check(!html.includes('material-symbols-outlined'), `${rel} does not depend on delayed icon font`);
      const section = html.match(/<section class="mg-ch"[\s\S]*?<\/section>/)?.[0] || '';
      check(!!section, `${rel} has chapter list`);
      check(!/\b\d[\d,]*\s+(?:practice\s+)?questions?\b/i.test(section), `${rel} chapter list has no question totals`);
    }
  }
}
walk(path.join(ROOT, 'ncert'));
check(hubs > 0, 'at least one NCERT class hub with chapter practice exists');

const player = fs.readFileSync(path.join(ROOT, 'assets/quiz-search.js'), 'utf8');
check(player.includes("const setStartLabel = (text) =>") && player.includes("if (startLabel) startLabel.textContent = text;"), 'quiz start state updates label without replacing button contents');
console.log(`School navigation checks: ${failures ? `${failures} failed` : `passed (${hubs} NCERT chapter hubs)`}`);
process.exitCode = failures ? 1 : 0;
