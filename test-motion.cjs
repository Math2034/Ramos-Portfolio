const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const code = fs.readFileSync(__dirname + '/portfolio-motion.js', 'utf8');
function setup(reduce = false) {
  const events = {}, heroEvents = {}, preferenceEvents = {}, styles = {};
  const reduced = { matches: reduce, addEventListener: (_, fn) => { preferenceEvents.change = fn; } };
  const hero = {
    style: { setProperty: (k,v) => { styles[k]=v; }, removeProperty: k => { delete styles[k]; } },
    addEventListener: (k,fn) => { heroEvents[k]=fn; },
    getBoundingClientRect: () => ({left:0,top:0,width:100,height:100})
  };
  const progress = { style: {} };
  const window = {
    matchMedia: q => q.includes('reduced-motion') ? reduced : { matches: true },
    addEventListener: (k,fn) => { events[k]=fn; }, innerHeight: 100, scrollY: 50
  };
  const document = { querySelector: q => q.includes('hero') ? hero : progress,
    documentElement: { scrollHeight: 200 }, querySelectorAll: () => [] };
  const frames = new Map(); let id=0;
  const requestAnimationFrame = fn => { frames.set(++id,fn); return id; };
  const cancelAnimationFrame = n => frames.delete(n);
  const flush = () => { for (const [k,fn] of [...frames]) { frames.delete(k); fn(); } };
  vm.runInNewContext(code,{window,document,requestAnimationFrame,cancelAnimationFrame});
  return {events,heroEvents,styles,progress,reduced,preferenceEvents,flush};
}
let t=setup(); t.flush(); assert.equal(t.progress.style.transform,'scaleX(0.5)');
t.heroEvents.pointermove({pointerType:'mouse',clientX:100,clientY:0}); t.flush();
assert.equal(t.styles['--pointer-x'],'1.000'); assert.equal(t.styles['--pointer-y'],'-1.000');
t.heroEvents.pointerleave(); assert.equal(t.styles['--pointer-x'],undefined);
t.heroEvents.pointermove({pointerType:'touch',clientX:100,clientY:0}); t.flush();
assert.equal(t.styles['--pointer-x'],undefined);
t.reduced.matches=true; t.preferenceEvents.change(); assert.equal(t.progress.style.transform,'scaleX(0)');
t=setup(true); t.flush(); t.heroEvents.pointermove({pointerType:'mouse',clientX:100,clientY:0}); t.flush();
assert.equal(t.styles['--pointer-x'],undefined);
console.log('Pointer, touch, scroll and reduced-motion checks passed');
