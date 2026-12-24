import {W,H,N,cellsOf,point,occupied,footprint,insidePlot,isBed,FURNISHABLE} from './site.js?v=a9a6e5c0a0a4';
import {equipment,isCover,EQUIPMENT,pieceSpec} from './pieces.js?v=a9a6e5c0a0a4';
import {PLANTS,makeBed,fillBed,optionsFor,cropsFor,plantingKeys} from './plants.js?v=a9a6e5c0a0a4';
import {rng,pick} from './geometry.js?v=a9a6e5c0a0a4';
import {arrange,classroom,surround} from './arrangements.js?v=a9a6e5c0a0a4';
import {placeSet,editObject,splitPatches} from './model.js?v=a9a6e5c0a0a4';
import {objectLocked,spatialMap,pathReport} from './access.js?v=a9a6e5c0a0a4';
import {sunHours,lightCheck} from './light.js?v=a9a6e5c0a0a4';
import {labelsForVariation,handEdited} from './example.js?v=a9a6e5c0a0a4';

export const STRATEGIES=['Teaching first','Food growing first','Social garden'];
export const PREFERENCES=[
  ['density','Planting density','Few beds','More beds'],
  ['openness','Open space','Compact','Generous'],
  ['height','Plant height','Lower','Taller'],
  ['social','Seating','Individual','Shared'],
  ['clustering','Grouping','Dispersed','Clustered'],
  ['sun','Plant exposure','Shadier','Sunnier']
];
export const DEFAULTS=Object.fromEntries(PREFERENCES.map(([key])=>[key,50]));
const names={
  planting:['Growing rows','Mixed garden','Planted edge'],
  seating:['Benches','Shared tables','Planted seating'],
  teaching:['Group tables','Workshop','Outdoor class'],
  service:['Composting','Tool storage','Staff corner']
};
const choose=(rand,n)=>Math.floor(rand()*n);

function baseFor(doc,options) {
  const {scope,zone,part,protect}=options;
  const full=scope==='new';
  const keep=o=>{
    if(objectLocked(doc,o)||protect&&handEdited(o))return true;
    if(full)return false;
    if(part==='plants'||part==='furniture'&&(isBed(o)||isCover(o)))return true;
    const cells=occupied(o),ids=cells.map(i=>doc.grid[i]),pid=ids[0];
    // Do not partially cut through an object on a zone boundary.
    if(!pid||ids.some(i=>i!==pid))return true;
    if(scope==='zone'&&pid!==zone)return true;
    return !FURNISHABLE.includes(doc.patches[pid]?.kind);
  };
  const retain=new Set(doc.objects.filter(keep));
  const groups=new Set([...retain].map(o=>o.assembly).filter(Boolean));
  const result={...doc,objects:doc.objects.filter(o=>retain.has(o)||groups.has(o.assembly))};
  if(full) {
    result.grid=doc.grid.map(id=>doc.patches[id]?.locked?id:0);
    result.patches=Object.fromEntries(Object.entries(doc.patches).filter(([,p])=>p.locked));
  }
  return result;
}

