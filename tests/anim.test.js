'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { MQ } = require('./_load');

test('without GSAP every animation hook is a harmless no-op', () => {
  assert.equal(globalThis.gsap, undefined);
  const fakeRoot = { querySelector: () => null, querySelectorAll: () => [] };
  for (const name of ['home', 'levels', 'play', 'end', 'stickers', 'parent']) {
    MQ.anim.enter(name, fakeRoot);
    MQ.anim.idle(name, fakeRoot);
  }
  MQ.anim.problemIn(fakeRoot);
  MQ.anim.correct(fakeRoot);
  MQ.anim.press(null);
  MQ.anim.levelPath(null, true);
  MQ.anim.reset();
  assert.equal(MQ.anim.blocking(), false);
});

test('without GSAP the world wipe swaps screens immediately', () => {
  let swapped = 0;
  MQ.anim.worldWipe({ getBoundingClientRect: () => ({ left: 0, top: 0, width: 10, height: 10 }) }, '#fff', '⭐', () => swapped++);
  assert.equal(swapped, 1);
  assert.equal(MQ.anim.blocking(), false);
});
