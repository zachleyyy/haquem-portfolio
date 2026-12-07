import { createDeskScene } from './desk.js';

export function startWorkshop() {
  const section=document.querySelector('#skills');
  const figure=section.querySelector('.workshop-stage');
  const canvas=figure.querySelector('canvas');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let scene,frame,previous,visible=false,scroll=.35,time=0,failed=false;

  function syncScroll(){
    if(!visible)return;
    const bounds=section.getBoundingClientRect();
    scroll=Math.max(0,Math.min(1,(innerHeight-bounds.top)/(innerHeight+bounds.height)));
    if(reducedMotion.matches)refresh();
  }
  function draw(now){
    frame=undefined;
    if(!scene || !visible || document.hidden)return;
    if(previous!==undefined && !reducedMotion.matches)time+=Math.min(.05,(now-previous)/1000);
    previous=now;
    scene.render(time,reducedMotion.matches ? .48 : scroll);
    if(!reducedMotion.matches)frame=requestAnimationFrame(draw);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    previous=undefined;
    frame=requestAnimationFrame(draw);
  }
  const resize=new ResizeObserver(()=>{
    if(scene){scene.resize();refresh();}
  });
  function stop(){
    failed=true;
    cancelAnimationFrame(frame);
    resize.disconnect();
    observer.disconnect();
    scene=undefined;
    figure.classList.remove('ready');
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting;
    if(visible && !scene && !failed){
      try {
        scene=createDeskScene(canvas);
        scene.resize();
        scene.render(time,.35);
        figure.classList.add('ready');
        resize.observe(canvas);
      } catch {stop();return;}
    }
    syncScroll();
    refresh();
  },{rootMargin:'80px'});
  observer.observe(figure);
  window.addEventListener('scroll',syncScroll,{passive:true});
  window.addEventListener('resize',syncScroll);
  document.addEventListener('visibilitychange',refresh);
  reducedMotion.addEventListener('change',refresh);
  canvas.addEventListener('webglcontextlost',stop,{once:true});
}
