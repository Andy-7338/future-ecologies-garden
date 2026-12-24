import {initialPeople} from './marks.js?v=aa8544ea5842';
import {W,H,N,BASE_SITE,ZONES,cellsOf,clamp,neighbours,point,index,occupied,footprint} from './site.js?v=aa8544ea5842';
import {groups} from './pieces.js?v=aa8544ea5842';
import {isRamp,snapRamp} from './ramp.js?v=aa8544ea5842';
import {spatialMap,obstructs,placement,arrangementError,objectLocked} from './access.js?v=aa8544ea5842';

export function blank(site=BASE_SITE) {
  return {name:'Blank garden',next:1,site:{...site},grid:Array(N).fill(0),patches:{},objects:[],labels:[],people:initialPeople()};
}
export class History {
  constructor(doc,limit=80) { this.doc=doc; this.limit=limit; this.past=[]; this.future=[]; }
  commit(next,label) {
    if(!next || this.doc===next) return;
    this.past.push({doc:this.doc,label});
    if(this.past.length>this.limit)this.past.shift();
    this.future.length=0;
    this.doc=next;
  }
  travel(from,to) {
    if(!from.length) return;
    const {doc,label}=from.pop();
    to.push({doc:this.doc,label});
    this.doc=doc;
    return label;
  }
  undo() { return this.travel(this.past,this.future); }
  redo() { return this.travel(this.future,this.past); }
}

// Flood by identity so an independently drawn, touching patch never gets
// swept up merely because it has the same activity or colour.
export function region(grid,start,barrier=()=>false) {
  if(barrier(start))return [];
  const queue=[start],seen=new Set(queue);
  for(let k=0;k<queue.length;k++) for(const n of neighbours(queue[k])) {
    if(seen.has(n) || grid[n]!==grid[start] || barrier(n)) continue;
    seen.add(n); queue.push(n);
  }
  return queue;
}
export function stroke(from,to,size=1,rectangle=false) {
  const [x0,z0]=point(from),[x1,z1]=point(to);
  if(rectangle) {
    const w=Math.max(size,Math.abs(x1-x0)+1), h=Math.max(size,Math.abs(z1-z0)+1);
    return cellsOf(Math.min(W-w,Math.min(x0,x1)),Math.min(H-h,Math.min(z0,z1)),w,h);
  }
  const steps=Math.max(1,Math.abs(x1-x0),Math.abs(z1-z0)), out=new Set();
  const half=Math.floor(size/2);
  for(let k=0;k<=steps;k++) {
    const x=clamp(Math.round(x0+(x1-x0)*k/steps)-half,0,W-size);
    const z=clamp(Math.round(z0+(z1-z0)*k/steps)-half,0,H-size);
    for(const i of cellsOf(x,z,size,size))out.add(i);
    if(k && size===1 && x0!==x1 && z0!==z1) out.add(index(Math.round(x0+(x1-x0)*(k-1)/steps),z));
  }
  return [...out];
}
function newPatch(doc,kind) {
  const id=doc.next++;
  doc.patches[id]={id,kind,locked:false};
  return id;
}
export function splitPatches(doc) {
  // Retain the old ID on the largest remaining island after cutting a patch.
  const seen=new Set(), byPatch=new Map();
  doc.grid.forEach((id,i)=>{
    if(!id||seen.has(i))return;
    const cells=region(doc.grid,i);
    cells.forEach(n=>seen.add(n));
    if(!byPatch.has(id))byPatch.set(id,[]);
    byPatch.get(id).push(cells);
  });
  for (const p of Object.values(doc.patches)) {
    const islands=byPatch.get(p.id);
    if(!islands) {delete doc.patches[p.id]; continue;}
    islands.sort((a,b)=>b.length-a.length);
    for(const cells of islands.slice(1)) {
      const clone=newPatch(doc,p.kind);
      doc.patches[clone].locked=p.locked;
      cells.forEach(i=>{doc.grid[i]=clone;});
    }
  }
}
export function fillCells(doc,start) {
  const {solids,covers}=spatialMap(doc);
  return region(doc.grid,start,i=>solids[i]?.locked||covers[i]?.locked||doc.patches[doc.grid[i]]?.locked);
}
export function paintBlocked(doc,map,i,kind) {
  const solid=map.solids[i],cover=map.covers[i];
  return doc.patches[doc.grid[i]]?.locked||solid?.locked||cover?.locked||
    (solid && obstructs(kind,solid))||(cover && kind==='clear');
}

