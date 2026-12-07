(() => {
  const body = document.body;
  const intro = document.querySelector('.entry-screen');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  try {
    body.classList.toggle('motion-paused', localStorage.getItem('portfolio-motion') === 'paused');
  } catch { /* Playback still works without storage. */ }

  // Keep the idle CSS animation running. Scrolling seeks along that same loop,
  // so reversing direction or releasing the wheel never snaps the lettering back.
  function marquee(track) {
    const run = track.firstElementChild;
    let width = 0;
    function measure() {
      width = run.getBoundingClientRect().width;
      if (!width) return;
      const copies = Math.max(2, Math.ceil(track.parentElement.clientWidth / width) + 1);
      while (track.children.length < copies) track.append(run.cloneNode(true));
      while (track.children.length > copies) track.lastElementChild.remove();
      track.style.setProperty('--copies', copies);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(run);
    observer.observe(track.parentElement);
    measure();
    return distance => {
      if (!distance || body.classList.contains('motion-paused')) return;
      if (!width) measure();
      const animation = track.getAnimations()[0];
      if (!width || !animation) return;
      const duration = animation.effect.getTiming().duration;
      const time = (animation.currentTime ?? 0) + duration * distance / width;
      animation.currentTime = ((time % duration) + duration) % duration;
    };
  }

  const moveIntro = marquee(intro.querySelector('.entry-track'));
  const moveRibbon = marquee(document.querySelector('.workshop-ribbon > div'));
  const hero = document.querySelector('.portrait-stage');
  let lastY = window.scrollY;
  function onScroll() {
    const y = window.scrollY;
    const delta = y - lastY;
    lastY = y;
    if (body.classList.contains('motion-paused')) return;
    const travel = reduced.matches ? .68 : 1.05;
    if (!intro.hidden) moveIntro(delta * travel);
    moveRibbon(delta * travel);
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
    moveIntro(event.deltaY * unit);
  }, {passive:false});
  let touchY;
  intro.addEventListener('touchstart', event => {
    touchY = event.touches.length === 1 ? event.touches[0].clientY : undefined;
  }, {passive:true});
  intro.addEventListener('touchmove', event => {
    if (event.touches.length !== 1 || touchY === undefined) return;
    const y = event.touches[0].clientY;
    moveIntro(touchY - y);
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
