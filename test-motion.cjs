const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync(__dirname + '/portfolio-motion.js', 'utf8');

function run({ reduce = false, motion = false } = {}) {
  let observer, calls = 0, canceled = 0, change;
  const animation = { cancel() { canceled++; } };
  const target = { animate() { calls++; return animation; } };
  const preference = { matches: reduce, addEventListener(_, fn) { change = fn; } };
  const window = { matchMedia: () => preference, IntersectionObserver: true };
  if (motion) window.Motion = { animate() { calls++; return animation; } };
  class Observer {
    constructor(fn) { observer = fn; }
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vm.runInNewContext(code, { window, IntersectionObserver: Observer,
    document: { querySelectorAll: () => [target] } });
  if (observer) observer([{ isIntersecting: true, target }]);
  if (change) { preference.matches = true; change(); }
  return { calls, canceled };
}
assert.deepEqual(run({ reduce: true }), { calls: 0, canceled: 0 });
assert.deepEqual(run(), { calls: 1, canceled: 1 });
assert.deepEqual(run({ motion: true }), { calls: 1, canceled: 1 });
console.log('Motion, native fallback and reduced-motion checks passed');
