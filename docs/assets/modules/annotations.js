import {clamp,WIDTH,DEPTH} from './site.js?v=a9a6e5c0a0a4';
import {FIGURES,cleanLabel,ground,personError,roofPoint,snapped} from './marks.js?v=a9a6e5c0a0a4';
import {button,header,showDetails,escapeText,number,press,square} from './controls.js?v=a9a6e5c0a0a4';
import {icon} from './icons.js?v=a9a6e5c0a0a4';

export function findMark(view,mark) {
  return (mark?.type==='person'?view.actors:view.doc.labels).find(o=>o.id===mark?.id);
}
function pickPerson(view,x,y) {
  if(!view.people.visible)return null;
  let hit=null,best=Infinity;
  for(const person of view.actors) {
    const {id,x:u,z:v}=person,g=ground(u,v);
    const [cx,foot]=view.project(u,v,g),top=view.project(u,v,g+FIGURES[id].height)[1];
    const distance=Math.hypot(x-cx,y-clamp(y,top,foot));
    if(distance<Math.max(9,view.ppm*.245)&&distance<best){best=distance;hit={type:'person',id};}
  }
  return hit;
}
export function pickMark(view,ui,p) {
  if(ui.placing||ui.movingMark||!['select','labels'].includes(ui.tool))return null;
  for(const b of view.labelBoxes||[])if(p.x>=b.x&&p.x<=b.x+b.w&&p.y>=b.y&&p.y<=b.y+b.h)
    return {type:'label',id:b.id};
  if(ui.tool==='select')return pickPerson(view,p.x,p.y);
  return null;
}
export function targetPoint(view,p) {
  const [x,z]=view.world(p.x,p.y);
  return snapped(...view.world(p.x,p.y,ground(x,z)));
}
export function markPreview(app,mark,point) {
  const actual=mark?findMark(app.view,mark):null;
  const person=mark?.type==='person';
  const text=person?FIGURES[actual.id].name:actual?.text||cleanLabel(app.ui.labelText);
  const target={...actual,...point};
  const error=!text?'Enter a name for this area.':person?personError(app.doc.objects,target,app.view.actors):
    !roofPoint(target)?'Choose an area on the roof.':null;
  app.ui.markPreview={type:person?'person':'label',...target,text,error};
  return error;
}

const labelName=l=>'<bdi>'+escapeText(l.text)+'</bdi>';
export function labelPanel(ui,doc) {
  const labels=doc.labels.map(l=>button('find-label:'+l.id,labelName(l)+icon('next'),'','mark-row block')).join('');
  return header('Floating labels')+'<div class="stack"><label>Area name<input id="label-text" type="text" maxlength="60" value="'+escapeText(ui.labelText)+
    '" placeholder="Medicinal plants" autocomplete="off" dir="auto"></label>'+
    '<p class="hint">Type a short name and click its position on the roof. Labels stay visible in Overview.</p>'+
    button('label-ready','Place on roof','locate','primary block')+
    (labels?'<div class="rule stack tight"><h3>On the roof</h3>'+labels+'</div>':'')+'</div>';
}
export function labelTools(ui) {
  return showDetails('Label')+'<span class="inline-label desktop-only label-draft">'+escapeText(cleanLabel(ui.labelText)||'Name an area')+
    '</span>'+button('cancel','Done','check','outline');
}
export function markPanel(view,ui) {
  const p=findMark(view,ui.mark);
  if(!p||ui.movingMark)return '';
  if(ui.mark.type==='label')return header('Area label')+'<div class="stack"><label>Area name<input id="rename-text" type="text" maxlength="60" value="'+
    escapeText(ui.labelText)+'" autocomplete="off" dir="auto"></label>'+button('rename','Save name','check','primary')+
    '<p class="hint">Drag the label to move its anchor, or choose Move and click another area.</p>'+
    button('another-label','Add another label','plus','outline block')+'</div>';
  const people=view.actors.map(o=>button('find-person:'+o.id,'<span class="person-chip" style="background:'+FIGURES[o.id].color+
    '"></span><span>'+FIGURES[o.id].name+'</span><small>'+FIGURES[o.id].height+' m</small>','','mark-row block',press(o.id===p.id))).join('');
  return header('People for scale')+'<div class="stack"><p class="hint">Drag a person to open space on the slab or deck. Or select one below and choose Move.</p>'+
    '<div class="stack tight">'+people+'</div><div class="stack tight rule"><h3>Position in metres</h3>'+
    '<div class="size-fields person-fields">'+number('px','Across',p.x,-9.5,22.5,.05)+number('pz','Down',p.z,-5.9,17.4,.05)+
    number('angle','Turn (°)',p.angle,0,360,1)+'</div><small>Measured from the upper left of the slab in plan. Negative values reach the deck.</small>'+
    button('set-person','Apply position','check','primary block')+'</div></div>';
}
export function markTools(ui) {
  if(ui.movingMark)return '<span class="inline-label">Click a destination</span>'+button('cancel','Cancel','close','outline');
  const label=ui.mark.type==='label';
  return showDetails(label?'Name':'People')+button('mark-move','Move','move','outline')+
    (label?button('mark-delete','Delete','trash','danger'):button('mark-turn','Turn 45°','right','outline'))+
    square('cancel','Deselect','close');
}

