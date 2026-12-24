import {GardenView} from './view.js?v=e14ebf2d0bc8';
import {History,blank} from './model.js?v=e14ebf2d0bc8';
import {generate} from './layouts.js?v=e14ebf2d0bc8';
import {example,study,openingView,eveningView} from './example.js?v=e14ebf2d0bc8';
import {clamp} from './site.js?v=e14ebf2d0bc8';
import {icon} from './icons.js?v=e14ebf2d0bc8';
import {spatialMap} from './access.js?v=e14ebf2d0bc8';
import {DEG,clockText,dayText} from './solar.js?v=e14ebf2d0bc8';
import {paintMarks,labelPanel,labelTools,markPanel,markTools} from './annotations.js?v=e14ebf2d0bc8';
import {paintHUD,paintSurface} from './map.js?v=e14ebf2d0bc8';
import {illustrations} from './thumbnails.js?v=e14ebf2d0bc8';
import {$,button} from './controls.js?v=e14ebf2d0bc8';
import {zonePanel,zoneTools,selectedPanel,selectTools,planterPanel,planterTools,furniturePanel,furnitureTools,sunPanel} from './panels.js?v=e14ebf2d0bc8';
import {generatePanel,generateTools} from './proposals.js?v=e14ebf2d0bc8';

export const compact=()=>matchMedia('(max-width:860px),(max-height:510px)').matches;
const all=s=>[...document.querySelectorAll(s)];
const pressed=(b,on)=>b.setAttribute('aria-pressed',String(on));

// The panel often stays the same while selecting or moving around. Keep
// its DOM, focus and lazy thumbnails until a field is edited or the model
// produces different content. Compare source markup, not generated image URLs.
const panels=new WeakMap();
function populate(el,html,keep,renderer) {
  if(!panels.has(el)){
    const invalidate=()=>panels.set(el,null);
    el.addEventListener('input',invalidate);
    el.addEventListener('change',invalidate);
  }
  if(keep&&panels.get(el)===html)return;
  panels.set(el,html);
  const focus=el.contains(document.activeElement)?document.activeElement:null;
  const key=node=>node.id||node.dataset.action||node.dataset.field||node.dataset.pref||node.dataset.detail;
  const old=el.scrollTop,open=[...el.querySelectorAll('details[open]')].map(key);
  el.hidden=!html;
  el.innerHTML=html;
  if(keep) {
    for(const d of el.querySelectorAll('details'))d.open=open.includes(key(d));
    if(focus&&key(focus)) {
      const match=[...el.querySelectorAll('button,input,select,details')].find(n=>key(n)===key(focus));
      match?.focus({preventScroll:true});
    }
    el.scrollTop=old;
  } else el.scrollTop=0;
  illustrations(el,renderer);
}

