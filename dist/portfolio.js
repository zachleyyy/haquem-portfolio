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
bindChoices(document.querySelector('#filters'), button => {
  for (const project of document.querySelectorAll('[data-category]')) {
    project.hidden = button.dataset.filter !== 'all' && project.dataset.category !== button.dataset.filter;
  }
});
const views = {
  input: ['Input · 5 synthetic source rows', ['kept', 'duplicate', 'outlier', 'missing']],
  retained: ['Retained · 3 observations', ['kept', 'outlier']],
  review: ['Review events · 3 decisions', ['duplicate', 'outlier', 'missing']]
};
bindChoices(document.querySelector('#views'), button => {
  const [caption, states] = views[button.dataset.view];
  document.querySelector('#lab-caption').textContent = caption;
  for (const row of document.querySelectorAll('[data-state]')) row.hidden = !states.includes(row.dataset.state);
});
