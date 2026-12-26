import assert from 'node:assert/strict';
import { openingDrift } from '../skills/taste-skill/scripts/lib/opening-drift.mjs';

const plan = { opening: { id: 'sheet-rises', row: '#pasta' } };

// Unquoted src and quoted attributes containing '>' work.
assert.deepEqual(
  openingDrift('<section data-opening="sheet-rises"></section><script data-expr="a>b" src=assets/openings/openings.js?v=1></script>', plan),
  [],
);

// data-src and filenames merely ending in -openings.js do not satisfy runtime loading.
assert.match(
  openingDrift('<section data-opening="sheet-rises"></section><script data-src="assets/openings/openings.js"></script>', plan)[0]?.msg || '',
  /loads no openings\.js/,
);
assert.match(
  openingDrift('<section data-opening="sheet-rises"></section><script src="assets/not-openings.js"></script>', plan)[0]?.msg || '',
  /loads no openings\.js/,
);

// Quoted text inside another attribute or inside <template>/<script> does not count as mounted.
assert.match(
  openingDrift('<div data-x=" data-opening=sheet-rises"></div><script src="assets/openings/openings.js"></script>', plan)[0]?.msg || '',
  /no element with data-opening/,
);
assert.match(
  openingDrift('<template><section data-opening="sheet-rises"></section></template><script src="assets/openings/openings.js"></script>', plan)[0]?.msg || '',
  /no element with data-opening/,
);

// Held stage on landing section is still detected even with '>' in an attribute.
assert.match(
  openingDrift('<section data-opening="sheet-rises"></section><section id="pasta" data-expr="a>b" data-op-next><div data-ar-track></div></section><script src="openings.js"></script>', plan)[0]?.msg || '',
  /lands on #pasta/,
);

// No opening dealt -> no finding.
assert.deepEqual(openingDrift('<section></section>', { opening: null }), []);

console.log('ok opening-drift');
