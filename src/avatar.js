import { Mesh, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, Texture, WebGLRenderer } from 'three';

const stage = document.querySelector('.portrait-stage');
const figure = stage.querySelector('.portrait');
const poster = figure.querySelector('.portrait-image');
const button = stage.querySelector('#motion');
const roles = [...stage.querySelectorAll('.role')];
const clock = { seconds: 0, frame: 0, last: 0 };
let running = true;
let onScreen = true;
let renderPortrait;
let roleIndex = 0;
let nextRole = 3.8;
let nextNamePulse = 7;
const pointer = { x: 0, y: 0 };

function splitLetters(line) {
  const fragment = document.createDocumentFragment();
  for (const character of line.textContent) {
    const span = document.createElement('span');
    span.className = 'letter';
    span.textContent = character;
    fragment.append(span);
  }
  line.replaceChildren(fragment);
}
const nameLines = [...stage.querySelectorAll('.name-line')];
[...nameLines, ...roles].forEach(splitLetters);

function animateLine(line, pulse = false) {
  const frames = pulse
    ? [{fontWeight:700}, {fontWeight:410, offset:.4}, {fontWeight:700}]
    : [{transform:'translateY(.25em)',opacity:.12,fontWeight:350}, {transform:'translateY(0)',opacity:1,fontWeight:700}];
  [...line.children].forEach((letter, index) => {
    letter.animate(frames, {
      duration:pulse ? 1050 : 520, delay:index*(pulse ? 50 : 23), easing:'cubic-bezier(.2,.7,.25,1)', fill:'backwards'
    });
  });
}
function updateTitles() {
  if (clock.seconds >= nextRole) {
    roles[roleIndex].hidden = true;
    roleIndex = (roleIndex + 1) % roles.length;
    roles[roleIndex].hidden = false;
    animateLine(roles[roleIndex]);
    nextRole = clock.seconds + 3.8;
  }
  if (clock.seconds >= nextNamePulse) {
    nameLines.forEach(line => animateLine(line,true));
    nextNamePulse = clock.seconds + 7;
  }
}
function tick(time) {
  clock.frame = 0;
  if (!running || !onScreen || document.hidden) return;
  if (clock.last) clock.seconds += Math.min((time-clock.last)/1000,.12);
  clock.last = time;
  updateTitles();
  renderPortrait?.(clock.seconds);
  clock.frame = requestAnimationFrame(tick);
}
function refresh() {
  cancelAnimationFrame(clock.frame);
  clock.last = 0;
  clock.frame = requestAnimationFrame(tick);
}
button.hidden = false;
button.addEventListener('click', () => {
  running = !running;
  stage.classList.toggle('is-paused', !running);
  const label = running ? 'Pause animations' : 'Play animations';
  button.setAttribute('aria-label',label);
  button.title = label;
  button.querySelector('span').textContent = running ? 'Pause motion' : 'Play motion';
  button.querySelector('img').src = running ? 'assets/icons/pause.svg' : 'assets/icons/play.svg';
  // Leave the complete title readable even when pause is pressed during its entrance.
  if (!running) {
    stage.querySelectorAll('.letter').forEach(letter =>
      letter.getAnimations().forEach(animation => animation.finish()));
  }
  refresh();
});
stage.addEventListener('pointermove', event => {
  if(event.pointerType==='touch') return;
  const rect=stage.getBoundingClientRect();
  pointer.x=(event.clientX-rect.left)/rect.width*2-1;
  pointer.y=1-(event.clientY-rect.top)/rect.height*2;
});
stage.addEventListener('pointerleave',()=>{pointer.x=0;pointer.y=0;});
new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;refresh();}).observe(stage);
document.addEventListener('visibilitychange',refresh);
nameLines.forEach(line=>animateLine(line));
animateLine(roles[0]);
refresh();

// The head has a curved depth mesh; the shoulders stay anchored as it turns.
async function preparePortrait() {
  await poster.decode();
  const canvas=figure.querySelector('canvas');
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));
  const scene=new Scene();
  const camera=new OrthographicCamera(-1,1,1,-1,.1,12);
  camera.position.z=4;
  const portrait=new Texture(poster);
  portrait.needsUpdate=true;
  const uniforms={
    portrait:{value:portrait}, eyelids:{value:portrait}, blink:{value:0},
    yaw:{value:0}, pitch:{value:0}, roll:{value:0}, breath:{value:0}
  };
  const material=new ShaderMaterial({
    transparent:true, uniforms,
    vertexShader:`
      varying vec2 imageUV;
      uniform float yaw,pitch,roll,breath;
      void main() {
        imageUV=uv;
        vec3 p=position;
        float head=smoothstep(-.67,-.26,p.y);
        vec2 dome=(p.xy-vec2(-.015,.23))/vec2(.67,.85);
        float depth=.52*sqrt(max(0.,1.-dot(dome,dome)));
        vec2 nose=(p.xy-vec2(-.024,.021))/vec2(.14,.16);
        depth+=.14*exp(-dot(nose,nose));
        float yrot=yaw*head, xrot=pitch*head, zrot=roll*head;
        vec3 r=vec3(p.x,p.y+.47,depth);
        r.xz=mat2(cos(yrot),-sin(yrot),sin(yrot),cos(yrot))*r.xz;
        r.yz=mat2(cos(xrot),-sin(xrot),sin(xrot),cos(xrot))*r.yz;
        r.xy=mat2(cos(zrot),sin(zrot),-sin(zrot),cos(zrot))*r.xy;
        r.y-=.47;
        r.y+=breath*smoothstep(-1.,-.3,p.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(r,1.);
      }`,
    fragmentShader:`
      varying vec2 imageUV;
      uniform sampler2D portrait,eyelids;
      uniform float blink;
      void main(){
        vec4 base=texture2D(portrait,imageUV);
        vec4 lid=texture2D(eyelids,imageUV);
        gl_FragColor=vec4(mix(base.rgb,lid.rgb,lid.a*blink),base.a);
      }`
  });
  scene.add(new Mesh(new PlaneGeometry(2,2,100,100),material));
  let x=0,y=0,hasLids=false;
  const lids = new Image();
  lids.onload=()=>{const tex=new Texture(lids);tex.needsUpdate=true;uniforms.eyelids.value=tex;hasLids=true;};
  lids.src='assets/haquem-studio-blink.webp';
  renderPortrait=t=>{
    x+=(pointer.x-x)*.075;y+=(pointer.y-y)*.075;
    uniforms.yaw.value=Math.sin(t*.78)*.11+x*.24;
    uniforms.pitch.value=Math.sin(t*.92+.4)*.042+y*.095;
    uniforms.roll.value=Math.sin(t*.7)*.023+x*.013;
    uniforms.breath.value=.012*Math.sin(t*1.5);
    const nearBlink=Math.abs((t%4.65)-3.4);
    uniforms.blink.value=hasLids ? 1-Math.min(1,Math.max(0,(nearBlink-.035)/.095)) : 0;
    renderer.render(scene,camera);
  };
  function resize() {
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
    renderPortrait?.(clock.seconds);
  }
  new ResizeObserver(resize).observe(figure);
  canvas.addEventListener('webglcontextlost',()=>{
    renderPortrait=undefined;
    figure.classList.remove('ready');
  });
  resize();
  figure.classList.add('ready');
}
preparePortrait().catch(()=>figure.classList.remove('ready'));
