import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pairChecks } from '../skills/taste-skill/scripts/lib/photo-pair.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'taste-photo-pair-'));
try {
  const imgDir = path.join(tmp, 'assets', 'img');
  fs.mkdirSync(imgDir, { recursive: true });
  fs.writeFileSync(
    path.join(imgDir, 'credits.json'),
    JSON.stringify([
      { id: '1', alt: 'Toppila Brewery Oulu 1920' },
      { id: '2', alt: 'Halle Engelhardt Brewery 2020' },
      { id: '3', alt: 'Toppila Brewery Oulu 2024' },
    ]),
  );
  const page = path.join(tmp, 'index.html');

  // Attribute containing '>' before data-mv and before src/class must still be checked
  const mismatchedHtml = `
    <section id="hero-wipe" aria-label="1920 > 2020" data-mv="before-after">
      <img alt="Before > 1920" class="mv-ba__old" src="assets/img/photo-1.jpg">
      <img alt="After > 2020" class="mv-ba__new" src="assets/img/photo-2.jpg">
    </section>
  `;
  const findings = pairChecks(page, mismatchedHtml);
  assert.equal(findings.length, 1);
  assert.equal(findings[0].check, 'pair-subject');
  assert.equal(findings[0].where, '#hero-wipe before-after');

  // data-mv-form="type" after an attribute containing '>' must still be skipped
  const typeFormHtml = `
    <section id="type-wipe" aria-label="1920 > 2024" data-mv="before-after" data-mv-form="type">
      <img alt="Before > 1920" class="mv-ba__old" src="assets/img/photo-1.jpg">
      <img alt="After > 2020" class="mv-ba__new" src="assets/img/photo-2.jpg">
    </section>
  `;
  assert.equal(pairChecks(page, typeFormHtml).length, 0);

  // Same subject passes cleanly
  const matchingHtml = `
    <section id="ok-wipe" aria-label="1920 > 2024" data-mv="before-after">
      <img alt="Before > 1920" class="mv-ba__old" src="assets/img/photo-1.jpg">
      <img alt="After > 2024" class="mv-ba__new" src="assets/img/photo-3.jpg">
    </section>
  `;
  assert.equal(pairChecks(page, matchingHtml).length, 0);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log('photo-pair-attrs: ok');
