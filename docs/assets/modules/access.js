import {W,H,N,index,inside,insidePlot,occupied,footprint,strips,floorCells,isBed} from './site.js?v=aa8544ea5842';
import {EQUIPMENT,isCover,pieceSpec,sizeError} from './pieces.js?v=aa8544ea5842';
import {isRamp,rampError,snapRamp} from './ramp.js?v=aa8544ea5842';
import {plantHeight} from './plants.js?v=aa8544ea5842';

// Each side of the slab meets at least a metre of timber decking. Pad the
// grid with that band for tending and approach tests only. No exterior
// position is available for a new object or zone.
const PAD=2, COLS=W+PAD*2, ROWS=H+PAD*2;
const offset=(x,z)=>(z+PAD)*COLS+x+PAD;
const extCell=Array.from({length:COLS*ROWS},(_,i)=>{
  const x=i%COLS-PAD,z=Math.floor(i/COLS)-PAD;
  return inside(x,z)?index(x,z):-1;
});
const steps=[1,-1,COLS,-COLS];
export function walkable(solids) {
  // A connected succession of 1 m squares, with a full side in common.
  // Cell-only flood fills would allow gaps of 50 cm and diagonal squeezes.
  const allowed=new Uint8Array(extCell.length), valid=new Uint8Array(extCell.length);
  const reach=new Uint8Array(extCell.length);
  for(let i=0;i<extCell.length;i++)allowed[i]=extCell[i]<0||!solids[extCell[i]]||isRamp(solids[extCell[i]]);
  for(let y=0;y<ROWS-1;y++)for(let x=0;x<COLS-1;x++) {
    const i=y*COLS+x;
    valid[i]=allowed[i]&allowed[i+1]&allowed[i+COLS]&allowed[i+COLS+1];
  }
  const queue=new Int32Array(extCell.length);
  let length=1;
  valid[0]=0;
  for(let k=0;k<length;k++) {
    const i=queue[k];
    reach[i]=reach[i+1]=reach[i+COLS]=reach[i+COLS+1]=1;
    for(let d=0;d<4;d++) {
      const p=i+steps[d];
      if(valid[p]){valid[p]=0;queue[length++]=p;}
    }
  }
  return (x,z)=>reach[offset(x,z)]===1;
}
export function spatialMap(doc,skip=null) {
  const solids=Array(N).fill(null),aprons=Array(N).fill(null),covers=Array(N).fill(null);
  const map={solids,aprons,covers};
  for(const o of doc.objects)if(o.id!==skip)reserve(map,o);
  return map;
}
function reserve({solids,aprons,covers},o) {
  for(const i of floorCells(o))solids[i]=o;
  for(const strip of strips(o))for(const i of strip)aprons[i]=o;
  if(isCover(o))for(const i of occupied(o))covers[i]=o;
}
export function obstructs(kind,o) {
  if(isRamp(o))return kind==='clear';
  return kind==='clear'||kind==='path'||(kind==='open'&&(!EQUIPMENT[o.kind]||isCover(o)||EQUIPMENT[o.kind]?.apron));
}
export function walking(objects,solids) {
  if(!objects.length)return null;
  const reachable=walkable(solids);
  for(const o of objects) {
    if(isCover(o))continue;
    const {w,h}=footprint(o),{x,z}=o;
    for(const strip of strips(o))for(const i of strip) {
      if(!reachable(i%W,Math.floor(i/W)))return o.productive?
        'Leave 1 m clear along both long sides. The timber deck counts.':
        'Leave 1 m clear in front of the unit.';
    }
    const enough=(n,at)=>{
      let run=0;
      for(let k=0;k<n;k++) {
        run=at(k)?run+1:0;
        if(run>=Math.min(n,2))return true;
      }
      return false;
    };
    const bench=['bench','longBench'].includes(o.kind);
    // Bench approaches need to reach a long face in either orientation.
    if((!bench||w>h)&&(enough(w,i=>reachable(x+i,z-1))||enough(w,i=>reachable(x+i,z+h))))continue;
    if((!bench||h>w)&&(enough(h,i=>reachable(x-1,z+i))||enough(h,i=>reachable(x+w,z+i))))continue;
    if(bench)return 'Leave 1 m of space beside the bench.';
    return 'Keep a 1 m approach open to every bed and piece of furniture.';
  }
  return null;
}
export const objectLocked=(doc,o)=>o.locked||occupied(o).some(i=>doc.patches[doc.grid[i]]?.locked);
function high(o,cover) {
  const clearance=pieceSpec(cover).height-(cover.kind==='canopy'?.5:.47);
  const height=isBed(o)?plantHeight(o):pieceSpec(o)?.height;
  return height>clearance;
}
export const TOO_TALL='Move tall planting clear of the shade structure.';
export const ACCESS_ERROR='Leave 1 m clear along both long sides of productive beds and in front of equipment or tiered seating.';
function footprintError(doc,o,map,existing=false) {
  if(EQUIPMENT[o.kind]?.inBed)return 'Select a planter to hold the solar stake.';
  if(isRamp(o)){
    const error=rampError(o);
    if(error)return error;
  }
  if(isCover(o)&&o.size&&sizeError(o.size))return sizeError(o.size);
  if(!insidePlot(o))return 'Move the whole piece inside the 18 × 15 m slab.';
  const {solids,aprons,covers}=map;
  const overhead=isCover(o),cells=occupied(o),base=overhead?floorCells(o):cells;
  for(const i of cells) {
    const patch=doc.patches[doc.grid[i]];
    if(!existing&&patch?.locked)return 'This zone is locked. Choose another location or unlock it first.';
    if(overhead && covers[i])return 'Shade structures cannot overlap. Move the canopy.';
    if(overhead && solids[i] && high(solids[i],o) || !overhead && covers[i] && high(o,covers[i]))return TOO_TALL;
    if(patch?.kind==='clear')return 'This area must stay clear. Choose another location.';
  }
  for(const i of base) {
    if(solids[i])return 'The footprints overlap. Move to a free position.';
    if(isRamp(aprons[i]))return 'Keep the ramp landing clear for 1.60 m.';
    if(aprons[i])return ACCESS_ERROR;
    if(obstructs(doc.patches[doc.grid[i]]?.kind,o))return 'Keep paths and reserved space clear. Choose another location.';
  }
  for(const a of strips(o))for(const i of a){
    if(isRamp(o)&&solids[i])return 'Leave 1.60 m clear at the foot of the ramp.';
    if(solids[i])return ACCESS_ERROR;
  }
  return null;
}
export function placement(doc,o,skip=null,map=spatialMap(doc,skip)) {
  const error=footprintError(doc,o,map);
  if(error)return error;
  // Callers can reuse the same map for many candidate positions.
  const next=map.solids.slice();
  for(const i of floorCells(o))next[i]=o;
  const kept=skip==null?doc.objects:doc.objects.filter(p=>p.id!==skip);
  return walking(kept.concat(o),next);
}

