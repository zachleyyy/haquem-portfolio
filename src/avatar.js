import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const canvas = document.querySelector('#avatar');
const motion = document.querySelector('#motion');
const wave = document.querySelector('#wave');
const art = canvas.closest('figure');

function showPoster() {
  art.classList.remove('ready','still');
  wave.hidden=true;
  motion.hidden=false;
  motion.textContent='Pause motion';
  motion.onclick=()=>{
    const paused=art.classList.toggle('still');
    motion.textContent=paused?'Play motion':'Pause motion';
  };
}

function start() {
  const renderer = new T.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(31, 1, .1, 30);
  camera.position.set(0, .65, 7.6);
  camera.lookAt(0, .34, 0);
  scene.add(new T.HemisphereLight(0xfff4df,0x656079,1.6));
  function light(color, intensity, x,y,z) {
    const lamp = new T.DirectionalLight(color, intensity);
    lamp.position.set(x,y,z);scene.add(lamp);
  }
  light(0xffe6b4,3.4,-3,5,4);
  light(0x70e6cb,2.6,4,1,2);
  light(0xff9670,4,2,3,-3);
  const paint = (color,metalness=.12,roughness=.38) => new T.MeshStandardMaterial({color,metalness,roughness});
  const enamel=paint(0xf3d9ae), edge=paint(0xb39c76), charcoal=paint(0x162c2a), glass=paint(0x122e30,.34,.18);
  const clay=paint(0xde582e), seam=paint(0x923f2d), sea=paint(0x2c7264), mint=paint(0xa8f5d5);
  const glow=new T.MeshStandardMaterial({color:0x9affe3,emissive:0x5df3bf,emissiveIntensity:1.4});
  function group(parent,x=0,y=0,z=0) {
    const g=new T.Group(); g.position.set(x,y,z); parent.add(g); return g;
  }
  function mesh(parent,geo,mat,x,y,z) {
    const m=new T.Mesh(geo,mat); m.position.set(x,y,z); parent.add(m);return m;
  }
  function box(p,m,x,y,z,w,h,d,r=.08) {
    return mesh(p,new RoundedBoxGeometry(w,h,d,4,r),m,x,y,z);
  }
  const sphere=new T.SphereGeometry(1,40,28);
  function oval(p,m,x,y,z,w,h,d) {
    const o=mesh(p,sphere,m,x,y,z);o.scale.set(w,h,d);return o;
  }
  function line(p,m,coords,r) {
    const path=new T.CatmullRomCurve3(coords.map(c=>new T.Vector3(...c)));
    return mesh(p,new T.TubeGeometry(path,18,r,8,false),m,0,0,0);
  }
  const body=group(scene,0,-.14,0);
  body.rotation.y=-.17;
  box(body,sea,0,-.69,0,1.72,1.38,1.05,.29);
  box(body,charcoal,0,-.05,0,.7,.39,.67,.13);
  box(body,enamel,-.32,-.66,.535,.68,.41,.08,.055);
  // Tiny bar chart on the jacket pocket.
  [0,1,2,3].forEach((i)=>{const h=.07+i*.055;box(body,sea,-.52+i*.13,-.77+h/2,.586,.08,h,.032,.016);});
  for(const side of [-1,1]) {
    oval(body,sea,.91*side,-.59,-.02,.36,.59,.39).rotation.z=side*.26;
  }
  const hand=group(body,1.11,-.67,.17);
  hand.rotation.z=-.3;
  box(hand,clay,0,.28,0,.42,.78,.54,.15);
  box(hand,charcoal,0,.68,0,.36,.22,.45,.08);
  box(hand,enamel,0,1.01,0,.49,.59,.34,.14);
  for(let i=0;i<3;i++) {
    const finger=box(hand,enamel,(i-1)*.161,1.33-Math.abs(i-1)*.045,0,.149,.36,.24,.07);
    finger.rotation.z=(1-i)*.09;
  }
  oval(hand,enamel,-.25,1.01,.07,.13,.21,.13).rotation.z=.48;
  oval(body,charcoal,-1.06,-1.07,.1,.26,.21,.31);
  const head=group(body,0,.79,0);
  box(head,edge,0,0,-.06,1.92,1.55,1.28,.34);
  box(head,enamel,0,.025,.09,1.92,1.53,1.23,.34);
  box(head,charcoal,0,.015,.64,1.70,1.09,.23,.23);
  box(head,glass,0,.035,.739,1.58,.96,.14,.19);
  const eyes=[];
  for(const side of [-1,1]) {
    const eye=group(head,side*.36,.12,.826);eyes.push(eye);
    box(eye,glow,0,0,0,.225,.33,.053,.093);
    oval(head,charcoal,side*.948,.005,-.04,.165,.36,.33);
    oval(head,clay,side*1.047,.01,-.04,.12,.29,.26);
    oval(head,enamel,side*1.125,.01,-.04,.055,.15,.14);
    for(let i=0;i<3;i++) box(head,clay,side*(.46+i*.073),-.18,.815,.035,.045,.014,.008);
  }
  line(head,glow,[[-.17,-.145,.83],[-.07,-.213,.84],[.06,-.22,.84],[.18,-.14,.83]],.025);
  const cap=group(head,-.015,.69,-.025);cap.rotation.z=.08;
  const dome=mesh(cap,new T.SphereGeometry(1,48,24,0,Math.PI*2,0,Math.PI/2),clay,0,0,0);
  dome.scale.set(1.01,.68,.73);
  oval(cap,seam,0,.009,0,1.02,.07,.745);
  oval(cap,clay,-.06,.025,.59,1.03,.068,.54).rotation.z=.015;
  oval(cap,seam,0,.685,0,.084,.045,.079);
  for(const a of [-.85,.85,2.5]) {
    const pts=Array.from({length:9},(_,i)=>{const phi=.09+i*.17;return [1.012*Math.sin(phi)*Math.sin(a),.683*Math.cos(phi),.735*Math.sin(phi)*Math.cos(a)];});
    line(cap,seam,pts,.009);
  }
  // Embroidered three-bar mark, repeated on the pocket.
  for(let i=0;i<3;i++) box(cap,enamel,-.126+i*.106,.235+i*.036,.684-i*.008,.067,.12+i*.052,.034,.016).rotation.x=-.30;
  let moving=true, visible=true, tick=0, last=0, raf=0, greet=-10, tx=0,ty=0;
  function render(now) {
    raf=0;
    if(moving && last) tick+=Math.min((now-last)/1000,.05);
    last=now;
    // Greet on arrival and periodically thereafter. The button can start a fresh wave at any time.
    if(tick-greet>=10) greet=tick;
    const greeting=Math.max(0,1-(tick-greet)/2.4);
    const blink=Math.max(.08,Math.min(1,Math.abs(tick%4.4-3.8)*10));
    eyes.forEach(e=>{e.scale.y=blink;});
    body.position.y=-.14+Math.sin(tick*1.45)*.046;
    head.rotation.y=-.16+Math.sin(tick*.57)*.1+tx*.28;
    head.rotation.x=.015+Math.sin(tick*.78)*.045-ty*.14;
    head.rotation.z=.045+Math.sin(tick*1.02)*.035;
    hand.rotation.z=-.32+Math.sin(tick*1.3)*.075+Math.sin((tick-greet)*13)*greeting*.48;
    renderer.render(scene,camera);
    if(moving && visible && !document.hidden) raf=requestAnimationFrame(render);
  }
  function refresh() {
    cancelAnimationFrame(raf);last=0;
    motion.textContent=moving?'Pause motion':'Play motion';
    art.classList.toggle('still',!moving);
    render(performance.now());
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w || !h)return;
    camera.aspect=w/h;
    camera.position.z=Math.max(8.0,6.45/camera.aspect);
    camera.updateProjectionMatrix();renderer.setSize(w,h,false);refresh();
  }
  art.addEventListener('pointermove',e=>{const b=art.getBoundingClientRect();tx=(e.clientX-b.left)/b.width*2-1;ty=1-(e.clientY-b.top)/b.height*2;});
  art.addEventListener('pointerleave',()=>{tx=0;ty=0;});
  motion.onclick=()=>{moving=!moving;refresh();};
  wave.onclick=()=>{moving=true;greet=tick;refresh();};
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(canvas);
  document.addEventListener('visibilitychange',refresh);
  canvas.addEventListener('webglcontextlost',()=>{moving=false;cancelAnimationFrame(raf);showPoster();});
  resize();art.classList.add('ready');motion.hidden=false;wave.hidden=false;
}
try {start();} catch {showPoster();}
