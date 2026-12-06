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

// A folded ribbon sampled along two axes and projected onto the canvas.
const canvas = document.querySelector('#surface');
const ctx = canvas.getContext('2d');
if (ctx) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toggle = document.querySelector('#motion');
  let moving = !reduced.matches;
  let visible = true;
  let phase = 0;
  let previous = 0;
  let frame = 0;
  function draw(time) {
    frame = 0;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    const scale = Math.min(devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale)) {
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (moving && previous) phase += Math.min(time - previous, 50) * .0002;
    previous = time;
    const unit = Math.min(width / 4.9, height / 3.7);
    function point(u,v) {
      const twist = 1.5 * Math.sin(u * 1.65 + phase) + .55;
      const x = u * 1.64, y = v * Math.cos(twist), z = v * Math.sin(twist) + .6 * Math.sin(u * 2.8 + phase);
      return [width * .5 + unit * (x + y * .54), height * .46 + unit * (.29 * x + .49 * y - .95 * z)];
    }
    function line(f,n,color,weight) {
      ctx.beginPath();
      for (let i=0;i<=n;i++) {const [x,y]=f(i/n*2-1);if(i===0) ctx.moveTo(x,y);else ctx.lineTo(x,y);}
      ctx.strokeStyle=color;ctx.lineWidth=weight;ctx.stroke();
    }
    for(let j=0;j<=74;j++) {
      const v=j/37-1;
      const color=j>61?'rgba(253,191,125,.88)':'rgba(166,242,175,'+(.35+.55*j/74)+')';
      line(u=>point(u,v),100,color,j%8===0?1.2:.75);
    }
    for(let j=0;j<=58;j++) line(v=>point(j/29-1,v),32,'rgba(197,255,197,.22)',.7);
    if(moving && visible && !document.hidden) frame=requestAnimationFrame(draw);
  }
  function refresh() {
    if(frame) cancelAnimationFrame(frame);
    previous=0;
    toggle.textContent=moving?'Pause motion':'Play motion';
    draw(performance.now());
  }
  toggle.hidden=false;
  toggle.addEventListener('click',()=>{moving=!moving;refresh();});
  reduced.addEventListener('change',()=>{moving=!reduced.matches;refresh();});
  new ResizeObserver(refresh).observe(canvas);
  new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;refresh();}).observe(canvas);
  document.addEventListener('visibilitychange',refresh);
  refresh();
}