// Check conflicts as each footprint is reserved. The accessibility flood
// fill needs the complete arrangement only once, including for large files.
// Existing objects may be locked. New placements must honour every lock.
export function arrangementError(doc,additions=null) {
  const existing=additions===null;
  const map=spatialMap(existing?{objects:[]}:doc);
  for(const o of additions??doc.objects){
    const error=footprintError(doc,o,map,existing);
    if(error)return error;
    reserve(map,o);
  }
  return walking(existing?doc.objects:doc.objects.concat(additions),map.solids);
}
export function pathReport(doc) {
  const path=doc.grid.map(id=>doc.patches[id]?.kind==='path');
  const wide=new Uint8Array(N);
  for(let z=0;z<H-1;z++)for(let x=0;x<W-1;x++) {
    const i=index(x,z);
    if(path[i]&&path[i+1]&&path[i+W]&&path[i+W+1])
      wide[i]=wide[i+1]=wide[i+W]=wide[i+W+1]=1;
  }
  return path.flatMap((on,i)=>on&&!wide[i]?[i]:[]);
}

// The placement overlays use the same test as insertion. Compute the
// valid half-metre entry points once for each immutable design.
const entries=new WeakMap();
export function rampEntries(doc,skip=null){
  let cache=entries.get(doc);
  if(!cache){cache=new Map();entries.set(doc,cache);}
  if(cache.has(skip))return cache.get(skip);
  const map=spatialMap(doc,skip),points=[];
  for(const z of [0,H-1])for(let x=1;x<W-1;x++)
    if(!placement(doc,snapRamp(x,z),skip,map))points.push([x,z]);
  for(const x of [0,W-1])for(let z=1;z<H-1;z++)
    if(!placement(doc,snapRamp(x,z),skip,map))points.push([x,z]);
  cache.set(skip,points);
  return points;
}
