import {
  BoxGeometry, CapsuleGeometry, CircleGeometry, Group, MathUtils, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, OrthographicCamera, Quaternion, SphereGeometry, Vector3
} from 'three';
import { createPortraitRig, createStudio, portraitWidth } from './character.js';

const {lerp,smoothstep} = MathUtils;
const vec=(x,y,z)=>new Vector3(x,y,z);
const finish=(color,roughness=.55,metalness=.1)=>new MeshStandardMaterial({color,roughness,metalness});
const graphite=finish(0x292430,.6,.3);
const suit=finish(0x1c1b22,.75);
const skin=finish(0xc08261,.6);
const worktop=finish(0x81748b,.52,.18);
const hardware=finish(0x24202b,.43,.4);
const keycap=finish(0x695779,.5);
const glow=color=>new MeshBasicMaterial({color});
const lightViolet=glow(0xd6a0ff), violet=glow(0x9d59f4), softViolet=glow(0x6336a4);
const sphere=new SphereGeometry(1,24,16);
const capsule=new CapsuleGeometry(.5,1,6,14);
const axis=vec(0,1,0);

function add(parent,geometry,material,position){
  const item=new Mesh(geometry,material);
  item.position.set(...position);
  parent.add(item);
  return item;
}
function box(parent,material,x,y,z,w,h,d){
  return add(parent,new BoxGeometry(w,h,d),material,[x,y,z]);
}
function oval(parent,material,x,y,z,w,h,d){
  const item=add(parent,sphere,material,[x,y,z]);item.scale.set(w,h,d);return item;
}
function limb(parent,material,start,end,thickness){
  const item=add(parent,capsule,material,[0,0,0]),direction=new Vector3(),rotation=new Quaternion();
  const shape=()=>{
    direction.subVectors(end,start);
    item.position.copy(start).addScaledVector(direction,.5);
    item.scale.set(thickness,direction.length()*.6,thickness);
    item.quaternion.copy(rotation.setFromUnitVectors(axis,direction.normalize()));
  };
  shape();
  return shape;
}
function addDesk(scene){
  box(scene,worktop,.24,-1.70,1.94,4.12,.15,1.93);
  box(scene,violet,.24,-1.76,2.905,3.96,.019,.012);
  for(const x of [-1.58,2.04]){
    box(scene,graphite,x,-2.91,1.92,.16,2.30,.51);
    box(scene,hardware,x,-4.07,1.91,.34,.12,1.70);
  }
  const keyboard=new Group();
  keyboard.position.set(-.11,-1.594,1.53);scene.add(keyboard);
  box(keyboard,hardware,0,0,0,1.52,.07,.51);
  for(let row=0;row<4;row++){
    for(let column=0;column<12;column++){
      const isAccent=(row+column*3)%11===0;
      box(keyboard,isAccent ? violet : keycap,-.646+column*.117,.047,-.171+row*.112,.094,.032,.082);
    }
  }
  const display=new Group();
  display.position.set(.51,-.68,2.54);display.rotation.y=-.08;scene.add(display);
  box(display,graphite,0,0,0,1.91,1.04,.155);
  box(display,softViolet,0,-.36,.079,1.67,.009,.006);
  box(display,glow(0x1e142e),0,0,-.079,1.79,.91,.013);
  box(display,violet,-.23,.19,-.091,.12,.029,.008);
  for(let i=0;i<6;i++){
    box(display,i===2 ? lightViolet : softViolet,-.42+i*.064,.091+i*.05,-.093,.026,.10+i*.033,.006);
  }
  box(display,hardware,0,-.69,.07,.16,.53,.16);
  box(display,graphite,0,-.91,.07,.79,.08,.44);
  box(scene,graphite,-1.33,-1.53,2.04,.27,.18,.22);
  box(scene,softViolet,-1.33,-1.57,2.162,.22,.014,.012);
}
function addSeatedBody(scene,chair,arms){
  oval(chair,graphite,0,-2.49,-.10,.75,.14,.80);
  oval(chair,graphite,0,-1.65,-.70,.79,.94,.17);
  box(chair,hardware,0,-3.25,-.18,.18,1.45,.18);
  box(chair,hardware,0,-3.96,-.18,1.69,.13,.23);
  box(chair,hardware,0,-3.94,-.18,.23,.13,1.61);
  for(const side of [-1,1]){
    const hip=vec(side*.44,-2.30,-.19),knee=vec(side*.49,-2.57,1.12),ankle=vec(side*.49,-3.88,1.20);
    limb(scene,suit,hip,knee,.56);
    limb(scene,suit,knee,ankle,.49);
    oval(scene,hardware,side*.49,-4.00,1.36,.32,.17,.49);
    oval(scene,graphite,side*.49,-4.09,1.40,.325,.078,.51);
  }
  return [-1,1].map(side=>{
    const shoulder=vec(side*.81,-1.43,.10), elbow=vec(side*.72,-1.80,.69), wrist=vec(side*.37,-1.45,1.40);
    const upper=limb(arms,suit,shoulder,elbow,.44);
    const bend=limb(arms,suit,elbow,wrist,.34);
    const hand=new Group();arms.add(hand);
    oval(hand,skin,0,0,.115,.16,.083,.21);
    const fingers=Array.from({length:4},(_,i)=>{
      const finger=oval(hand,skin,(i-1.5)*.065,-.015,.24,.037,.04,.124-(i===3?.027:0));
      return finger;
    });
    return (time,typing=1)=>{
      const phase=time*8+side*1.7;
      elbow.set(side*lerp(.89,.72,typing),lerp(-2.03,-1.80,typing),lerp(.16,.69,typing));
      upper();
      wrist.set(lerp(side*.81,side*.38+.085*Math.sin(time*2.25+side),typing),
        lerp(-2.52,-1.44+.052*Math.sin(phase),typing),
        lerp(.20,1.39+.06*Math.sin(time*3.1+side),typing));
      bend();
      hand.position.copy(wrist);
      hand.rotation.y=-side*.14;
      fingers.forEach((digit,index)=>{
        digit.rotation.x=.25+.43*Math.max(0,Math.sin(phase+index*1.52));
        digit.position.y=-.024-.036*Math.max(0,Math.sin(phase+index*1.52));
      });
    };
  });
}
export function createDeskScene(canvas){
  const {renderer,scene}=createStudio(canvas);
  const camera=new OrthographicCamera(-3.85,3.85,3.85,-3.85,.1,35);
  const pose=createPortraitRig(scene,.76);
  const seated=new Group(),furniture=new Group();
  scene.add(seated,furniture);
  const chair=new Group();
  seated.add(chair);
  const arms=new Group();
  scene.add(arms);
  const hands=addSeatedBody(seated,chair,arms);
  addDesk(furniture);
  // Flat contact shadow places the furniture on a shared floor without drawing a background plane.
  for(let i=0;i<7;i++){
    const shadow=add(scene,new CircleGeometry(1,40),new MeshBasicMaterial({color:0x08050b,transparent:true,opacity:.067,depthWrite:false}),[.12,-4.185+i*.001,1.15]);
    shadow.rotation.x=-Math.PI/2;
    shadow.scale.set(2.46-i*.175,1.94-i*.132,1);
  }
  let aspect=1,bufferW,bufferH;
  return {
    render(time,scroll,arrival=1,portrait,aboutEmphasis=0){
      const orbit=smoothstep(scroll,0,1);
      const travel=smoothstep(arrival,0,1);
      const setup=smoothstep(arrival,.18,.86);
      const halfHeight=lerp(1.98,3.72,travel);
      camera.left=-halfHeight*aspect;
      camera.right=halfHeight*aspect;
      camera.top=halfHeight;
      camera.bottom=-halfHeight;
      camera.position.set(
        lerp(0,lerp(-6.8,-4.45,orbit),travel),
        lerp(.035,lerp(2.65,2.05,orbit),travel)+aboutEmphasis*.26,
        lerp(7,lerp(8.2,9.4,orbit),travel)
      );
      camera.lookAt(.22*travel,lerp(.015,-1.31,travel)+aboutEmphasis*.26,1.03*travel);
      camera.zoom=lerp(1,lerp(1.02,1.06,orbit),travel)+aboutEmphasis*.045;
      camera.updateProjectionMatrix();

      const atDesk={yaw:.14+.055*Math.sin(time*1.1),pitch:.18+.035*Math.sin(time*1.6),
        roll:.025*Math.sin(time),blink:Math.pow(Math.max(0,1-Math.abs(time%4.6-3.7)/.13),2),
        smile:.42+.17*Math.sin(time*.57),curious:0,surprise:0,gazeX:.33,gazeY:-.34};
      if(portrait){
        for(const key of Object.keys(atDesk))atDesk[key]=lerp(portrait[key],atDesk[key],travel);
      }
      pose(atDesk,lerp(portraitWidth,.76,travel));
      seated.visible=arrival>0;
      chair.position.y=lerp(-1.35,0,smoothstep(arrival,.10,.62));
      furniture.visible=setup>0;
      furniture.position.y=lerp(-3.2,0,setup);
      hands.forEach(type=>type(time,setup));
      renderer.render(scene,camera);
    },
    resize(width=canvas.clientWidth,height=canvas.clientHeight,pixelWidth=width,pixelHeight=height){
      if(pixelWidth!==bufferW || pixelHeight!==bufferH){
        renderer.setSize(pixelWidth,pixelHeight,false);
        bufferW=pixelWidth;bufferH=pixelHeight;
      }
      aspect=width/Math.max(1,height);
    },
    dispose(){renderer.dispose();}
  };
}
