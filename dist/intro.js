(() => {
  const screen = document.querySelector('.entry-screen');
  const replay = document.querySelector('.replay-intro');
  const skip = screen.querySelector('.entry-skip');
  const percent = screen.querySelector('.entry-percent');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let closeIntro;

  function play() {
    if (closeIntro) return;
    screen.hidden = false;
    document.dispatchEvent(new Event('portfolio:intro-start'));
    const duration = reducedMotion.matches ? 2300 : 2650;
    const exit = screen.animate(
      reducedMotion.matches ? [{opacity:1},{opacity:0}] : [{transform:'translateY(0)'},{transform:'translateY(-101%)'}],
      {delay:duration, duration:reducedMotion.matches ? 120 : 480, easing:'cubic-bezier(.76,0,.24,1)', fill:'forwards'}
    );
    const controller = new AbortController();
    const options = {signal:controller.signal};
    let frame;
    const deadline = setTimeout(finish, exit.effect.getComputedTiming().endTime + 200);
    function finish(restoreFocus = false) {
      if (!closeIntro) return;
      closeIntro = undefined;
      cancelAnimationFrame(frame);
      clearTimeout(deadline);
      controller.abort();
      screen.hidden = true;
      exit.cancel();
      if (restoreFocus || document.activeElement === skip) replay.focus({preventScroll:true});
      document.dispatchEvent(new Event('portfolio:intro-end'));
    }
    function update() {
      const value = Math.min(100, Math.floor(100 * (exit.currentTime || 0) / duration));
      percent.textContent = value + '%';
      if (value < 100) frame = requestAnimationFrame(update);
    }
    closeIntro = finish;
    document.addEventListener('keydown',event => {
      if (event.key === 'Escape' || event.key === 'Tab') finish();
    },options);
    window.addEventListener('hashchange',()=>finish(),options);
    window.addEventListener('pagehide',()=>finish(),options);
    exit.finished.then(()=>finish(),()=>finish());
    update();
  }

  skip.addEventListener('click',()=>closeIntro?.(true));
  replay.addEventListener('click',play);
  replay.hidden = false;
  if (!document.body.classList.contains('motion-paused') && (!location.hash || location.hash === '#top')) play();
})();
