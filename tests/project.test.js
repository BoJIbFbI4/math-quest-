'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const { ROOT, SCRIPTS } = require('./_load');

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');

const OWN = SCRIPTS.filter((s) => s.startsWith('js/'));

// Vendored libraries: exact bytes that passed the security check (npm integrity, CDN cross-check, OSV).
// Changing a library means re-running that check and updating its hash here.
const VENDOR_SHA256 = {
  'vendor/gsap.min.js': '3d1bea374ab1b703cc5c4105358eec63c4465efdc573931dc116e34a0a190c1b', // gsap@3.15.1
};

test('index.html loads every script in js/ and each one exists', () => {
  const onDisk = walk(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).map(rel).sort();
  assert.deepEqual([...OWN].sort(), onDisk);
  assert.equal(OWN[0], 'js/core.js');
  assert.equal(SCRIPTS[SCRIPTS.length - 1], 'js/app.js');
});

test('vendored libraries are exactly the reviewed files', () => {
  const crypto = require('crypto');
  const vendored = SCRIPTS.filter((s) => !s.startsWith('js/'));
  assert.deepEqual(vendored.sort(), Object.keys(VENDOR_SHA256).sort());
  assert.deepEqual(walk(path.join(ROOT, 'vendor')).map(rel).sort(), Object.keys(VENDOR_SHA256).sort());
  for (const [file, sha] of Object.entries(VENDOR_SHA256)) {
    const got = crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, file))).digest('hex');
    assert.equal(got, sha, `${file} changed`);
  }
});

test('the game references no outside servers (no CDN, fonts, analytics)', () => {
  const files = ['index.html', 'manifest.webmanifest', ...walk(path.join(ROOT, 'js')).map(rel), ...walk(path.join(ROOT, 'css')).map(rel)];
  for (const f of files) {
    const text = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(!/https?:\/\//.test(text), `${f} contains an external URL`);
    assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/.test(text), `${f} makes network calls`);
  }
});

test('the manifest points at icons that exist', () => {
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8'));
  assert.equal(m.display, 'standalone');
  for (const icon of m.icons) assert.ok(fs.existsSync(path.join(ROOT, icon.src)), icon.src);
  assert.ok(fs.existsSync(path.join(ROOT, 'icons/icon-180.png')));
});
