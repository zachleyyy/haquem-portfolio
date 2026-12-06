const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const blinkTimes=[1.5,5.15,5.49,9.7,14.95];
function beat(t,center,radius){
  const a=clamp(1-Math.abs(t-center)/radius,0,1);
  return a*a*(3-2*a);
}
// Eye movements lead the slower neck turn. Facial expressions run on their own clock.
export function createPerformance(){
  let yaw=0,pitch=0,lastTime=0;
  return (t,pointer)=>{
    const dt=clamp(t-lastTime,0,.15);lastTime=t;
    const phase=t%16.4;
    const grin=beat(phase,3.2,2.7),curious=beat(phase,8,2.65),surprise=beat(phase,12.4,1.7);
    const blink=Math.max(...blinkTimes.map(center=>beat(phase,center,.15)));
    const glance=curious*.62-grin*.18+.10*Math.sin(t*1.14);
    const response=1-Math.exp(-8*dt);
    yaw+=(pointer.x*.66+.10*Math.sin(t*.71)+glance*.22-yaw)*response;
    pitch+=(-pointer.y*.24+.046*Math.sin(t*1.18)-.05*surprise-pitch)*response;
    return {yaw,pitch,roll:curious*.065+.02*Math.sin(t*.89),blink,curious,surprise,
      smile:.37+grin*.60-curious*.25-surprise*.27,
      gazeX:clamp(pointer.x+glance,-1,1),gazeY:pointer.y+surprise*.15};
  };
}

export async function loadTurntable(canvas){
  const atlas=new Image();
  atlas.src='assets/portrait-turntable.webp';
  await atlas.decode();
  const ctx=canvas.getContext('2d');
  if(!ctx)throw Error('2D canvas unavailable');
  const columns=9,size=atlas.naturalWidth/columns;
  canvas.width=size;canvas.height=size;
  let previous=-1;
  return ({yaw,blink,smile,curious,surprise})=>{
    const column=Math.round(clamp((yaw+.7)/1.4,0,1)*(columns-1));
    let row=0;
    if(blink>.4)row=4;
    else if(surprise>.4)row=3;
    else if(curious>.36)row=2;
    else if(smile>.60)row=1;
    const index=columns*row+column;
    if(index===previous)return;
    previous=index;
    ctx.clearRect(0,0,size,size);
    ctx.drawImage(atlas,column*size,row*size,size,size,0,0,size,size);
  };
}
