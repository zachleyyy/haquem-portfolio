(() => {
  const screen = document.querySelector('.entry-screen');
  const exit = screen.getAnimations().find(animation => animation.animationName === 'entry-lift');
  if (!exit || location.hash) {
    screen.remove();
    return;
  }

  const percent = screen.querySelector('.entry-percent');
  const duration = exit.effect.getTiming().delay;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let frame = 0;
  // Also release the page if the browser stalls a compositor animation.
  const deadline = setTimeout(finish, Math.max(0, exit.effect.getComputedTiming().endTime - (exit.currentTime || 0)) + 150);
  function finish() {
    if (!screen.isConnected) return;
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    controller.abort();
    screen.remove();
    document.dispatchEvent(new Event('portfolio:intro-end'));
  }
  function update() {
    const value = Math.min(100, Math.floor(100 * (exit.currentTime || 0) / duration));
    percent.textContent = value + '%';
    if (value < 100) frame = requestAnimationFrame(update);
  }

  screen.querySelector('button').addEventListener('click', finish, options);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' || event.key === 'Tab') finish();
  }, options);
  window.addEventListener('wheel', finish, { ...options, passive: true });
  window.addEventListener('hashchange', finish, options);
  window.addEventListener('pagehide', finish, options);
  exit.finished.then(finish, finish);
  update();
})();
