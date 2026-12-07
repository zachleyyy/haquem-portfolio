import {
  ACESFilmicToneMapping, AmbientLight, BufferGeometry, CatmullRomCurve3, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Group, HemisphereLight, MathUtils, Mesh, MeshStandardMaterial,
  OrthographicCamera, Scene, SphereGeometry, TubeGeometry, Vector3, WebGLRenderer
} from 'three';

const pi = Math.PI;
const { clamp, lerp, smoothstep } = MathUtils;
const vec = (x,y,z) => new Vector3(x,y,z);
const material = (color, roughness=.58, metalness=0) => new MeshStandardMaterial({color,roughness,metalness,side:DoubleSide});
const skin=material(0xc08261,.6), innerEar=material(0xa96953), hair=material(0x211b23,.39);
const lock=material(0x261f28,.38), darkHair=material(0x211b21,.64), frame=material(0x27242c,.28,.23);
const suit=material(0x1c1b22,.75), lapel=material(0x29282f,.56), shirt=material(0xe3dfe5);
const tie=material(0x1a1920,.49), inside=material(0x522a2f), lip=material(0xb4745e), teeth=material(0xf5e9df);

const ball=new SphereGeometry(1,40,28);
function add(parent,geometry,mat) {
  const obj=new Mesh(geometry,mat); parent.add(obj); return obj;
}
function oval(parent,mat,at,scale) {
  const obj=add(parent,ball,mat);obj.position.set(...at);obj.scale.set(...scale);return obj;
}
function stroke(parent,mat,points,r,closed=false) {
  const curve=new CatmullRomCurve3(points.map(p=>vec(...p)),closed);
  return add(parent,new TubeGeometry(curve,Math.max(24,points.length*5),r,8,closed),mat);
}
// A rectangular parametric patch. Moving patches reuse vertex and index buffers.
function patch(parent,mat,cols,rows,sample) {
  const positions=new Float32Array((cols+1)*(rows+1)*3), indices=[];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b=a+cols+1;indices.push(a,a+1,b,b,a+1,b+1);
  }
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new Float32BufferAttribute(positions,3));geometry.setIndex(indices);
  const obj=add(parent,geometry,mat);
  function update(){
    const attr=geometry.attributes.position;
    for(let j=0,k=0;j<=rows;j++)for(let i=0;i<=cols;i++,k++){
      const p=sample(i/cols,j/rows);attr.setXYZ(k,p[0],p[1],p[2]);
    }
    attr.needsUpdate=true;geometry.computeVertexNormals();
  }
  update();obj.frustumCulled=false;
  return {obj,update};
}
// A stack of elliptical sections describes each solid. Cubic interpolation rounds the jaw and shoulders.
function section(profile,y){
  let i=0;while(i<profile.length-2 && y>profile[i+1][0])i++;
  const a=profile[i],b=profile[i+1],prev=profile[Math.max(0,i-1)],next=profile[Math.min(profile.length-1,i+2)];
  const d=b[0]-a[0],f=clamp((y-a[0])/d,0,1),f2=f*f,f3=f2*f;
  return [1,2,3].map(k=>(2*f3-3*f2+1)*a[k]+(f3-2*f2+f)*d*(b[k]-prev[k])/(b[0]-prev[0])
    +(-2*f3+3*f2)*b[k]+(f3-f2)*d*(next[k]-a[k])/(next[0]-a[0]));
}
const face=[
  [-.88,.018,.12,.18],[-.82,.31,.34,.17],[-.68,.50,.48,.11],[-.45,.67,.60,.065],
  [-.12,.75,.67,.03],[.21,.805,.71,.015],[.52,.82,.735,0],[.94,.79,.72,-.025],
  [1.30,.66,.63,-.06],[1.57,.34,.39,-.07],[1.67,.015,.025,-.07]
];
const torso=[
  [-2.46,1.04,.46,-.055],[-2.35,1.06,.49,-.05],[-2.19,1.08,.57,-.047],
  [-1.93,1.12,.61,-.045],[-1.65,1.19,.59,-.04],[-1.47,1.22,.56,-.04],
  [-1.35,1.15,.53,-.05],[-1.14,.74,.43,-.06],[-.98,.39,.34,-.06]
];
function gaussian(x,y,xc,yc,w,h){return Math.exp(-(((x-xc)/w)**2 + ((y-yc)/h)**2));}
function sculpt(x,y){
  return .20*gaussian(x,y,0,.17,.105,.38)+.31*Math.exp(-Math.pow(Math.abs(x/.16),2.6)-Math.pow(Math.abs((y+.035)/.116),2.5))
    +.08*gaussian(Math.abs(x),y,.145,-.055,.082,.072)
    +.071*gaussian(Math.abs(x),y,.48,-.04,.27,.21)
    +.075*gaussian(x,y,0,-.34,.40,.24)-.044*gaussian(Math.abs(x),y,.37,.29,.25,.15);
}
function front(profile,x,y){
  const [rx,rz,z]=section(profile,y), c=Math.sqrt(Math.max(.001,1-(x/rx)**2));
  return z+rz*c+(profile===face ? sculpt(x,y)*c : 0);
}
function solid(parent,mat,profile,withFeatures=false){
  return patch(parent,mat,112,76,(u,v)=>{
    const y=lerp(profile[0][0],profile.at(-1)[0],v),[rx,rz,z]=section(profile,y);
    const a=(u-.5)*2*pi,c=Math.cos(a),x=rx*Math.sin(a);
    return [x,y,z+rz*c+(withFeatures&&c>0?sculpt(x,y)*c:0)];
  });
}
function cloth(parent,mat,rows,offset){
  return patch(parent,mat,20,(rows.length-1)*9,(u,v)=>{
    const s=v*(rows.length-1),i=Math.min(rows.length-2,Math.floor(s)),f=s-i;
    const [baseY,x0,x1]=rows[i].map((n,j)=>lerp(n,rows[i+1][j],f)),x=lerp(x0,x1,u);
    const y=baseY-.21*smoothstep(baseY,-1.40,-.98)*Math.max(0,1-Math.abs(x)/.33);
    return [x,y,front(torso,x,y)+offset+.006*Math.sin(u*pi)];
  });
}
function makeSuit(parent){
  const jacket=solid(parent,suit,torso).obj;
  // A shirt yoke sits beneath the folded collar pieces at the open neck of the jacket.
  const geo=jacket.geometry,vertices=geo.attributes.position,index=geo.index;
  jacket.material=[suit,shirt];
  let start=0,last=0;
  for(let i=0;i<index.count;i+=3){
    const k=index.getX(i),x=vertices.getX(k),y=vertices.getY(k),z=vertices.getZ(k);
    const mat=y>-1.43 && Math.abs(x)<.31+.04*(y+1.43) && z>.14 ? 1 : 0;
    if(mat!==last){geo.addGroup(start,i-start,last);start=i;last=mat;}
  }
  geo.addGroup(start,index.count-start,last);
  oval(parent,skin,[0,-.95,.02],[.325,.50,.315]);
  patch(parent,shirt,72,8,(u,v)=>{
    const a=u*2*pi,cos=Math.cos(a),rx=lerp(.342,.375,v),rz=lerp(.324,.44,v);
    return [rx*Math.sin(a),lerp(-.963,-1.25,v)-.085*Math.max(0,cos),.02+rz*cos];
  });
  cloth(parent,shirt,[[-2.36,-.01,.01],[-1.74,-.22,.22],[-1.32,-.355,.355],[-1.11,-.35,.35],[-.99,-.28,.28]],.018);
  cloth(parent,tie,[[-2.36,-.13,.13],[-1.83,-.111,.111],[-1.45,-.067,.067],[-1.35,-.064,.064]],.039);
  cloth(parent,tie,[[-1.43,-.065,.065],[-1.35,-.125,.125],[-1.27,-.088,.088]],.044);
  for(const side of [-1,1]){
    const strip=(mat,rows,offset)=>cloth(parent,mat,rows.map(([y,a,b])=>[y,Math.min(side*a,side*b),Math.max(side*a,side*b)]),offset);
    strip(shirt,[[-1.48,.186,.19],[-1.31,.08,.265],[-1.22,.015,.32],[-1.07,.26,.385],[-.985,.30,.312]],.059);
    strip(lapel,[[-2.36,.026,.14],[-1.91,.144,.49],[-1.63,.232,.73],[-1.49,.27,.59],[-1.46,.278,.76],[-1.11,.39,.52],[-1.045,.38,.4]],.043);
  }
}
// Swept, tapered locks: their cross sections follow a 3D spline around the skull.
function sweep(parent,mat,points,width,thickness,axis){
  const path=new CatmullRomCurve3(points.map(p=>vec(...p))),forward=vec(...axis);
  return patch(parent,mat,20,42,(u,t)=>{
    const ctr=path.getPoint(t), tangent=path.getTangent(t).normalize();
    const across=tangent.clone().cross(forward).normalize(),up=across.clone().cross(tangent).normalize();
    const taper=.012+.988*Math.pow(Math.sin(t*pi),.62),a=u*2*pi;
    ctr.addScaledVector(across,Math.cos(a)*width*taper).addScaledVector(up,Math.sin(a)*thickness*taper);
    return ctr.toArray();
  }).obj;
}
function makeHair(head){
  patch(head,hair,96,36,(u,v)=>{
    const a=(u-.5)*2*pi, c=Math.cos(a);
    const hairline=lerp(-.32,1.19,smoothstep(c,-.2,.96))-.07*Math.cos(3*a);
    const lat=lerp(Math.asin((hairline-.56)/1.25),pi/2-.001,v);
    return [.915*Math.cos(lat)*Math.sin(a),.56+1.25*Math.sin(lat),-.055+.845*Math.cos(lat)*c];
  });
  for(const side of [-1,1]){
    const sw=(pts,w,d,mat=lock)=>sweep(head,mat,pts.map(([x,y,z])=>[side*x,y+(side<0?.038:0),z]),w,d,[0,.36,1]);
    sw([[-.035,1.19,.72],[.19,1.58,.68],[.55,1.73,.48],[.89,1.48,.30],[1.03,1.29,.12],[1.17,1.31,-.05]],.246,.173);
    sw([[-.036,1.09,.766],[.16,1.4,.84],[.45,1.5,.81],[.72,1.21,.72],[.93,1.07,.54],[1.11,1.12,.31]],.197,.177);
    sw([[-.013,1.06,.76],[.31,1.25,.87],[.55,1.18,.88],[.71,.91,.78],[.90,.72,.52],[1.035,.78,.28]],.166,.138);
    sw([[.48,1.75,.31],[.79,1.54,.26],[.97,1.18,.12],[.98,.91,-.02],[1.07,.81,-.18]],.22,.20,hair);
    sw([[.68,1.28,.45],[.82,1.07,.51],[.89,.80,.44],[.85,.57,.33],[.78,.43,.28]],.139,.142);
    sw([[.56,1.69,-.14],[.85,1.37,-.28],[.89,.87,-.33],[.89,.56,-.33],[.80,.26,-.38]],.21,.155,hair);
  }
}
function glasses(head){
  for(const side of [-1,1]){
    const points=[];
    for(let i=0;i<64;i++){
      const angle=2*pi*i/64,c=Math.cos(angle),s=Math.sin(angle);
      const y=.29+.255*Math.sign(s)*Math.abs(s)**.72;
      const x=.385*side+.350*Math.sign(c)*Math.abs(c)**.7*(1+.04*s);
      points.push([x,y,.915-.51*x*x]);
    }
    stroke(head,frame,points,.021,true);
    stroke(head,frame,[[side*.725,.35,.651],[side*.78,.36,.52],[side*.828,.33,.17],[side*.835,.26,-.06],[side*.86,.17,-.14]],.022);
  }
  stroke(head,frame,[[-.066,.39,.914],[-.036,.414,.934],[.035,.414,.934],[.066,.39,.914]],.023);
}
function makeEyes(head){
  return [-1,1].map(side=>{
    const root=new Group();root.position.set(side*.359,.30,.577);root.rotation.y=side*.36;head.add(root);
    // The lids rotate across the same curved eyeball as the iris.
    const radius=[.282,.221,.179];
    const eyeball=material(0xfff7f1,.43);
    const focus={value:vec(0,0,1)};
    // Paint the iris on the curved eye surface so its rim never cuts through the sclera.
    eyeball.onBeforeCompile=shader=>{
      shader.uniforms.eyeFocus=focus;
      shader.vertexShader='varying vec3 eyeNormal;\n'+shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n eyeNormal=normal;');
      shader.fragmentShader='varying vec3 eyeNormal; uniform vec3 eyeFocus;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 n=normalize(eyeNormal);
        vec2 uv=(n.xy-eyeFocus.xy)*vec2(1.67,1.45);
        float r=length(uv);
        if(n.z>0. && r<1.){
          float f=clamp(1.-r,0.,1.);
          vec3 brown=mix(vec3(.046,.019,.012),vec3(.21,.085,.036),smoothstep(.0,.23,f));
          brown*=.89+.08*sin(atan(uv.y,uv.x)*23.)+.12*(1.-uv.y);
          brown=mix(vec3(.013,.008,.012),brown,smoothstep(.51,.55,r));
          float highlight=1.-smoothstep(.115,.16,length(uv-vec2(-.25,.32)));
          highlight+=.72*(1.-smoothstep(.043,.07,length(uv-vec2(.17,-.30))));
          diffuseColor.rgb=mix(diffuseColor.rgb,mix(brown,vec3(.98),clamp(highlight,0.,1.)),1.-smoothstep(.965,1.,r));
        }`);
    };
    oval(root,eyeball,[0,0,0],radius);
    let top=.76,bottom=-.82;
    function lid(upper){
      return patch(root,skin,34,9,(u,v)=>{
        const lon=(u-.5)*pi*1.12;
        const atCorner=1-Math.cos(lon);
        const edge=upper?lerp(top,-.11,atCorner):lerp(bottom,-.18,atCorner);
        const lat=lerp(edge,upper?pi/2:-pi/2,v);
        return [.289*Math.cos(lat)*Math.sin(lon),.226*Math.sin(lat),.191*Math.cos(lat)*Math.cos(lon)+.011];
      });
    }
    const upper=lid(true),lower=lid(false);
    const lashes=patch(root,darkHair,32,2,(u,v)=>{
      const lon=(u-.5)*pi*1.04,c=Math.cos(lon);
      const lat=lerp(top,-.11,1-c)+(v-.5)*.085*Math.max(0,c);
      return [.291*Math.cos(lat)*Math.sin(lon),.228*Math.sin(lat),.193*Math.cos(lat)*c+.012];
    });
    const brow=sweep(head,darkHair,[[side*.112,.614,.785],[side*.24,.637,.78],[side*.43,.674,.704],[side*.62,.638,.574],[side*.68,.616,.51]],.078,.051,[0,0,1]);
    return (blink,smile,curious,surprise,gazeX,gazeY)=>{
      const nextTop=lerp(.77+.39*surprise-.15*smile,-.24,blink);
      const nextBottom=lerp(-.86+.21*smile,-.15,blink);
      if(Math.abs(top-nextTop)>.001 || Math.abs(bottom-nextBottom)>.001){
        top=nextTop;bottom=nextBottom;upper.update();lower.update();lashes.update();
      }
      focus.value.set(-side*.19+gazeX*.23,gazeY*.16+.03,1);
      brow.position.y=.055*smile+.15*surprise+(side===1?.145:-.024)*curious;
      brow.rotation.z=side*(.055*curious-.035*smile);
    };
  });
}
function makeMouth(head){
  let smile=.48,surprise=0;
  function shape(u){
    const k=u*2-1,arch=Math.pow(Math.max(0,1-k*k),.75),w=.235+.123*smile-.075*surprise;
    const center=-.39+.083*smile*k*k;
    const top=center+(.028+.027*smile+.072*surprise)*arch;
    return [k*w,top,top-(.046+.157*smile+.175*surprise)*arch,arch];
  }
  function ribbon(mat,sampler,offset){
    return patch(head,mat,38,5,(u,v)=>{
      const [x,top,base,arch]=shape(u),y=sampler(top,base,arch,v);
      return [x,y,front(face,x,y)+offset];
    });
  }
  const opening=ribbon(inside,(t,b,a,v)=>lerp(b,t,v),.018);
  const toothBand=ribbon(teeth,(t,b,a,v)=>lerp(t-(t-b)*(.45+.27*smile)*(1-.84*surprise),t,v),.024);
  const lowerLip=ribbon(lip,(t,b,a,v)=>b-(.018+.022*smile)*a*v,.021);
  return (s,o)=>{
    if(Math.abs(smile-s)<.001 && Math.abs(surprise-o)<.001)return;
    smile=s;surprise=o;opening.update();toothBand.update();lowerLip.update();
  };
}
export function createStudio(canvas){
  const renderer=new WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
  renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
  const scene=new Scene();
  scene.add(new HemisphereLight(0xfff2df,0xc4b2c4,1.35),new AmbientLight(0xffffff,.27));
  function lamp(color,intensity,position){
    const light=new DirectionalLight(color,intensity);light.position.set(...position);scene.add(light);
  }
  lamp(0xffe1c3,2.7,[-3,4,5]);lamp(0xd5d4f3,1.15,[3,1,3]);lamp(0xb648ff,4.3,[3,1,-2]);lamp(0x9250e9,2.5,[-2,1,-1]);
  return {renderer,scene};
}

export const portraitWidth=.81;

export function createPortraitRig(parent,shoulderWidth=portraitWidth){
  const body=new Group();
  body.scale.x=shoulderWidth;
  parent.add(body);
  makeSuit(body);
  const neck=new Group();neck.position.set(0,-.86,-.03);parent.add(neck);
  const head=new Group();head.position.set(0,.86,.03);neck.add(head);
  solid(head,skin,face,true);
  for(const side of [-1,1]){
    const ear=new Group();ear.position.set(side*.806,.09,.02);ear.rotation.z=side*-.14;head.add(ear);
    oval(ear,skin,[side*.035,.05,0],[.201,.296,.15]);
    oval(ear,innerEar,[side*.060,.059,.107],[.116,.19,.05]);
    oval(ear,skin,[side*.045,-.008,.144],[.057,.104,.036]);
  }
  makeHair(head);const eyes=makeEyes(head),mouth=makeMouth(head);glasses(head);
  return ({yaw,pitch,roll,blink,smile,curious,surprise,gazeX,gazeY},width=shoulderWidth)=>{
    body.scale.x=width;
    neck.rotation.set(pitch,yaw,roll,'YXZ');
    for(const eye of eyes)eye(blink,smile,curious,surprise,gazeX,gazeY);
    mouth(smile,surprise);
  };
}

export function createCharacter(canvas){
  const {renderer,scene}=createStudio(canvas);
  const pose=createPortraitRig(scene);
  const camera=new OrthographicCamera(-1.98,1.98,1.98,-1.98,.1,20);
  camera.position.set(0,.035,7);camera.lookAt(0,.015,0);
  function render(expression){
    pose(expression);
    renderer.render(scene,camera);
  }
  return {render,resize(){renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);}};
}
