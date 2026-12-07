const sectionLinks = [...document.querySelectorAll('.nav-items a')].map(link => ({
  link, section: document.querySelector(link.hash)
}));
const nav = document.querySelector('.masthead');

const page=document.documentElement;
const timeline=document.querySelector('.timeline');
const stops=[
  ['.portrait-stage',[23,18,31]],['#about',[39,25,57]],['#skills',[40,25,68]],
  ['#experience',[50,27,68]],['#work',[26,24,52]],['#lab',[34,22,57]],
  ['#github',[23,20,36]],['#stack',[37,21,51]],['#contact',[43,24,53]]
].map(([selector,color])=>({element:document.querySelector(selector),color}));
const clamp=value=>Math.max(0,Math.min(1,value));

function updateScrollScene(){
  const max=page.scrollHeight-window.innerHeight;
  page.style.setProperty('--page-progress',max>0?clamp(window.scrollY/max):0);
  const focus=window.innerHeight*.47;
  const positions=stops.map(({element})=>element.getBoundingClientRect().top);
  const heroBlend=clamp((positions[1]-focus)/Math.max(1,window.innerHeight*.55));
  page.style.setProperty('--hero-glow',(.29*heroBlend).toFixed(3));
  const next=positions.findIndex(position=>position>focus);
  const right=next<0?positions.length-1:next;
  const left=Math.max(0,right-1);
  const progress=left===right?0:clamp((focus-positions[left])/Math.max(1,positions[right]-positions[left]));
  const mix=progress*progress*(3-2*progress);
  const color=stops[left].color.map((channel,index)=>channel+(stops[right].color[index]-channel)*mix);
  page.style.setProperty('--ambient-light',color.map(channel=>channel.toFixed(2)).join(' '));
  const bounds=timeline.getBoundingClientRect();
  timeline.style.setProperty('--career-progress',clamp((focus-bounds.top)/Math.max(1,bounds.height)));
}

let navFrame;
function updateNavigation() {
  navFrame = undefined;
  updateScrollScene();
  const threshold = nav.offsetHeight + 36;
  const candidates = sectionLinks.filter(({section})=>section.getBoundingClientRect().top <= threshold);
  const nearBottom = window.scrollY > 0 && document.documentElement.scrollHeight - window.scrollY - window.innerHeight < 8;
  const active = nearBottom ? sectionLinks.at(-1) : candidates.at(-1);
  for (const item of sectionLinks) {
    if (item === active) item.link.setAttribute('aria-current','location');
    else item.link.removeAttribute('aria-current');
  }
}
function scheduleNavigationUpdate() {
  if (navFrame === undefined) navFrame = requestAnimationFrame(updateNavigation);
}
window.addEventListener('scroll',scheduleNavigationUpdate,{passive:true});
window.addEventListener('resize',scheduleNavigationUpdate);
window.addEventListener('load',scheduleNavigationUpdate);
new ResizeObserver(scheduleNavigationUpdate).observe(document.body);
scheduleNavigationUpdate();

const githubSection = document.querySelector('#github');
const repoCards = [...githubSection.querySelectorAll('[data-repo]')];
const status = githubSection.querySelector('#repo-status');
const date = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});

async function loadRepositories() {
  try {
    const user = 'zachleyyy';
    const response = await fetch('https://api.github.com/users/' + user + '/repos?per_page=100',{
      signal:AbortSignal.timeout(6000), credentials:'omit'
    });
    if (!response.ok) throw new Error('GitHub returned ' + response.status);
    const records = await response.json();
    if (!Array.isArray(records)) throw new Error('Expected a list of repositories');
    const repositories = new Map(records.map(repo=>[repo.name,repo]));
    const languages = new Map();
    for (const repo of records) {
      if (repo.language) languages.set(repo.language,(languages.get(repo.language)||0)+1);
    }
    const topLanguage = [...languages].sort((a,b)=>b[1]-a[1] || a[0].localeCompare(b[0]))[0]?.[0];
    githubSection.querySelector('#repo-total').textContent = records.length + (response.headers.get('link')?.includes('rel="next"') ? '+' : '');
    const language = githubSection.querySelector('#repo-language');
    language.textContent = topLanguage || '';
    language.parentElement.hidden = !topLanguage;
    githubSection.querySelector('.repo-stats').hidden = false;
    for (const card of repoCards) {
      const repo = repositories.get(card.dataset.repo);
      if (!repo) continue;
      const meta = card.querySelector('.repo-meta');
      const pushed = new Date(repo.pushed_at || '');
      const labels = [repo.language || meta.textContent];
      if (!Number.isNaN(pushed.valueOf())) labels.push('Updated ' + date.format(pushed));
      meta.textContent = labels.join(' · ');
    }
    status.textContent = 'Repository details from GitHub';
  } catch {
    // The featured links and their descriptions are already in the page.
    status.textContent = 'Selected public repositories · live details unavailable';
  }
}

const githubObserver = new IntersectionObserver(([entry])=>{
  if (!entry.isIntersecting) return;
  githubObserver.disconnect();
  loadRepositories();
},{rootMargin:'260px'});
githubObserver.observe(githubSection);

const cursorLight=document.querySelector('.cursor-light');
window.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse')return;
  cursorLight.style.setProperty('--spot-x',event.clientX+'px');
  cursorLight.style.setProperty('--spot-y',event.clientY+'px');
  cursorLight.classList.add('is-visible');
},{passive:true});
function hideCursorLight(){cursorLight.classList.remove('is-visible');}
window.addEventListener('pointerout',event=>{if(!event.relatedTarget)hideCursorLight();});
window.addEventListener('blur',hideCursorLight);
document.addEventListener('visibilitychange',()=>{if(document.hidden)hideCursorLight();});
