import assert from 'node:assert/strict';
import { getPage, request } from '../skills/taste-skill/scripts/lib/net.mjs';

const origFetch = globalThis.fetch;
try {
  // 1. Malformed URLs raise net: errors instead of raw TypeError.
  await assert.rejects(() => request('not a url'), /net: .*not a valid URL/);
  await assert.rejects(() => getPage('://bad', 'http://127.0.0.1:8080'), /net: .*not a valid URL/);

  // 2. Malformed Location header raises net: error.
  globalThis.fetch = async () => new Response(null, { status: 302, headers: { location: 'http://[::1' } });
  await assert.rejects(() => getPage('http://127.0.0.1:8080/a', 'http://127.0.0.1:8080'), /net: invalid redirect location/);

  // 3. 307/308 preserve POST and body; 303 switches POST to GET and drops body.
  for (const status of [307, 308]) {
    const seen = [];
    globalThis.fetch = async (url, init) => {
      seen.push({ url, method: init.method, body: init.body });
      if (seen.length === 1) return new Response(null, { status, headers: { location: '/next' } });
      return new Response('ok', { status: 200 });
    };
    const res = await getPage('http://127.0.0.1:8080/start', 'http://127.0.0.1:8080', { method: 'POST', body: 'payload' });
    assert.equal(await res.text(), 'ok');
    assert.deepEqual(seen, [
      { url: 'http://127.0.0.1:8080/start', method: 'POST', body: 'payload' },
      { url: 'http://127.0.0.1:8080/next', method: 'POST', body: 'payload' },
    ]);
  }
  {
    const seen = [];
    globalThis.fetch = async (url, init) => {
      seen.push({ url, method: init.method, body: init.body });
      if (seen.length === 1) return new Response(null, { status: 303, headers: { location: '/done' } });
      return new Response('ok', { status: 200 });
    };
    const res = await getPage('http://127.0.0.1:8080/start', 'http://127.0.0.1:8080', { method: 'POST', body: 'payload' });
    assert.equal(await res.text(), 'ok');
    assert.deepEqual(seen, [
      { url: 'http://127.0.0.1:8080/start', method: 'POST', body: 'payload' },
      { url: 'http://127.0.0.1:8080/done', method: 'GET', body: undefined },
    ]);
  }

  // 4. Size-cap errors report the final redirect hop hostname, not the initial URL.
  globalThis.fetch = async (url) => {
    if (String(url).startsWith('https://picsum.photos/')) {
      return new Response(null, { status: 302, headers: { location: 'https://fastly.picsum.photos/id/1/100/100.jpg' } });
    }
    return new Response('0123456789', { status: 200, headers: { 'content-length': '10' } });
  };
  await assert.rejects(
    () => request('https://picsum.photos/100', { maxBytes: 5 }),
    /net: fastly\.picsum\.photos sent 10 bytes or more/,
  );

  // 5. Non-redirect 3xx (e.g., 304) with a Location header is returned directly.
  globalThis.fetch = async () => new Response(null, { status: 304, headers: { location: 'https://evil.example/' } });
  const notModified = await getPage('http://127.0.0.1:8080/cached', 'http://127.0.0.1:8080');
  assert.equal(notModified.status, 304);

  console.log('ok net');
} finally {
  globalThis.fetch = origFetch;
}
