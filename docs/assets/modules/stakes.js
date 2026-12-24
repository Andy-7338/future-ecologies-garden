import {MODULES,isBed,W} from './site.js?v=aa8544ea5842';
import {plantPosition,soilCoordinates} from './plants.js?v=aa8544ea5842';
import {objectLocked} from './access.js?v=aa8544ea5842';

export const stakeTop=bed=>MODULES[bed.kind].height-.065+.58;
export function stakePoint(bed,p){
  const [x,z]=plantPosition(bed,p);
  return {x,z,y:stakeTop(bed)};
}
export function stakeError(bed,p,skip=-1){
  const spec=MODULES[bed.kind];
  if(!spec||!Number.isFinite(p?.u)||!Number.isFinite(p?.v)||
    p.u<.15||p.u>spec.w/2-.15||p.v<.15||p.v>spec.h/2-.15)
    return 'Choose a spot inside the planter rim.';
  if(bed.stakes?.some((q,i)=>skip!==i&&Math.hypot(p.u-q?.u,p.v-q?.v)<.28))
    return 'Leave 28 cm between solar stakes.';
  return null;
}
export function inSoil(bed,x,z){
  const [u,v]=soilCoordinates(bed,x,z);
  const local=(n,limit)=>Math.max(.15,Math.min(limit/2-.15,Math.round(n*20)/20));
  return {u:local(u,MODULES[bed.kind].w),v:local(v,MODULES[bed.kind].h)};
}
// Each stake belongs to a planter. Its coordinates rotate with the bed.
// One undo transaction covers transfers between two planters.
export function setStake(doc,source,dest){
  const bed=id=>doc.objects.find(o=>o.id===id&&isBed(o));
  const from=source&&bed(source.id),to=dest&&bed(dest.id);
  if(source&&(!Number.isInteger(source.at)||!from?.stakes?.[source.at])||dest&&!to||!source&&!dest)
    return {error:'Choose a planter for the solar stake.'};
  if(from&&objectLocked(doc,from)||to&&objectLocked(doc,to))
    return {error:'Unlock the planter and its zone first.'};
  if(to){
    const error=stakeError(to,dest,from===to?source.at:-1);
    if(error)return {error};
  }
  const objects=doc.objects.map(o=>{
    if(o!==from&&o!==to)return o;
    const stakes=[...(o.stakes||[])],item={...o,manual:true};
    if(o===from)stakes.splice(source.at,1);
    if(o===to)stakes.splice(from===to?source.at:stakes.length,0,{u:dest.u,v:dest.v});
    if(stakes.length)item.stakes=stakes;else delete item.stakes;
    return item;
  });
  return {next:{...doc,objects}};
}
export function stakeTarget(app,pos,i){
  const v=app.view;
  let bed=pos&&v.pickObject(pos.x,pos.y);
  if(!bed||!isBed(bed))bed=i!=null&&app.spatial.solids[i];
  if(!bed||!isBed(bed))return {error:'Click inside a planter to add a solar stake.'};
  const H=MODULES[bed.kind].height;
  const [x,z]=pos?v.world(pos.x,pos.y,H-.065):[i%W*.5+.25,Math.floor(i/W)*.5+.25];
  const dest={id:bed.id,...inSoil(bed,x,z)};
  const moving=app.ui.stakeFrom;
  const error=objectLocked(app.doc,bed)?'Unlock the planter or its zone first.':
    stakeError(bed,dest,moving?.id===bed.id?moving.at:-1);
  return {dest,error,point:stakePoint(bed,dest),bed};
}
export function pickStake(view,pos){
  let nearest=11,result=null;
  for(const bed of view.doc.objects)for(const [at,p] of (bed.stakes||[]).entries()){
    const {x,y,z}=stakePoint(bed,p),[a,b]=view.project(x,z,y-.08);
    const d=Math.hypot(pos.x-a,pos.y-b);
    if(d<nearest){nearest=d;result={bed,at};}
  }
  return result;
}
