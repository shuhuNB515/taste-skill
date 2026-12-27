#!/usr/bin/env node
// Regression tests for scripts/lib/browser.mjs: startChrome must reject
// traversal or symlinked profile names before removeDir runs, and reject
// single-dash or uppercase debugging/profile flags before spawning a browser.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { startChrome } = await import(
  pathToFileURL(path.join(ROOT, 'skills', 'taste-skill', 'scripts', 'lib', 'browser.mjs')).href
);
const { LinkError } = await import(
  pathToFileURL(path.join(ROOT, 'skills', 'taste-skill', 'scripts', 'lib', 'files.mjs')).href
);

let failed = 0;
const check = (ok, msg, extra) => {
  if (ok) console.log('ok - ' + msg);
  else {
    failed++;
    console.error('not ok - ' + msg + (extra ? '\n    ' + extra : ''));
  }
};

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'taste-browser-guard-'));
try {
  const base = path.join(tmp, 'profiles');
  const outside = path.join(tmp, 'outside');
  fs.mkdirSync(base);
  fs.mkdirSync(outside);
  const canary = path.join(outside, 'keep.txt');
  fs.writeFileSync(canary, 'do-not-delete');

  // 1. Traversal runName must throw without touching the outside folder.
  for (const bad of ['../outside', 'a/../../outside', '.', '..', '', 'nested/name', 'bad\\name']) {
    let err = null;
    try {
      startChrome({ exe: process.execPath, base, runName: bad });
    } catch (e) {
      err = e;
    }
    check(!!err && /invalid profile name|escapes/i.test(err.message), `startChrome refuses runName ${JSON.stringify(bad)}`, err?.message);
  }
  check(fs.existsSync(canary) && fs.readFileSync(canary, 'utf8') === 'do-not-delete', 'outside folder and canary file remain untouched after traversal runName');

  // 2. Symlink at the profile path must throw LinkError instead of being removed.
  const linkedProfile = path.join(base, 'linked-run');
  try {
    fs.symlinkSync(outside, linkedProfile, process.platform === 'win32' ? 'junction' : 'dir');
    let linkErr = null;
    try {
      startChrome({ exe: process.execPath, base, runName: 'linked-run' });
    } catch (e) {
      linkErr = e;
    }
    check(linkErr instanceof LinkError || linkErr?.code === 'ELINK', 'startChrome refuses a symlinked profile path with LinkError', linkErr?.message);
    check(fs.existsSync(canary), 'target of symlinked profile remains intact');
  } catch {
    console.log('skip - symlink not permitted here');
  }

  // 3. Forbidden flags with single dash or uppercase must be rejected.
  const rdp = 'remote-debugging-';
  for (const flag of [
    `--${rdp}port=9222`,
    `-${rdp}port=9222`,
    `--${rdp.toUpperCase()}PORT=9222`,
    `-${rdp}address=0.0.0.0`,
    '--User-Data-Dir=/tmp/other',
    '-user-data-dir=/tmp/other',
    '--REMOTE-ALLOW-ORIGINS=*',
  ]) {
    let err = null;
    try {
      startChrome({ exe: process.execPath, base, args: [flag] });
    } catch (e) {
      err = e;
    }
    check(!!err && /not allowed/i.test(err.message), `startChrome refuses forbidden flag ${flag}`, err?.message);
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (failed) {
  console.error(`\n${failed} browser-guard test(s) failed`);
  process.exit(1);
}
console.log('\nok browser-guard');