// Three related families of partitions. Offsets, proportions, setbacks
// and reflection vary per seed. All distances are in half-metre cells.
function makeMap(doc,rand,strategy,family,prefs) {
  const avoid=new Set(doc.objects.flatMap(occupied));
  const flipX=rand()<.5,flipZ=rand()<.5;
  const lane=prefs.openness<30?2:prefs.openness>74?4:2+choose(rand,2);
  const px=(x,w)=>flipX?W-x-w:x,pz=(z,h)=>flipZ?H-z-h:z;
  function patch(kind,...rects) {
    const id=doc.next++;
    doc.patches[id]={id,kind,locked:false};
    for(const [x,z,w,h] of rects) {
      if(w<=0||h<=0)continue;
      for(const i of cellsOf(px(x,w),pz(z,h),w,h))
        if(!avoid.has(i)&&!doc.grid[i])doc.grid[i]=id;
    }
  }
  const path=(...r)=>patch('path',...r), beds=(...r)=>patch('planting',...r);
  const social=(...r)=>patch('seating',...r),teach=(...r)=>patch('teaching',...r);
  const open=(...r)=>patch('open',...r),service=(...r)=>patch('service',...r);
  const food=strategy===1, publicSpace=strategy===2;
  const space=prefs.openness>68;
  if(family===0) {
    const x=14+choose(rand,5)+(food?1:0),z=12+choose(rand,4),X=x+lane,Z=z+lane;
    const side=publicSpace?7:4;
    path([x,0,lane,H],[0,z,W,lane],[0,24,x,2]);
    beds([0,0,x,z]);teach([X,0,W-X,z]);
    (food?beds:social)([0,Z,x,24-Z]);
    service([0,26,10,4]);beds([10,26,x-10,4]);
    beds([X,Z,W-X-side,H-Z]);
    (food||publicSpace?social:open)([W-side,Z,side,H-Z]);
  } else if(family===1) {
    const L=7+choose(rand,3), R=7+choose(rand,3),x=L+lane,r=W-R-lane;
    const z=11+choose(rand,3),Z=z+lane;
    path([L,0,lane,H],[r,0,lane,H],[0,z,W,lane]);
    teach([x,0,r-x,z]);
    const gardenWidth=r-x;
    open([x,Z,gardenWidth,space?6:4]);
    (food?beds:social)([x,Z+(space?6:4),gardenWidth,H-Z-(space?6:4)]);
    beds([0,0,L,z]);service([0,H-6,L,6]);beds([0,Z,L,H-6-Z]);
    (publicSpace?social:beds)([W-R,0,R,z]);
    (food?social:beds)([W-R,Z,R,H-Z]);
  } else {
    const x=13+choose(rand,4),z=13+choose(rand,3),a=publicSpace?15:11+choose(rand,3);
    const X=x+lane,Z=z+lane;
    path([0,z,W,lane],[x,0,lane,z],[a,Z,lane,H-Z],[X,6,W-X,2]);
    teach([0,0,x,z]);service([W-10,0,10,6]);
    beds([X,0,W-10-X,6]);beds([X,8,W-X,z-8]);
    social([0,Z,a,H-Z]);
    const k=food?0:space?6:4;
    if(k)open([a+lane,Z,k,H-Z]);
    beds([a+lane+k,Z,W-a-lane-k,H-Z]);
  }
  for(const i of pathReport(doc))if(!doc.patches[doc.grid[i]]?.locked)doc.grid[i]=0;
  splitPatches(doc);
}

function boundary(doc,id) {
  let left=W,right=0,top=H,bottom=0;
  const cells=[];
  for(let i=0;i<N;i++)if(doc.grid[i]===id) {
    cells.push(i);const [x,z]=point(i);
    left=Math.min(x,left);right=Math.max(x+1,right);
    top=Math.min(z,top);bottom=Math.max(z+1,bottom);
  }
  return {left,top,right,bottom,w:right-left,h:bottom-top,cells};
}
function selectScheme(o,builder) {
  if(!o.plants.length||o.kind==='T'&&o.scheme!=='citrus')return o;
  const {doc,date}=builder;
  const hours=sunHours(doc,o,date);
  if(!cropsFor(o.scheme).some(k=>PLANTS[k].light>hours))return o;
  const key=o.kind==='T'?'bamboo':o.productive?'bok':'mint';
  return fillBed(o,key);
}