export class Workspace {
  constructor() {
    // A link may open a built-in design, a blank roof or a seeded layout.
    // Read it on first load only, so links never reset ongoing edits.
    const preset=/^#garden=([0-9]{1,10})-([012])$/.exec(location.hash);
    const design=location.hash==='#blank'?blank():location.hash==='#study'?study():preset&&generate(blank(),{seed:Number(preset[1])}).options[Number(preset[2])]?.doc;
    this.history=new History(design||example());
    const edit=['#blank','#remix'].includes(location.hash);
    this.ui={mode:edit?'edit':'overview',sun:false,existing:false,people:true,lamps:true,grid:false,playing:false,
      tool:'select',showLabels:true,labelText:'',mark:null,markPreview:null,movingMark:false,objects:[],patch:null,placing:null,kind:'planting',brush:'rect',size:2,extend:false,
      turn:0,module:'L',scheme:'',plant:'',byHand:false,plantType:'all',query:'',at:-1,piece:'bench',sizeOpen:false,sizes:{},category:'Seating',integrated:false,
      generation:null,preview:null,panel:true,sheet:false};
    for(const node of all('[data-icon]'))node.outerHTML=icon(node.dataset.icon);
    this.view=new GardenView($('#model'));
    this.view.drawers.push(()=>this.hud());
    this.view.setDocument(this.doc);
    if(!design)this.showExampleView(location.hash==='#evening'?eveningView:openingView);
    this.spatial=spatialMap(this.doc);
    const resize=()=>{
      if(compact()!==this.wasCompact)this.render();
      this.view.resize();this.layout();
      if(this.path?.walking)this.path.update();
    };
    new ResizeObserver(resize).observe($('#stage'));
    window.addEventListener('resize',resize);
    new ResizeObserver(()=>this.layout()).observe($('#dock'));
    $('#loading').hidden=true;
  }
  showExampleView(settings=openingView){
    const {people,showLabels,grid,iso,minutes,lamps=true,...camera}=settings;
    Object.assign(this.ui,{people,showLabels,grid,lamps});
    this.view.restoreFrame(camera);
    this.view.lamps=lamps;
    this.view.setSun(iso,minutes);
  }
  get doc(){return this.history.doc;}
  get selected(){return this.doc.objects.filter(o=>this.ui.objects.includes(o.id));}
  announce(text){$('#announcement').textContent=text;}
  notify(msg,error=false) {
    clearTimeout(this.timer);
    $('#notice-text').textContent=msg;$('#notice').classList.toggle('error',error);
    $('#notice').hidden=!msg;
    if(msg&&!error)this.timer=setTimeout(()=>{$('#notice').hidden=true;},3000);
  }
  tip(msg,x,y,error=false) {
    const node=$('#pointer-tip');
    node.hidden=!msg;
    if(!msg)return;
    node.classList.toggle('error',error);node.textContent=msg;
    const left=clamp(x+15,6,this.view.width-node.offsetWidth-6);
    const top=y+node.offsetHeight+34<this.view.height?y+18:y-node.offsetHeight-14;
    node.style.left=left+'px';node.style.top=Math.max(5,top)+'px';
  }
  hud() {
    const v=this.view;
    v.preview(this.ui.generation?null:this.ui.preview?.ghosts);
    v.previewPerson(this.ui.markPreview);
    paintHUD($('#hud'),v,this.ui);
    if(this.path?.walking){this.path.paint($('#hud'));return;}
    paintMarks($('#hud'),v,this.ui);
    if(this.path?.active)this.path.paint($('#hud'));
    $('#zoom').textContent=Math.round(100*v.zoom)+'%';
    $('#stage').classList.toggle('zoomed',v.zoom>1.16||v.focusPlot||Math.abs(v.panX)+Math.abs(v.panY)>1.5);
    const north=this.doc.site.north*DEG;
    const x=Math.sin(north),z=-Math.cos(north);
    const a=Math.atan2(v.c*x-v.s*z,-(v.s*x+v.c*z)*v.sa);
    $('#compass-rotor').setAttribute('transform','rotate('+(a/DEG)+')');
    $('#north').setAttribute('x',Math.sin(a)*33);$('#north').setAttribute('y',-Math.cos(a)*33);
    const scale=[10,5,2,1,.5,.25,.1].find(m=>m*v.ppm<=109)||.1;
    $('#scale-bar').style.width=scale*v.ppm+'px';$('#scale-text').textContent=scale+' m';
    const b=$('#view-toggle');
    if(b.getAttribute('aria-pressed')!==String(v.top)) {
      pressed(b,v.top);
      b.innerHTML=icon(v.top?'cube':'top')+'<span>'+(v.top?'3D view':'Top view')+'</span>';
      b.title=(v.top?'3D view':'Top view')+' (T)';
    }
  }
  layout() {
    const stage=$('#stage'),v=this.view;
    const mobile=compact(),width=v.width,short=innerHeight<=510;
    const dock=$('#dock').offsetHeight;
    const panel=!$('#inspector').hidden&&!mobile;
    const rail=width<=620||short;
    const bottom=this.ui.compactSun?114:dock+(rail?20:mobile?27:this.ui.mode==='overview'?66:40);
    const right=rail?12:mobile?62:94;
    const top=short?width<481?84:38:width<=520?110:rail?56:mobile?46:32;
    const left=panel?$('#inspector').offsetWidth+36:rail?12:mobile?22:64;
    const rtl=document.documentElement.dir==='rtl';
    v.setInsets({left:rtl?right:left,right:rtl?left:right,top,bottom});
    stage.style.setProperty('--control-height',dock+'px');
    stage.style.setProperty('--note-y',Math.max(14,bottom-4)+'px');
    stage.style.setProperty('--note-x',panel?'calc(50% + 118px)':'50%');
  }
  render() {
    const u=this.ui,v=this.view,doc=this.doc,g=u.generation,edit=u.mode==='edit';
    const show=g?.options[g.index]?.doc||doc;
    const mobile=this.wasCompact=compact();
    if(!mobile)u.sheet=false;
    u.compactSun=mobile&&u.sun;
    if(!doc.patches[u.patch])u.patch=null;
    u.objects=u.objects.filter(id=>doc.objects.some(o=>o.id===id));
    const selected=this.selected;
    if(v.doc!==show)v.setDocument(show);
    if(this.lastDoc!==doc){this.spatial=spatialMap(doc);this.lastDoc=doc;}
    v.lamps=u.lamps;
    v.show(u.mode,!edit&&u.existing,u.people,edit&&u.tool==='zones'&&!g);
    this.path?.sync();
    document.body.dataset.mode=u.mode;
    const name=this.designs.name;
    $('#document-name').title=$('#document-name').textContent=g?'Design preview':name;
    $('#overview-name').title=$('#overview-name').textContent=v.existing?'Existing roof':name;
    $('#save-design').disabled=$('#designs').disabled=!!g;
    this.designs.updateStatus();
    $('#document-switch').disabled=!!g;
    $('#undo').disabled=!!g||!this.history.past.length;
    $('#redo').disabled=!!g||!this.history.future.length;
    $('#undo').title='Undo '+(this.history.past.at(-1)?.label||'')+' (⌘Z)';
    $('#redo').title='Redo '+(this.history.future.at(-1)?.label||'')+' (⇧⌘Z)';
    $('#label-description').textContent=u.showLabels&&!v.existing&&!v.zoning?show.labels.map(l=>l.text).join(', '):'';
    for(const [id,value,label] of [['labels',u.showLabels,'garden labels'],['people',u.people,'people']]){
      const b=$('[data-action=toggle-'+id+']');
      pressed(b,value&&!v.existing);b.disabled=v.existing;
      b.title=v.existing?'Switch to the garden to see '+label:(value?'Hide ':'Show ')+label;
    }
    $('#labels').checked=u.showLabels;
    $('#people').checked=u.people;$('#grid').checked=u.grid;
    $('#dock').hidden=!edit;
    $('#toolbar').hidden=!!g;
    for(const b of all('button[data-mode]')){pressed(b,b.dataset.mode===u.mode);b.disabled=!!g;}
    for(const b of all('#toolbar button'))pressed(b,b.dataset.tool===u.tool);
    for(const b of all('.actions .square:not([id])'))b.disabled=!!g;
    for(const b of all('[data-action=sun]'))b.setAttribute('aria-expanded',String(u.sun));
    const stage=$('#stage'),info=$('#inspector'),opts=$('#tool-options');
    stage.dataset.tool=g?'generate':u.tool;
    let above='',panel='';
    if(!edit) {
      if(u.sun)panel=sunPanel(v,u);
    } else if(g) {
      panel=generatePanel(doc,g);above=generateTools(g);
    } else if(u.tool==='labels') {
      panel=labelPanel(u,doc);above=labelTools(u);
    } else if(u.tool==='select'&&u.mark) {
      panel=markPanel(v,u);above=markTools(u);
    } else if(u.tool==='select') {
      above=selectTools(doc,u,selected);
      if(!u.placing)panel=selectedPanel(doc,u,v,selected);
    } else if(u.tool==='zones') {
      panel=zonePanel(doc,u);above=zoneTools(u);
    } else if(u.tool==='planters') {
      panel=planterPanel(doc,u,v);above=planterTools(u);
    } else if(u.tool==='furniture') {
      panel=furniturePanel(u);above=furnitureTools(u);
    }
    const visible=Boolean(panel&&(u.sun|| (mobile?u.sheet:u.panel))),sheet=visible&&mobile&&!u.compactSun;
    if(!visible&&panel&&!mobile&&edit)above=button('panel-open','Show panel','details','outline')+above;
    const identity=[u.mode,stage.dataset.tool,selected.map(o=>o.id).join('-'),u.byHand,u.module,u.category,u.mark?.type,u.mark?.id].join('.');
    const keep=this.context===identity;
    this.context=identity;
    const wasSheet=info.getAttribute('aria-modal')==='true';
    populate(info,visible?panel:'',keep,v.renderer);
    populate(opts,above,keep,v.renderer);
    stage.classList.toggle('with-panel',visible);
    stage.classList.toggle('compact-sun',u.compactSun);
    stage.classList.toggle('sheet-open',sheet);
    $('#scrim').hidden=!sheet;
    if(sheet) {
      info.setAttribute('role','dialog');info.setAttribute('aria-modal','true');
    } else {info.removeAttribute('role');info.removeAttribute('aria-modal');}
    for(const node of all('#header,#project,#model,#view-tools,#dock,#light-status')){
      node.inert=sheet||node===v.canvas&&!!v.contextLost||(!$('#project-menu').hidden&&['view-tools','dock'].includes(node.id));
    }
    if(sheet&&(!wasSheet||!info.contains(document.activeElement)))info.querySelector('button')?.focus({preventScroll:true});
    if(wasSheet&&!sheet)(edit?$('#tool-options [data-action=panel-open]')||v.canvas:$('.actions [data-action=sun]')).focus({preventScroll:true});
    this.layout();this.updateTime();paintSurface(v,u);this.cursor();
  }
  updateTime() {
    const v=this.view,stamp=clockText(v.minutes);
    $('#solar-stamp').textContent=dayText(v.iso)+' · '+stamp;
    $('#stage').classList.toggle('dusk',!v.zoning&&v.sky.light<.72);
    const mark=$('#sun-icon');
    if(mark.classList.contains('night')===v.sun.daylight){
      mark.classList.toggle('night',!v.sun.daylight);mark.innerHTML=icon(v.sun.daylight?'sun':'moon');
    }
    if(!$('#minutes'))return;
    if(document.activeElement!==$('#clock'))$('#clock').value=stamp;
    $('#minutes').value=Math.floor(v.minutes);$('#minutes').setAttribute('aria-valuetext',stamp+' Shanghai');
    $('#date').value=v.iso;
    $('#altitude').textContent=v.sun.daylight?'Elevation '+v.sun.elevation.toFixed(1)+'° · Azimuth '+Math.round(v.sun.azimuth)+'°':'Sun below the horizon';
    for(const b of all('.preset button')) {
      const [,d,m]=b.dataset.action.split(':');pressed(b,v.iso.endsWith(d)&&v.minutes===Number(m));
    }
    if($('#sun-more-label'))$('#sun-more-label').textContent=dayText(v.iso)+' · Shanghai · '+(this.ui.existing?'Existing roof':'With garden');
    const play=$('[data-action=play]');
    const state=String(this.ui.playing);
    if(play.dataset.live!==state) {
      play.dataset.live=state;
      const label=this.ui.playing?'Pause':'Play through day';
      play.setAttribute('aria-label',label);
      play.innerHTML=icon(this.ui.playing?'pause':'play')+(this.ui.compactSun?'':label);
    }
  }
  cursor() {
    const u=this.ui;
    this.view.canvas.style.cursor=this.path?.active?(this.path.walking?'grab':'crosshair'):u.panning?'grabbing':u.mode!=='edit'||u.generation||u.space?'grab':
      u.placing||u.movingMark||['planters','furniture','labels'].includes(u.tool)||u.tool==='zones'&&u.brush!=='pick'?'crosshair':
      u.hoverObject||u.tool==='zones'?'pointer':'grab';
  }
}
