import { MathUtils } from 'three';
import { createPerformance } from './performance.js';

const {clamp,lerp,smoothstep}=MathUtils;
function rect(bounds,y=bounds.top){
  return {x:bounds.left+bounds.width/2,y,w:bounds.width,h:bounds.height};
}
function mixRect(from,to,amount){
  return {x:lerp(from.x,to.x,amount),y:lerp(from.y,to.y,amount),
    w:lerp(from.w,to.w,amount),h:lerp(from.h,to.h,amount)};
}

export async function startCharacterJourney(hero,portrait,pointer,isRunning,createScene){
  const about=document.querySelector('#about');
  const aboutPortrait=about.querySelector('.profile-character');
  const skills=document.querySelector('#skills');
  const desk=skills.querySelector('.workshop-stage');
  const layout=desk.closest('.workshop-layout');
  const nav=document.querySelector('.masthead');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  const stacked=matchMedia('(max-width: 740px)');
  const canvas=document.createElement('canvas');
  canvas.className='character-journey';
  canvas.setAttribute('aria-hidden','true');
  document.body.append(canvas);

  let scene;
  try {scene=await createScene(canvas);}
  catch(error){canvas.remove();throw error;}

  const portraitPose=createPerformance();
  let frame,lastFrame,lastScroll,time=0,lastWidth=0,lastHeight=0;
  let needsLayout=true,view,target;

  function measure(){
    const home=portrait.getBoundingClientRect();
    const profile=aboutPortrait.getBoundingClientRect();
    const studio=desk.getBoundingClientRect();
    const workshop=layout.getBoundingClientRect();
    const aboutBounds=about.getBoundingClientRect();
    const skillsBounds=skills.getBoundingClientRect();
    const viewportY=window.scrollY, dock=nav.offsetHeight+20;
    const start=hero.getBoundingClientRect().top+viewportY+Math.min(hero.offsetHeight*.13,115);
    const profileStart=aboutBounds.top+viewportY;
    const arriveAbout=Math.max(start+1,profileStart-nav.offsetHeight-15);
    const arriveDesk=viewportY+skillsBounds.top-innerHeight*.30;
    const leaveAbout=Math.min(arriveDesk-innerHeight*.22, Math.max(
      arriveAbout+innerHeight*.16, aboutBounds.bottom+viewportY-innerHeight*.98
    ));
    const reading=smoothstep(viewportY,start,arriveAbout);
    const arrival=smoothstep(viewportY,leaveAbout,Math.max(leaveAbout+1,arriveDesk));
    const orbit=lerp(.21,.72,smoothstep(viewportY,arriveDesk,arriveDesk+Math.max(230,workshop.height*.68)));
    const maxWidth=Math.ceil(Math.max(home.width,profile.width,studio.width)/32)*32;
    const maxHeight=Math.ceil(Math.max(home.height,profile.height,studio.height)/32)*32;

    if(reducedMotion.matches && !isRunning()){
      const destination=viewportY>=arriveDesk?studio:viewportY>=arriveAbout?profile:home;
      return {box:rect(destination),arrival:Number(destination===studio),opacity:1,reading,orbit:.48,maxWidth,maxHeight};
    }

    if (stacked.matches) {
      const deskEntry=viewportY+studio.top-innerHeight*.96;
      if (viewportY < deskEntry) {
        return {box:rect(home),arrival:0,opacity:1,reading:0,orbit,maxWidth,maxHeight};
      }
      const landing=smoothstep(viewportY,deskEntry,deskEntry+innerHeight*.36);
      return {box:rect(studio),arrival:landing,opacity:landing,reading:1,orbit,maxWidth,maxHeight};
    }

    // Both endpoints are viewport compositions. A slot farther down the page
    // must never pull the actor below the fold halfway through a camera move.
    const homeAtRest=home.top+viewportY;
    const profileTop=profile.top+viewportY-arriveAbout;
    const aboutY=Math.max(dock*.83,profileTop);
    const studioAtRest=dock;
    const toDesk=rect(studio,studioAtRest);
    const homeY=homeAtRest-Math.min(viewportY,start)*.16;
    const aboutBox=rect(profile,aboutY);
    const portraitBox=mixRect(rect(home,homeY),aboutBox,reading);
    const box=viewportY < arriveDesk ? mixRect(portraitBox,toDesk,arrival) : rect(studio,Math.min(studio.top,dock));
    return {box,arrival,opacity:1,reading,orbit,maxWidth,maxHeight};
  }

  function draw(now){
    frame=undefined;
    if(document.hidden){lastFrame=undefined;return;}
    const delta=lastFrame===undefined?0:Math.min(.1,(now-lastFrame)/1000);
    const running=isRunning();
    const scroll=window.scrollY;
    if(needsLayout){
      target=measure();
      needsLayout=false;
      if(!view || !running || reducedMotion.matches || Math.abs(scroll-lastScroll)>innerHeight*.9)view=target;
    }
    lastScroll=scroll;
    if(view!==target){
      const movement=Math.hypot(view.box.x-target.box.x,view.box.y-target.box.y,view.box.w-target.box.w,view.box.h-target.box.h);
      const remaining=Math.abs(view.arrival-target.arrival)+Math.abs(view.reading-target.reading)+Math.abs(view.orbit-target.orbit)+Math.abs(view.opacity-target.opacity);
      if(movement<.4 && remaining<.001)view=target;
      else {
        // Catch up after each scroll input without changing the document's own scroll speed.
        const ease=1-Math.exp(-delta/.030);
        view={...target,box:mixRect(view.box,target.box,ease),arrival:lerp(view.arrival,target.arrival,ease),
          reading:lerp(view.reading,target.reading,ease),opacity:lerp(view.opacity,target.opacity,ease),orbit:lerp(view.orbit,target.orbit,ease)};
      }
    }
    const {box,arrival,reading,orbit,maxWidth,maxHeight,opacity}=view;
    const inView=box.y+box.h>0 && box.y<innerHeight;
    canvas.hidden=!inView;
    if(!inView && view===target){lastFrame=undefined;return;}

    const width=Math.max(1,Math.round(box.w)),height=Math.max(1,Math.round(box.h));
    if(width!==lastWidth || height!==lastHeight){
      canvas.style.width=width+'px';
      canvas.style.height=height+'px';
      scene.resize(width,height,maxWidth,maxHeight);
      lastWidth=width;lastHeight=height;
    }
    canvas.style.opacity=opacity.toFixed(3);
    canvas.style.transform='translate3d('+(box.x-width/2).toFixed(2)+'px,'+box.y.toFixed(2)+'px,0)';
    const enters=1-smoothstep(box.y+height-innerHeight,0,height*.20);
    const inTransit=1-smoothstep(arrival,.62,.96);
    canvas.style.setProperty('--journey-blend',(height*lerp(.09,.29,enters*inTransit)).toFixed(1)+'px');
    canvas.style.setProperty('--desk-aura',(.24*smoothstep(arrival,.12,.86)).toFixed(3));
    if(running)time+=Math.min(.05,delta);
    lastFrame=now;
    if(inView){
      const aboutGaze=reading*(1-arrival);
      const pose=portraitPose(time,{x:lerp(pointer.x,.21,aboutGaze),y:lerp(pointer.y,-.04,aboutGaze)});
      scene.render(time,orbit,arrival,pose,aboutGaze);
    }
    if(running || view!==target)frame=requestAnimationFrame(draw);
  }

  function queueDraw(){
    needsLayout=true;
    if(frame===undefined)frame=requestAnimationFrame(draw);
  }
  // Leave the poster in place until the renderer has painted its first frame.
  try {draw(performance.now());}
  catch(error){
    scene.dispose();
    canvas.remove();
    throw error;
  }
  document.body.classList.add('journey-active');
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  window.addEventListener('scroll',queueDraw,{...options,passive:true});
  window.addEventListener('resize',queueDraw,options);
  document.addEventListener('visibilitychange',queueDraw,options);
  reducedMotion.addEventListener('change',queueDraw,options);
  const resize=new ResizeObserver(queueDraw);
  resize.observe(hero);resize.observe(about);resize.observe(layout);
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
