import {$} from './controls.js?v=a9a6e5c0a0a4';
import {individual} from './plants.js?v=a9a6e5c0a0a4';
import {MODULES,clamp} from './site.js?v=a9a6e5c0a0a4';

// Use the unrotated planter coordinates for a consistent planting surface
// even when the rooftop is zoomed out or the bed is turned.
export function bindPlants(app) {
  const panel=$('#inspector');
  let drag=null,cursor=[.5,.5],block=false,dragKey='';
  const location=(soil,e)=>{
    const r=soil.getBoundingClientRect();
    return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];
  };
  function show(pos,at=-1,key=app.ui.plant) {
    const [bed]=app.selected,marker=$('#seed-cursor');
    if(!marker||!bed)return;
    const {w,h}=MODULES[bed.kind];
    const {error}=individual(bed,{species:key,u:pos[0]*w/2,v:pos[1]*h/2},at);
    cursor=pos;
    marker.hidden=false;
    marker.style.left=pos[0]*100+'%';marker.style.top=pos[1]*100+'%';
    marker.classList.toggle('bad',!!error);
  }
  const hide=()=>{if($('#seed-cursor'))$('#seed-cursor').hidden=true;};
  panel.addEventListener('pointerdown',e=>{
    const soil=e.target.closest('#soil');
    if(!soil)return;
    const plant=e.target.closest('.specimen');
    const at=plant?Number(plant.dataset.action.split(':')[1]):-1;
    const key=at>=0?app.selected[0].plants[at].species:app.ui.plant;
    drag={soil,at,key,x:e.clientX,y:e.clientY,id:e.pointerId};
    e.target.setPointerCapture(e.pointerId);
  });
  panel.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>4)drag.moved=true;
    if(drag.moved)show(location(drag.soil,e),drag.at,drag.key);
  });
  panel.addEventListener('pointerup',e=>{
    const t=drag;drag=null;hide();
    if(!t||e.pointerId!==t.id||t.at!==-1&&!t.moved)return;
    const [x,y]=location(t.soil,e);
    block=true;setTimeout(()=>{block=false;},0);
    app.positionPlant(t.key,x,y,t.at);
  });
  panel.addEventListener('pointercancel',()=>{drag=null;hide();});
  panel.addEventListener('click',e=>{if(block)e.stopPropagation();},true);
  panel.addEventListener('dragstart',e=>{
    const tile=e.target.closest('.plants [draggable=true]');
    if(!tile){e.preventDefault();return;}
    dragKey=tile.dataset.action.split(':')[1];
    e.dataTransfer.setData('text/plain',dragKey);e.dataTransfer.effectAllowed='copy';
  });
  panel.addEventListener('dragover',e=>{
    const soil=e.target.closest('#soil');
    if(!soil||!dragKey)return;
    e.preventDefault();show(location(soil,e),-1,dragKey);
  });
  panel.addEventListener('drop',e=>{
    const soil=e.target.closest('#soil');
    if(!soil||!dragKey)return;
    e.preventDefault();hide();
    app.positionPlant(dragKey,...location(soil,e));dragKey='';
  });
  panel.addEventListener('dragend',()=>{dragKey='';hide();});
  panel.addEventListener('keydown',e=>{
    const soil=e.target.closest('#soil');
    if(!soil)return;
    const key=e.key.toLowerCase(),plant=e.target.closest('.specimen');
    if(!key.startsWith('arrow')&&key!=='enter'&&key!=='escape')return;
    if(key==='enter'&&plant&&$('#seed-cursor').hidden)return;
    e.preventDefault();e.stopPropagation();
    if(key==='escape'){hide();return;}
    const at=plant?Number(plant.dataset.action.split(':')[1]):-1;
    const [bed]=app.selected,p=bed.plants[at],{w,h}=MODULES[bed.kind];
    if($('#seed-cursor').hidden)cursor=p?[p.u*2/w,p.v*2/h]:[.5,.5];
    if(key==='enter'){
      app.positionPlant(p?.species||app.ui.plant,...cursor,at);
      hide();return;
    }
    const dx=key==='arrowright'?1:key==='arrowleft'?-1:0,dz=key==='arrowdown'?1:key==='arrowup'?-1:0;
    show([clamp(cursor[0]+dx*.1/w,0,1),clamp(cursor[1]+dz*.1/h,0,1)],at,p?.species||app.ui.plant);
  });
  panel.addEventListener('focusout',hide);
}
