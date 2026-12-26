import assert from 'node:assert/strict';
import { scriptTags } from '../skills/taste-skill/scripts/lib/script-tags.mjs';

// Comments are text, never tags.
assert.deepEqual(
  scriptTags('<!-- <script src="commented.js"></script> --><script type="module" src="./assets/app.js?v=1#main"></script>'),
  [{ src: './assets/app.js?v=1#main', mod: true, key: 'assets/app.js' }],
);

// data-src and data-type are custom attributes, not src or type.
assert.deepEqual(scriptTags('<script data-src="lazy.js"></script>'), []);
assert.deepEqual(
  scriptTags('<script data-type="module" src="classic.js"></script>'),
  [{ src: 'classic.js', mod: false, key: 'classic.js' }],
);

// Unquoted src and type, mixed case, and duplicate attributes (first wins).
assert.deepEqual(
  scriptTags('<script defer src=assets/main.js type=MODULE src="ignored.js"></script>'),
  [{ src: 'assets/main.js', mod: true, key: 'assets/main.js' }],
);

// Quoted attribute values containing '>' do not terminate the opening tag early.
assert.deepEqual(
  scriptTags('<script data-expr="a>b" src="after.js"></script>'),
  [{ src: 'after.js', mod: false, key: 'after.js' }],
);

// Non-local script URLs and non-script tags with the same prefix are ignored.
assert.deepEqual(
  scriptTags('<script src="https://example.com/a.js"></script><script src="//cdn.example.com/b.js"></script><script src="data:text/javascript,1"></script><scriptx src="nope.js"></scriptx>'),
  [],
);

// Boolean attributes followed immediately by src or type do not mask them.
assert.deepEqual(
  scriptTags('<script async defer/src="slash.js"></script><script nomodule src="legacy.js"></script>'),
  [
    { src: 'slash.js', mod: false, key: 'slash.js' },
    { src: 'legacy.js', mod: false, key: 'legacy.js' },
  ],
);

// Duplicate loads are both preserved for script-twice detection.
assert.equal(
  scriptTags('<script src="a.js"></script><script src="./a.js?bust=2"></script>').filter((t) => t.key === 'a.js').length,
  2,
);

console.log('ok script-tags');
