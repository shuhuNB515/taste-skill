// Regression tests for lib/serve.mjs double-slash paths, Range OWS, and listenLocal listener cleanup.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Writable } from 'node:stream';
import { serveFolder, staticHandler } from '../skills/taste-skill/scripts/lib/serve.mjs';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'taste-serve-url-'));
try {
  fs.mkdirSync(path.join(tmp, 'sub'));
  fs.writeFileSync(path.join(tmp, 'page.txt'), 'root-page');
  fs.writeFileSync(path.join(tmp, 'sub', 'page.txt'), 'sub-page');
  fs.writeFileSync(path.join(tmp, 'clip.mp4'), Buffer.from('0123456789abcdef'));

  const handler = staticHandler(tmp);
  const dispatch = (urlPath, headers = {}) => new Promise((resolve) => {
    const chunks = [];
    let status = 0;
    const outHeaders = {};
    const res = new Writable({
      write(chunk, _enc, cb) { chunks.push(Buffer.from(chunk)); cb(); },
    });
    res.headersSent = false;
    res.setHeader = (k, v) => { outHeaders[k.toLowerCase()] = v; };
    res.writeHead = (code, h = {}) => {
      status = code;
      res.headersSent = true;
      for (const [k, v] of Object.entries(h)) outHeaders[k.toLowerCase()] = v;
    };
    res.on('finish', () => resolve({ status, headers: outHeaders, body: Buffer.concat(chunks).toString('utf8') }));
    handler({ method: 'GET', url: urlPath, headers: { host: '127.0.0.1', ...headers } }, res);
  });

  // Double-slash origin-form path must keep the first path segment ("sub"), not treat it as a host.
  const sub = await dispatch('//sub/page.txt');
  assert.equal(sub.status, 200);
  assert.equal(sub.body, 'sub-page');

  // Double-slash single-segment file must resolve to that file, not '/'.
  const rootFile = await dispatch('//page.txt');
  assert.equal(rootFile.status, 200);
  assert.equal(rootFile.body, 'root-page');

  // Range header with surrounding HTTP OWS must still return 206 partial content.
  const ranged = await dispatch('/clip.mp4', { range: '  bytes=2-5  ' });
  assert.equal(ranged.status, 206);
  assert.equal(ranged.headers['content-range'], 'bytes 2-5/16');
  assert.equal(ranged.body, '2345');

  // Ephemeral port listen must clean up its startup error listener once bound.
  const srv = await serveFolder(tmp, { from: 0 });
  try {
    assert.equal(srv.server.listenerCount('error'), 0);
  } finally {
    await srv.close();
  }

  console.log('serve-url-range: ok');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
