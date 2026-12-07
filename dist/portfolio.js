function bindChoices(group, select) {
  group.hidden = false;
  group.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    for (const item of group.querySelectorAll('button')) {
      item.setAttribute('aria-pressed', String(item === button));
    }
    select(button);
  });
}

const showcase = document.querySelector('.showcase');
const projects = [...showcase.querySelectorAll('.project')];
const pages = showcase.querySelector('.showcase-pages');
const navigation = showcase.querySelector('.showcase-controls');
const showcaseStatus = showcase.querySelector('#showcase-status');
let eligible = projects;
let active = 0;

function chooseProject(index) {
  active = (index + eligible.length) % eligible.length;
  const current = eligible[active];
  const focusWillMove = projects.some(project => project !== current && project.contains(document.activeElement));
  for (const project of projects) project.hidden = project !== current;
  [...pages.children].forEach((button, page) => {
    if (page === active) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  if (focusWillMove) current.querySelector('h3 a').focus({preventScroll:true});
  showcaseStatus.textContent = current.querySelector('h3').textContent + ', ' + (active + 1) + ' of ' + eligible.length;
}

function showCategory(category) {
  eligible = projects.filter(project => category === 'all' || project.dataset.category === category);
  const buttons = eligible.map((project, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', 'Show ' + project.querySelector('h3').textContent);
    button.addEventListener('click', () => chooseProject(index));
    return button;
  });
  pages.replaceChildren(...buttons);
  navigation.hidden = eligible.length < 2;
  chooseProject(0);
}
bindChoices(document.querySelector('#filters'), button => showCategory(button.dataset.filter));
for (const button of navigation.querySelectorAll('[data-step]')) {
  button.addEventListener('click', () => chooseProject(active + Number(button.dataset.step)));
}
showcase.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    chooseProject(active + (event.key === 'ArrowRight' ? 1 : -1));
  }
});
let swipe;
showcase.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' && !event.target.closest('button,a')) swipe = event;
});
showcase.addEventListener('pointerup', event => {
  if (!swipe || swipe.pointerId !== event.pointerId) return;
  const dx = event.clientX - swipe.clientX;
  const dy = event.clientY - swipe.clientY;
  if (eligible.length > 1 && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.6) chooseProject(active + (dx < 0 ? 1 : -1));
  swipe = undefined;
});
showcase.addEventListener('pointercancel', () => {swipe = undefined;});
showCategory('all');

const threshold = document.querySelector('#reading-limit');
const limitValue = document.querySelector('#limit-value');
const flaggedCount = document.querySelector('#flagged-count');
const sampleRows = [...document.querySelectorAll('#lab tbody tr')];
const caption = document.querySelector('#lab-caption');
const viewLabels = {input:'Source rows', retained:'Retained readings', review:'Review events'};
let view = 'input';

function updatePlayground() {
  const limit = Number(threshold.value);
  let flagged = 0;
  let shown = 0;
  for (const row of sampleRows) {
    const retained = row.dataset.state === 'kept' || row.dataset.state === 'outlier';
    const outOfRange = retained && Number(row.cells[1].textContent) > limit;
    if (outOfRange) flagged++;
    if (retained) row.cells[2].textContent = outOfRange ? 'Retain & flag' : 'Retain';
    row.classList.toggle('out-of-range', outOfRange);
    row.hidden = !(view === 'input' || (view === 'retained' && retained) || (view === 'review' && (!retained || outOfRange)));
    if (!row.hidden) shown++;
  }
  limitValue.value = limit;
  flaggedCount.textContent = flagged;
  caption.textContent = viewLabels[view] + ' · ' + shown + (shown === 1 ? ' record' : ' records');
}
threshold.closest('.lab-range').hidden = false;
threshold.addEventListener('input', updatePlayground);
bindChoices(document.querySelector('#views'), button => {view = button.dataset.view;updatePlayground();});
updatePlayground();

const note = document.querySelector('#contact-note');
const noteStatus = document.querySelector('#note-status');
if (navigator.clipboard?.writeText) {
  const copy = document.querySelector('#copy-note');
  note.closest('.message-draft').hidden = false;
  copy.disabled = true;
  note.addEventListener('input',()=>{
    copy.disabled = !note.value.trim();
    noteStatus.textContent = '';
  });
  copy.addEventListener('click',async ()=>{
    try {
      await navigator.clipboard.writeText(note.value.trim());
      noteStatus.textContent = 'Copied. Paste your message in LinkedIn.';
    } catch {
      note.focus();
      note.select();
      noteStatus.textContent = 'Copy the selected message to paste into LinkedIn.';
    }
  });
}