class Layout {
  constructor(doc,options,rand,strategy) {
    this.doc=doc;this.rand=rand;this.prefs=options.prefs;this.date=options.date;
    this.strategy=strategy;this.created=[];this.part=options.part;this.scope=options.scope;
    this.preferSail=options.scope==='new'?strategy===1||strategy===2&&rand()<.6:rand()<.44;
    this.map=spatialMap(doc);this.unfilled=[];
  }
  accept(items) {
    const doc=this.doc;
    // Cheap containment test first, including the whole shade footprint.
    for(const o of items) {
      if(!insidePlot(o)||!occupied(o).every(i=>doc.grid[i]===this.id))return false;
      if(!isCover(o)&&occupied(o).some(i=>this.map.solids[i]||this.map.aprons[i]))return false;
      if(o.scheme==='citrus'&&doc.objects.some(p=>p.scheme==='citrus'&&Math.hypot(o.x-p.x,o.z-p.z)<4))
        return false;
    }
    const group=items.map(o=>isBed(o)?selectScheme(o,this):o);
    const r=placeSet(doc,group);
    if(!r.next)return false;
    this.doc=r.next;
    this.map=spatialMap(this.doc);
    this.created.push(...r.ids);
    return true;
  }
  // Score feasible lattice anchors by distance from a desired point. This
  // also searches concave and disconnected interiors without filling holes.
  find(items,turns=[0,1],px=.5,pz=.5) {
    const b=this.b,options=[];
    if(this.scope==='zone') {
      px=Math.max(0,Math.min(1,px+(this.rand()-.5)*.45));
      pz=Math.max(0,Math.min(1,pz+(this.rand()-.5)*.45));
    }
    for(const turn of turns) {
      const group=arrange(items,0,0,turn);
      const w=Math.max(...group.map(o=>o.x+footprint(o).w));
      const h=Math.max(...group.map(o=>o.z+footprint(o).h));
      const tx=b.left+(b.w-w)*px,tz=b.top+(b.h-h)*pz;
      for(let z=b.top;z<=b.bottom-h;z++)for(let x=b.left;x<=b.right-w;x++) {
        const score=Math.abs(x-tx)+Math.abs(z-tz)+this.rand()*.70;
        options.push({x,z,group,score});
      }
    }
    options.sort((a,b)=>a.score-b.score);
    for(const {x,z,group} of options) {
      if(this.accept(group.map(o=>({...o,x:x+o.x,z:z+o.z}))))return true;
    }
    return false;
  }
  piece(kind,turns,px,pz) {return this.find([equipment(kind)],turns,px,pz);}
  arrangeZone(id,style) {
    this.id=id;this.b=boundary(this.doc,id);
    const kind=this.doc.patches[id].kind;
    const before=this.created.length;
    if(this.part==='furniture'&&kind==='planting')return;
    if(kind==='planting')this.garden(style);
    if(kind==='seating')this.seating(style);
    if(kind==='teaching')this.teach(style);
    if(kind==='service')this.service(style);
    if(before===this.created.length)this.unfilled.push(id);
  }
  garden(style) {
    const r=this.rand,prefs=this.prefs,b=this.b;
    const vertical=style===0?b.h>b.w:style===1?b.h<=b.w:r()<.5;
    const length=vertical?b.h:b.w,depth=vertical?b.w:b.h;
    const turn=Number(vertical);
    const pointAt=(u,v)=>[b.left+(vertical?v:u),b.top+(vertical?u:v)];
    const fruity=style===2||style===1&&prefs.height>25;
    const target=Math.max(1,Math.round(b.cells.length*(.20+prefs.density*.0038-prefs.openness*.001)/7));
    let n=0;
    const row=(u,v,k,crop)=>{
      if(n>=target)return false;
      const [x,z]=pointAt(u,v);
      const ok=this.accept([makeBed(k,x,z,turn,crop)]);
      if(ok)n++;
      return ok;
    };
    if(fruity) {
      const edge=r()<.5?0:Math.max(0,depth-2);
      const step=style===2?3:6;
      for(let u=0;u<=length-2&&n<Math.ceil(target*.4);u+=step) {
        const tall=r()<(prefs.height+24)/100;
        row(u,edge,'T',!tall?'gardenia':style===2?'bamboo':'citrus');
      }
    }
    const gap=prefs.openness>73?5:4;
    const count=Math.max(1,Math.floor((depth-2)/gap)+1);
    const start=fruity?0:Math.round((depth-2-(count-1)*gap)/2);
    const offset=Math.max(0,Math.floor(length%4/2));
    const scheme=pick(r,['bok','lettuce','ruby']);
    const potential=[],cluster=[r()*length,r()*depth];
    for(let v=start;v<=depth-2;v+=gap)for(let u=offset;u<=length-4;u+=4) {
      const [x,z]=pointAt(u,v);
      const light=prefs.sun===50?0:sunHours(this.doc,makeBed('L',x,z,turn),this.date);
      const radius=Math.hypot((u+2-cluster[0])/length,(v+1-cluster[1])/depth);
      const alternate=((u-offset)/4+(v-start)/gap)%2;
      const grouping=prefs.clustering>50?(50-prefs.clustering)*radius*.14:
        (50-prefs.clustering)*alternate*.10;
      const score=(prefs.sun-50)*.065*light+grouping;
      potential.push({u,v,score});
    }
    potential.sort((a,b)=>b.score-a.score);
    for(const {u,v} of potential) {
      const crop=style===0?(n<4?scheme:pick(r,['bok','greens','ruby','mint'])):
        style===1?pick(r,['mint','flowers','greens','perilla','salvia']):pick(r,['flowers','marigold','salvia']);
      const k=style===0&&n<4?'L':r()<.21+.53*prefs.height/100?'M':'L';
      if(!row(u,v,k,crop)&&style===0)row(u,v,k,'mint');
    }
    // Smaller residual pockets can take herbs, shrubs or screens.
    const corners=[[0,0],[1,1],[1,0],[0,1],[.5,.5],[1,.5],[0,.5]];
    for(const [u,v] of corners) {
      if(n>=target)break;
      const tall=style!==0&&r()<prefs.height/100;
      if(this.find([makeBed(tall?'T':'M',0,0,0,tall?'citrus':'mint')],[turn,1-turn],u,v)||
        this.find([makeBed('T',0,0,0,style===2?'bamboo':'gardenia')],[0],u,v))n++;
      else break;
    }
  }
  seating(style) {
    const b=this.b,r=this.rand,p=this.prefs,allowBeds=this.part!=='furniture';
    const turn=b.w>=b.h?0:1,turns=[turn,1-turn];
    let placed=false;
    if(style===2&&allowBeds) {
      const group=b.cells.length>=80?'eight':b.cells.length>=36?'six':'pair';
      placed=this.find(surround(group),[turn,1-turn,turn+2,3-turn]);
    }
    if(!placed&&style!==0) {
      const group=style===2?['pair','six']:p.social>70?['eight','six','pair']:['six','eight','pair'];
      placed=group.some(k=>this.piece(k,turns));
    }
    if(!placed) {
      placed=this.piece('longBench',turns,.16,.09)||this.piece('bench',turns,.1,.1);
      if(placed&&b.cells.length>18)this.piece('longBench',[turn+2,3-turn],.87,.91);
      if(placed&&b.cells.length>46)this.piece('desk',turns,.42,.48);
    }
    if(placed&&b.cells.length>92) {
      if(p.social>50||this.strategy===2)this.piece(p.social>72?'six':'pair',turns,.9,.13);
      this.piece('longBench',turns,r()<.5?.15:.85,.94);
    }
    if(allowBeds&&placed&&b.cells.length>40) {
      const edge=[[0,0],[1,1],[0,1],[1,0]];
      for(let i=0;i<Math.min(4,Math.floor(b.cells.length/40));i++) {
        const [u,v]=edge[i];
        this.find([makeBed(i===0?'T':'M',0,0,0,i===0?'gardenia':'flowers')],turns,u,v);
      }
    }
  }
  teach(style) {
    const b=this.b,turns=b.w>=b.h?[0,1]:[1,0];
    let ready=false;
    // Furniture-only regeneration may use the clear floor under the
    // retained structure. All post cells continue to participate in tests.
    if(this.part!=='furniture') {
      ready=this.find(classroom(style,!this.preferSail),turns)||this.find(classroom(style,this.preferSail),turns);
    }
    if(!ready) {
      const alternatives=[['six','pair','desk'],['longWork','work','desk'],['longBench','bench']];
      ready=alternatives[style].some(k=>this.piece(k,turns,.5,.5));
      if(!ready)ready=this.piece('bench',turns);
      if(ready&&this.part!=='furniture')this.piece('canopy',turns);
    }
    if(ready&&b.cells.length>105) {
      this.piece(style===2?'bench':'longWork',turns,.3,.04);
      if(this.part!=='furniture') {
        this.find([makeBed('M',0,0,0,'perilla')],turns,.96,.04);
        this.find([makeBed('T',0,0,0,'gardenia')],[0],.02,.92);
      }
    }
  }
  service(style) {
    const b=this.b,turns=b.w>=b.h?[0,2,1,3]:[1,3,0,2];
    let placed=false;
    if(this.scope==='new'||style===0||b.cells.length>40)
      placed=this.piece('compost',turns,style===1?.96:.04,.04);
    if(style!==0||!placed||b.cells.length>=32)this.piece('tools',turns,.96,.9);
    this.piece(style===2?'longBench':'bench',[0,1],.15,.88);
    if(style===2||b.cells.length>=50)this.piece('work',[0],.88,.18);
  }
}


