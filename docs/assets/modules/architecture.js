import * as T from './three.module.min.js';
import {ROOF,DECK_HEIGHT,MODULES,BORDERS,footprint} from './site.js?v=aa8544ea5842';
import {Batch,canvasOf,texture,rng,tone,pick,floorPlane} from './geometry.js?v=aa8544ea5842';
import {specimen,borderPlanting} from './foliage.js?v=aa8544ea5842';
import {plantPosition} from './plants.js?v=aa8544ea5842';
import {isCover,pieceSpec,postInset,postRadius} from './pieces.js?v=aa8544ea5842';
import {solarStake} from './equipment.js?v=aa8544ea5842';
import {foundation} from './surfaces.js?v=aa8544ea5842';
import {buildPiece} from './furniture.js?v=aa8544ea5842';

const LINER='#e4e5e0',SOIL='#554137';
export function frame(B,x,y,z,w,d,h,t,color) {
  B.box(x,y,z-d/2+t/2,w,h,t,color);B.box(x,y,z+d/2-t/2,w,h,t,color);
  if(d>2*t) {
    B.box(x-w/2+t/2,y,z,t,h,d-2*t,color);B.box(x+w/2-t/2,y,z,t,h,d-2*t,color);
  }
}
function plantedEdge(B,F,random,x,z,w,d) {
  const horizontal=w>d, long=Math.max(w,d),count=Math.max(1,Math.round(long/1.53));
  B.box(x+w/2,.132,z+d/2,w-.022,.264,d-.022,'#55443e');
  B.box(x+w/2,.266,z+d/2,w-.045,.028,d-.045,SOIL);
  for(let i=0;i<count;i++) {
    const delta=long/count,t=(i+.5)*delta;
    const hue=tone('#776059',.92+random()*.14);
    if(horizontal) {
      for(const v of [.008,d-.008])B.box(x+t,.151,z+v,delta-.01,.302,.016,hue);
    } else {
      for(const u of [.008,w-.008])B.box(x+u,.151,z+t,.016,.302,delta-.01,hue);
    }
  }
  for(const sign of [-1,1]) {
    const px=x+w/2+(horizontal?sign*(w/2-.009):0);
    const pz=z+d/2+(horizontal?0:sign*(d/2-.009));
    B.box(px,.151,pz,horizontal?.018:w-.02,.302,horizontal?d-.02:.018,'#725d56');
  }
  frame(B,x+w/2,.297,z+d/2,w,d,.019,.027,'#937f73');
  borderPlanting(F,random,x+.07,z+.07,w-.14,d-.14,.28);
}
function railing(B,parent,a,b) {
  const [x,z]=a,[X,Z]=b,len=Math.hypot(X-x,Z-z);
  const count=Math.ceil(len/1.82);
  B.rod([x,1.18,z],[X,1.18,Z],.046,'#838a80','pole');
  B.rod([x,.11,z],[X,.11,Z],.055,'#b3b6aa','pole');
  for(let k=0;k<=count;k++) {
    const u=x+(X-x)*k/count,v=z+(Z-z)*k/count;
    B.box(u,.78,v,.068,1.56,.075,'#91998e');
  }
  const geo=new T.PlaneGeometry(len,1.44);
  const pane=new T.Mesh(geo,new T.MeshBasicMaterial({color:'#98c9c8',opacity:.109,transparent:true,
    depthWrite:false,side:T.DoubleSide}));
  pane.rotation.y=-Math.atan2(Z-z,X-x);
  pane.position.set((x+X)/2,.82,(z+Z)/2);
  parent.add(pane);
}
export function buildRoof(parent) {
  foundation(parent);
  const border=new T.Group();
  border.name='Perimeter planting and rails';
  border.position.y=DECK_HEIGHT;
  parent.add(border);
  const B=new Batch(),F=new Batch(),random=rng(410);
  for(const r of BORDERS)plantedEdge(B,F,random,...r);
  for(const i of [0,1,2,4,5,6])railing(B,border,ROOF[i],ROOF[(i+1)%ROOF.length]);
  // Low cutaway sills keep both sides of the garden visible.
  for(const [a,b] of [[-5.9,-2.2],[-.2,6.6],[9,17.4]]) {
    B.box(22.5,.205,(a+b)/2,.17,.41,b-a,LINER);
    for(let z=a+.14;z<b;z+=1.46)B.box(22.5,.775,z,.065,.86,.065,'#a4aaa2');
    B.box(22.5,1.19,(a+b)/2,.083,.05,b-a,'#868c86');
  }
  B.finish(border,true);
  const green=new T.Group();green.name='Perimeter grasses and low shrubs';
  F.finish(green,true);border.add(green);
  return green;
}
export function contactMap(parent,objects) {
  if(!objects.length)return;
  const cv=canvasOf(1440,1200),c=cv.getContext('2d');
  c.scale(80,80);c.fillStyle='#322e22';
  for(const o of objects) {
    if(o.kind==='ramp')continue;
    const {w,h}=footprint(o);
    c.save();c.translate(o.x/2+w/4,o.z/2+h/4);c.rotate(o.turn*Math.PI/2);
    for(const [blur,alpha] of [[18,.28],[7,.41]]) {
      c.shadowColor='rgba(50,41,26,'+alpha+')';c.shadowBlur=blur;
      if(MODULES[o.kind]) {
        const {w,h}=MODULES[o.kind];c.fillRect(-w/4+.018,-h/4+.018,w*.5-.036,h*.5-.036);
      } else {
        const {width:l,depth:d}=pieceSpec(o);
        if(isCover(o)) {
          const t=postInset(o),r=postRadius(o);
          for(const k of [-1,1])for(const j of [-1,1])c.fillRect(k*(l/2-t)-r,j*(d/2-t)-r,r*2,r*2);
        } else {
          c.globalAlpha=.26;c.fillRect(-l/2+.065,-d/2+.065,l-.13,d-.13);
        }
      }
    }
    c.restore();
  }
  floorPlane(parent,0,0,18,15,.006,new T.MeshBasicMaterial({map:texture(cv),transparent:true,depthWrite:false,opacity:.74}));
}
function timberSides(B,o,x,z,H){
  const W=MODULES[o.kind].w*.5-.024,D=MODULES[o.kind].h*.5-.024;
  const foot=.043,gap=.004,t=.044,rows=Math.round((H-foot)/.142);
  const height=(H-foot-(rows-1)*gap)/rows;
  const rot=-(o.turn||0)*Math.PI/2,random=rng((o.id||1)*3719);
  const stain=pick(random,['#624b42','#5d4843','#63493f','#5b4540']);
  for(const k of W>1?[-1,0,1]:[-1,1]){
    const dx=k*(W/2-.155);
    B.box(x+dx*Math.cos(rot),foot/2,z-dx*Math.sin(rot),.105,foot,D-.146,'#392c27',rot);
  }
  for(let side=0;side<4;side++){
    const end=side%2===1,angle=rot+side*Math.PI/2;
    const distance=((end?W:D)-t)/2,length=end?D-2*t-gap:W;
    const X=x+Math.sin(angle)*distance,Z=z+Math.cos(angle)*distance;
    for(let i=0;i<rows;i++){
      const y=foot+i*(height+gap)+height/2;
      B.shape('board',X,y,Z,length,height,t,tone(stain,.84+.32*random()),angle);
    }
  }
}
function boxPlanter(B,o) {
  const {w,h}=footprint(o),x=o.x*.5+w*.25,z=o.z*.5+h*.25;
  const W=w*.5-.024,D=h*.5-.024,H=MODULES[o.kind].height;
  const random=rng(o.id*6543);
  timberSides(B,o,x,z,H);
  // A recessed backing closes the joints. The thin liner stops below
  // the top edge, leaving the timber exposed around the soil.
  B.box(x,H/2-.018,z,W-.076,H-.122,D-.076,'#241919');
  frame(B,x,H-.044,z,W-.086,D-.086,.074,.027,'#282329');
  B.shape('soil',x,H-.079,z,W-.137,.021,D-.137,SOIL);
  for(let k=0;k<32*w/2;k++) {
    const s=.008+random()*.018;
    B.ball(x+(W-.19)*(random()-.5),H-.068,z+(D-.19)*(random()-.5),s,s*.73,s*1.3,
      pick(random,['#9a805e','#372a20','#765a44']));
  }
  for(const p of o.stakes||[]){
    const [X,Z]=plantPosition(o,p);
    solarStake(B,X,H-.065,Z);
  }
}
export function buildFixtures(parent,objects) {
  const B=new Batch();
  for(const o of objects) {
    if(MODULES[o.kind])boxPlanter(B,o);
    else buildPiece(B,parent,o);
  }
  B.finish(parent);
}
function plantedBed(o) {
  const batch=new Batch(),H=MODULES[o.kind].height;
  for(const [i,p] of o.plants.entries()) {
    const [X,Z]=plantPosition(o,p);
    specimen(batch,(o.id||1)*719+i,X,H-.066,Z,p.species);
  }
  return batch;
}
const isPlanted=o=>o.plants?.length;
const samePlanting=(a,b)=>a.plants===b.plants&&samePlacement(a,b);

