import {MODULES,STEP,footprint} from './site.js?v=a9a6e5c0a0a4';
import {rotatedOffset} from './pieces.js?v=a9a6e5c0a0a4';

import {PLANTS} from './catalogue.js?v=a9a6e5c0a0a4';
export {PLANTS};
export const MIXES={
  greens:{name:'Leafy mix',keys:['lettuce','ruby','bok']},
  flowers:{name:'Flower mix',keys:['salvia','marigold']}
};
export const optionsFor=kind=>Object.keys(PLANTS).filter(k=>PLANTS[k].beds.includes(kind));
export const cropsFor=key=>MIXES[key]?.keys||(PLANTS[key]?[key]:[]);
export const plantingName=key=>PLANTS[key]?.name||MIXES[key]?.name||'Empty';
export const bedSize=kind=>[MODULES[kind].w*STEP-.16,MODULES[kind].h*STEP-.16];
export const plantingKeys=bed=>[...new Set((bed.plants||[]).map(p=>p.species))];
export function bedContents(bed) {
  const keys=plantingKeys(bed);
  return keys.length>1 ? MIXES[bed.scheme]?.name || 'Mixed planting':plantingName(keys[0]);
}
export function plantPosition(o,p) {
  const {w,h}=MODULES[o.kind];
  const [x,z]=rotatedOffset(p.u,p.v,w*STEP,h*STEP,o.turn);
  return [o.x*STEP+x,o.z*STEP+z];
}
export function soilCoordinates(o,x,z) {
  const {w,h}=footprint(o);
  return rotatedOffset(x-o.x*STEP,z-o.z*STEP,w*STEP,h*STEP,4-o.turn);
}
export function plantError(bed,p,skip=-1) {
  const spec=PLANTS[p.species];
  if(!spec?.beds.includes(bed.kind))return 'Choose a compatible plant for this planter size.';
  const [w,d]=bedSize(bed.kind);
  const pad=.08+Math.min(.24,spec.spacing*.38);
  if(!Number.isFinite(p.u)||!Number.isFinite(p.v)||p.u<pad||p.v<pad||p.u>w+.16-pad||p.v>d+.16-pad)
    return 'Place the plant farther from the planter rim.';
  if(bed.plants.some((q,i)=>skip!==i&&Math.hypot(p.u-q.u,p.v-q.v)<(spec.spacing+PLANTS[q.species].spacing)/2-1e-6))
    return 'Leave more space between plants or choose a smaller species.';
  return null;
}
export function withPlants(bed,plants,scheme='') {
  return {...bed,plants,scheme,productive:plants.some(p=>PLANTS[p.species].productive)};
}
// Positions live in the planter's own axes, so a rigid move or turn never
// resamples the planting. Preserve individual placements on ordinary fills.
export function fillBed(bed,scheme,keepIndividuals=true) {
  const keys=cropsFor(scheme);
  const plants=keepIndividuals?bed.plants.filter(p=>p.manual):[];
  if(!keys.length)return withPlants(bed,plants);
  if(keys.some(k=>!PLANTS[k].beds.includes(bed.kind)))throw Error('Choose a compatible plant for this bed.');
  const spacing=Math.max(...keys.map(k=>PLANTS[k].spacing));
  const [width,depth]=bedSize(bed.kind);
  const cols=Math.floor(width/spacing+1e-5),rows=Math.floor(depth/spacing+1e-5);
  for(let col=0;col<cols;col++)for(let row=0;row<rows;row++) {
    const species=keys[(col+row)%keys.length];
    const p={species,u:.08+(col+.5)*width/cols,v:.08+(row+.5)*depth/rows};
    if(!plantError({...bed,plants},p))plants.push(p);
  }
  return withPlants(bed,plants,scheme);
}
export function makeBed(kind,x=0,z=0,turn=0,scheme='') {
  return fillBed({kind,x,z,turn,locked:false,plants:[]},scheme);
}
export function individual(bed,p,at=-1) {
  const error=plantError(bed,p,at);
  if(error)return {error};
  const plants=bed.plants.slice();
  plants[at<0?plants.length:at]={...p,manual:true};
  return {bed:withPlants(bed,plants)};
}
export function plantHeight(o) {
  return MODULES[o.kind].height+Math.max(0,...o.plants.map(p=>PLANTS[p.species].height));
}