// A stroke changes a draft copy only. The caller shows conflicts before
// adopting any of the unblocked portion as one atomic undo step.
export function repaint(doc,batches) {
  const map=spatialMap(doc);
  const next={...doc,grid:doc.grid.slice(),patches:structuredClone(doc.patches)};
  const conflicts=new Set(),changed=new Set();
  let selected=null;
  for(const {cells,kind,extend} of batches) {
    let patch=extend&&doc.patches[extend]?.kind===kind?extend:0;
    for(const i of cells) {
      if(!Number.isInteger(i)||i<0||i>=N||(kind&&!ZONES[kind]))continue;
      if(paintBlocked(doc,map,i,kind)||doc.patches[patch]?.locked){conflicts.add(i);continue;}
      if(kind&&!patch)patch=newPatch(next,kind);
      if(next.grid[i]!==patch){next.grid[i]=patch;changed.add(i);}
    }
    selected=patch;
  }
  splitPatches(next);
  return {next:changed.size?next:null,selected:next.patches[selected]?.id||null,
    conflicts:[...conflicts],changed:[...changed]};
}
export function updatePatch(doc,id,changes) {
  const p=doc.patches[id];
  if(!p||p.locked&&changes.locked!==false)return null;
  return {...doc,patches:{...doc.patches,[id]:{...p,...changes}}};
}
export function editObject(doc,object,action='add') {
  const editing=action==='edit',old=editing?doc.objects.find(o=>o.id===object.id):null;
  if(editing&&!old)return {error:'Select an object first.'};
  if(editing&&objectLocked(doc,old))return {error:'Unlock the object or zone first.'};
  const error=placement(doc,object,old?.id??null);
  if(error)return {error};
  const next={...doc,objects:doc.objects.slice()};
  if(!editing)next.objects.push({...object,id:next.next++});
  else next.objects[next.objects.indexOf(old)]=object;
  return {next};
}

// Place an integrated set as several independent objects. A failed
// component never leaves the rest of the set behind.
export function placeSet(doc,items,preview=false) {
  const error=arrangementError(doc,items);
  if(error)return {error,ghosts:items};
  if(preview)return {ghosts:items};
  const next={...doc,objects:doc.objects.slice()},ids=[];
  const integrated=items.length>1&&items.some(o=>groups.includes(o.kind))&&items.every(o=>o.plants||groups.includes(o.kind));
  for(const o of items) {
    const id=next.next++;
    ids.push(id);next.objects.push(integrated?{...o,id,assembly:ids[0]}:{...o,id});
  }
  return {next,ids};
}
export function groupEdit(doc,ids,op,preview=false) {
  const members=doc.objects.filter(o=>ids.includes(o.id));
  if(!members.length)return {error:'Choose a bed or piece of furniture first.'};
  if(members.some(o=>objectLocked(doc,o))&&!['toggle-lock','copy'].includes(op.type))
    return {error:'Unlock the selection and its zones first.'};
  if(op.type==='toggle-lock') {
    if(members.some(o=>occupied(o).some(i=>doc.patches[doc.grid[i]]?.locked)))
      return {error:'Unlock the zone before changing its objects.'};
    const locked=!members.every(o=>o.locked);
    return {next:{...doc,objects:doc.objects.map(o=>ids.includes(o.id)?{...o,locked}:o)},ids};
  }
  const base={...doc,objects:op.type==='copy'?[...doc.objects]:doc.objects.filter(o=>!ids.includes(o.id))};
  if(op.type==='remove')return {next:base,ids:[]};
  if(op.type==='rotate'&&members.some(isRamp))return {error:'Move the ramp to another edge to turn it.'};
  const x0=Math.min(...members.map(o=>o.x)),z0=Math.min(...members.map(o=>o.z));
  const z1=Math.max(...members.map(o=>o.z+footprint(o).h));
  const assemblies=new Map();
  const ghosts=members.map(o=>{
    const item={...o,manual:true};
    if(isRamp(o)&&members.length===1){
      const anchored=snapRamp(o.x+op.dx+1,o.z+op.dz+1);
      return {...item,...anchored,id:op.type==='copy'?base.next++:o.id};
    }
    if(op.type==='rotate')return {...item,turn:(o.turn+1)%4,x:x0+z1-o.z-footprint(o).h,z:z0+o.x-x0};
    if(op.type==='copy') {
      if(o.assembly) {
        if(!assemblies.has(o.assembly))assemblies.set(o.assembly,base.next);
        item.assembly=assemblies.get(o.assembly);
      }
      return {...item,x:o.x+op.dx,z:o.z+op.dz,id:base.next++,locked:false};
    }
    return {...item,x:o.x+op.dx,z:o.z+op.dz};
  });
  const error=arrangementError(base,ghosts);
  if(error)return {error,ghosts};
  if(preview)return {ghosts};
  base.objects.push(...ghosts);
  return {next:base,ids:ghosts.map(o=>o.id)};
}
