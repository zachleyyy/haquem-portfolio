import { MathUtils } from 'three';
import { createDeskScene } from './desk.js';
import { createPerformance } from './performance.js';

const {clamp,lerp,smoothstep}=MathUtils;

export function startCharacterJourney(hero,portrait,pointer,isRunning){
  const desk=document.querySelector('.workshop-stage');
  const layout=desk.closest('.workshop-layout');
  const nav=document.querySelector('.masthead');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=document.createElement('canvas');
  canvas.className='character-journey';
  canvas.setAttribute('aria-hidden','true');
  document.body.append(canvas);

  let scene;
  try {scene=createDeskScene(canvas);}
  catch(error){canvas.remove();throw error;}

  const portraitPose=createPerformance();
  let frame,lastFrame,time=0,lastWidth=0,lastHeight=0;
  let needsLayout=true;
  let view;

  function measure(){
    const heroBounds=hero.getBoundingClientRect(),portraitBounds=portrait.getBoundingClientRect();
    const layoutBounds=layout.getBoundingClientRect(),deskBounds=desk.getBoundingClientRect();
    const viewportY=window.scrollY;
    const dock=nav.offsetHeight+20;
    const start=heroBounds.top+viewportY+Math.min(heroBounds.height*.11,105);
    const end=Math.max(start+1,layoutBounds.top+viewportY-dock);
    const amount=clamp((viewportY-start)/(end-start),0,1);
    const travel=smoothstep(amount,0,1);
    const lateral=smoothstep(amount,.10,.92);
    const pastStart=Math.max(0,viewportY-start);
    const pinDistance=pastStart-65*(1-Math.exp(-pastStart/65));
    const startingTop=portraitBounds.top+pinDistance;
    const destinationTop=amount===1?deskBounds.top:dock;
    const source={x:portraitBounds.left+portraitBounds.width/2,y:startingTop,w:portraitBounds.width,h:portraitBounds.height};
    const target={x:deskBounds.left+deskBounds.width/2,y:destinationTop,w:deskBounds.width,h:deskBounds.height};
    const maxWidth=Math.ceil(Math.max(source.w,target.w)/32)*32;
    const maxHeight=Math.ceil(Math.max(source.h,target.h)/32)*32;
    const orbit=lerp(.26,.88,clamp((viewportY-end)/Math.max(220,layoutBounds.height*.68),0,1));
    if(reducedMotion.matches){
      const atDesk=amount>=.66;
      return {box:atDesk?{...target,y:deskBounds.top}: {...source,y:portraitBounds.top},arrival:Number(atDesk),orbit:.48,maxWidth,maxHeight};
    }
    return {
      arrival:amount,orbit,maxWidth,maxHeight,
      box:{x:lerp(source.x,target.x,lateral), y:lerp(source.y,target.y,travel),
        w:lerp(source.w,target.w,travel), h:lerp(source.h,target.h,travel)}
    };
  }

  function draw(now){
    frame=undefined;
    if(document.hidden){lastFrame=undefined;return;}
    if(needsLayout){view=measure();needsLayout=false;}
    const {box,arrival,orbit,maxWidth,maxHeight}=view;
    const inView=box.y+box.h>0 && box.y<innerHeight;
    canvas.hidden=!inView;
    if(!inView){lastFrame=undefined;return;}

    const width=Math.max(1,Math.round(box.w)),height=Math.max(1,Math.round(box.h));
    if(width!==lastWidth || height!==lastHeight){
      canvas.style.width=width+'px';
      canvas.style.height=height+'px';
      scene.resize(width,height,maxWidth,maxHeight);
      lastWidth=width;lastHeight=height;
    }
    canvas.style.transform='translate3d('+Math.round(box.x-width/2)+'px,'+Math.round(box.y)+'px,0)';
    // Fade the lower edge before it rises into the viewport. Keep the desk legs
    // and shoes fully readable once the camera has finished pulling back.
    const entersViewport=1-smoothstep(box.y+height-innerHeight,0,height*.20);
    const inTransit=1-smoothstep(arrival,.68,.97);
    const blendDepth=height*lerp(.08,.24,entersViewport*inTransit);
    canvas.style.setProperty('--journey-blend',Math.round(blendDepth)+'px');
    canvas.style.setProperty('--desk-aura',(.24*smoothstep(arrival,.17,.88)).toFixed(3));
    if(lastFrame!==undefined && isRunning())time+=Math.min(.05,(now-lastFrame)/1000);
    lastFrame=now;
    const pose=portraitPose(time,pointer);
    scene.render(time,orbit,arrival,pose);
    if(isRunning())frame=requestAnimationFrame(draw);
  }
  function queueDraw(){
    needsLayout=true;
    if(frame===undefined)frame=requestAnimationFrame(draw);
  }
  document.body.classList.add('journey-active');
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  window.addEventListener('scroll',queueDraw,{...options,passive:true});
  window.addEventListener('resize',queueDraw,options);
  document.addEventListener('visibilitychange',queueDraw,options);
  reducedMotion.addEventListener('change',queueDraw,options);
  const resize=new ResizeObserver(queueDraw);
  resize.observe(hero);
  resize.observe(layout);
  queueDraw();
  return {
    refresh(){lastFrame=undefined;queueDraw();},
    stop(){
      listeners.abort();
      resize.disconnect();
      cancelAnimationFrame(frame);
      scene.dispose();
      canvas.remove();
      document.body.classList.remove('journey-active');
    },
    canvas
  };
}
