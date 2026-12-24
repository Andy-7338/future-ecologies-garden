import {Workspace,compact} from './workspace.js?v=a9a6e5c0a0a4';
import {setStake} from './stakes.js?v=a9a6e5c0a0a4';
import {findMark} from './annotations.js?v=a9a6e5c0a0a4';
import {writeLabel,movePerson,FIGURES,cleanLabel} from './marks.js?v=a9a6e5c0a0a4';
import {blank,repaint,updatePatch,placeSet,groupEdit,editObject} from './model.js?v=a9a6e5c0a0a4';
import {example} from './example.js?v=a9a6e5c0a0a4';
import {isBed,ZONES,MODULES,footprint,objectName} from './site.js?v=a9a6e5c0a0a4';
import {makeBed,fillBed,withPlants,optionsFor,individual,plantingName,plantingKeys} from './plants.js?v=a9a6e5c0a0a4';
import {equipment,coverDraft,isCover,sizeError} from './pieces.js?v=a9a6e5c0a0a4';
import {surround} from './arrangements.js?v=a9a6e5c0a0a4';
import {decide} from './dialogs.js?v=a9a6e5c0a0a4';
import {lightCheck} from './light.js?v=a9a6e5c0a0a4';
import {dayText} from './solar.js?v=a9a6e5c0a0a4';
import {generate} from './layouts.js?v=a9a6e5c0a0a4';

