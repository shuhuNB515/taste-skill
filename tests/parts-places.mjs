// Regression tests for lib/parts.mjs placeCount, placesShown and placesFit.
import assert from 'node:assert/strict';
import { placeCount, placesFit, placesShown } from '../skills/taste-skill/scripts/lib/parts.mjs';

// Capitalized proper town names count as multiple locations.
assert.equal(placeCount('studios in Leipzig and Halle'), 2);
assert.equal(placeCount('Studios in Berlin, Hamburg and Munich'), 3);
assert.equal(placeCount('studios in colour and monochrome; branches in Leipzig and Halle'), 2);

// Ordinary lowercase phrases after "in ... and ..." must not be misclassified as towns.
assert.equal(placeCount('studios in colour and monochrome'), 1);
assert.equal(placeCount('restaurants in summer and winter'), 1);
assert.equal(placeCount('offices in print and digital'), 1);

// Multi-digit counts 20+ are recognized while 0 and 1 stay at 1.
assert.equal(placeCount('20 shops across Germany'), 20);
assert.equal(placeCount('125 clinics nationwide'), 125);
assert.equal(placeCount('1 shop in Zurich'), 1);
assert.equal(placeCount('0 shops listed'), 1);

// placesShown handles zero and null without returning undefined or throwing.
assert.equal(placesShown({ places: '0 houses' }), 0);
assert.equal(placesFit({ places: '0 houses' }, 1), true);
assert.equal(placesShown(null), 1);
assert.equal(placesShown({ places: 'three houses' }), 3);
assert.equal(placesShown({ locations: 4 }), 4);

console.log('parts-places: ok');
