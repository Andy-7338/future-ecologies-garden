import {WIDTH,DEPTH,ROOF,BORDERS,DECK_HEIGHT,footprint} from './site.js?v=a9a6e5c0a0a4';
import {isCover,postInset,postRadius} from './pieces.js?v=a9a6e5c0a0a4';
import {contains} from './solar.js?v=a9a6e5c0a0a4';

// These are annotations in world metres, independent of the planting grid.
export const FIGURES=[
  {name:'Straw hat',x:8.9,z:5.1,angle:26,color:'#b66540',height:1.75},
  {name:'Teal shirt',x:7.3,z:7.7,angle:223,color:'#46877e',height:1.67},
  {name:'Yellow shirt',x:11.8,z:8.2,angle:318,color:'#d69a36',height:1.63},
  {name:'Blue jacket',x:16.1,z:11.4,angle:38,color:'#43647d',height:1.82},
  {name:'Green jacket',x:-1.3,z:2.55,angle:294,color:'#75886c',height:1.72}
];
export const initialPeople=()=>FIGURES.map(({x,z,angle},id)=>({id,x,z,angle}));
export const ground=(x,z)=>x>=0&&x<=WIDTH&&z>=0&&z<=DEPTH?0:DECK_HEIGHT;
export const snapped=(x,z)=>({x:Math.round(x*20)/20,z:Math.round(z*20)/20});
export const MAX_LABELS=4096;
export const cleanLabel=value=>Array.from(value.trim().replace(/\s+/gu,' ')).slice(0,60).join('').trimEnd();
export const roofPoint=({x,z})=>Number.isFinite(x)&&Number.isFinite(z)&&contains(ROOF,x,z);

function intersects(x,z,left,top,w,h,pad=.26) {
  return Math.hypot(Math.max(0,left-x,x-left-w),Math.max(0,top-z,z-top-h))<pad;
}
export function personError(objects,{x,z,id},others) {
  if(!roofPoint({x,z})||[-.27,.27].some(a=>[-.27,.27].some(b=>!contains(ROOF,x+a,z+b))))
    return 'Choose a position on the slab or deck, away from the edge.';
  if(BORDERS.some(bounds=>intersects(x,z,...bounds)))return 'Choose a spot outside the perimeter planters.';
  if(others.some(p=>p.id!==id&&Math.hypot(x-p.x,z-p.z)<.55))return 'Leave a little more room between people.';
  for(const o of objects) {
    const {w,h}=footprint(o),X=o.x/2,Z=o.z/2;
    if(!intersects(x,z,X,Z,w/2,h/2))continue;
    if(!isCover(o))return 'Choose an open spot beside the furniture and planters.';
    const t=postInset(o),r=postRadius(o);
    for(const a of [X+t,X+w/2-t])for(const b of [Z+t,Z+h/2-t])
      if(intersects(x,z,a-r,b-r,2*r,2*r))return 'Move clear of the post.';
  }
  return null;
}
// Furniture takes priority. Move only obstructed figures to the nearest
// free sample. Retain the preferred positions for undo and regeneration.
export function peopleFor(doc) {
  const available=[],blocked=[];
  for(const p of doc.people) {
    if(personError(doc.objects,p,available))blocked.push(p);
    else available.push(p);
  }
  for(const p of blocked) {
    let found=null;
    for(let d=.35;d<32&&!found;d+=.25) {
      const n=Math.ceil(2*Math.PI*d/.29);
      for(let j=0;j<n;j++) {
        const a=2*Math.PI*j/n;
        const q={...p,...snapped(p.x+d*Math.cos(a),p.z+d*Math.sin(a))};
        if(!personError(doc.objects,q,available)){found=q;break;}
      }
    }
    if(found)available.push(found);
  }
  return available.sort((a,b)=>a.id-b.id);
}
export function movePerson(doc,id,changes) {
  const people=peopleFor(doc),current=people.find(p=>p.id===id);
  if(!current)return {error:'Choose a person first.'};
  const {x=current.x,z=current.z,angle=current.angle}=changes;
  if(!Number.isFinite(angle))return {error:'Enter a valid direction.'};
  const p={id,...snapped(x,z),angle:((angle%360)+360)%360};
  const error=personError(doc.objects,p,people);
  if(error)return {error};
  return {next:{...doc,people:doc.people.map(o=>o.id===id?p:o)}};
}
export function writeLabel(doc,id,p) {
  const prev=id==null?null:doc.labels.find(l=>l.id===id);
  if(id!=null&&!prev)return {error:'Select a label first.'};
  if(!p&&prev)return {next:{...doc,labels:doc.labels.filter(l=>l!==prev)}};
  if(!prev&&doc.labels.length>=MAX_LABELS)return {error:'Remove a label before adding another.'};
  const text=cleanLabel(p.text??prev?.text??'');
  if(!text)return {error:'Enter a name for this area.'};
  const label={id:id??doc.next,text,...snapped(p.x??prev?.x,p.z??prev?.z)};
  if(!roofPoint(label))return {error:'Place the label within the roof.'};
  if(!prev)return {next:{...doc,next:doc.next+1,labels:doc.labels.concat(label)},id:label.id};
  return {next:{...doc,labels:doc.labels.map(l=>l===prev?label:l)},id};
}