export class Edits extends Workspace {
  clearSelection() {
    Object.assign(this.ui,{stakeFrom:null,mark:null,movingMark:false,markPreview:null,labelText:'',objects:[],patch:null,placing:null,extend:false,at:-1,byHand:false,plant:'',hoverObject:null});
  }
  commit(next,label,branch) {
    if(!next)return;
    if(next.name==='Blank garden'&&(next.objects.length||next.labels.length||next.grid.some(Boolean)))next={...next,name:'Custom garden'};
    this.designs.inherit(this.doc,next,branch);
    this.history.commit(next,label);
    this.render();this.announce(label);
  }
  travel(action) {
    if(this.ui.mode!=='edit'||this.ui.generation)return;
    const label=this.history[action]();
    if(!label)return;
    this.abortPointer();this.clearSelection();
    this.ui.sheet=false;
    this.render();this.notify((action==='undo'?'Undid ':'Redid ')+label+'.');
  }
  load(which) {
    this.tool('select');
    const make=which==='blank'?blank:example;
    if(make===example)this.showExampleView();
    else {this.view.top=false;this.view.quarter=0;this.view.fit();}
    this.commit(make(this.doc.site),make===blank?'start blank':'load example','preset');
    this.notify('Use Undo to return to the previous layout.');
  }
  select(o,p=null,shift=false,open=true) {
    const u=this.ui;
    const ids=u.objects;
    this.clearSelection();
    if(o) {
      u.objects=shift?ids.includes(o.id)?ids.filter(i=>i!==o.id):ids.concat(o.id):[o.id];
      const single=u.objects.length===1?this.selected[0]:null;
      if(single&&isBed(single))u.plant=single.scheme||single.plants[0]?.species||'';
    } else u.patch=p;
    u.panel=true;
    u.sheet=compact()&&open&&!!(o||p);
    this.render();
    if(o)this.announce(objectName(o)+(u.objects.includes(o.id)?' selected':' deselected'));
  }
  locate(id) {
    const o=this.doc.objects.find(o=>o.id===id);
    if(!o)return;
    this.tool('select');this.select(o);
    const v=this.view,{w,h}=footprint(o);
    v.fit(true);v.zoom=1.48;v.updateCamera();
    const [x,y]=v.project(o.x/2+w/4,o.z/2+h/4);
    v.pan((v.width+v.insets.left-v.insets.right)/2-x,(v.height+v.insets.top-v.insets.bottom)/2-y);
  }
  selectMark(mark,open=true) {
    const value=findMark(this.view,mark);
    if(!value)return;
    this.clearSelection();
    const label=mark.type==='label';
    Object.assign(this.ui,{tool:'select',panel:true,sheet:open&&compact(),mark,labelText:value.text||''});
    if(label)this.ui.showLabels=true;else this.ui.people=true;
    this.render();this.announce((label?value.text:FIGURES[value.id].name)+' selected');
  }
  newLabel(point) {
    const u=this.ui;
    const result=writeLabel(this.doc,null,{...point,text:u.labelText});
    if(result.error){this.notify(result.error,true);document.querySelector('#label-text')?.focus();return;}
    this.clearSelection();
    Object.assign(u,{tool:'select',panel:true,sheet:false,mark:{type:'label',id:result.id},
      labelText:result.next.labels.at(-1).text,showLabels:true});
    this.commit(result.next,'add label');
  }
  changeMark(mark,changes,verb='move') {
    const u=this.ui,isLabel=mark.type==='label';
    const result=isLabel?writeLabel(this.doc,mark.id,changes):movePerson(this.doc,mark.id,changes);
    if(result.error){this.notify(result.error,true);return;}
    this.clearSelection();u.sheet=false;u.tool='select';u.panel=true;
    if(changes){
      u.mark=mark;
      u.labelText=isLabel?result.next.labels.find(l=>l.id===mark.id).text:'';
    }
    this.commit(result.next,verb+(isLabel?' label':' person'));
  }
  readyLabel() {
    const u=this.ui;
    if(!cleanLabel(u.labelText)){this.notify('Enter a name for this area.',true);document.querySelector('#label-text')?.focus();return;}
    u.sheet=false;this.render();this.view.canvas.focus({preventScroll:true});
    this.notify('Click the roof to place the label.');
  }
  setPerson() {
    const values={};
    for(const key of ['px','pz','angle']){
      const n=document.querySelector('[data-field='+key+']');
      if(!n?.reportValidity()||!n.value)return;
      values[key]=n.valueAsNumber;
    }
    this.changeMark(this.ui.mark,{x:values.px,z:values.pz,angle:values.angle});
  }
  selectZone(id) {
    const p=this.doc.patches[id],u=this.ui;
    if(p){u.patch=id;u.kind=p.kind;}
    else u.patch=null;
    u.extend=false;u.panel=true;u.sheet=compact()&&!!p;
    this.render();
  }
  applyPaint(cells) {
    const u=this.ui,kind=u.brush==='erase'?'':u.kind;
    if(!cells.length){this.notify('Choose an unlocked area inside the slab.',true);return;}
    const r=repaint(this.doc,[{cells,kind,extend:u.extend?u.patch:null}]);
    if(!r.next) {
      this.notify(r.conflicts.length?'This area is locked or occupied. Choose another area.':'This area is already clear or unchanged.',true);
      return;
    }
    const finish=()=>{
      u.patch=r.selected;u.panel=true;u.preview=null;
      this.commit(r.next,kind?'paint '+ZONES[kind].name.toLowerCase():'erase zoning');
      if(compact()&&u.patch)this.notify('Zone ready. Open Zone for variations.');
    };
    if(!r.conflicts.length)return finish();
    u.preview={cells,conflicts:r.conflicts,color:kind?ZONES[kind].color+'ef':'#ffffffdc'};this.hud();
    decide('Keep protected cells?',r.conflicts.length+' cells conflict with a lock or object. Leave the red cells unchanged and apply the remaining '+r.changed.length+' cells?',
      'Apply free cells',finish);
    document.querySelector('#dialog').addEventListener('close',()=>{u.preview=null;this.hud();},{once:true});
  }
  patchAction(action) {
    const id=this.ui.patch,p=this.doc.patches[id];
    if(!p)return;
    if(action==='patch-lock') {
      this.ui.extend=false;
      this.commit(updatePatch(this.doc,id,{locked:!p.locked}),p.locked?'unlock zone':'lock zone');
    } else if(!p.locked) {
      const cells=this.doc.grid.flatMap((v,i)=>v===id?[i]:[]);
      const r=repaint(this.doc,[{cells,kind:''}]);
      if(r.conflicts.length){this.notify('Unlock the objects in this zone before erasing it.',true);return;}
      this.ui.patch=null;this.ui.sheet=false;
      this.commit(r.next,'erase zone');
    }
  }
  stakeTool(at){
    const bed=this.selected[0];
    const transfer=at!=null&&bed?.stakes?.[at]?{id:bed.id,at}:null;
    this.clearSelection();
    Object.assign(this.ui,{tool:'furniture',piece:'solar',category:'Equipment',stakeFrom:transfer,panel:true,sheet:false});
    this.render();this.view.canvas.focus({preventScroll:true});
    this.notify(transfer?'Choose a new spot in this or another planter.':'Click inside a planter to insert the light.');
  }
  applyStake(source,dest){
    const {next,error}=setStake(this.doc,source,dest);
    if(error){this.notify(error,true);return;}
    const id=dest?.id??source.id;
    this.clearSelection();
    this.ui.preview=null;
    if(source){
      const o=next.objects.find(o=>o.id===id);
      Object.assign(this.ui,{objects:[id],tool:'select',panel:true,sheet:!dest&&compact(),plant:o.scheme||''});
    }
    const verb=dest?(source?'move':'place'):'remove';
    this.commit(next,verb+' solar stake');
    this.notify(!source?'Place another light or choose Select.':dest?'Solar stake moved.':'Solar stake removed.');
  }
  items() {
    const u=this.ui;
    if(u.tool==='planters')return [makeBed(u.module,0,0,u.turn,u.scheme)];
    return isCover({kind:u.piece})||!u.integrated?[coverDraft(u)]:surround(u.piece,0,0,u.turn);
  }
  resizeShade(reset=false) {
    const u=this.ui,fresh=u.tool==='furniture',piece=fresh?coverDraft(u):this.selected[0];
    if(!piece||!isCover(piece))return;
    const size={};
    if(!reset) {
      for(const field of ['width','depth','height']) {
        const input=document.querySelector('.size-fields [data-field="'+field+'"]');
        if(!input?.reportValidity()||!input.value)return;
        size[field]=input.valueAsNumber;
      }
      const error=sizeError(size);
      if(error){this.notify(error,true);return;}
    }
    if(fresh) {
      if(reset)delete u.sizes[piece.kind];else u.sizes[piece.kind]=size;
      u.sheet=false;this.render();this.repreview();
      this.notify('Size set. Click the slab to place the structure.');
    } else {
      const o={...piece,manual:true};
      if(reset)delete o.size;else o.size=size;
      const result=editObject(this.doc,o,'edit');
      if(result.error){this.notify(result.error,true);return;}
      this.commit(result.next,'resize '+objectName(piece).toLowerCase());
      this.notify('Size applied.');
    }
  }
  joinBench(side) {
    const o=this.selected[0];
    if(o?.kind!=='tiers'||o.locked)return;
    const dir=side==='right'?2:-2;
    const dx=[dir,0,-dir,0][o.turn],dz=[0,dir,0,-dir][o.turn];
    this.add([{...equipment('tiers',o.x+dx,o.z+dz,o.turn),manual:true}]);
  }
  warnSun(doc,ids,finish) {
    const dim=new Set(),bright=new Set();
    for(const o of doc.objects)if(ids.includes(o.id)&&isBed(o)) {
      const exposure=lightCheck(doc,o,this.view.iso);
      for(const key of exposure.low)dim.add(plantingName(key));
      for(const key of exposure.high)bright.add(plantingName(key));
    }
    if(!dim.size&&!bright.size){finish();return;}
    const summary=[dim.size?[...dim].join(', ')+' may receive too little direct sun.':'',
      bright.size?[...bright].join(', ')+' may receive too much direct sun.':''].filter(Boolean).join(' ');
    decide(bright.size?'Check sun exposure':'Less sunlight than preferred',summary+
      ' The estimate for '+dayText(this.view.iso)+' uses nearby objects and buildings.',
      'Plant anyway',finish);
  }
  add(items) {
    const r=placeSet(this.doc,items);
    if(r.error){this.notify(r.error,true);return;}
    this.warnSun(r.next,r.ids,()=>{
      const u=this.ui;
      // Only a bench extension starts in Select. Keep its new end selected
      // so the next Add left/right extends the same row.
      const joining=u.tool==='select';
      if(joining){this.clearSelection();u.objects=r.ids;u.panel=true;}
      u.preview=null;u.sheet=false;
      const name=items.length===1?objectName(items[0]):'Group';
      this.commit(r.next,'place '+objectName(items[0]).toLowerCase());
      this.notify(name+' placed.'+(joining?'':' Place another or choose Select.'));
    });
  }
  transform(op) {
    const u=this.ui;
    const r=groupEdit(this.doc,u.objects,op);
    if(r.error){this.render();this.notify(r.error,true);return;}
    u.objects=r.ids;u.placing=null;u.preview=null;u.at=-1;
    if(!r.ids.length)u.sheet=false;
    const labels={'toggle-lock':'change object lock',move:'move selection',copy:'duplicate selection',rotate:'rotate selection',remove:'delete selection'};
    this.commit(r.next,labels[op.type]);
    if(['move','rotate','copy'].includes(op.type)&&this.selected.some(o=>isBed(o)&&lightCheck(this.doc,o,this.view.iso).low.length))
      this.notify('This spot may receive less sunlight than the plants prefer.');
  }
  changeBed(bed,label,check=true,finish=()=>{}) {
    const r=editObject(this.doc,{...bed,manual:true},'edit');
    if(r.error){this.notify(r.error,true);return;}
    const apply=()=>{finish();this.commit(r.next,label);};
    if(check)this.warnSun(r.next,[bed.id],apply);
    else apply();
  }
  plant(key) {
    const u=this.ui;
    if(u.tool==='planters'){
      u.scheme=key;u.sheet=false;this.render();
      if(compact())this.notify((key?plantingName(key):'Empty planter')+' · Tap the slab to place.');
      return;
    }
    const [bed]=this.selected;
    if(!bed||!isBed(bed))return;
    if(u.byHand&&key){
      u.plant=key;u.at=-1;this.render();
      document.querySelector('#inspector').scrollTop=0;return;
    }
    const next=fillBed(bed,key,!!key);
    if(key&&!next.plants.some(p=>!p.manual)) {
      this.notify('No room between individual plants. Move or remove one first.',true);return;
    }
    this.changeBed(next,key?'plant '+plantingName(key).toLowerCase():'empty planter',!!key,()=>{
      u.at=-1;u.plant=key;
      if(key&&compact())u.sheet=false;
    });
  }
  positionPlant(species,x,z,at=-1) {
    const [bed]=this.selected;
    if(!bed||!this.ui.byHand)return;
    const {w,h}=MODULES[bed.kind];
    const r=individual(bed,{species,u:x*w/2,v:z*h/2},at);
    if(r.error){this.notify(r.error,true);return;}
    this.changeBed(r.bed,at===-1?'place plant':'move plant',at===-1,()=>{
      this.ui.at=at===-1?r.bed.plants.length-1:at;this.ui.plant=species;
    });
  }
  removePlant() {
    const [bed]=this.selected,u=this.ui;
    if(!bed?.plants?.[u.at])return;
    this.changeBed(withPlants(bed,bed.plants.filter((_,i)=>i!==u.at)),'remove plant',false,()=>{u.at=-1;});
  }
  setPlantingMode(hand) {
    const u=this.ui,[bed]=this.selected;
    u.byHand=hand;u.at=-1;
    if(hand&&!optionsFor(bed.kind).includes(u.plant))u.plant=plantingKeys(bed)[0]||optionsFor(bed.kind)[0];
    else if(!hand)u.plant=bed.scheme;
    this.render();
  }
  beginPreview(scope) {
    const u=this.ui,v=this.view;
    if(u.generation)return;
    this.savedView=v.frame();
    this.beforePreview={panel:u.panel,sheet:u.sheet};
    this.abortPointer();u.sheet=false;u.panel=true;
    if(u.tool==='zones')v.top=false;
    if(scope==='new')v.fit(false);
    // Always include the selected section even after a close-up pan.
    else if(scope==='zone')v.fit(true);
    this.regenerate({scope,zone:scope==='zone'?u.patch:undefined,date:v.iso,seed:this.seed()});
  }
  seed(){return Math.floor(Math.random()*999999)+1;}
  regenerate(changes={}) {
    const u=this.ui,config=u.generation?.config||{};
    u.generation={...generate(this.doc,{...config,...changes}),index:0};
    this.render();
    if(!u.generation.options.length&&compact()&&!u.sheet){u.sheet=true;this.render();}
    this.announce(u.generation.error||u.generation.options.length+' previews ready.');
  }
  choose(index) {
    const g=this.ui.generation;
    if(!g?.options.length)return;
    g.index=(index+g.options.length)%g.options.length;
    this.ui.sheet=false;this.render();this.announce(g.options[g.index].title);
  }
  endPreview(apply) {
    const u=this.ui,g=u.generation;
    if(!g)return;
    const candidate=g.options[g.index],config=g.config;
    u.generation=null;
    if(!apply||!candidate) {
      this.view.restoreFrame(this.savedView);Object.assign(u,this.beforePreview);
      this.render();this.announce('Original garden restored.');return;
    }
    this.clearSelection();
    // Applying keeps the preview camera and ends the temporary plan view.
    this.priorCamera=null;
    u.tool='select';u.panel=true;u.sheet=false;
    if(config.scope==='zone')u.patch=config.zone;
    this.commit(candidate.doc,config.scope==='zone'?'apply zone variation':'apply garden design',config.scope==='new'?'new':null);
    this.notify('Applied. Select a piece to edit it or undo to go back.');
  }
}