function targetZones(doc,config) {
  return Object.values(doc.patches).filter(p=>!p.locked&&FURNISHABLE.includes(p.kind)&&
    (config.scope!=='zone'||config.zone===p.id));
}
function changePlanting(builder,config,style) {
  const valid=new Set(targetZones(builder.doc,config).map(p=>p.id));
  const source=builder.doc;
  for(const bed of source.objects) {
    if(!isBed(bed)||objectLocked(source,bed)||config.protect&&handEdited(bed))continue;
    const zone=source.grid[occupied(bed)[0]];
    if(config.scope==='zone'&&(!valid.has(zone)||occupied(bed).some(i=>source.grid[i]!==zone)))continue;
    const hours=sunHours(source,bed,config.date);
    const allowed=optionsFor(bed.kind).filter(k=>PLANTS[k].automatic);
    if(bed.kind!=='T')allowed.push('greens','flowers');
    const preferred=[['bok','greens','lettuce','ruby','citrus'],['mint','perilla','gardenia'],['salvia','flowers','marigold','bamboo']][style];
    const current=plantingKeys(bed);
    const penalty=key=>Math.max(0,...cropsFor(key).map(k=>PLANTS[k].light-hours));
    const order=allowed.filter(key=>key!==bed.scheme&&!(current.length===1&&current[0]===key))
      .map(key=>({key,score:(preferred.includes(key)?2:0)+builder.rand()-penalty(key)*.7}))
      .sort((a,b)=>b.score-a.score);
    for(const {key} of order) {
      const o=fillBed(bed,key,config.protect);
      const change=editObject(builder.doc,o,'edit');
      if(!change.next)continue;
      builder.doc=change.next;builder.created.push(o.id);break;
    }
  }
}

