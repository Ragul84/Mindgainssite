import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('../worker/canaries.js', import.meta.url), 'utf8');
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { canaryGroup } = await import(moduleUrl);

assert.equal(canaryGroup('ncert/social-science/class9/oceans-and-life'), null);
assert.equal(canaryGroup('ncert/social-science/class9/building-blocks-in-economics'), null);
assert.equal(canaryGroup('ncert/science/class9/forces'), 'science');
assert.equal(canaryGroup('upsc/geography/india'), 'geography');
console.log('Canary groups do not contaminate Social Science sets.');
