import {footprint,MODULES} from './site.js?v=aa8544ea5842';
import {pieceSpec} from './pieces.js?v=aa8544ea5842';
import {PLANTS,plantHeight,plantingKeys} from './plants.js?v=aa8544ea5842';
import {sunPosition,existingShadows,contains} from './solar.js?v=aa8544ea5842';

// Quick single-bed light check, separate from the live shadow map.
// Use the Shanghai study date and the bed's own planting height. The
// geometry of this bed, including its plants, is excluded from occlusion.
const calendar=new Map();
export function daylight(site,iso) {
  const key=[site.north,site.east,site.west,iso].join(':');
  if(calendar.has(key))return calendar.get(key);
  const samples=[];
  for(let m=15;m<1440;m+=30) {
    const s=sunPosition(iso,m,site.north);
    if(!s.daylight)continue;
    const dx=s.x/s.y,dz=s.z/s.y;
    samples.push({dx,dz,shade:existingShadows(site,s),m});
  }
  if(calendar.size>=12)calendar.delete(calendar.keys().next().value);
  calendar.set(key,samples);
  return samples;
}
// Reuse the same obstacle bounds for every daylight sample in a check.
// Keep these local since the generator can move objects between checks.
function obstacle(o) {
  const {w,h}=footprint(o),x0=o.x*.5,z0=o.z*.5;
  const piece=pieceSpec(o);
  return {x0,z0,x1:x0+w*.5,z1:z0+h*.5,height:piece?.height??plantHeight(o),
    roof:piece?.overhead?(piece.shade??1):0,rim:MODULES[o.kind]?.height};
}
function blocks({x0,z0,x1,z1,height,roof,rim},x,y,z,dx,dz) {
  if(roof) {
    const a=x+(height-y)*dx,b=z+(height-y)*dz;
    return a<x0||a>x1||b<z0||b>z1?0:roof;
  }
  let min=0,max=height-y;
  for(const [p,delta,a,b] of [[x,dx,x0,x1],[z,dz,z0,z1]]) {
    if(Math.abs(delta)<1e-8) {if(p<a||p>b)return 0;continue;}
    const A=(a-p)/delta,B=(b-p)/delta;
    min=Math.max(min,Math.min(A,B));max=Math.min(max,Math.max(A,B));
    if(min>max)return 0;
  }
  return rim!==undefined&&min+y>rim?.56:1;
}
export function sunHours(doc,o,iso='2026-06-21') {
  const {w,h}=footprint(o),x=o.x*.5+w*.25,z=o.z*.5+h*.25;
  const y=MODULES[o.kind]?.height??.7;
  const obstacles=[];
  for(const other of doc.objects){
    if(other===o||o.id!=null&&other.id===o.id)continue;
    const shape=obstacle(other);
    if(shape.height>y||shape.roof&&shape.height===y)obstacles.push(shape);
  }
  let total=0;
  for(const {dx,dz,shade} of daylight(doc.site,iso)) {
    // Translation of the ground shadow onto the receiving plane.
    if(shade.some(poly=>contains(poly,x-y*dx,z-y*dz)))continue;
    let light=1;
    for(const other of obstacles) {
      light*=1-blocks(other,x,y,z,dx,dz);
      if(!light)break;
    }
    total+=light*.5;
  }
  return Math.round(total*10)/10;
}
export function lightCheck(doc,o,iso) {
  const hours=sunHours(doc,o,iso);
  const low=plantingKeys(o).filter(k=>PLANTS[k].light>hours);
  const high=plantingKeys(o).filter(k=>PLANTS[k].maxLight!=null&&PLANTS[k].maxLight<hours);
  return {hours,low,high};
}