export function counts(objects) {
  const total={beds:0,plants:0,seats:0,pieces:0,shade:0};
  for(const o of objects) {
    if(isBed(o)){total.beds++;total.plants+=o.plants.length;}
    else {
      total.pieces++;
      total.seats+=EQUIPMENT[o.kind].seats||0;
      if(isCover(o))total.shade+=pieceSpec(o).width*pieceSpec(o).depth;
    }
  }
  return total;
}
// Preserve the rows of repeated trial beds. Introduce companion planting
// where the intentionally small patches could not take a varied layout.
function diversify(builder) {
  const fresh=new Set(builder.created);
  const keys=['bok','mint','marigold','citrus'];
  for(const key of keys) {
    const doc=builder.doc;
    if(doc.objects.some(o=>isBed(o)&&o.plants.some(p=>key==='bok'?PLANTS[p.species].productive:p.species===key)))continue;
    const candidates=doc.objects.filter(o=>fresh.has(o.id)&&isBed(o)&&PLANTS[key].beds.includes(o.kind)&&
      !o.assembly&&doc.patches[doc.grid[occupied(o)[0]]]?.kind==='planting'&&
      (!o.productive||doc.objects.filter(p=>p.productive).length>4)&&
      (o.scheme!=='mint'||doc.objects.filter(p=>p.scheme==='mint').length>1)&&
      (key!=='citrus'||!doc.objects.some(p=>p.scheme==='citrus'&&Math.hypot(o.x-p.x,o.z-p.z)<4)));
    const locations=candidates.map(o=>({o,hours:sunHours(doc,o,builder.date)}))
      .filter(c=>c.hours>=PLANTS[key].light).sort((a,b)=>b.hours-a.hours);
    for(const {o} of locations) {
      const result=editObject(doc,fillBed(o,key),'edit');
      if(!result.next)continue;
      builder.doc=result.next;break;
    }
  }
}
// Compare spatial changes, ignoring the new IDs assigned on insertion.
function keyFor(doc,config) {
  const part=config.part;
  const shapes=doc.objects.map(o=>{
    const f=footprint(o);
    return [o.x,o.z,o.kind,f.w,f.h,EQUIPMENT[o.kind]?.apron?o.turn:'',
      part==='plants'?o.plants?.map(p=>p.species+'@'+p.u+','+p.v).join('/'):null].join(':');
  }).sort();
  if(config.scope==='new')shapes.push(doc.grid.map(id=>doc.patches[id]?.kind||'').join('.'));
  return shapes.join('|');
}
function variant(source,config,attempt) {
  const {seed,scope,part,zone,prefs,date}=config;
  const style=(seed+attempt)%3;
  const strategy=config.strategy==='mix'?attempt%3:config.strategy;
  const family=(Math.floor(seed/3)+attempt)%3;
  const rand=rng(Math.imul(seed+1,0x9e3779b1)+Math.imul(attempt+1,0x1b873593));
  const doc=baseFor(source,config);
  if(scope==='new')makeMap(doc,rand,strategy,family,prefs);
  if(scope==='map'&&config.fill) {
    // Opt-in use of vacant land. Respect all existing painted cells.
    doc.grid=doc.grid.slice();doc.patches=structuredClone(doc.patches);
    const vacant=new Set(doc.grid.flatMap((id,i)=>id?[]:[i]));
    for(const o of doc.objects)for(const i of occupied(o))vacant.delete(i);
    if(vacant.size) {
      const id=doc.next++;
      doc.patches[id]={id,kind:'planting',locked:false};
      for(const i of vacant)doc.grid[i]=id;
      splitPatches(doc);
    }
  }
  const builder=new Layout(doc,config,rand,strategy);
  if(part==='plants')changePlanting(builder,config,style);
  else {
    const order=['teaching','service','seating','planting'];
    const targets=targetZones(doc,config).sort((a,b)=>order.indexOf(a.kind)-order.indexOf(b.kind));
    let n=0;
    const planted=targets.filter(p=>p.kind==='planting')
      .map(p=>({p,area:boundary(doc,p.id).cells.length})).sort((a,b)=>b.area-a.area);
    for(const p of targets.filter(p=>p.kind!=='planting').concat(planted.map(r=>r.p))) {
      let layout=style;
      if(scope!=='zone') {
        if(p.kind==='planting') {
          const cycle=strategy===1?[0,0,1,2]:strategy===2?[0,2,1,2]:[0,1,2,0];
          layout=cycle[n++%cycle.length];
        }
        if(p.kind==='teaching')layout=scope==='new'?(strategy+Math.floor(attempt/3))%3:style;
        if(p.kind==='seating')layout=prefs.social<25?0:prefs.social>73?1:(strategy+style+1)%3;
      }
      builder.arrangeZone(p.id,layout);
    }
  }
  if(!builder.created.length)return;
  if(scope==='new')diversify(builder);
  const result=builder.doc;
  const title=part==='plants'?['Edible greens','Herbs & shrubs','Flowers & foliage'][style]:
    scope==='zone'?names[doc.patches[zone].kind][style]:STRATEGIES[strategy];
  const next={...result,name:scope==='new'?title:source.name,generation:{...config,attempt}};
  if(source.labels.length)next.labels=labelsForVariation(source,next);
  const current=new Set(builder.created);
  const local=next.objects.filter(o=>current.has(o.id));
  const notes=[];
  if(builder.unfilled.length)notes.push(builder.unfilled.length===1?'One zone had no room for another piece.':
    builder.unfilled.length+' zones had no room for another piece.');
  const dim=local.filter(o=>isBed(o)&&lightCheck(next,o,date).low.length);
  if(dim.length)notes.push(dim.length+(dim.length===1?' bed may need':' beds may need')+' more light on this date.');
  if(scope==='zone') {
    const affected=source.objects.filter(o=>isBed(o)&&next.objects.includes(o)&&
      sunHours(next,o,date)<sunHours(source,o,date)-.49);
    if(affected.length)notes.push(affected.length+(affected.length===1?' unchanged bed loses':' unchanged beds lose')+' at least 30 min of estimated sun.');
  }
  return {doc:next,title,counts:counts(next.objects),local:counts(local),changed:builder.created,notes,attempt};
}

