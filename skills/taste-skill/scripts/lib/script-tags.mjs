// script-tags.mjs: the <script src> tags a page loads, read from its HTML with its comments taken out first: a comment is
// text, never a tag (clean-6b item 6; r23 Feld and Osteria copied the plan, with the starter's <script> lines, into a
// comment of the page, and the gate's script-twice FAILed them on it). gate.mjs reads script-twice and script-module
// from it.
//   scriptTags(html) -> [{ src, mod, key }]   src as written, mod: type="module", key: the path without ./, ? and #;
//                                             local files only (no http:, https:, data:, blob: or // address)
const ATTR_RE = /(?:^|[\t\n\f\r /])([^\s=/>]+)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function readAttrs(raw) {
  const attrs = Object.create(null);
  for (const m of raw.matchAll(ATTR_RE)) {
    const name = m[1].toLowerCase();
    if (!(name in attrs)) attrs[name] = m[2] ?? m[3] ?? m[4] ?? '';
  }
  return attrs;
}

export function scriptTags(html) {
  const live = String(html || '').replace(/<!--[\s\S]*?-->/g, '');
  const out = [];
  for (const m of live.matchAll(/<script(?=[\t\n\f\r />])((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const attrs = readAttrs(m[1]);
    const src = (attrs.src || '').trim();
    if (!src || /^(https?:|data:|blob:|\/\/)/i.test(src)) continue;
    const mod = (attrs.type || '').trim().toLowerCase() === 'module';
    out.push({ src, mod, key: src.replace(/^\.\//, '').split(/[?#]/)[0] });
  }
  return out;
}
