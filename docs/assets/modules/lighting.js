import * as T from './three.module.min.js';
import {canvasOf} from './geometry.js?v=aa8544ea5842';
import {stakePoint} from './stakes.js?v=aa8544ea5842';
import {BORDERS,footprint,definition} from './site.js?v=aa8544ea5842';
import {components,pieceSpec,isCover,EQUIPMENT} from './pieces.js?v=aa8544ea5842';

// Two maps in roof metres, rebuilt on layout changes only. A light pool is
// independent of screen resolution and the number of GPU light uniforms.
// The channels keep low bench lights, solar stakes and overhead fill apart.
function field(){
  const t=new T.CanvasTexture(canvasOf(792,576));
  t.minFilter=T.LinearFilter;t.generateMipmaps=false;
  return t;
}
function reset(t){
  const c=t.image.getContext('2d');
  c.setTransform(24,0,0,24,240,144);
  c.globalCompositeOperation='source-over';c.fillStyle='#000';c.fillRect(-10,-6,33,24);
  t.needsUpdate=true;
  return c;
}
function occlusion(t,objects,site){
  const ctx=reset(t);
  // Large, soft sky occlusion from nearby facades, then the smaller
  // footprints. Directional shadows remain independent and move with time.
  for(const [x,w,h] of [[22.5,-11,site.east],[-8,10,site.west]]){
    const gradient=ctx.createLinearGradient(x,0,x+w,0);
    gradient.addColorStop(0,'rgba(255,255,255,'+Math.min(.48,h*.023)+')');
    gradient.addColorStop(1,'#ffffff00');
    ctx.fillStyle=gradient;ctx.fillRect(x,-6,w,24);
  }
  const layer=canvasOf(t.image.width,t.image.height),s=layer.getContext('2d');
  s.setTransform(24,0,0,24,240,144);
  for(const width of [.32,.93,2.1]){
    s.clearRect(-10,-6,33,24);
    s.fillStyle='#ffffff33';
    for(const r of BORDERS)s.fillRect(...r);
    for(const o of objects){
      const {w,h}=footprint(o),height=definition(o).height;
      const weight=isCover(o)?(.09+.18*(pieceSpec(o).shade??1))*Math.min(1,width):
        Math.min(.38,height/width*.38);
      s.fillStyle='rgba(255,255,255,'+weight+')';
      s.fillRect(o.x/2,o.z/2,w/2,h/2);
    }
    ctx.save();ctx.resetTransform();ctx.filter='blur('+Math.round(width*10)+'px)';
    ctx.drawImage(layer,0,0);ctx.restore();
  }
}
function pool(c,channel,x,z,w,d,power,angle=0){
  c.save();
  c.translate(x,z);c.rotate(angle);c.scale(w,d);
  const g=c.createRadialGradient(0,0,0,0,0,1);
  for(const [r,a] of [[0,1],[.24,.81],[.52,.38],[.8,.075],[1,0]])
    g.addColorStop(r,'rgba('+channel+','+a*power+')');
  c.fillStyle=g;c.fillRect(-1,-1,2,2);
  c.restore();
}
// A single additive draw call for the small halos. The depth test keeps
// a distant stake from glowing through a planter or a person.
function glows(){
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{amount:{value:0},pixels:{value:1}},
    vertexShader:`
      uniform float pixels;
      void main(){
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_PointSize=clamp(.27*pixels*projectionMatrix[1].y/gl_Position.w,1.,160.);
      }`,
    fragmentShader:`
      uniform float amount;
      void main(){
        vec2 d=gl_PointCoord*2.-1.;
        float halo=max(0.,1.-length(d));
        gl_FragColor=vec4(1.,.46,.11,amount*halo*halo*halo*.49);
      }`
  });
  const result=new T.Points(new T.BufferGeometry(),m);
  result.name='Solar glow';result.renderOrder=2;
  result.onBeforeRender=r=>{m.uniforms.pixels.value=r.getRenderTarget()?.height||r.domElement.height;};
  return result;
}
export class GardenLights{
  constructor(view){
    this.view=view;
    this.sky=field();this.pools=field();
    this.spots=[];
    this.halo=glows();view.scene.add(this.halo);
    // The pair of key lights beneath the largest pergola casts real
    // shadows on the table and seating. Other lights use the shared atlas.
    for(let i=0;i<2;i++){
      const light=new T.SpotLight(0xffc07a,0,5.45,1.39,.86,2);
      light.castShadow=true;light.visible=false;
      const size=view.offscreen||view.compactGPU?512:768;
      light.shadow.mapSize.set(size,size);
      Object.assign(light.shadow,{bias:-.00015,normalBias:.007,radius:3,autoUpdate:false});
      view.scene.add(light,light.target);
      this.spots.push(light);
    }
  }
  layout(doc,visible,changes={}){
    const skyChanged=this.site!==doc.site||this.visible!==visible||visible&&changes.layout;
    if(!skyChanged&&!(visible&&changes.fixtures))return;
    this.site=doc.site;this.visible=visible;
    const objects=visible?doc.objects:[];
    if(skyChanged)occlusion(this.sky,objects,doc.site);
    const c=reset(this.pools);
    c.globalCompositeOperation='lighter';
    const pergolas=objects.filter(o=>o.kind==='pergola');
    const area=o=>pieceSpec(o).width*pieceSpec(o).depth;
    const lights=[];
    const main=pergolas.sort((a,b)=>area(b)-area(a))[0];
    this.hasKey=!!main;
    for(const o of objects){
      for(const s of o.stakes||[]){
        const {x,z,y}=stakePoint(o,s);
        lights.push(x,y-.096,z);
        pool(c,'255,0,0',x,z,.87*y+.34,.87*y+.34,.91);
      }
      const {w,h}=footprint(o),cx=o.x/2+w/4,cz=o.z/2+h/4;
      const turn=o.turn*Math.PI/2,C=Math.cos(turn),S=Math.sin(turn);
      if(o.kind==='pergola'){
        const {height,width,depth}=pieceSpec(o);
        const along=width>depth?turn:turn+Math.PI/2;
        for(const i of [0,1]){
          const x=cx+(i-.5)*Math.max(width,depth)*Math.cos(along)/2;
          const z=cz+(i-.5)*Math.max(width,depth)*Math.sin(along)/2;
          if(o===main){
            const light=this.spots[i];
            light.position.set(x,height-.39,z);light.target.position.set(x,0,z);
            light.distance=height+2.35;light.shadow.needsUpdate=true;
          }
          pool(c,'0,0,255',x,z,Math.max(1.7,width*.61),Math.max(1.7,depth*.72),o===main?.063:.72,turn);
        }
      }
      for(const [kind,u,v,t] of components(o.kind)){
        if(kind!=='bench'&&kind!=='longBench')continue;
        const a=turn+t*Math.PI/2;
        pool(c,'0,255,0',cx+u*C-v*S-Math.sin(a)*.37,cz+v*C+u*S+Math.cos(a)*.37,
          EQUIPMENT[kind].width*.82,.64,.92,a);
      }
    }
    this.halo.geometry.dispose();
    this.halo.geometry=new T.BufferGeometry();
    this.halo.geometry.setAttribute('position',new T.Float32BufferAttribute(lights,3));
  }
  intensity(k){
    this.halo.material.uniforms.amount.value=k;
    this.halo.visible=k>0&&this.halo.geometry.attributes.position.count>0;
    for(const l of this.spots){
      l.visible=!!this.hasKey&&k>0;
      l.power=106*k;
    }
  }
  dispose(){
    this.sky.dispose();this.pools.dispose();
    this.halo.geometry.dispose();this.halo.material.dispose();
    for(const s of this.spots)s.shadow.dispose();
  }
}
