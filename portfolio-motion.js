/* Content and project views work without JavaScript. Motion is optional. */
(() => {
  if (!window.matchMedia) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const hero = document.querySelector('.creative-hero');
  const progress = document.querySelector('.reading-progress');
  let pointerFrame = 0;
  let scrollFrame = 0;
  const running = new Set();

  function resetPointer() {
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    hero?.style.removeProperty('--pointer-x');
    hero?.style.removeProperty('--pointer-y');
  }
  if (hero) {
    hero.addEventListener('pointermove', (event) => {
      if (reduced.matches || !finePointer.matches || event.pointerType === 'touch') return;
      const rect = hero.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, ((event.clientX - rect.left) / rect.width - .5) * 2));
      const y = Math.max(-1, Math.min(1, ((event.clientY - rect.top) / rect.height - .5) * 2));
      if (pointerFrame) cancelAnimationFrame(pointerFrame);
      pointerFrame = requestAnimationFrame(() => {
        hero.style.setProperty('--pointer-x', x.toFixed(3));
        hero.style.setProperty('--pointer-y', y.toFixed(3));
        pointerFrame = 0;
      });
    });
    hero.addEventListener('pointerleave', resetPointer);
  }

  function updateProgress() {
    scrollFrame = 0;
    if (!progress || reduced.matches) return;
    const range = document.documentElement.scrollHeight - window.innerHeight;
    const amount = range > 0 ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
    progress.style.transform = 'scaleX(' + amount + ')';
  }
  function queueProgress() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(updateProgress);
  }
  window.addEventListener('scroll', queueProgress, { passive: true });
  window.addEventListener('resize', queueProgress);
  queueProgress();

  let observer;
  if (!reduced.matches && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (reduced.matches) continue;
        const animation = window.Motion?.animate
          ? window.Motion.animate(entry.target, {
              opacity: [.88, 1], transform: ['translateY(12px)', 'translateY(0)']
            }, { duration: .42, ease: [.2, .7, .2, 1] })
          : entry.target.animate?.([
              { opacity: .88, transform: 'translateY(12px)' },
              { opacity: 1, transform: 'translateY(0)' }
            ], { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
        if (!animation) continue;
        running.add(animation);
        const done = animation.finished || (typeof animation.then === 'function' ? animation : null);
        done?.then(() => running.delete(animation), () => running.delete(animation));
      }
    }, { threshold: .12 });
    document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
  }
  reduced.addEventListener('change', () => {
    if (!reduced.matches) { queueProgress(); return; }
    resetPointer();
    observer?.disconnect();
    for (const animation of running) animation.cancel();
    running.clear();
    if (progress) progress.style.transform = 'scaleX(0)';
  });
})();