export function buildPlanting(parent,objects,previous) {
  // Keep only the live garden's current beds. Thumbnails, ghosts and
  // comparisons have no cache and never share mutable rendering state.
  const next=previous&&new Map(),batches=[];
  for(const o of objects){
    if(!isPlanted(o))continue;
    const old=previous?.get(o.id);
    let batch;
    if(old&&samePlanting(old.bed,o))batch=old.batch;
    else{
      batch=plantedBed(o);
      if(next)batch.pack();
    }
    if(next)next.set(o.id,{bed:o,batch});
    batches.push(batch);
  }
  Batch.finishAll(parent,batches);
  return next;
}
export function buildGarden(parent,objects,contact=true) {
  if(contact)contactMap(parent,objects);
  buildFixtures(parent,objects);
  buildPlanting(parent,objects);
}

// Documents share immutable objects and plant / stake arrays across edits.
// A zone, name or lock change never changes a mesh. Moving a bench changes
// the floor shadows and clear ground for people, but leaves every leaf intact.
const samePlacement=(a,b)=>a===b||a.id===b.id&&a.kind===b.kind&&a.x===b.x&&a.z===b.z&&a.turn===b.turn&&a.size===b.size;
export function gardenChanges(before,after) {
  if(before===after)return {};
  if(!before)return {layout:true,fixtures:true,planting:true};
  const layout=before.length!==after.length||after.some((o,i)=>!samePlacement(o,before[i]));
  const fixtures=layout||after.some((o,i)=>o.stakes!==before[i].stakes);
  const oldBeds=before.filter(isPlanted),beds=after.filter(isPlanted);
  const planting=oldBeds.length!==beds.length||beds.some((o,i)=>!samePlanting(o,oldBeds[i]));
  return {layout,fixtures,planting};
}
