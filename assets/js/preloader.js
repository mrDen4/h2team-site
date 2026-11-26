
(() => {
  const loader = document.querySelector('.site-preloader');
  if (!loader) return;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fill = loader.querySelector('.site-preloader-fill');
  let finished = false;

  function finish() {
    if (finished) return;
    finished = true;
    clearTimeout(timeout);
    setTimeout(() => {
      loader.classList.add('is-ready');
      setTimeout(() => loader.remove(), reducedMotion ? 0 : 700);
    }, reducedMotion ? 0 : 200);
  }

  const timeout = setTimeout(finish, 5000);
  const hero = new Image();
  hero.src = matchMedia('(min-width: 1001px)').matches
    ? 'assets/hero-desktop.webp' : 'assets/d358b.webp';
  const animationReady = Promise.all(
    fill.getAnimations().map(animation => animation.finished.catch(() => {}))
  );
  Promise.all([hero.decode().catch(() => {}), document.fonts.ready, animationReady])
    .then(finish);
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      clearTimeout(timeout);
      loader.remove();
    }
  });
})();
