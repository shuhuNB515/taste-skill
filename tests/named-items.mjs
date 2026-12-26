import assert from 'node:assert/strict';
import { itemsIn, namedItems } from '../skills/taste-skill/scripts/lib/named-items.mjs';

// Place-name abbreviations containing periods (e.g., St. Louis, Mt. Hood) must not end the list early.
const venues = namedItems('Our venues: a cafe in St. Louis, a bakery in Austin, and a diner in Denver.');
assert.deepEqual(venues.map((it) => it.keys), [
  ['cafe', 'st louis'],
  ['bakery', 'austin'],
  ['diner', 'denver'],
]);
assert.deepEqual(itemsIn('A photo of our St. Louis cafe.', venues), [0]);
assert.deepEqual(itemsIn('Morning light in Austin.', venues), [1]);

// Other common place abbreviations work too.
const cabins = namedItems('Two cabins: a pine cabin near Mt. Hood, and a lake cabin in Ft. Bragg.');
assert.deepEqual(cabins.map((it) => it.keys), [
  ['pine cabin', 'mt hood'],
  ['lake cabin', 'ft bragg'],
]);

// Existing behavior from clean10-b stays intact.
assert.deepEqual(
  namedItems('Eight rooms: the Barn Room, the Hay Loft and the Old Stable.').map((it) => it.keys),
  [['barn room'], ['hay loft', 'loft'], ['stable']],
);
assert.deepEqual(namedItems('A short menu (this week: tagliatelle with ragu 16 euros, ravioli 15, tiramisu 8).'), []);
assert.deepEqual(namedItems('Our programme: the Lea Brun Trio, a night of Steve Reich, a Schubert quintet.'), []);

console.log('ok named-items');
