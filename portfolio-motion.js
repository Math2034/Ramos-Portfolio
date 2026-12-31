/* Progressive enhancement. Content remains visible without JavaScript or Motion. */
(() => {
  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  if (preference.matches || !('IntersectionObserver' in window)) return;

  const running = new Set();
  function reveal(element) {
    if (preference.matches) return;
    const frames = [
      { opacity: 0.86, transform: 'translateY(10px)' },
      { opacity: 1, transform: 'translateY(0)' }
    ];
    const animation = window.Motion?.animate
      ? window.Motion.animate(element, {
          opacity: [0.86, 1],
          transform: ['translateY(10px)', 'translateY(0)']
        }, { duration: 0.42, ease: [0.2, 0.7, 0.2, 1] })
      : element.animate?.(frames, { duration: 420, easing: 'cubic-bezier(.2,.7,.2,1)' });
    if (!animation) return;
    running.add(animation);
    const completion = animation.finished || (typeof animation.then === 'function' ? animation : null);
    completion?.then(() => running.delete(animation), () => running.delete(animation));
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      reveal(entry.target);
    }
  }, { threshold: 0.12 });

  document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
  preference.addEventListener('change', () => {
    if (!preference.matches) return;
    observer.disconnect();
    for (const animation of running) animation.cancel();
    running.clear();
  });
})();
