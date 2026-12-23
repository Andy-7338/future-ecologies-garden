import {footprint,MODULES} from './site.js';
import {pieceSpec} from './pieces.js';
import {PLANTS,plantHeight,plantingKeys} from './plants.js';
import {sunPosition,existingShadows,contains} from './solar.js';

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
function blocks(o,x,y,z,dx,dz) {
  const {w,h}=footprint(o),x0=o.x*.5,z0=o.z*.5,x1=x0+w*.5,z1=z0+h*.5;
  const piece=pieceSpec(o);
  if(piece?.overhead) {
    const a=x+(piece.height-y)*dx,b=z+(piece.height-y)*dz;
    if(a<x0||a>x1||b<z0||b>z1||piece.height<y)return 0;
    return o.kind==='pergola'?.66:1;
  }
  const height=piece?.height??plantHeight(o);
  if(height<=y)return 0;
  let min=0,max=height-y;
  for(const [p,delta,a,b] of [[x,dx,x0,x1],[z,dz,z0,z1]]) {
    if(Math.abs(delta)<1e-8) {if(p<a||p>b)return 0;continue;}
    const A=(a-p)/delta,B=(b-p)/delta;
    min=Math.max(min,Math.min(A,B));max=Math.min(max,Math.max(A,B));
    if(min>max)return 0;
  }
  return !piece && min+y>MODULES[o.kind].height?.56:1;
}
export function sunHours(doc,o,iso='2026-06-21') {
  const {w,h}=footprint(o),x=o.x*.5+w*.25,z=o.z*.5+h*.25;
  const y=MODULES[o.kind]?.height??.7;
  let total=0;
  for(const {dx,dz,shade} of daylight(doc.site,iso)) {
    // Translation of the ground shadow onto the receiving plane.
    if(shade.some(poly=>contains(poly,x-y*dx,z-y*dz)))continue;
    let light=1;
    for(const other of doc.objects) {
      if(other===o||o.id!=null&&other.id===o.id)continue;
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
