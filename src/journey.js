import { MathUtils } from 'three';
import { createDeskScene } from './desk.js';
import { createPerformance } from './performance.js';

const {clamp,lerp,smoothstep}=MathUtils;
function rect(bounds,y=bounds.top){
  return {x:bounds.left+bounds.width/2,y,w:bounds.width,h:bounds.height};
}
function mixRect(from,to,amount){
  return {x:lerp(from.x,to.x,amount),y:lerp(from.y,to.y,amount),
    w:lerp(from.w,to.w,amount),h:lerp(from.h,to.h,amount)};
}

export function startCharacterJourney(hero,portrait,pointer,isRunning){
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
  try {scene=createDeskScene(canvas);}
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
    const arriveDesk=viewportY+Math.max(skillsBounds.top-dock,workshop.top-dock-innerHeight*.14);
    const leaveAbout=Math.min(
      aboutBounds.bottom+viewportY-innerHeight*(stacked.matches ? .48 : .42),
      arriveDesk-innerHeight*.19
    );
    const reading=smoothstep(viewportY,start,arriveAbout);
    const arrival=smoothstep(viewportY,leaveAbout,Math.max(leaveAbout+1,arriveDesk));
    const orbit=lerp(.21,.72,smoothstep(viewportY,arriveDesk,arriveDesk+Math.max(230,workshop.height*.68)));
    const maxWidth=Math.ceil(Math.max(home.width,profile.width,studio.width)/32)*32;
    const maxHeight=Math.ceil(Math.max(home.height,profile.height,studio.height)/32)*32;

    if(reducedMotion.matches){
      const destination=viewportY>=arriveDesk?studio:viewportY>=arriveAbout?profile:home;
      return {box:rect(destination),arrival:Number(destination===studio),opacity:1,reading,orbit:.48,maxWidth,maxHeight};
    }

    const lifted=Math.max(0,viewportY-start);
    const heroY=home.top+lifted-68*(1-Math.exp(-lifted/68));
    const profileY=stacked.matches?profile.top:Math.max(dock,profile.top);
    const restingProfile=profile.top+viewportY-arriveAbout;
    const aboutY=reading===1 ? profileY : stacked.matches ? restingProfile : Math.max(dock,restingProfile);
    const aboutBox=rect(profile,aboutY);
    if(stacked.matches){
      // The narrow layout places the text between the two visuals. Follow the
      // content on the way out and reveal the desk as its own slot enters.
      const deskEntry=viewportY+studio.top-innerHeight*.86;
      const deskArrival=smoothstep(viewportY,deskEntry,deskEntry+innerHeight*.38);
      if(viewportY>=deskEntry){
        const opacity=smoothstep(viewportY,deskEntry,deskEntry+innerHeight*.12);
        return {box:rect(studio,studio.top+36*(1-deskArrival)),arrival:deskArrival,opacity,reading,orbit,maxWidth,maxHeight};
      }
      const opacity=1-smoothstep(viewportY,deskEntry-innerHeight*.15,deskEntry);
      return {box:mixRect(rect(home,heroY),aboutBox,reading),arrival:0,opacity,reading,orbit,maxWidth,maxHeight};
    }
    const leaving=smoothstep(viewportY,arriveDesk,arriveDesk+innerHeight*.16);
    const deskY=lerp(Math.max(dock,studio.top),studio.top,leaving);
    const from=arrival>0 ? aboutBox : mixRect(rect(home,heroY),aboutBox,reading);
    return {box:mixRect(from,rect(studio,deskY),arrival),arrival,opacity:1,reading,orbit,maxWidth,maxHeight};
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
        const ease=1-Math.exp(-delta/.058);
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
  document.body.classList.add('journey-active');
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  window.addEventListener('scroll',queueDraw,{...options,passive:true});
  window.addEventListener('resize',queueDraw,options);
  document.addEventListener('visibilitychange',queueDraw,options);
  reducedMotion.addEventListener('change',queueDraw,options);
  const resize=new ResizeObserver(queueDraw);
  resize.observe(hero);resize.observe(about);resize.observe(layout);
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
