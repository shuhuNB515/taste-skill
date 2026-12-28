// Regression tests for lib/pattern-check.mjs handling '>' inside quoted attribute values.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { builtHeroOption, patternChecks } from '../skills/taste-skill/scripts/lib/pattern-check.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'taste-pattern-attrs-'));
try {
  fs.writeFileSync(path.join(tmp, 'plan.json'), JSON.stringify({
    patterns: {
      sections: [
        { id: 'pricing-tiers', row: 'pricing' },
        { id: 'feature-band', row: 'features' },
      ],
      heroes: [{ id: 'hero-alt' }],
    },
  }));

  // 1. '>' in a quoted attribute BEFORE data-pattern must not hide data-pattern.
  // 2. '>' in a quoted attribute AFTER data-pattern must not leak attribute text into inner word count.
  const htmlWithQuotedGt = `
    <section aria-label="2 > 1 comparison" data-pattern="pricing-tiers">
      <p>Three transparent plans billed monthly.</p>
    </section>
    <section data-pattern="feature-band" data-note="a > b c d e f">
      <p>Only two</p>
    </section>
    <header aria-label="a -> b" data-pattern="hero-alt">
      <h1>Crafted studio lighting fixtures</h1>
    </header>
  `;
  const findings = patternChecks(htmlWithQuotedGt, tmp);
  assert.equal(findings.some(f => f.where.includes('pricing-tiers')), false, 'pricing-tiers should be detected past quoted >');
  const featureFinding = findings.find(f => f.where.includes('feature-band'));
  assert.ok(featureFinding, 'feature-band has only two real words; quoted attribute text after > must not inflate word count');
  assert.equal(builtHeroOption(htmlWithQuotedGt, { patterns: { heroes: [{ id: 'hero-alt' }] } }), 'hero-alt');

  // 3. Nested same-tag element whose quoted attribute contains '>' must keep tag depth balanced.
  const nestedHtml = `
    <section data-pattern="pricing-tiers">
      <section aria-label="a > b"><p>Inner section text</p></section>
      <p>Outer summary line</p>
    </section>
    <section data-pattern="feature-band">
      <p>Four distinct feature words here</p>
    </section>
  `;
  assert.deepEqual(patternChecks(nestedHtml, tmp), []);
  console.log('pattern-check-attrs: ok');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
