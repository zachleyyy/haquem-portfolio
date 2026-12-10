(() => {
  // Every record in this browser example is fictional.
  const records = [
    {id:'N-01', site:'North', rosterA:true, rosterB:true, worked:true},
    {id:'N-02', site:'North', rosterA:true, rosterB:false, worked:true},
    {id:'N-03', site:'North', rosterA:true, rosterB:false, worked:false},
    {id:'N-04', site:'North', rosterA:false, rosterB:false, worked:false},
    {id:'S-01', site:'South', rosterA:true, rosterB:true, worked:true},
    {id:'S-02', site:'South', rosterA:false, rosterB:true, worked:true},
    {id:'S-03', site:'South', rosterA:false, rosterB:true, worked:true}
  ].map(record => {
    const disagrees = record.rosterA !== record.rosterB;
    return {
      ...record,
      disagrees,
      review: disagrees && !record.worked,
      counted: disagrees ? record.worked : record.rosterA
    };
  });
  const site = document.querySelector('#site');
  const disagreements = document.querySelector('#disagreements');
  const counts = document.querySelector('.demo-counts');
  const rows = document.querySelector('.demo-table tbody');

  function render() {
    const scope = records.filter(record => site.value === 'all' || record.site === site.value);
    const stats = [
      ['Roster A active', 'rosterA'],
      ['Roster B active', 'rosterB'],
      ['Reconciled count', 'counted'],
      ['Open for review', 'review']
    ];
    counts.replaceChildren(...stats.map(([label, key]) => {
      const group = document.createElement('div');
      const term = document.createElement('dt');
      const value = document.createElement('dd');
      term.textContent = label;
      value.textContent = scope.filter(record => record[key]).length;
      group.append(term, value);
      return group;
    }));
    const visible = scope.filter(record => !disagreements.checked || record.disagrees);
    rows.replaceChildren(...visible.map(record => {
      const row = document.createElement('tr');
      const identity = document.createElement('th');
      identity.scope = 'row';
      identity.textContent = record.id;
      row.append(identity);
      row.insertCell().textContent = record.rosterA ? 'Active' : 'Inactive';
      row.insertCell().textContent = record.rosterB ? 'Active' : 'Inactive';
      row.insertCell().textContent = record.worked ? 'Yes' : 'No';
      const decision = row.insertCell();
      if (record.review) {
        decision.textContent = 'Review needed';
        decision.dataset.review = '';
      } else {
        decision.textContent = record.counted ? 'Counted' : 'Inactive';
      }
      return row;
    }));
  }
  site.addEventListener('change', render);
  disagreements.addEventListener('change', render);
  render();
  document.querySelector('#demo-controls').hidden = false;
  counts.hidden = false;
  rows.closest('.demo-table').hidden = false;
})();
