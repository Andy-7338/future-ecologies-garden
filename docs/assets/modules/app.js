import {startTour} from './tour.js?v=aa8544ea5842';
import {Designs} from './designs.js?v=aa8544ea5842';
import {Edits} from './edits.js?v=aa8544ea5842';
import {findMark} from './annotations.js?v=aa8544ea5842';
import {compact} from './workspace.js?v=aa8544ea5842';
import {PathView} from './path-view.js?v=aa8544ea5842';
import {bindInput} from './input.js?v=aa8544ea5842';
import {bindPlants} from './plant-input.js?v=aa8544ea5842';
import {showPlant,library,filterPlants} from './plant-library.js?v=aa8544ea5842';
import {duskMinute,clockText} from './solar.js?v=aa8544ea5842';
import {BASE_SITE} from './site.js?v=aa8544ea5842';
import {pieces,EQUIPMENT} from './pieces.js?v=aa8544ea5842';
import {cropsFor,PLANTS} from './plants.js?v=aa8544ea5842';
import {DEFAULTS} from './layouts.js?v=aa8544ea5842';
import {help,inventory} from './dialogs.js?v=aa8544ea5842';
import {$} from './controls.js?v=aa8544ea5842';

class Garden extends Edits {
  constructor() {
    super();
    this.designs=new Designs(this);
    this.path=new PathView(this);
    bindInput(this);bindPlants(this);
    // The WebGL renderer restores its own context. A stationary editor
    // also needs a fresh frame, shadow maps and any pending thumbnails.
    this.view.canvas.addEventListener('webglcontextlost',event=>{
      event.preventDefault();
      this.view.contextLost=true;
      this.stop();this.abortPointer();this.path.pointers.clear();
      this.view.canvas.inert=true;
      $('#loading').textContent='Restoring the 3D view… Your layout is still here. You can save it from Designs.';
      $('#loading').hidden=false;
    });
    this.view.canvas.addEventListener('webglcontextrestored',()=>{
      this.view.contextLost=false;
      this.view.shadowDirty=true;
      $('#loading').hidden=true;
      this.render();
      this.view.resize();
    });
    document.addEventListener('click',e=>{
      const b=e.target.closest('button,[data-action]');
      if(!e.target.closest('#project'))this.projectMenu(false);
      if(!b||b.disabled||b.closest('dialog'))return;
      this.notify('');
      if(b.dataset.mode)this.mode(b.dataset.mode);
      else if(b.dataset.tool)this.tool(b.dataset.tool);
      else if(b.dataset.action)this.action(b.dataset.action);
    });
    document.addEventListener('change',e=>this.change(e.target));
    // Native date and time controls can focus a shadow input. WebKit
    // reports focus in capture even when focusin does not bubble out.
    document.addEventListener('focus',e=>{
      if(this.ui.playing&&e.target.matches('#clock,#date'))this.stop();
    },true);
    document.addEventListener('input',e=>{
      const n=e.target;
      if(n.id==='label-text'||n.id==='rename-text') {
        this.ui.labelText=n.value;
        const text=$('#tool-options .label-draft');
        if(text)text.textContent=n.value.trim()||'Name an area';
      }
      if(n.matches('#inspector [data-field=query]')) {
        this.ui.query=n.value;
        filterPlants(this);
      }
      if(n.id==='minutes')this.time(this.view.iso,n.valueAsNumber);
      if(n.dataset.pref)n.setAttribute('aria-valuetext',n.value+' out of 100');
    });
    document.addEventListener('keydown',e=>{
      if(e.key!=='Enter'||e.isComposing||e.target.closest('#dialog'))return;
      if(e.target.closest('.person-fields')){e.preventDefault();this.setPerson();}
      else if(e.target.closest('.size-fields')){e.preventDefault();this.resizeShade();}
      if(e.target.id==='label-text'){e.preventDefault();this.readyLabel();}
      if(e.target.id==='rename-text'){e.preventDefault();this.action('rename');}
    });
    document.addEventListener('pointerdown',e=>{if(!e.target.closest('#project'))this.projectMenu(false);});
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)this.stop();
      else this.view.invalidate();
    });
    this.view.motion.addEventListener('change',()=>this.view.invalidate());
    document.addEventListener('close',()=>this.view.invalidate(),true);
    this.render();
    if(location.hash==='#designs')this.designs.start('designs');
  }
  projectMenu(open) {
    $('#project-menu').hidden=!open;
    // The popover can cover the camera rail on narrow displays.
    for(const q of ['#view-tools','#dock'])$(q).inert=open||$('#inspector').getAttribute('aria-modal')==='true';
    $('#document-switch').setAttribute('aria-expanded',String(open));
  }
  stop() {
    cancelAnimationFrame(this.playTimer);
    const v=this.view;
    if(this.ui.playing&&!Number.isInteger(v.minutes))v.setSun(v.iso,Math.floor(v.minutes));
    this.ui.playing=false;
    this.updateTime();
  }
  time(iso,m) {
    this.stop();this.view.setSun(iso,m);this.updateTime();
  }
  play() {
    if(this.ui.playing){this.stop();return;}
    const v=this.view;
    if(v.minutes>=1185||v.minutes<300)v.setSun(v.iso,300);
    this.ui.playing=true;this.updateTime();
    let last=performance.now();
    const tick=now=>{
      if(!this.ui.playing)return;
      // Accumulate fractional Shanghai minutes. Cap long frames rather
      // than jumping across sunset after a busy frame or a hidden tab.
      const m=Math.min(1200,v.minutes+Math.max(0,Math.min(80,now-last))*.02167);
      const changed=Math.floor(m)!==Math.floor(v.minutes);
      last=now;v.setSun(v.iso,m);
      if(changed)this.updateTime();
      if(m>=1200)this.stop();
      else this.playTimer=requestAnimationFrame(tick);
    };
    this.playTimer=requestAnimationFrame(tick);
  }
  mode(mode) {
    const u=this.ui;
    if(u.mode===mode||u.generation)return;
    this.path.exit(false);this.stop();this.abortPointer();this.projectMenu(false);
    if(u.tool==='zones')this.exitPlan();
    if(mode==='overview')this.priorSelection={objects:u.objects,patch:u.patch,plant:u.plant};
    this.clearSelection();
    if(mode==='edit'&&this.priorSelection)Object.assign(u,this.priorSelection);
    Object.assign(u,{mode,sun:false,existing:false,tool:'select',panel:true,sheet:false,keyCell:null});
    this.render();
  }
  exitPlan() {
    if(this.priorCamera)this.view.restoreFrame(this.priorCamera);
    this.priorCamera=null;
  }
  tool(tool) {
    const u=this.ui,v=this.view;
    if(u.mode!=='edit'||u.generation)return;
    this.abortPointer();this.projectMenu(false);this.notify('');
    if(tool==='generate'){this.beginPreview('new');return;}
    if(u.tool==='zones'&&tool!=='zones')this.exitPlan();
    if(tool==='zones'&&u.tool!=='zones') {
      this.priorCamera=v.frame();
      v.top=true;v.quarter=0;v.fit(true);
    }
    const patch=tool==='zones'?u.patch:null;
    this.clearSelection();
    Object.assign(u,{tool,patch,turn:0,keyCell:null,panel:true,sheet:compact()&&tool!=='select'});
    if(patch)u.kind=this.doc.patches[patch].kind;
    if(tool==='labels')u.showLabels=true;
    if(tool==='furniture')u.sizeOpen=false;
    this.render();
    if(tool==='labels')$('#label-text')?.focus();
  }
  closePanel() {
    const u=this.ui;
    if(u.sun){u.sun=false;u.existing=false;this.stop();}
    u.sheet=false;
    if(!compact())u.panel=false;
    this.render();
    if(!compact())(u.mode==='edit'?$('#tool-options [data-action=panel-open]')||this.view.canvas:$('.actions [data-action=sun]')).focus({preventScroll:true});
  }
  cancel() {
    const u=this.ui;
    if(this.path.active){this.path.exit();return;}
    if(u.generation){this.endPreview(false);return;}
    if(u.sun||u.sheet){this.closePanel();return;}
    if(u.mode==='overview')return;
    if(u.movingMark){u.movingMark=false;this.abortPointer();this.render();return;}
    if(u.placing){u.placing=null;this.abortPointer();this.render();return;}
    if(u.tool!=='select'){this.tool('select');return;}
    this.clearSelection();this.abortPointer();u.keyCell=null;this.render();
  }
  change(n) {
    // Validate all size and position fields together on Apply. Preserving an
    // invalid draft prevents a blur from silently restoring one dimension.
    if(n.closest('#dialog,.size-fields'))return;
    const field=n.dataset.field,u=this.ui,v=this.view;
    if(field==='plantType'){u.plantType=n.value;filterPlants(this);return;}
    if(n.matches('input[type=number],input[type=date],input[type=time]')&&(!n.validity.valid||!n.value)) {
      // Sun controls change without replacing the panel. Their original
      // HTML defaults may be hours or years behind the displayed study.
      n.reportValidity();
      n.value=n.id==='date'?v.iso:n.id==='clock'?clockText(v.minutes):n.defaultValue;
      return;
    }
    if(n.id==='date'){
      this.time(n.value,Math.floor(v.minutes));
      if(u.compactSun)$('[data-detail=sun-more]').open=false;
      return;
    }
    if(n.id==='clock') {
      const [h,m]=n.value.split(':').map(Number);
      this.time(v.iso,h*60+m);return;
    }
    if(['north','east','west'].includes(field)) {
      this.commit({...this.doc,site:{...this.doc.site,[field]:n.valueAsNumber}},'change site estimates');return;
    }
    if(n.id==='evening'){u.lamps=n.checked;v.lamps=u.lamps;v.setSun(v.iso,v.minutes);return;}
    if(u.mode!=='edit')return;
    if(['grid','people','labels'].includes(n.id)){
      u[n.id==='labels'?'showLabels':n.id]=n.checked;
      if(!n.checked&&(n.id==='people'&&u.mark?.type==='person'||n.id==='labels'&&u.mark?.type==='label'))this.clearSelection();
      if(!n.checked&&n.id==='labels'&&u.tool==='labels'){this.tool('select');return;}
      this.render();return;
    }
    if(['extend','integrated'].includes(field)) {
      u[field]=n.checked;
      this.render();return;
    }
    if(!u.generation)return;
    if(field==='protect'||field==='fill')this.regenerate({[field]:n.checked});
    if(field==='strategy')this.regenerate({strategy:n.value==='mix'?'mix':Number(n.value)});
    if(field==='seed')this.regenerate({seed:n.valueAsNumber});
    if(n.dataset.pref)this.regenerate({prefs:{...u.generation.config.prefs,[n.dataset.pref]:n.valueAsNumber}});
  }
  action(action) {
    const u=this.ui,v=this.view,[a,b,c]=action.split(':');
    switch(a) {
      case 'designs':case 'save-design':case 'save-copy':case 'open-file':case 'download':
        if(!u.generation)this.designs.start(a);return;
      case 'dismiss':this.notify('');return;
      case 'panel-open':u.panel=true;u.sheet=compact();this.render();return;
      case 'panel-close':this.closePanel();return;
      case 'top':v.restoreFrame({top:!v.top});return;
      case 'fit':v.fit(v.zoning);return;
      case 'in':case 'out':case 'reset-zoom':
        v.zoomAt(a==='in'?1.24:a==='out'?1/1.24:1/v.zoom,
          (v.width+v.insets.left-v.insets.right)/2,(v.height+v.insets.top-v.insets.bottom)/2);return;
      case 'turn-left':case 'turn-right':v.turn(a==='turn-left'?-1:1);return;
    }
    if(u.mode==='overview') {
      switch(a) {
        case 'path':this.path.action(b);return;
        case 'toggle-labels':case 'toggle-people': {
          if(u.existing)return;
          const key=a==='toggle-labels'?'showLabels':'people';
          u[key]=!u[key];this.render();
          if(key==='showLabels'&&!this.doc.labels.length)this.notify('This garden has no labels yet. Add one in Edit → Labels.');
          return;
        }
        case 'sun':
          if(u.sun){this.closePanel();return;}
          u.panel=true;u.sheet=compact();u.sun=true;this.render();return;
        case 'roof':u.existing=b==='existing';this.render();return;
        case 'dusk':
          this.time(v.iso,duskMinute(v.iso));
          if(u.compactSun)$('[data-detail=sun-more]').open=false;
          return;
        case 'preset':
          this.time(v.iso.slice(0,5)+b,Number(c));
          if(u.compactSun)$('[data-detail=sun-more]').open=false;
          return;
        case 'play':this.play();return;
        case 'default-site':this.commit({...this.doc,site:{...BASE_SITE}},'restore site estimates');return;
      }
      return;
    }
    if(u.generation) {
      const g=u.generation;
      switch(a) {
        case 'part':this.regenerate({part:b});return;
        case 'scope':this.regenerate({scope:b,part:'all'});return;
        case 'reroll':this.regenerate({seed:this.seed()});return;
        case 'reset-prefs':this.regenerate({prefs:DEFAULTS});return;
        case 'variant':this.choose(Number(b));return;
        case 'next':case 'prev':this.choose(g.index+(a==='next'?1:-1));return;
        case 'apply':case 'cancel-generation':this.endPreview(a==='apply');return;
      }
      return;
    }
    if(a!=='project')this.projectMenu(false);
    switch(a) {
      case 'project':this.projectMenu($('#project-menu').hidden);return;
      case 'blank':case 'example':this.load(a);return;
      case 'tour':startTour(this);return;
      case 'undo':case 'redo':this.travel(a);return;
      case 'guide':case 'help':help();return;
      case 'find-item':case 'inventory':inventory(this);return;
      case 'new-design':this.beginPreview('new');return;
      case 'vary-zone':this.beginPreview('zone');return;
      case 'cancel':this.cancel();return;
      case 'brush':u.brush=b;u.extend=false;u.panel=true;break;
      case 'size':u.size=Number(b);break;
      case 'zone':
        if(u.kind!==b){u.patch=null;u.extend=false;}
        u.kind=b;
        if(u.brush==='pick'||u.brush==='erase')u.brush='rect';
        u.sheet=false;break;
      case 'patch-lock':case 'patch-delete':this.patchAction(a);return;
      case 'module':
        u.module=b;u.turn=0;
        if(cropsFor(u.scheme).some(k=>!PLANTS[k].beds.includes(b)))u.scheme='';
        u.panel=true;u.sheet=compact();break;
      case 'position-people':
        this.tool('select');this.selectMark({type:'person',id:v.actors[0].id});return;
      case 'find-label':case 'find-person':this.selectMark({type:a.slice(5),id:Number(b)});return;
      case 'label-ready':this.readyLabel();return;
      case 'another-label':this.tool('labels');return;
      case 'rename':this.changeMark(u.mark,{text:u.labelText},'rename');return;
      case 'mark-delete':this.changeMark(u.mark,null,'delete');return;
      case 'mark-move':u.movingMark=true;u.sheet=false;this.render();v.canvas.focus({preventScroll:true});return;
      case 'mark-turn':this.changeMark(u.mark,{angle:findMark(v,u.mark).angle+45},'turn');return;
      case 'set-person':this.setPerson();return;
      case 'reset-filter':Object.assign(u,{query:'',plantType:'all'});break;
      case 'about':showPlant(this,b);return;
      case 'library':library(this);return;
      case 'planting':this.setPlantingMode(b==='hand');return;
      case 'plant':this.plant(b);return;
      case 'clear-bed':this.plant('');return;
      case 'specimen':u.at=Number(b);u.plant=this.selected[0].plants[u.at].species;break;
      case 'remove-plant':this.removePlant();return;
      case 'stake-add':this.stakeTool();return;
      case 'stake-move':this.stakeTool(Number(b));return;
      case 'stake-delete':this.applyStake({id:this.selected[0].id,at:Number(b)},null);return;
      case 'category':
        u.stakeFrom=null;u.category=b;u.sizeOpen=false;u.piece=pieces.find(k=>EQUIPMENT[k].section===b);u.turn=0;break;
      case 'piece':u.stakeFrom=null;u.preview=null;u.piece=b;u.turn=0;u.sizeOpen=!!EQUIPMENT[b].overhead;u.sheet=compact()&&u.sizeOpen;break;
      case 'resize':case 'reset-size':this.resizeShade(a==='reset-size');return;
      case 'join':this.joinBench(b);return;
      case 'move':case 'copy':u.placing=a;u.sheet=false;break;
      case 'rotate':
        if(u.tool==='select'){this.transform({type:'rotate'});return;}
        if(u.tool==='furniture'&&['solar','ramp'].includes(u.piece))return;
        u.turn=(u.turn+1)%4;break;
      case 'lock':this.transform({type:'toggle-lock'});return;
      case 'remove':this.transform({type:'remove'});return;
      case 'select-group': {
        const assembly=this.selected[0]?.assembly;
        if(assembly)u.objects=this.doc.objects.filter(o=>o.assembly===assembly).map(o=>o.id);
        u.sheet=false;break;
      }
      default:return;
    }
    this.render();
    if(a==='piece'&&['solar','ramp'].includes(b)){
      if(compact())this.notify(b==='solar'?'Tap inside a planter to place the light.':'Tap a concrete edge with clear landings on both sides.');
      else $('#inspector .piece-info')?.scrollIntoView({block:'nearest'});
    }
    if(a==='piece'&&EQUIPMENT[b].overhead)$('#inspector .cover-form')?.scrollIntoView({block:'nearest'});
    if(a==='rotate')this.repreview();
  }
}

try {
  const app=new Garden();
} catch(error) {
  $('#loading').hidden=false;
  $('#loading').textContent='The garden could not start. Enable WebGL 2 and reload in a recent browser.';
  console.error(error);
}
