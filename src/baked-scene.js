import { loadTurntable } from './performance.js';

// These frames come from the same rig, lens and desk used by the WebGL renderer.
export async function createBakedScene(canvas) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas unavailable');
  const portrait = document.createElement('canvas');
  const poses = new Image();
  poses.src = 'assets/desk-journey.webp';
  const [drawPortrait] = await Promise.all([loadTurntable(portrait), poses.decode()]);
  const frameSize = poses.naturalWidth / 6;
  let aspect = 1;
  function frame(index, size, left, top, opacity = 1) {
    context.globalAlpha = opacity;
    context.drawImage(poses, index % 6 * frameSize, Math.floor(index / 6) * frameSize,
      frameSize, frameSize, left, top, size, size);
  }
  return {
    resize(width,height,bufferW,bufferH) {
      if(canvas.width !== bufferW || canvas.height !== bufferH) {
        canvas.width = bufferW;
        canvas.height = bufferH;
      }
      aspect = width / height;
    },
    render(time, orbit, arrival, pose, about) {
      context.setTransform(canvas.width / (canvas.height * aspect),0,0,1,0,0);
      const height = canvas.height, width = height * aspect;
      context.clearRect(0,0,width,height);
      if (arrival < .1) {
        drawPortrait(pose);
        const size = height * (1 + .045 * about);
        context.drawImage(portrait,(width-size)/2,(height-size)/2,size,size);
      }
      if (arrival > 0) {
        const index = arrival >= .998 ? 26 + Math.floor(time * 6.25) % 10 : Math.round(arrival * 25);
        frame(index,height,(width-height)/2,0,Math.min(1,arrival/.1));
      }
      context.globalAlpha = 1;
    },
    dispose() {}
  };
}
