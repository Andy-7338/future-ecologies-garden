import {W,H,STEP,index,point,inside,clamp,footprint,ZONES,objectName,squareMetres} from './site.js?v=aa8544ea5842';
import {pickMark,findMark,markPreview,targetPoint} from './annotations.js?v=aa8544ea5842';
import {isRamp,snapRamp} from './ramp.js?v=aa8544ea5842';
import {stakeTarget,pickStake} from './stakes.js?v=aa8544ea5842';
import {FIGURES,snapped} from './marks.js?v=aa8544ea5842';
import {objectLocked} from './access.js?v=aa8544ea5842';
import {fillCells,stroke,groupEdit,paintBlocked,placeSet} from './model.js?v=aa8544ea5842';
import {$} from './controls.js?v=aa8544ea5842';

function getCells(app,start,at) {
  const ui=app.ui;
  if(ui.brush==='fill')return fillCells(app.doc,start);
  const min=ui.kind==='path'&&ui.brush!=='erase'?2:1;
  return stroke(start,at,ui.brush==='rect'?min:Math.max(ui.size,min),ui.brush==='rect');
}
function brushPreview(app,cells) {
  const {ui,doc,spatial}=app;
  const kind=ui.brush==='erase'?'':ui.kind;
  const blocked=i=>paintBlocked(doc,spatial,i,kind);
  const conflicts=cells.filter(blocked);
  return {cells,color:kind?ZONES[kind].color+'ef':'#ffffffdc',conflicts};
}
function atCell(app,i) {
  const items=app.items(),[x,z]=point(i);
  if(items[0].kind==='ramp')return [snapRamp(x,z)];
  const w=Math.max(...items.map(o=>o.x+footprint(o).w));
  const h=Math.max(...items.map(o=>o.z+footprint(o).h));
  const dx=clamp(x-Math.floor(w/2),0,W-w),dz=clamp(z-Math.floor(h/2),0,H-h);
  return items.map(o=>({...o,x:o.x+dx,z:o.z+dz,manual:true}));
}
function relocate(app,i) {
  const objects=app.selected,[x,z]=point(i);
  if(objects.length===1&&objects[0].kind==='ramp')return {type:app.ui.placing,dx:x-objects[0].x-1,dz:z-objects[0].z-1};
  return {type:app.ui.placing,dx:x-Math.min(...objects.map(o=>o.x)),dz:z-Math.min(...objects.map(o=>o.z))};
}
function describe(app,i) {
  const doc=app.doc,p=doc.patches[doc.grid[i]],obj=app.spatial.solids[i];
  const [x,z]=point(i);
  return [x*.5+' m, '+z*.5+' m',(p? ZONES[p.kind].name+(p.locked?' · Locked':''):'Unassigned'),
    obj&&objectName(obj)].filter(Boolean).join(' · ');
}

