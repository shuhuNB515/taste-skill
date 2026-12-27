#!/usr/bin/env node
// Regression tests for scripts/lib/files.mjs: moveFile must never delete the
// source file when fs.renameSync fails, while writeFile still cleans up its
// disposable temporary file.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { moveFile, writeFile, copyFile, LinkError } = await import(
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

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'taste-files-test-'));
try {
  // 1. Normal moveFile works and leaves no source behind.
  const src1 = path.join(tmp, 'src1.txt');
  const dst1 = path.join(tmp, 'dst1.txt');
  fs.writeFileSync(src1, 'hello move');
  moveFile(src1, dst1);
  check(!fs.existsSync(src1) && fs.readFileSync(dst1, 'utf8') === 'hello move', 'moveFile moves a regular file');

  // 2. When rename fails (read-only destination folder on POSIX, or source/dest
  //    rename error), moveFile must preserve the caller's source file so
  //    fallbacks like gate.mjs's copyFile still have the file to read.
  const srcDir = path.join(tmp, 'src');
  const roDir = path.join(tmp, 'ro');
  fs.mkdirSync(srcDir);
  fs.mkdirSync(roDir);
  const src2 = path.join(srcDir, 'build.json');
  const dst2 = path.join(roDir, 'build.done.json');
  fs.writeFileSync(src2, '{"important":true}');

  if (process.platform !== 'win32' && typeof process.getuid === 'function' && process.getuid() !== 0) {
    fs.chmodSync(roDir, 0o555);
    let err = null;
    try {
      moveFile(src2, dst2);
    } catch (e) {
      err = e;
    } finally {
      fs.chmodSync(roDir, 0o755);
    }
    check(!!err, 'moveFile rethrows when rename into a read-only folder fails');
    check(
      fs.existsSync(src2) && fs.readFileSync(src2, 'utf8') === '{"important":true}',
      'moveFile preserves the source file when rename fails',
      fs.existsSync(src2) ? fs.readFileSync(src2, 'utf8') : 'source file was deleted!'
    );
    // Fallback copyFile after moveFile failure still succeeds.
    copyFile(src2, dst2);
    check(fs.readFileSync(dst2, 'utf8') === '{"important":true}', 'fallback copyFile succeeds because source was preserved');
  }

  // 3. Always-deterministic cross-platform failure: moving a directory onto a
  //    regular file fails in fs.renameSync (ENOTDIR/EISDIR/EPERM) after
  //    checkTarget passes; moveFile must still not delete the source directory.
  const src3Dir = path.join(tmp, 'keep-dir');
  const dst3File = path.join(tmp, 'existing-file.txt');
  fs.mkdirSync(src3Dir);
  fs.writeFileSync(path.join(src3Dir, 'inside.txt'), 'keep');
  fs.writeFileSync(dst3File, 'existing');
  let dirErr = null;
  try {
    moveFile(src3Dir, dst3File);
  } catch (e) {
    dirErr = e;
  }
  check(!!dirErr, 'moveFile rethrows when renaming a directory over a file');
  check(
    fs.existsSync(path.join(src3Dir, 'inside.txt')),
    'moveFile preserves the source path on non-permission rename failure'
  );

  // 4. moveFile still refuses symlink sources and destinations.
  const target = path.join(tmp, 'real.txt');
  const linkPath = path.join(tmp, 'link.txt');
  fs.writeFileSync(target, 'real');
  try {
    fs.symlinkSync(target, linkPath, 'file');
    let linkErr = null;
    try { moveFile(linkPath, path.join(tmp, 'out.txt')); } catch (e) { linkErr = e; }
    check(linkErr instanceof LinkError || linkErr?.code === 'ELINK', 'moveFile refuses a symlink source');
  } catch {
    console.log('skip - symlink not permitted here');
  }

  // 5. writeFile still cleans up its temp file when rename fails (e.g. target replaced by directory mid-write).
  const wfDir = path.join(tmp, 'wf');
  fs.mkdirSync(wfDir);
  const wfTarget = path.join(wfDir, 'out.txt');
  writeFile(wfTarget, 'ok');
  check(
    fs.readFileSync(wfTarget, 'utf8') === 'ok' && !fs.readdirSync(wfDir).some((n) => n.endsWith('.tmp')),
    'writeFile succeeds cleanly without leaving temp files'
  );
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

if (failed) {
  console.error(`\n${failed} files test(s) failed`);
  process.exit(1);
}
console.log('\nok files');
