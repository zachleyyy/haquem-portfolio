import { MathUtils } from 'three';
import { createDeskScene } from './desk.js';
import { createPerformance } from './performance.js';

const {clamp,lerp,smoothstep}=MathUtils;

export function startCharacterJourney(hero,portrait,pointer,isRunning){
  const about=document.querySelector('#about');
  const aboutPortrait=about.querySelector('.profile-character');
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
    const heroBounds=hero.getBoundingClientRect();
    const home=portrait.getBoundingClientRect();
    const profile=aboutPortrait.getBoundingClientRect();
    const studio=desk.getBoundingClientRect();
    const workshop=layout.getBoundingClientRect();
    const viewportY=window.scrollY, dock=nav.offsetHeight+20;
    const start=heroBounds.top+viewportY+Math.min(heroBounds.height*.11,105);
    const arriveAbout=profile.top+viewportY-dock;
    const arriveDesk=workshop.top+viewportY-dock;
    const leaveAbout=arriveAbout+Math.min(185,profile.height*.36);
    const reading=smoothstep(viewportY,start,Math.max(start+1,arriveAbout));
    const arrival=clamp((viewportY-leaveAbout)/Math.max(1,arriveDesk-leaveAbout),0,1);
    const orbit=lerp(.26,.88,clamp((viewportY-arriveDesk)/Math.max(220,workshop.height*.68),0,1));
    const maxWidth=Math.ceil(Math.max(home.width,profile.width,studio.width)/32)*32;
    const maxHeight=Math.ceil(Math.max(home.height,profile.height,studio.height)/32)*32;

    function box(bounds,y){
      return {x:bounds.left+bounds.width/2,y,w:bounds.width,h:bounds.height};
    }
    function move(from,to,amount){
      return {x:lerp(from.x,to.x,amount),y:lerp(from.y,to.y,amount),
        w:lerp(from.w,to.w,amount),h:lerp(from.h,to.h,amount)};
    }
    function easePin(distance){
      return distance-65*(1-Math.exp(-distance/65));
    }

    if(reducedMotion.matches){
      const atDesk=viewportY>=arriveDesk;
      const useAbout=viewportY>=arriveAbout;
      const destination=atDesk?studio:useAbout?profile:home;
      return {box:box(destination,destination.top),arrival:Number(atDesk),reading,orbit:.48,maxWidth,maxHeight};
    }
    const heroBox=box(home,home.top+easePin(Math.max(0,viewportY-start)));
    const aboutBox=box(profile,reading<1?dock:profile.top);
    // The two destinations come from their layout slots, so fast jumps and reverse scrolling
    // traverse the same camera positions as a slow scroll.
    const between=move(heroBox,aboutBox,reading);
    between.y+=easePin(Math.max(0,viewportY-leaveAbout));
    const deskBox=box(studio,arrival===1?studio.top:dock);
    return {box:move(between,deskBox,smoothstep(arrival,0,1)),arrival,reading,orbit,maxWidth,maxHeight};
  }

  function draw(now){
    frame=undefined;
    if(document.hidden){lastFrame=undefined;return;}
    if(needsLayout){view=measure();needsLayout=false;}
    const {box,arrival,reading,orbit,maxWidth,maxHeight}=view;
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
    const blendDepth=height*lerp(.08,.27,entersViewport*inTransit);
    canvas.style.setProperty('--journey-blend',Math.round(blendDepth)+'px');
    canvas.style.setProperty('--desk-aura',(.24*smoothstep(arrival,.17,.88)).toFixed(3));
    if(lastFrame!==undefined && isRunning())time+=Math.min(.05,(now-lastFrame)/1000);
    lastFrame=now;
    const aboutGaze=reading*(1-arrival);
    const pose=portraitPose(time,{x:lerp(pointer.x,.22,aboutGaze),y:lerp(pointer.y,-.04,aboutGaze)});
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
  resize.observe(about);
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
