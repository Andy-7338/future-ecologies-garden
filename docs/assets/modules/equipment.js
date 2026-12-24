import * as T from './three.module.min.js';
import {RAMP} from './ramp.js?v=e14ebf2d0bc8';

export function solarStake(B,x,y,z){
  const dark='#323b37',brass='#957351';
  const post=(type,h,width,height,color,d=width)=>B.shape(type,x,y+h,z,width,height,d,color);
  post('pole',.176,.025,.51,dark);
  post('drum',.392,.041,.018,brass);
  post('drum',.425,.089,.021,dark);
  post('lamp',.484,.075,.102,'#efe5c8');
  for(const a of [-1,1])for(const b of [-1,1])B.box(x+a*.029,y+.484,z+b*.029,.005,.107,.005,dark);
  post('drum',.537,.099,.009,brass);
  post('box',.551,.12,.021,dark);
  post('box',.564,.105,.007,'#859195');
  for(let j=0;j<4;j++)B.box(x,y+.569,z+(j-1.5)*.024,.098,.004,.021,'#203847');
  for(const dx of [-.025,.025])B.box(x+dx,y+.572,z,.001,.001,.095,'#95b8be');
}

// The upper end is local −Z. The sloped plane meets the existing deck
// and concrete without adding a threshold. Two continuous side curbs
// stand 110 mm above the travelling surface, outside the clear width.
export function rampMesh(B,parent,pos,angle){
  const {run,width,rise,clear,curb}=RAMP;
  const half=width/2,travel=run/2,slope=Math.atan2(rise,run);
  const a=pos(-half,rise,-travel),b=pos(half,rise,-travel);
  const c=pos(half,0,travel),d=pos(-half,0,travel);
  const e=pos(-half,0,-travel),f=pos(half,0,-travel);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([a,d,c,c,b,a,e,d,a,f,b,c,e,a,b,e,b,f].flat(),3));
  geo.computeVertexNormals();
  const surface=new T.Mesh(geo,new T.MeshLambertMaterial({color:'#919c9a',side:T.DoubleSide}));
  surface.name='Ramp surface';surface.castShadow=surface.receiveShadow=true;parent.add(surface);
  const length=Math.hypot(run,rise);
  for(const side of [-1,1]){
    // Pose the curbs around the midpoint of the inclined surface.
    B.shape('box',...pos(side*(width+clear)/4,(rise+curb)/2,0),(width-clear)/2,curb+.002,length,'#455650',-angle,slope);
    B.shape('box',...pos(side*(width+clear)/4,rise/2+curb+.001,0),(width-clear)/2+.002,.005,length,'#bec9be',-angle,slope);
    const t=side*(travel-.055);
    B.shape('box',...pos(0,rise*(.5-t/run)+.001,t),clear,.0018,.067,'#e1ba68',-angle,slope);
  }
  for(let i=0;i<32;i++){
    const t=(i-15.5)*.0405;
    B.shape('box',...pos(0,rise*(.5-t/run)+.0008,t),clear-.024,.001,.006,'#50625e',-angle,slope);
  }
}
