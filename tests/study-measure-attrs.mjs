import assert from 'node:assert/strict';
import { scrollExperiences, studyStaticChecks } from '../skills/taste-skill/scripts/lib/study-measure.mjs';

const held = new Set(['pinned-chapter']);
const kits = new Set(['big-feature']);

// '>' inside quoted attributes must not hide data-big-scene, data-pattern, data-architecture, data-three-track, or section id
const html = `
  <main data-note="a > b" data-architecture="pinned-chapter">
    <section data-label="step 1 > step 2" id="chapter-1" data-ar-track>
      <div data-hint="rotate > zoom" data-three-track data-three="glazes"></div>
    </section>
    <div data-title="x > y" data-big-scene="forge"></div>
    <section data-desc="1 > 0" data-pattern="big-feature"></section>
  </main>
`;

const found = scrollExperiences(html, { held, kits });
assert.equal(found.length, 3);
assert.equal(found[0].kind, 'scene');
assert.equal(found[0].id, 'forge');
assert.equal(found[1].kind, 'kit section');
assert.equal(found[1].id, 'big-feature');
assert.deepEqual(found[2], {
  kind: 'architecture + pinned three',
  id: 'pinned-chapter + glazes',
  section: '#chapter-1',
  kinds: ['architecture', 'pinned three'],
});

const warnings = studyStaticChecks(`
  <div data-note="a > b" data-architecture="pinned-chapter">
    <section data-label="1 > 2" id="s1" data-ar-track></section>
  </div>
  <div data-label="x > y" data-big-scene="forge"></div>
`);
assert.equal(warnings.length, 1);
assert.equal(warnings[0].check, 'scroll-many');

console.log('study-measure-attrs: ok');