export function generate(source,request={}) {
  const scope=request.scope||'new',zone=request.zone;
  const part=scope==='new'?'all':request.part||'all';
  const config={scope,zone,part,seed:(request.seed??42)>>>0,date:request.date||'2026-06-21',
    protect:request.protect!==false,fill:scope==='map'&&part==='all'&&!!request.fill,
    strategy:[0,1,2].includes(request.strategy)?request.strategy:'mix',prefs:{...DEFAULTS,...request.prefs}};
  const fail=error=>({options:[],error,config});
  if(scope==='zone') {
    const p=source.patches[zone];
    if(!p||!FURNISHABLE.includes(p.kind))return fail('Choose a planting, seating, teaching or service zone.');
    if(p.locked)return fail('Unlock this zone to try variations.');
  }
  if(scope==='map'&&!config.fill&&!targetZones(source,config).length&&part!=='plants')
    return fail('Paint an activity zone first or choose New garden.');
  const seen=new Set([keyFor(source,config)]),options=[];
  for(let i=0;i<6&&options.length<3;i++) {
    const candidate=variant(source,config,i);
    if(!candidate)continue;
    const key=keyFor(candidate.doc,config);
    if(seen.has(key))continue;
    seen.add(key);options.push(candidate);
  }
  if(!options.length)return fail(part==='plants'?'No available planters. Add a bed, unlock one or allow changes to hand edits.':
    part==='furniture'?'No free furniture space. Try a larger seating, teaching or service zone.':
    'No different layout fits. Enlarge the zone, free some space or allow changes to hand edits.');
  const message=options.length<3?'Only '+options.length+(options.length===1?' different layout fits.':' different layouts fit.')+
    ' Try more space or fewer locked pieces.':'';
  return {config,options,message};
}
