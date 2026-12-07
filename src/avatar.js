import { startCharacterJourney } from './journey.js';
import { createDeskScene } from './desk.js';
import { createBakedScene } from './baked-scene.js';
import Lenis from 'lenis';

const stage = document.querySelector('.portrait-stage');
const figure = stage.querySelector('.portrait');
const button = stage.querySelector('#motion');
const roles = [...stage.querySelectorAll('.role')];
const clock = { seconds: 0, frame: 0, last: 0 };
let introVisible = Boolean(document.querySelector('.entry-screen:not([hidden])'));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let running = !document.body.classList.contains('motion-paused');
let wheel;
function syncWheel() {
  wheel?.destroy();
  wheel = undefined;
  if (running && !reduced.matches && matchMedia('(pointer: fine)').matches) {
    wheel = new Lenis({autoRaf:true, lerp:.135, stopInertiaOnNavigate:true,
      prevent:node=>node.closest('#project-chat,textarea,select,input')});
  }
}
let onScreen = true;
let journey;
let roleIndex = 0;
let nextRole = 3.8;
let nextNamePulse = 7;
const pointer = { x: 0, y: 0 };

function splitLetters(line) {
  const fragment = document.createDocumentFragment();
  for (const character of line.textContent) {
    const span = document.createElement('span');
    span.className = 'letter';
    span.textContent = character;
    fragment.append(span);
  }
  line.replaceChildren(fragment);
}
const nameLines = [...stage.querySelectorAll('.name-line')];
[...nameLines, ...roles].forEach(splitLetters);

function animateLine(line, pulse = false) {
  const frames = pulse
    ? [{fontWeight:700}, {fontWeight:410, offset:.4}, {fontWeight:700}]
    : [{transform:'translateY(.25em)',opacity:.12,fontWeight:350}, {transform:'translateY(0)',opacity:1,fontWeight:700}];
  [...line.children].forEach((letter, index) => {
    letter.animate(frames, {
      duration:pulse ? 1050 : 520, delay:index*(pulse ? 50 : 23), easing:'cubic-bezier(.2,.7,.25,1)', fill:'backwards'
    });
  });
}
function updateTitles() {
  if (clock.seconds >= nextRole) {
    roles[roleIndex].hidden = true;
    roleIndex = (roleIndex + 1) % roles.length;
    roles[roleIndex].hidden = false;
    animateLine(roles[roleIndex]);
    nextRole = clock.seconds + 3.8;
  }
  if (clock.seconds >= nextNamePulse) {
    nameLines.forEach(line => animateLine(line,true));
    nextNamePulse = clock.seconds + 7;
  }
}
function tick(time) {
  clock.frame = 0;
  if (introVisible || !running || !onScreen || document.hidden) return;
  if (clock.last) clock.seconds += Math.min((time-clock.last)/1000,.12);
  clock.last = time;
  updateTitles();
  clock.frame = requestAnimationFrame(tick);
}
function refresh() {
  cancelAnimationFrame(clock.frame);
  clock.last = 0;
  clock.frame = requestAnimationFrame(tick);
}
button.hidden = false;
function syncMotion() {
  stage.classList.toggle('is-paused', !running);
  document.body.classList.toggle('motion-paused', !running);
  document.dispatchEvent(new Event('portfolio:motion-change'));
  syncWheel();
  const label = running ? 'Pause animations' : 'Play animations';
  button.setAttribute('aria-label',label);
  button.title = label;
  button.querySelector('span').textContent = running ? 'Pause motion' : 'Play motion';
  button.querySelector('img').src = running ? 'assets/icons/pause.svg' : 'assets/icons/play.svg';
  // Leave the complete title readable even when pause is pressed during its entrance.
  if (!running) {
    stage.querySelectorAll('.letter').forEach(letter =>
      letter.getAnimations().forEach(animation => animation.finish()));
  }
  refresh();
  journey?.refresh();
}
syncMotion();
button.addEventListener('click', () => { running = !running;
  try { localStorage.setItem('portfolio-motion', running ? 'playing' : 'paused'); } catch {}
  syncMotion(); });
reduced.addEventListener('change', syncWheel);
window.addEventListener('pointermove', event => {
  if(event.pointerType==='touch' || !onScreen) return;
  const rect=stage.getBoundingClientRect();
  pointer.x=Math.max(-1,Math.min(1,(event.clientX-rect.left)/rect.width*2-1));
  pointer.y=Math.max(-1,Math.min(1,1-(event.clientY-rect.top)/rect.height*2));
});
window.addEventListener('pointerout',e=>{if(!e.relatedTarget){pointer.x=0;pointer.y=0;}});
new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;refresh();}).observe(stage);
document.addEventListener('visibilitychange',refresh);
function revealTitles() {
  if (!running) return;
  nameLines.forEach(line=>animateLine(line));
  animateLine(roles[roleIndex]);
  nextRole = clock.seconds + 3.8;
}
document.addEventListener('portfolio:intro-start', () => {
  introVisible = true;
  refresh();
  journey?.refresh();
});
document.addEventListener('portfolio:intro-end', () => {
  introVisible = false;
  revealTitles();
  refresh();
  journey?.refresh();
});
if (!introVisible) revealTitles();
refresh();

async function prepareCharacter(baked = false) {
  try {
    journey = await startCharacterJourney(stage,figure,pointer,()=>running && !introVisible,baked ? createBakedScene : createDeskScene);
    if (!baked) journey.canvas.addEventListener('webglcontextlost', () => {
      journey.stop();
      prepareCharacter(true);
    }, {once:true});
  } catch {
    if (!baked) await prepareCharacter(true);
    // The in-page posters remain visible if neither renderer can start.
  }
}
if (introVisible) {
  document.addEventListener('portfolio:intro-end', () => prepareCharacter(), {once:true});
} else {
  prepareCharacter();
}