function linesFor(c,text,width) {
  const rows=[];
  let line='';
  // Prefer word boundaries and fall back to code points for Chinese
  // labels or a single long word. Draw text directly, never as markup.
  for(const token of text.split(/(\s+)/u)) {
    if(c.measureText(line+token).width<=width){line+=token;continue;}
    if(line.trim())rows.push(line.trim());
    line='';
    for(const ch of token.trim()) {
      if(c.measureText(line+ch).width>width){rows.push(line);line='';}
      line+=ch;
    }
  }
  if(line.trim())rows.push(line.trim());
  return rows;
}
function drawLabel(c,view,l,active,ghost=false) {
  const [ax,ay]=view.project(l.x,l.z,ground(l.x,l.z)+.08);
  if(ax<0||ax>view.width||ay<0||ay>view.height||!l.text)return;
  const color=l.error?'#92322b':active?'#145137':'#2c493a';
  const font=view.width<600?11:12,line=font+4;
  c.font='550 '+font+'px system-ui, sans-serif';
  const rows=linesFor(c,l.text,Math.min(177,view.width*.43));
  if(!rows.length)return;
  const w=Math.ceil(Math.max(...rows.map(t=>c.measureText(t).width)))+19,h=rows.length*line+10;
  let x=clamp(ax-w/2,6,view.width-w-6);
  const lift=view.top?17:clamp(view.ppm*.98,25,102);
  let above=ay-lift-h,below=ay+15,down=false,outside=false;
  // At phone scale use the clear space above and below the garden.
  // Keep the leader attached to the same point during a pan or turn.
  if(view.width<620&&view.ppm<20&&view.height>view.width) {
    const mid=view.project(WIDTH/2,DEPTH/2)[1];
    const radius=(WIDTH*Math.abs(view.s)+DEPTH*Math.abs(view.c))*.5*view.sa*view.ppm;
    const high=mid-radius-view.ca*view.ppm*2.7-h-10,low=mid+radius+12;
    if(high>=view.insets.top&&low+h<=view.height-view.insets.bottom) {
      above=Math.min(above,high);below=Math.max(below,low);down=ay>=mid;outside=true;
    }
  }
  const overlaps=(y,left=x)=>view.labelBoxes.some(b=>left<b.x+b.w+4&&left+w>b.x-4&&y<b.y+b.h+3&&y+h>b.y-3);
  if(outside&&overlaps(down?below:above)) {
    const next=view.labelBoxes.flatMap(b=>[b.x-w-6,b.x+b.w+6])
      .filter(q=>q>=6&&q+w<=view.width-6&&Math.abs(q-x)<=90&&!overlaps(down?below:above,q))
      .sort((a,b)=>Math.abs(a-x)-Math.abs(b-x))[0];
    if(next!=null)x=next;
  }
  const cx=x+w/2;
  while(above>4&&overlaps(above))above-=h+4;
  while(below<view.height-h&&overlaps(below))below+=h+4;
  const useBottom=above<4||down&&below+h<=view.height-4;
  const y=clamp(useBottom?below:above,4,view.height-h-4);
  if(!ghost)view.labelBoxes.push({id:l.id,x,y,w,h});
  const edge=y>ay?y:y+h;
  c.save();
  if(ghost)c.globalAlpha=.83;
  c.beginPath();c.moveTo(ax,ay);c.lineTo(cx,edge);
  c.lineWidth=2.5;c.strokeStyle='#ffffffe0';c.stroke();
  c.lineWidth=1;c.strokeStyle=color;c.stroke();
  c.fillStyle=color;c.beginPath();c.arc(ax,ay,3,0,Math.PI*2);c.fill();
  c.strokeStyle='#fff';c.stroke();
  c.restore();
  // Draw all the leaders first, so none can cross another label's text.
  return ()=>{
    c.save();
    if(ghost)c.globalAlpha=.83;
    c.font='550 '+font+'px system-ui, sans-serif';
    c.shadowColor='#182d202a';c.shadowBlur=6;c.shadowOffsetY=2;
    c.fillStyle=active?color:'#fffffff9';c.beginPath();c.roundRect(x,y,w,h,7);c.fill();
    c.shadowColor='transparent';c.strokeStyle=active?'#ffffff':'#264e3236';c.stroke();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=active?'white':color;
    rows.forEach((text,j)=>c.fillText(text,cx,y+5+line*(.5+j)));
    c.restore();
  };
}
export function paintMarks(canvas,view,ui) {
  view.labelBoxes=[];
  if(view.existing||view.zoning)return;
  const c=canvas.getContext('2d'),edit=ui.mode==='edit'&&!ui.generation;
  const ghost=edit&&ui.markPreview,mark=edit&&ui.mark;
  c.save();
  const names=[];
  if(ui.showLabels)for(const l of view.doc.labels) {
    if(ghost?.type==='label'&&ghost.id===l.id)continue;
    names.push(drawLabel(c,view,l,mark?.type==='label'&&mark.id===l.id));
  }
  if(ghost?.type==='label')names.push(drawLabel(c,view,ghost,true,true));
  if(edit&&view.people.visible)for(const p of view.actors) {
    const moving=ghost?.type==='person'&&ghost.id===p.id;
    if(!moving&&!(mark?.type==='person'&&mark.id===p.id))continue;
    const {x,z,angle}=moving?ghost:p;
    const [u,v]=view.project(x,z,ground(x,z)+.02),r=Math.max(11,view.ppm*.36);
    c.beginPath();c.ellipse(u,v,r,r*view.sa,0,0,Math.PI*2);
    c.lineWidth=4;c.strokeStyle='#ffffffed';c.stroke();
    c.lineWidth=2;c.strokeStyle=moving&&ghost.error?'#b53e26':'#146043';c.stroke();
    const a=angle*Math.PI/180,tx=-Math.sin(a),tz=Math.cos(a);
    const [dx,dy]=view.project(x+tx*r*1.52/view.ppm,z+tz*r*1.52/view.ppm,ground(x,z)+.02);
    c.fillStyle=c.strokeStyle;c.beginPath();c.arc(dx,dy,3,0,Math.PI*2);c.fill();
  }
  for(const name of names)name?.();
  c.restore();
}
