import {N,MODULES,ZONES,insidePlot} from './site.js';
import {EQUIPMENT,isCover,sizeError} from './pieces.js';
import {MIXES,PLANTS,plantError} from './plants.js';
import {FIGURES,roofPoint,cleanLabel} from './marks.js';
import {stakeError} from './stakes.js';
import {placement} from './access.js';
import {DEFAULTS} from './layouts.js';

// Only serializable project data goes into a design file. Library IDs,
// thumbnails, browser state and transient tools stay on the device.
export const FORMAT='future-ecologies-design',VERSION=1,MAX_FILE=4*1024*1024;
export const cleanName=s=>s.trim().replace(/\s+/gu,' ').normalize('NFC');
export const nameKey=s=>cleanName(s).toLowerCase();
export const portableName=name=>(name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-').replace(/^\.+|[. ]+$/g,'')||'Garden')+'.ferl.json';
export function nextName(name,records) {
  const keys=new Set(records.map(r=>nameKey(r.data.doc.name)));
  const base=cleanName(name)||'My garden';
  if(!keys.has(nameKey(base)))return base;
  const match=/^(.+?) ([2-9]|[1-9]\d{1,4})$/.exec(base);
  const stem=match?match[1]:base;
  for(let n=match?Number(match[2])+1:2;;n++){
    const suffix=' '+n;
    const prefix=stem.slice(0,60-suffix.length).replace(/[\uD800-\uDBFF]$/,'').trimEnd();
    const candidate=prefix+suffix;
    if(!keys.has(nameKey(candidate)))return candidate;
  }
}
export function cameraState(app) {
  const v=app.view,u=app.ui;
  // A zoning tool temporarily switches to plan. Retain the designer's
  // actual camera rather than the temporary painting view.
  const source=(u.tool==='zones'&&app.priorCamera)||v;
  const {top,quarter,focusPlot,zoom,panX,panY}=source;
  return {top,quarter,focusPlot,zoom,panX,panY,iso:v.iso,minutes:Math.floor(v.minutes),
    people:u.people,showLabels:u.showLabels,grid:u.grid,...(u.lamps===false?{lamps:false}:{})};
}
export function designData(doc,view,name=doc.name) {
  return {format:FORMAT,version:VERSION,doc:{...doc,name:cleanName(name)},view:{...view}};
}
function check(valid,which) {
  if(!valid)throw new Error('Invalid '+which+'. Choose a complete .ferl.json design file.');
}
const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const num=(n,a,b)=>Number.isFinite(n)&&n>=a&&n<=b;
const int=(n,a,b)=>Number.isInteger(n)&&num(n,a,b);
const bool=v=>typeof v==='boolean';
const list=(v,n)=>Array.isArray(v)&&v.length<=n;
const known=(table,k)=>typeof k==='string'&&Object.hasOwn(table,k);
function fields(v,keys,which){
  check(record(v)&&Object.keys(v).every(k=>keys.includes(k)),which);
}
export function studyDate(iso){
  if(typeof iso!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(iso)||iso<'1900-01-01'||iso>'2199-12-31')return false;
  const date=new Date(iso+'T00:00:00Z');
  return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===iso;
}
function validateView(v){
  fields(v,['top','quarter','focusPlot','zoom','panX','panY','iso','minutes','people','showLabels','grid','lamps'],'view');
  check(v.lamps===undefined||bool(v.lamps),'evening lights');
  check([v.top,v.focusPlot,v.people,v.showLabels,v.grid].every(bool)&&int(v.quarter,0,3)&&
    num(v.zoom,.48,8)&&num(v.panX,-1e6,1e6)&&num(v.panY,-1e6,1e6),'camera');
  check(studyDate(v.iso)&&int(v.minutes,0,1439),'sun settings');
}
function validateGeneration(g){
  const what='layout settings';
  fields(g,['scope','zone','part','seed','date','protect','fill','strategy','prefs','attempt'],what);
  check(['map','new','zone'].includes(g.scope)&&['all','furniture','plants'].includes(g.part)&&
    (g.zone===undefined||int(g.zone,1,1e9))&&int(g.seed,0,4294967295)&&int(g.attempt,0,1e6)&&
    (g.strategy==='mix'||int(g.strategy,0,2))&&studyDate(g.date)&&bool(g.protect)&&bool(g.fill),what);
  fields(g.prefs,Object.keys(DEFAULTS),what);
  check(Object.keys(DEFAULTS).every(k=>num(g.prefs[k],0,100)),what);
}
function validateObject(o){
  const bed=known(MODULES,o.kind);
  check(bed||known(EQUIPMENT,o.kind)&&!EQUIPMENT[o.kind].inBed,'catalogue item');
  const keys=['id','x','z','turn','kind','locked','manual','assembly'];
  fields(o,keys.concat(bed?['plants','productive','scheme','stakes']:['size']),'object fields');
  check(int(o.turn,0,3)&&bool(o.locked)&&(o.manual===undefined||bool(o.manual)),'object settings');
  if(o.size!==undefined){
    fields(o.size,['width','depth','height'],'shade dimensions');
    check(isCover(o)&&!sizeError(o.size),'shade dimensions');
  }
  check(insidePlot(o),'placement');
  if(!bed)return;
  check(list(o.plants,128)&&bool(o.productive)&&(o.scheme===''||known(PLANTS,o.scheme)||known(MIXES,o.scheme)),'planter');
  if(o.stakes!==undefined){
    check(list(o.stakes,32),'solar stakes');
    for(const [i,p] of o.stakes.entries()){
      fields(p,['u','v'],'solar stake');
      check(!stakeError(o,p,i),'solar stake position');
    }
  }
  const partial={...o,plants:[]};
  for(const p of o.plants){
    fields(p,['species','u','v','manual'],'plant');
    check(known(PLANTS,p.species)&&(p.manual===undefined||bool(p.manual))&&!plantError(partial,p),'plant position or species');
    partial.plants.push(p);
  }
  check(o.productive===o.plants.some(p=>PLANTS[p.species].productive),'bed category');
}
export function validateDesign(data) {
  if(!record(data)||data.format!==FORMAT)throw new Error('Choose a .ferl.json design downloaded from Future Ecologies Research Lab.');
  if(data.version!==VERSION)throw new Error('This design uses a different file version. Open it with a compatible editor.');
  fields(data,['format','version','doc','view'],'design');
  const {doc,view}=data;
  validateView(view);
  fields(doc,['name','next','grid','site','patches','objects','people','labels','generation'],'layout');
  check(typeof doc.name==='string'&&doc.name===cleanName(doc.name)&&doc.name.length>0&&doc.name.length<=60,'design name');
  fields(doc.site,['north','east','west'],'site');
  check(num(doc.site.north,-180,180)&&num(doc.site.east,0,100)&&num(doc.site.west,0,100),'site settings');
  check(int(doc.next,1,1e9)&&list(doc.grid,N)&&doc.grid.length===N&&record(doc.patches)&&
    Object.keys(doc.patches).length<=N&&list(doc.objects,N)&&list(doc.labels,4096),'layout size');
  const ids=new Set();
  function unique(item){
    check(record(item)&&int(item.id,1,doc.next-1)&&!ids.has(item.id),'layout ID');
    ids.add(item.id);
  }
  for(const [key,p] of Object.entries(doc.patches)){
    unique(p);
    fields(p,['id','kind','locked'],'zone');
    check(String(p.id)===key&&known(ZONES,p.kind)&&bool(p.locked),'zone');
  }
  check(doc.grid.every(i=>i===0||int(i,1,doc.next-1)&&Object.hasOwn(doc.patches,i)),'zone map');
  for(const o of doc.objects){
    unique(o);validateObject(o);
    if(o.assembly!==undefined)check(int(o.assembly,1,doc.next-1),'group ID');
  }
  // Existing objects may be locked. Ignore just those locks while checking
  // the complete arrangement for collision, headroom and access problems.
  const unlocked={...doc,patches:Object.fromEntries(Object.entries(doc.patches).map(([k,v])=>[k,{...v,locked:false}]))};
  for(const o of doc.objects)check(!placement(unlocked,o,o.id),'object arrangement');
  for(const l of doc.labels) {
    unique(l);
    fields(l,['id','x','z','text'],'area label');
    check(roofPoint(l)&&typeof l.text==='string'&&!!l.text&&cleanLabel(l.text)===l.text,'area label');
  }
  check(list(doc.people,FIGURES.length)&&doc.people.length===FIGURES.length,'scale figures');
  doc.people.forEach((p,i)=>{
    fields(p,['id','x','z','angle'],'scale figure');
    check(p.id===i&&roofPoint(p)&&num(p.angle,0,360),'scale figure position');
  });
  if(doc.generation!==undefined)validateGeneration(doc.generation);
  return data;
}
export function readDesign(text) {
  if(typeof text!=='string'||text.length>MAX_FILE)throw new Error('Choose a design file under 4 MB.');
  let data;
  try {data=JSON.parse(text);}
  catch {throw new Error('This file cannot be read. Choose a .ferl.json design or a different backup.');}
  return validateDesign(data);
}
export function downloadDesign(data) {
  validateDesign(data);
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  a.download=portableName(data.doc.name);
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(a.href),60000);
}