export function bindInput(app) {
  const {view:v,ui}=app, canvas=v.canvas;
  const editing=()=>ui.mode==='edit'&&!ui.generation;
  const adding=()=>['planters','furniture'].includes(ui.tool);
  const lighting=()=>ui.tool==='furniture'&&ui.piece==='solar';
  const pointers=new Map();
  let active=null,pinch=null,rectStart=null,lastHover=null;
  function local(e) {
    const box=canvas.getBoundingClientRect();
    return {x:e.clientX-box.left,y:e.clientY-box.top};
  }
  function cell(pos) {
    const [x,z]=v.world(pos.x,pos.y,v.zoning?.038:0).map(a=>Math.floor(a/STEP));
    // A click just on the deck side of the junction belongs to the same edge.
    const ramp=ui.tool==='furniture'&&ui.piece==='ramp'||ui.placing&&ui.objects.length===1&&isRamp(app.selected[0]);
    if(ramp&&x>=-2&&x<W+2&&z>=-2&&z<H+2)
      return index(clamp(x,0,W-1),clamp(z,0,H-1));
    return inside(x,z)?index(x,z):null;
  }
  function preview(i,pos,items) {
    ui.preview=null;ui.hoverObject=null;ui.markPreview=null;
    let text='',invalid=false;
    if(!editing()){app.tip('');app.cursor();return;}
    if(lighting()){
      const stake=stakeTarget(app,pos,i);
      ui.preview={stake,error:stake.error};
      if(!stake.error&&$('#notice.error:not([hidden])'))app.notify('');
      app.tip(stake.error||'Place solar stake',pos.x,pos.y,!!stake.error);app.hud();app.cursor();return;
    }
    if(ui.tool==='labels'||ui.movingMark) {
      const error=markPreview(app,ui.movingMark?ui.mark:null,targetPoint(v,pos));
      app.tip(error||'',pos.x,pos.y,true);app.hud();app.cursor();return;
    }
    const drawing=ui.tool==='zones'&&ui.brush!=='pick';
    if(i!=null && !v.existing) {
      if(drawing) {
        const cells=items || getCells(app,rectStart??i,i);
        const b=ui.preview=brushPreview(app,cells);
        text=squareMetres(b.cells.length-b.conflicts.length);
        if(!cells.length||b.conflicts.length) {
          invalid=true;text+=cells.length? ' · '+b.conflicts.length+' protected':' · Choose unprotected ground';
        }
      } else if(adding()||ui.placing) {
        const b=ui.preview=ui.placing?groupEdit(app.doc,ui.objects,relocate(app,i),true):placeSet(app.doc,atCell(app,i),true);
        if(!b.error&&b.ghosts[0]?.kind==='ramp'&&$('#notice.error:not([hidden])'))app.notify('');
        text=b.error || (ui.placing?'Choose this position':objectName(b.ghosts[0]));
        invalid=!!b.error;
      }
    } else if(drawing||adding()||ui.placing) {text='Outside the garden slab';invalid=true;}
    if((ui.tool==='select'||ui.tool==='zones'&&!drawing)&&!ui.placing&&pos) {
      const mark=pickMark(v,ui,pos),o=v.pickObject(pos.x,pos.y);
      const lamp=!v.zoning&&pickStake(v,pos);
      if(lamp){ui.hoverObject=lamp.bed.id;text='Solar stake · Select to move or remove';}
      else if(mark){
        ui.hoverObject='mark';text=mark.type==='person'?FIGURES[mark.id].name+' · Drag to move':'Drag to move label';
      } else if(o) {
        ui.hoverObject=o.id;
        text=objectName(o)+(objectLocked(app.doc,o)?' · Locked':'');
      } else if(i!=null) {
        const p=app.doc.patches[app.doc.grid[i]];
        text=p ? ZONES[p.kind].name+' · '+squareMetres(app.doc.grid.filter(v=>v===p.id).length) : '';
      }
    }
    app.tip(text,pos?.x || 0,pos?.y || 0,invalid);app.hud();app.cursor();
  }
  function selectAt(at,o,shift) {
    const p=at==null?null:app.doc.grid[at];
    if(v.zoning)app.selectZone(p);
    else app.select(o,o?null:p,shift);
  }
  function activate(i,shift=false,pos=null) {
    if(!editing())return;
    if(lighting()){
      const {error,dest}=stakeTarget(app,pos,i);
      if(error)app.notify(error,true);else app.applyStake(ui.stakeFrom,dest);
      return;
    }
    if(i==null)return;
    if(ui.tool==='labels'||ui.movingMark) {
      const [x,z]=point(i).map(n=>n*.5+.25);
      if(ui.movingMark)app.changeMark(ui.mark,{x,z});else app.newLabel({x,z});
      return;
    }
    if(ui.placing) {app.transform(relocate(app,i));return;}
    if(ui.tool==='zones') {
      if(ui.brush==='pick'){app.selectZone(app.doc.grid[i]);return;}
      if(ui.brush==='rect' && rectStart==null) {
        rectStart=i;app.notify('Choose the opposite corner and press Enter.');return;
      }
      const cells=getCells(app,rectStart??i,i);rectStart=null;app.applyPaint(cells);
    } else if(adding())app.add(atCell(app,i));
    else if(ui.tool==='select')selectAt(i,app.spatial.solids[i]||app.spatial.covers[i],shift);
  }
  function pinchState() {
    const [a,b]=[...pointers.values()];
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function resetPointer() {
    active=null;rectStart=null;
    ui.preview=null;ui.markPreview=null;ui.panning=false;ui.hoverObject=null;app.tip('');app.cursor();
  }
  app.abortPointer=()=>{
    pointers.clear();pinch=null;ui.space=false;resetPointer();
  };
  app.repreview=()=>{
    if(ui.keyCell!=null) {
      const [x,z]=point(ui.keyCell),[u,vv]=v.project(x/2+.25,z/2+.25);
      preview(ui.keyCell,{x:u,y:vv});
    } else if(lastHover&&canvas.matches(':hover'))preview(cell(lastHover),lastHover);
  };
  // Pointer events already handle taps, drags and pinches. A synthetic click
  // after pointerup can otherwise hit a button in a newly opened sheet.
  canvas.addEventListener('touchend',e=>{if(e.cancelable)e.preventDefault();},{passive:false});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('wheel',e=>{
    e.preventDefault();
    const p=local(e);
    v.zoomAt(Math.exp(-clamp(e.deltaY*(e.deltaMode===1?.035:e.ctrlKey?.012:.00155),-.5,.5)),p.x,p.y);
    ui.preview=null;ui.markPreview=null;app.tip('');
  },{passive:false});
  canvas.addEventListener('pointerdown',e=>{
    if(e.button>2)return;
    e.preventDefault();canvas.focus({preventScroll:true});
    const p=local(e);
    canvas.setPointerCapture(e.pointerId);pointers.set(e.pointerId,p);
    ui.keyCell=null;rectStart=null;app.notify('');app.tip('');
    if(pointers.size>=2) {
      resetPointer();pinch=pinchState();app.hud();return;
    }
    const at=cell(p),hit=editing()?v.pickObject(p.x,p.y,e.altKey):null;
    const stake=editing()&&ui.tool==='select'&&!ui.placing&&!e.shiftKey&&!e.altKey&&pickStake(v,p);
    const mark=editing()&&!adding()&&!e.altKey&&!e.shiftKey?pickMark(v,ui,p):null;
    let intent='pan';
    if(editing()&&!(ui.space||e.button!==0)) {
      if(ui.movingMark)intent='mark-place';
      else if(stake)intent='stake';
      else if(mark)intent='mark-drag';
      else if(ui.tool==='labels')intent='mark-place';
      else if(ui.placing)intent='placing';
      else if(ui.tool==='zones'&&ui.brush!=='pick'&&at!=null)intent='paint';
      else if(adding())intent='add';
      else if(ui.tool==='select' && hit)intent='drag';
    }
    active={id:e.pointerId,start:p,last:p,at,lastAt:at,hit,stake,intent,moved:false,shift:e.shiftKey,trace:new Set()};
    if(intent==='mark-drag') {
      active.mark=mark;active.base=findMark(v,mark);active.world=v.world(p.x,p.y);
    }
    if(intent==='drag') {
      active.ids=ui.objects.includes(hit.id)?ui.objects:[hit.id];
      active.world=v.world(p.x,p.y);
    }
    if(intent==='paint') {
      active.trace=new Set(getCells(app,at,at));
      preview(at,p,[...active.trace]);
    } else if(intent==='add'||intent==='placing')preview(at,p);
    ui.panning=intent==='pan';app.cursor();
  });
  function dragMove(p,t) {
    const world=v.world(p.x,p.y);
    const op={type:'move',dx:Math.round((world[0]-t.world[0])*2),dz:Math.round((world[1]-t.world[1])*2)};
    const {ghosts,error}=groupEdit(app.doc,t.ids,op,true);
    ui.preview={ghosts,error};t.op=op;
    app.tip(error||'Move '+(op.dx*.5)+' m, '+(op.dz*.5)+' m',p.x,p.y,!!error);app.hud();
  }
  function movedPoint(t,p) {
    const [x,z]=v.world(p.x,p.y);
    return snapped(t.base.x+x-t.world[0],t.base.z+z-t.world[1]);
  }
  canvas.addEventListener('pointermove',e=>{
    const p=local(e);
    if(pointers.has(e.pointerId))pointers.set(e.pointerId,p);
    if(pinch&&pointers.size>=2) {
      const now=pinchState();v.pan(now.x-pinch.x,now.y-pinch.y);v.zoomAt(now.d/pinch.d,now.x,now.y);
      pinch=now;return;
    }
    const t=active, at=cell(p);
    if(!t) {
      if(e.pointerType!=='touch'&&ui.keyCell==null && !e.buttons){lastHover=p;preview(at,p);}
      return;
    }
    if(e.pointerId!==t.id)return;
    if(Math.hypot(p.x-t.start.x,p.y-t.start.y)>3)t.moved=true;
    if(t.intent==='mark-drag'&&t.moved){
      const error=markPreview(app,t.mark,movedPoint(t,p));
      app.tip(error||'',p.x,p.y,true);app.hud();
    }
    if(t.intent==='mark-place')preview(at,p);
    if(t.intent==='pan')v.pan(p.x-t.last.x,p.y-t.last.y);
    if(t.intent==='drag'&&t.moved)dragMove(p,t);
    if(t.intent==='paint'&&at!=null) {
      if(ui.brush==='rect')t.trace=new Set(getCells(app,t.at,at));
      else if(ui.brush!=='fill')for(const i of getCells(app,t.lastAt??at,at))t.trace.add(i);
      preview(at,p,[...t.trace]);
    }
    if(t.intent==='add'||t.intent==='placing')preview(at,p);
    t.lastAt=at;t.last=p;
  });
  function release(e) {
    pointers.delete(e.pointerId);
    if(pointers.size<2)pinch=null;
    if(!active||active.id!==e.pointerId)return;
    const t=active,p=local(e),i=cell(p);
    resetPointer();app.hud();
    if(e.type==='pointercancel')return;
    if(t.intent==='stake'){
      app.select(t.stake.bed);
      const list=$('.stake-list');
      if(list){list.open=true;list.scrollIntoView({block:'nearest'});}
      const target=$('[data-action="stake-move:'+t.stake.at+'"]');
      target?.focus({preventScroll:true});
    } else if(t.intent==='mark-drag') {
      if(!t.moved)app.selectMark(t.mark);
      else app.changeMark(t.mark,movedPoint(t,p));
    } else if(t.intent==='mark-place') {
      if(ui.movingMark)app.changeMark(ui.mark,targetPoint(v,p));
      else app.newLabel(targetPoint(v,p));
    } else if(t.intent==='pan') {
      if(editing()&&!t.moved && e.button===0&&!ui.space) {
        if(ui.tool==='select'&&!v.existing)selectAt(i,t.hit,e.shiftKey);
        else if(ui.tool==='zones'&&ui.brush==='pick')selectAt(i,null,false);
        else if(ui.tool==='zones'&&i==null)app.notify('Choose cells on the garden slab.',true);
      }
    } else if(t.intent==='drag') {
      if(!t.moved || !t.op || (!t.op.dx&&!t.op.dz))selectAt(t.at,t.hit,t.shift);
      else {
        ui.objects=t.ids;ui.patch=null;
        app.transform(t.op);
      }
    } else if(t.intent==='paint') {
      if(i!=null && ui.brush==='rect')t.trace=new Set(getCells(app,t.at,i));
      app.applyPaint([...t.trace]);
    } else if(i!=null||lighting())activate(i,t.shift,p);
    else app.notify('Choose a position on the garden slab.',true);
  }
  canvas.addEventListener('pointerup',release);
  canvas.addEventListener('pointercancel',release);
  canvas.addEventListener('pointerleave',()=>{
    lastHover=null;
    if(!active && ui.keyCell==null){ui.preview=null;ui.markPreview=null;ui.hoverObject=null;app.tip('');app.hud();}
  });
  canvas.addEventListener('blur',()=>{
    ui.keyCell=null;ui.space=false;ui.preview=null;ui.markPreview=null;ui.hoverObject=null;rectStart=null;app.tip('');app.hud();
  });
  window.addEventListener('blur',()=>{app.abortPointer();app.hud();});
  document.addEventListener('keyup',e=>{if(e.code==='Space'){ui.space=false;app.cursor();}});
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.isComposing||$('#tour').open)return;
    const cmd=e.metaKey||e.ctrlKey, key=e.key.toLowerCase();
    if(cmd&&!e.altKey&&(key==='s'||key==='o')) {
      e.preventDefault();
      if(!e.repeat&&!$('#dialog').open&&!ui.generation)app.action(key==='o'?'designs':e.shiftKey?'save-copy':'save-design');
      return;
    }
    if($('#dialog').open)return;
    const input=e.target.matches('input,select,textarea,[contenteditable=true]');
    if(key==='escape') {
      e.preventDefault();
      if(!$('#project-menu').hidden){app.projectMenu(false);$('#document-switch').focus();return;}
      if(active||rectStart!=null){resetPointer();app.notify('Edit cancelled.');app.hud();return;}
      if($('#inspector[aria-modal=true]'))app.action('panel-close');else app.cancel();return;
    }
    if(document.querySelector('#inspector[aria-modal=true]')) {
      if(e.key==='Tab') {
        const tabs=[...document.querySelectorAll('#inspector :is(button,input,select,summary,a,[tabindex="0"]):not(:disabled)')].filter(el=>el.getClientRects().length);
        const first=tabs[0],last=tabs.at(-1),focus=document.activeElement;
        if(e.shiftKey && (focus===first || !tabs.includes(focus))) {e.preventDefault();last?.focus();}
        else if(!e.shiftKey && (focus===last || !tabs.includes(focus))) {e.preventDefault();first?.focus();}
      }
      return;
    }
    if(input)return;
    if(editing()&&cmd&&key==='z'){e.preventDefault();app.travel(e.shiftKey?'redo':'undo');return;}
    if(editing()&&cmd&&key==='y'){e.preventDefault();app.travel('redo');return;}
    if(editing()&&cmd&&key==='d'&&ui.objects.length&&ui.tool==='select'){e.preventDefault();app.action('copy');return;}
    if(cmd)return;
    if(e.code==='Space') {if(!e.target.closest('button,summary,a'))e.preventDefault();ui.space=true;app.cursor();return;}
    if(e.target===canvas && (key.startsWith('arrow')||key==='enter')) {
      e.preventDefault();
      const dx=key==='arrowright'?1:key==='arrowleft'?-1:0,dz=key==='arrowdown'?1:key==='arrowup'?-1:0;
      if(!editing()||e.altKey){v.pan(-dx*45,-dz*45);return;}
      const [x,z]=point(ui.keyCell??index(18,15));
      ui.keyCell=index(clamp(x+dx,0,W-1),clamp(z+dz,0,H-1));
      if(key==='enter'&&adding()){
        // Keep the grid cursor, but don't preview another copy over the new item.
        if(!e.repeat){ui.preview=null;app.tip('');app.hud();activate(ui.keyCell);}
        return;
      }
      if(key==='enter')activate(ui.keyCell,e.shiftKey);
      if(ui.keyCell==null)return;
      const [u,w]=point(ui.keyCell), [a,b]=v.project(u/2+.25,w/2+.25);
      preview(ui.keyCell,{x:a,y:b});app.announce(describe(app,ui.keyCell));return;
    }
    const actions={'?':'help','f':'fit','t':'top','[':'turn-left',']':'turn-right','+':'in','=':'in','-':'out'};
    const shortcuts={v:'select',z:'zones',p:'planters',b:'furniture',l:'labels',g:'generate'};
    if(key==='s'&&ui.mode==='overview'){e.preventDefault();app.action('sun');return;}
    if(key==='?'&&!editing())return;
    if(actions[key]){
      e.preventDefault();
      if(!e.repeat||!actions[key].startsWith('turn-'))app.action(actions[key]);
      return;
    }
    if(!editing())return;
    if(shortcuts[key] && !e.repeat){e.preventDefault();if(ui.tool!==shortcuts[key])app.tool(shortcuts[key]);if(!ui.sheet&&ui.tool!=='labels')canvas.focus();return;}
    if(key==='r'&&ui.mark?.type==='person'){e.preventDefault();app.action('mark-turn');return;}
    if(key==='r' && (adding()||(ui.tool==='select'&&ui.objects.length))) {
      e.preventDefault();app.action('rotate');return;
    }
    if((key==='delete'||key==='backspace')&&ui.tool==='select') {
      e.preventDefault();
      if(ui.mark?.type==='label')app.action('mark-delete');
      else if(ui.objects.length)app.action('remove');
      else if(ui.patch)app.action('patch-delete');
    }
  });
}
