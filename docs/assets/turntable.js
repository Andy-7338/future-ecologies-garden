// The still image and the live orbit share the same camera and geometry.
const aspect=1.6,period=120000;
export async function makePreview(canvas){
  const [{GardenView},{example,openingView},{ROOF}]=await Promise.all([
    import('./modules/view.js?v=a9a6e5c0a0a4'),import('./modules/example.js?v=a9a6e5c0a0a4'),import('./modules/site.js?v=a9a6e5c0a0a4')
  ]);
  // Find the midpoint of the outline on each camera axis. The west wing
  // otherwise swings out of frame centre as the roof turns. Average nearby
  // angles to soften the handover between two extreme corners.
  function midpoint(a,b){
    let low=Infinity,high=-Infinity;
    for(const [x,z] of ROOF){
      const p=a*x+b*z;
      low=Math.min(low,p);high=Math.max(high,p);
    }
    return (high+low)*.5;
  }
  function centre(angle){
    let sum=0;
    for(let i=-3;i<=3;i++){
      const a=angle+i*.03;
      sum+=midpoint(Math.cos(a),-Math.sin(a));
    }
    return sum/7;
  }
  class Preview extends GardenView {
    // The preview has no drawing layer or editor updates. Only the orbit
    // loop renders it, with a single cached shadow map for the whole turn.
    makeOverlay(){}
    invalidate(){}
    resize(){
      const w=Math.min(canvas.clientWidth,canvas.clientHeight*aspect);
      const pixels=Math.min(1800,Math.max(1,Math.round(w*Math.min(2,Math.max(devicePixelRatio,1.5)))));
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(pixels,Math.round(pixels/aspect),false);
    }
    draw(angle){
      const s=Math.sin(angle),c=Math.cos(angle),rise=1/Math.sqrt(3),run=Math.sqrt(2/3);
      const u=centre(angle),d=centre(angle-Math.PI/2);
      const x=u*c+d*s,z=d*c-u*s,y=.68;
      this.camera.position.set(x+s*run*92,y+rise*92,z+c*run*92);
      this.camera.up.set(-s*rise,run,-c*rise);
      this.camera.lookAt(x,y,z);
      this.surfaces.time(performance.now()*.001);
      this.renderer.render(this.scene,this.camera);
    }
  }
  const view=new Preview(canvas);
  view.renderer.setClearColor(0xffffff,1);
  view.light.shadow.mapSize.set(2048,2048);
  view.setDocument(example());
  view.setSun(openingView.iso,openingView.minutes);
  // One fixed orthographic scale fits the diagonal at every angle.
  const half=20.4;
  Object.assign(view.camera,{left:-half,right:half,top:half/aspect,bottom:-half/aspect});
  view.camera.updateProjectionMatrix();
  view.renderer.shadowMap.needsUpdate=true;
  return view;
}

const startAngle=-Math.PI/4;
function mount(canvas){
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const figure=canvas.parentElement;
  let frame=0,previous=0,time=0,view,loading=false,lost=false,failed=false,onScreen=true;
  function tick(now){
    if(!previous||now-previous>=32){
      if(previous)time=(time+Math.min(now-previous,100))%period;
      previous=now;
      view.draw(startAngle+time/period*2*Math.PI);
      if(!figure.classList.contains('live'))figure.classList.add('live');
    }
    frame=requestAnimationFrame(tick);
  }
  async function sync(){
    if(motion.matches||document.hidden||!onScreen||lost||failed){
      cancelAnimationFrame(frame);frame=0;previous=0;
      if(motion.matches||lost||failed)figure.classList.remove('live');
      return;
    }
    if(view){
      if(!frame)frame=requestAnimationFrame(tick);
      return;
    }
    if(loading)return;
    loading=true;
    try{
      if(!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}))return;
      view=await makePreview(canvas);
      new ResizeObserver(()=>{view.resize();previous=0;}).observe(figure);
      sync();
    }catch(error){
      failed=true;sync();
      console.warn('Using the garden still image.',error);
    }
  }
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  motion.addEventListener('change',sync);
  canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();lost=true;sync();});
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=false;
    if(view)view.renderer.shadowMap.needsUpdate=true;
    sync();
  });
  new IntersectionObserver(([entry])=>{onScreen=entry.isIntersecting;sync();}).observe(figure);
  sync();
}
const canvas=document.getElementById('turntable');
if(canvas)mount(canvas);
