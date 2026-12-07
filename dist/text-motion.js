(() => {
  const body = document.body;
  const intro = document.querySelector('.entry-screen');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  try {
    body.classList.toggle('motion-paused', localStorage.getItem('portfolio-motion') === 'paused');
  } catch { /* Playback still works without storage. */ }

  // One tile is one revolution. Keep the animation paused under the visitor's
  // hand, then resume a slow compositor-driven drift in the last direction.
  function marquee(track, idleSpeed, reducedSpeed) {
    const run = track.firstElementChild;
    let animation, width = 0, direction = 1, resumeTimer;
    function phase() {
      if (!animation) return 0;
      const elapsed = (animation.currentTime ?? 0) / animation.effect.getTiming().duration;
      return direction === 1 ? elapsed % 1 : (1 - elapsed % 1) % 1;
    }
    function seek(fraction) {
      const wrapped = ((fraction % 1) + 1) % 1;
      animation.currentTime = (direction === 1 ? wrapped : 1 - wrapped) * animation.effect.getTiming().duration;
    }
    function resume() {
      if (animation && !body.classList.contains('motion-paused')) animation.play();
    }
    function measure() {
      const nextWidth = run.getBoundingClientRect().width;
      if (!nextWidth) return;
      const copies = Math.max(2, Math.ceil(track.parentElement.clientWidth / nextWidth) + 1);
      while (track.children.length < copies) track.append(run.cloneNode(true));
      while (track.children.length > copies) track.lastElementChild.remove();
      track.style.setProperty('--copies', copies);
      const duration = 1000 * nextWidth / (reduced.matches ? reducedSpeed : idleSpeed);
      if (nextWidth === width && animation?.effect.getTiming().duration === duration) return;
      const fraction = phase();
      width = nextWidth;
      animation?.cancel();
      track.classList.add('scroll-lettering');
      animation = track.animate([{translate:'0px'}, {translate:-width+'px'}], {
        duration, iterations:Infinity, direction:direction === 1 ? 'normal' : 'reverse', fill:'both'
      });
      animation.pause();
      seek(fraction);
      resume();
    }
    new ResizeObserver(measure).observe(run);
    new ResizeObserver(measure).observe(track.parentElement);
    reduced.addEventListener('change', measure);
    document.addEventListener('portfolio:motion-change', () => {
      clearTimeout(resumeTimer);
      if (body.classList.contains('motion-paused')) animation?.pause();
      else resume();
    });
    measure();
    return distance => {
      if (!distance || body.classList.contains('motion-paused')) return;
      if (!animation) measure();
      if (!animation) return;
      const next = phase() + distance / width;
      const sign = Math.sign(distance);
      animation.pause();
      if (sign !== direction) {
        direction = sign;
        animation.effect.updateTiming({direction:sign === 1 ? 'normal' : 'reverse'});
      }
      seek(next);
      clearTimeout(resumeTimer);
      resumeTimer = setTimeout(resume, 190);
    };
  }

  const moveIntro = marquee(intro.querySelector('.entry-track'), 180, 125);
  const pass = document.querySelector('.ribbon-pass');
  const ribbon = pass.querySelector('.workshop-ribbon');
  const track = ribbon.firstElementChild;
  const tile = track.firstElementChild;
  let tileWidth = 0, ribbonTop = 0, coastTimer;
  function measureRibbon() {
    tileWidth = tile.getBoundingClientRect().width;
    if (!tileWidth) return;
    // Allow one tile for the scroll offset and another for the independent idle loop.
    const copies = Math.ceil(ribbon.clientWidth / tileWidth) + 2;
    while (track.children.length < copies) track.append(tile.cloneNode(true));
    while (track.children.length > copies) track.lastElementChild.remove();
    track.style.setProperty('--tile-end', -tileWidth + 'px');
    track.style.setProperty('--tile-period', (tileWidth / (reduced.matches ? 18 : 32)) + 's');
    ribbonTop = pass.getBoundingClientRect().top + window.scrollY;
    ribbon.classList.add('scrubs');
    scrubRibbon(window.scrollY, 0);
  }
  function scrubRibbon(y, delta) {
    if (!tileWidth || body.classList.contains('motion-paused')) return;
    const travel = (y - ribbonTop + innerHeight) * (reduced.matches ? 2.8 : 3.2);
    const pixels = ((travel % tileWidth) + tileWidth) % tileWidth;
    track.style.transform = 'translate3d(' + -pixels + 'px,0,0)';
    if (!delta) return;
    // Hold the idle phase during input. A reversed gesture retraces the same words.
    if (pass.getBoundingClientRect().bottom < 0 || pass.getBoundingClientRect().top > innerHeight) return;
    ribbon.classList.add('scrubbing');
    track.style.setProperty('--letter-lean', Math.max(-8, Math.min(8, -delta * .45)) + 'deg');
    clearTimeout(coastTimer);
    coastTimer = setTimeout(() => {
      ribbon.classList.remove('scrubbing');
      track.style.removeProperty('--letter-lean');
    }, 240);
  }
  const ribbonResize = new ResizeObserver(measureRibbon);
  for (const element of [tile, pass, document.body]) ribbonResize.observe(element);
  reduced.addEventListener('change', measureRibbon);
  window.addEventListener('pageshow', measureRibbon);
  measureRibbon();
  const hero = document.querySelector('.portrait-stage');
  let lastY = window.scrollY;
  function onScroll() {
    const y = window.scrollY;
    const delta = y - lastY;
    lastY = y;
    if (body.classList.contains('motion-paused')) return;
    const travel = reduced.matches ? 1.6 : 2;
    if (!intro.hidden) moveIntro(delta * travel);
    scrubRibbon(y, delta);
    const progress = Math.min(1, Math.max(0, y / Math.max(1, hero.offsetHeight * .70)));
    hero.style.setProperty('--title-travel', progress.toFixed(3));
  }
  window.addEventListener('scroll', onScroll, {passive:true});
  window.addEventListener('resize', onScroll);
  window.addEventListener('pageshow', onScroll);
  document.addEventListener('portfolio:motion-change', onScroll);
  onScroll();

  // The opening covers the page. Consume its scroll gesture here so dismissing
  // or replaying the intro returns the visitor to the same place.
  intro.addEventListener('wheel', event => {
    if (event.ctrlKey || !event.deltaY) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
    event.preventDefault();
    moveIntro(event.deltaY * unit * 1.35);
  }, {passive:false});
  let touchY;
  intro.addEventListener('touchstart', event => {
    touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
  }, {passive:true});
  intro.addEventListener('touchmove', event => {
    if (event.touches.length !== 1 || touchY === undefined) return;
    const y = event.touches[0].clientY;
    moveIntro((touchY - y) * 1.35);
    touchY = y;
  }, {passive:true});
  function endTouch() { touchY = undefined; }
  intro.addEventListener('touchend', endTouch);
  intro.addEventListener('touchcancel', endTouch);
  document.addEventListener('keydown', event => {
    if (intro.hidden || event.ctrlKey || event.altKey || event.metaKey) return;
    const steps = {ArrowDown:64, ArrowUp:-64, PageDown:innerHeight * .5, PageUp:-innerHeight * .5};
    if (!Object.hasOwn(steps, event.key)) return;
    event.preventDefault();
    moveIntro(steps[event.key]);
  });
})();
