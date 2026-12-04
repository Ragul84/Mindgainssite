#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
(async () => {
  const {canaryGroup} = await import('../../worker/canaries.js');
  for (const set of [
    'ncertv2/maths/class12/integrals',
    'ncertv2/maths/class12/application-of-integrals',
    'ncertv2/maths/class12/differential-equations',
    'ncertv2/science/class10/electricity',
  ]) assert.equal(canaryGroup(set), null, `${set} must not receive off-topic canaries`);
  assert.equal(canaryGroup('ncertv2/maths/class12/all-practice'), 'maths');
  assert.equal(canaryGroup('rrb/maths/percentage'), 'maths');
  console.log('NCERT chapter rounds exclude cross-topic canaries; broad Maths canary groups remain enabled.');
})().catch(error => { console.error(error); process.exit(1); });
