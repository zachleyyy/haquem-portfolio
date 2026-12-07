const sectionLinks = [...document.querySelectorAll('.nav-items a')].map(link => ({
  link, section: document.querySelector(link.hash)
}));
const nav = document.querySelector('.masthead');

let navFrame;
function updateNavigation() {
  navFrame = undefined;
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
