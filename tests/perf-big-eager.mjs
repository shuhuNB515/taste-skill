import assert from 'node:assert/strict';
import { bigPieceJs } from '../skills/taste-skill/scripts/lib/perf-big.mjs';

const js = [
  { url: 'https://127.0.0.1:8080/assets/three/vendor/three.module.min.js', bytes: 675000 },
  { url: 'https://127.0.0.1:8080/assets/three/kit.js', bytes: 79000 },
  { url: 'https://127.0.0.1:8080/assets/three/forge/piece.js', bytes: 24000 },
];

// Commented-out eager tags must not mark the piece as eager
const commentedHtml = `
  <!-- <script type="module" src="assets/three/vendor/three.module.min.js"></script> -->
  <!-- <link rel="modulepreload" href="assets/three/vendor/three.module.min.js"> -->
  <script type="module" src="assets/three/kit.js"></script>
`;
const lazyResult = bigPieceJs(js, { bigId: 'forge', html: commentedHtml });
assert.equal(lazyResult.lazy, true);
assert.equal(lazyResult.bytes, 778000);

// Quoted '>' in an attribute before src/rel must still be detected as eager
const quotedScriptHtml = `<script data-note="3d > fallback" src="assets/three/vendor/three.module.min.js"></script>`;
assert.equal(bigPieceJs(js, { bigId: 'forge', html: quotedScriptHtml }).lazy, false);

const quotedPreloadHtml = `<link data-note="a > b" rel="modulepreload" href="assets/three/vendor/three.module.min.js">`;
assert.equal(bigPieceJs(js, { bigId: 'forge', html: quotedPreloadHtml }).lazy, false);

console.log('perf-big-eager: ok');
