import {$,escapeText,button,square} from './controls.js?v=aa8544ea5842';
import {modal} from './modal.js?v=aa8544ea5842';
import {History} from './model.js?v=aa8544ea5842';
import {counts} from './layouts.js?v=aa8544ea5842';
import {cameraState,cleanName,designData,downloadDesign,MAX_FILE,nextName,readDesign,validateDesign} from './design-file.js?v=aa8544ea5842';
import {savedDesigns,updateDesign,THUMBNAIL_VERSION} from './design-store.js?v=aa8544ea5842';
import {designThumbnail} from './design-view.js?v=aa8544ea5842';
import {compareDesigns} from './compare.js?v=aa8544ea5842';

const dateFormat=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});
const backupHint='Designs stay in this browser. Download a file to keep a backup or open it on another device.';
const sharing='<details class="design-sharing"><summary>Save and share</summary>'+
  '<p>Choose <strong>Save</strong> in Edit to name a design. Open <strong>Designs</strong> in this browser to revisit or compare saved versions.</p>'+
  '<p>Choose <strong>Download file</strong> and send the <strong>.ferl.json</strong> file yourself. The recipient can choose <strong>Open file</strong> to see your design. Nothing is submitted automatically.</p></details>';
const files=button('db-file','Open file','open','outline')+button('db-download','Download file','download','outline');
const back=button('db-back','Back to designs','','outline');
const alertBox='<p id="design-error" role="alert" class="error-text" hidden></p>';
const key=(d,action,callback)=>{d.querySelector('[data-action="db-'+action+'"]').onclick=callback;};
const nameField=name=>'<label class="save-field">Design name<input id="design-name" maxlength="60" type="text" required autocomplete="off" value="'+escapeText(name)+'"></label>';
function warnExit(event){event.preventDefault();event.returnValue=true;}
function errorMessage(error){
  const n=$('#design-error');
  if(!n||!n.closest('dialog[open]'))return;
  n.textContent=error.message;n.hidden=false;n.scrollIntoView({block:'nearest'});
}
// Limit thumbnail decoding and event work to one page of cards. All saved
// versions remain available in the linked comparison selectors.
const PAGE_SIZE=24;
// Re-render visible stone-era snapshots one per frame, without opening,
// revising or re-saving the user's records. Keep only a page of previews.
const recentPreviews=new Map();
function refreshPreviews(dialog,records,view){
  const cards=dialog.querySelectorAll('.design-card');
  const pending=[];
  function render(){
    const {image,record,key}=pending.shift();
    if(!dialog.open||!image.isConnected)return;
    try{
      const src=designThumbnail(view,validateDesign(record.data));
      if(src){
        image.src=src;recentPreviews.set(key,src);
        if(recentPreviews.size>PAGE_SIZE)recentPreviews.delete(recentPreviews.keys().next().value);
      }
    }catch{ /* Keep the original snapshot if the preview cannot be rendered. */ }
    if(pending.length)requestAnimationFrame(render);
  }
  records.forEach((record,i)=>{
    if(record.thumbnailVersion>=THUMBNAIL_VERSION||!record.data.doc.objects.some(o=>o.plants))return;
    const image=cards[i].querySelector('img');
    if(!image)return;
    const key=record.id+':'+record.revision;
    if(recentPreviews.has(key)){image.src=recentPreviews.get(key);return;}
    const queue=()=>{if(pending.push({image,record,key})===1)requestAnimationFrame(render);};
    if(image.complete)queue();else image.addEventListener('load',queue,{once:true});
  });
}
function pageControls(n,page) {
  if(n<=PAGE_SIZE)return '';
  const count=Math.ceil(n/PAGE_SIZE);
  const ranges=Array.from({length:count},(_,i)=>
    '<option value="'+i+'"'+(i===page?' selected':'')+'>'+(1+i*PAGE_SIZE)+'–'+Math.min(n,(i+1)*PAGE_SIZE)+'</option>');
  return '<nav class="design-pages" aria-label="Saved design pages">'+
    square('db-previous','Previous designs','back',page===0?'disabled':'')+
    '<select aria-label="Show saved designs">'+ranges.join('')+'</select>'+
    square('db-next','Next designs','next',page===count-1?'disabled':'')+'</nav>';
}
const countText=(n,noun)=>n+' '+noun+(n===1?'':'s');
function savedCard(record,i) {
  const {name,objects}=record.data.doc,{beds,seats,plants}=counts(objects);
  const title=escapeText(name),img=record.thumbnail;
  const preview=typeof img==='string'&&/^data:image\/(webp|png);base64,[A-Za-z0-9+/=]+$/.test(img)?
    '<img width="512" height="320" alt="" src="'+img+'" loading="lazy">':'<div class="no-image">Preview unavailable</div>';
  return '<article class="design-card" aria-label="'+title+'">'+preview+
    '<div class="design-detail"><h3 dir="auto">'+title+'</h3>'+
    '<small>'+escapeText(dateFormat.format(record.updatedAt))+'</small>'+
    '<p class="design-counts numeric">'+[countText(beds,'bed'),countText(plants,'plant'),countText(seats,'seat')].join(' · ')+'</p>'+
    '<div class="design-commands">'+button('db-open-'+i,'Open','','primary','aria-label="Open '+title+'"')+
    button('db-compare-'+i,'Compare','compare','outline','aria-label="Compare '+title+'"')+
    square('db-manage-'+i,'Manage '+title,'more')+'</div></div></article>';
}

export class Designs {
  constructor(app){
    this.app=app;
    this.branches=new WeakMap([[app.doc,{clean:app.doc}]]);
    this.records=[];this.page=0;
  }
  // An undo can move between a loaded example, a generated alternative
  // and a named design. Each branch has its own save destination.
  inherit(prev,next,branch){
    this.branches.set(next,branch?{clean:branch==='preset'?next:null}:this.branches.get(prev));
  }
  // A different layout may be active when its predecessor is renamed or
  // removed. Keep that predecessor's undo/redo destination in sync too.
  syncBranches(previous,replacement){
    const history=this.app.history;
    const refs=new Set([this.active]);
    for(const entry of [...history.past,...history.future])refs.add(this.branches.get(entry.doc));
    for(const branch of refs){
      if(branch?.id!==previous.id)continue;
      if(!replacement)Object.assign(branch,{id:null,revision:null,clean:null});
      else if(branch.revision===previous.revision)Object.assign(branch,{
        name:replacement.data.doc.name,revision:replacement.revision
      });
    }
    this.app.render();
  }
  get active(){return this.branches.get(this.app.doc);}
  get name(){return this.active.name||this.app.doc.name;}
  get dirty(){return this.active.clean!==this.app.doc;}
  get current(){return designData(this.app.doc,cameraState(this.app),this.name);}
  updateStatus(){
    const save=$('#save-design'),dirty=this.dirty;
    save.dataset.dirty=String(dirty);
    save.title=dirty?'Save design (⌘S) · Unsaved changes':'Save design (⌘S)';
    save.setAttribute('aria-label',dirty?'Save design, unsaved changes':'Save design');
    if(dirty)window.addEventListener('beforeunload',warnExit);
    else window.removeEventListener('beforeunload',warnExit);
  }
  async start(action){
    const a=this.app;
    a.stop();a.abortPointer();a.projectMenu(false);a.notify('');
    if(action==='open-file'){this.pickFile();return;}
    if(action==='download'){this.download(this.current);return;}
    const d=modal('Your designs','<p id="reading-designs" role="status">Opening your designs…</p>');
    const loading=$('#reading-designs');
    let warning='',records=[];
    try{records=await savedDesigns();}
    catch(error){warning=error.message;}
    if(!d.open||!loading.isConnected)return;
    this.records=records;this.page=0;
    this.unavailable=warning;
    if(action==='designs'||warning)this.gallery();
    else this.saveForm(action==='save-copy');
  }
  gallery(message=''){
    const n=this.records.length;
    this.page=Math.max(0,Math.min(this.page,Math.ceil(n/PAGE_SIZE)-1));
    const offset=this.page*PAGE_SIZE;
    const visible=this.records.slice(offset,offset+PAGE_SIZE);
    const label=this.dirty?'Unsaved changes':this.active.id?'Saved':this.active.name?'Opened from file':'Current design';
    const current='<div class="design-working"><div class="design-title"><span class="field-label">'+label+'</span>'+
      '<h3 dir="auto">'+escapeText(this.name)+'</h3></div><div class="design-commands">'+
      (this.unavailable?'':button('db-save',this.active.id?'Save changes':'Save design','save','primary')+
        (this.active.id?button('db-copy','Save a copy','copy','outline'):''))+'</div></div>';
    const cards=n?'<h3 class="design-heading">Saved designs <span>'+n+'</span></h3>'+
      pageControls(n,this.page)+
      '<div class="design-grid">'+visible.map((r,i)=>savedCard(r,offset+i)).join('')+'</div>':
      this.unavailable?'':'<div class="no-designs"><h3>No saved designs yet</h3>'+
      '<p>Save your first layout, then try another idea. Compare them here without changing either one.</p></div>';
    const d=modal('Your designs',current+alertBox+
      (message?'<p role="status" class="design-feedback">'+escapeText(message)+'</p>':'')+sharing+cards,
      '<p class="hint">'+backupHint+'</p><div class="design-commands">'+files+'</div>',true);
    d.classList.add('design-library');
    refreshPreviews(d,visible,this.app.view);
    if(n<3)d.classList.add('few-designs');
    if(this.unavailable)errorMessage(new Error(this.unavailable));
    else{
      key(d,'save',()=>this.saveForm(false));
      if(this.active.id)key(d,'copy',()=>this.saveForm(true));
    }
    key(d,'file',()=>this.pickFile());
    key(d,'download',()=>this.download(this.current));
    if(n>PAGE_SIZE){
      const select=d.querySelector('.design-pages select');
      const jump=page=>{
        this.page=page;
        this.gallery();
        d.querySelector('.design-pages select').focus();
      };
      select.onchange=()=>jump(Number(select.value));
      key(d,'previous',()=>jump(this.page-1));
      key(d,'next',()=>jump(this.page+1));
    }
    visible.forEach((record,j)=>{
      const i=offset+j;
      key(d,'open-'+i,()=>this.open(record.data,record));
      key(d,'compare-'+i,()=>compareDesigns(this,record));
      key(d,'manage-'+i,()=>this.manage(record));
    });
  }
  async write(d,operation){
    if(d.hasAttribute('aria-busy'))return;
    d.setAttribute('aria-busy','true');
    const content=d.querySelector('.dialog-content');
    const controls=[...d.querySelectorAll('button,input')].filter(n=>!n.disabled);
    controls.forEach(n=>n.disabled=true);
    d.oncancel=e=>e.preventDefault();
    let result;
    try{result=await operation();}
    catch(error){if(content.isConnected)errorMessage(error);}
    finally{
      controls.forEach(n=>n.disabled=false);
      d.removeAttribute('aria-busy');d.oncancel=null;
    }
    return result;
  }
  saveForm(copy,thenOpen=null){
    const active=this.active,update=active.id&&!copy;
    const name=nextName(this.name,this.records);
    const heading=update?'Save changes?':copy?'Save a copy':'Save design';
    const d=modal(heading,'<div class="stack">'+(update?
      '<p>Update <strong dir="auto">'+escapeText(this.name)+'</strong> with the current layout and view. Save a copy to keep both versions.</p>':
      nameField(name)+'<p class="hint">'+backupHint+'</p>')+alertBox+'</div>',
      button('db-back','Designs','','outline')+(update?button('db-copy','Save a copy','copy','outline'):'')+
      button('db-write',update?'Save changes':copy?'Save copy':'Save design','save','primary'));
    d.classList.add('design-form');
    key(d,'back',()=>this.gallery());
    if(update)key(d,'copy',()=>this.saveForm(true,thenOpen));
    const input=$('#design-name');
    const save=async()=>{
      const title=update?this.name:cleanName(input.value);
      if(!title){input.focus();errorMessage(new Error('Enter a design name.'));return;}
      const item=await this.write(d,async()=>{
        const data=validateDesign(designData(this.app.doc,cameraState(this.app),title));
        let thumbnail='';
        try{thumbnail=designThumbnail(this.app.view,data);}
        catch{/* A device with limited graphics memory can still save the design. */}
        return updateDesign(update?active:null,data,thumbnail);
      });
      if(!item){
        input?.focus();
        if(!d.querySelector('[data-action=db-download]')){
          d.querySelector('.dialog-content .stack').insertAdjacentHTML('beforeend',button('db-download','Download file','download','outline'));
          key(d,'download',()=>this.download(designData(this.app.doc,cameraState(this.app),cleanName(input?.value||'')||this.name)));
        }
        return;
      }
      Object.assign(active,{id:item.id,revision:item.revision,name:title,clean:this.app.doc});
      this.app.render();
      if(thenOpen)thenOpen(item);
      else {
        d.close();this.app.notify('Saved “'+title+'”.');this.app.announce('Design saved.');
      }
    };
    key(d,'write',save);
    if(input)this.editField(input,save);
  }
  editField(input,apply){
    input.focus();input.select();
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();apply();}};
    input.oninput=()=>{$('#design-error').hidden=true;};
  }
  manage(record){
    const {name}=record.data.doc;
    const d=modal('Manage design','<div class="stack">'+nameField(name)+alertBox+
      '<div class="spread"><small>Saved '+escapeText(dateFormat.format(record.updatedAt))+'</small>'+
      button('db-download','Download file','download','outline')+'</div></div>',
      button('db-delete','Delete','trash','danger')+back+button('db-rename','Rename','','primary'));
    d.classList.add('design-form');
    const input=$('#design-name');
    const rename=async()=>{
      const title=cleanName(input.value);
      if(!title){input.focus();errorMessage(new Error('Enter a design name.'));return;}
      if(title===name){this.gallery();return;}
      const item=await this.write(d,()=>updateDesign(record,designData(record.data.doc,record.data.view,title),record.thumbnail,record.thumbnailVersion??1));
      if(!item){input.focus();return;}
      this.syncBranches(record,item);
      this.records=[item,...this.records.filter(r=>r!==record)];this.page=0;
      this.gallery('Renamed “'+name+'” to “'+title+'”.');
    };
    this.editField(input,rename);
    key(d,'download',()=>this.download(record.data));
    key(d,'back',()=>this.gallery());
    key(d,'rename',rename);
    key(d,'delete',()=>this.remove(record));
  }
  remove(record){
    const {name}=record.data.doc;
    const d=modal('Delete design?','<p>Remove <strong dir="auto">'+escapeText(name)+'</strong> from this browser? This cannot be undone. Your current layout will stay open.</p>'+alertBox,
      button('db-keep','Cancel','','outline')+button('db-remove','Delete design','trash','danger outline'));
    key(d,'keep',()=>this.gallery());
    key(d,'remove',async()=>{
      const deleted=await this.write(d,async()=>{await updateDesign(record,null);return true;});
      if(!deleted)return;
      this.syncBranches(record,null);
      this.records=this.records.filter(r=>r!==record);
      this.gallery('Deleted “'+name+'”.');
    });
    d.querySelector('[data-action=db-keep]').focus();
  }
  pickFile(){
    const input=document.createElement('input');
    input.type='file';input.accept='.json,application/json';
    input.onchange=async()=>{
      const file=input.files[0];
      if(!file)return;
      try{
        if(file.size>MAX_FILE)throw new Error('Choose a design file under 4 MB.');
        const data=readDesign(await file.text());
        this.open(data);
      }catch(error){this.fileError(error);}
    };
    input.click();
  }
  fileError(error){
    const d=modal('Could not open design','<p class="error-text" role="alert">'+escapeText(error.message)+'</p><p>Your current layout is unchanged.</p>',
      button('dialog-cancel','Cancel','','outline')+button('db-file','Choose another file','open','primary'));
    key(d,'file',()=>this.pickFile());
  }
  download(data){
    try{downloadDesign(data);}
    catch(error){
      if($('#dialog').open)errorMessage(error);
      else this.app.notify(error.message,true);
    }
  }
  open(data,record=null){
    try{validateDesign(data);}
    catch(error){this.fileError(error);return;}
    const apply=()=>{
      const a=this.app,{doc,view}=structuredClone(data);
      a.path.exit(false);a.abortPointer();a.stop();a.exitPlan();a.clearSelection();
      a.priorSelection=null;a.context=null;
      a.history=new History(doc);
      this.branches.set(doc,{name:doc.name,clean:doc,id:record?.id,revision:record?.revision});
      const {people,showLabels,grid,iso,minutes,lamps=true,...camera}=view;
      Object.assign(a.ui,{tool:'select',sun:false,existing:false,panel:true,sheet:false,turn:0,
        keyCell:null,preview:null,people,showLabels,grid,lamps});
      a.view.restoreFrame(camera);
      a.view.setDocument(doc);a.view.setSun(iso,minutes);
      $('#dialog').close();a.render();
      a.notify('Opened “'+doc.name+'”.');a.announce('Opened '+doc.name);
    };
    if(!this.dirty){apply();return;}
    const d=modal('Save your changes?','<p>Opening <strong dir="auto">'+escapeText(data.doc.name)+
      '</strong> will replace the current layout. Save your changes to <strong dir="auto">'+escapeText(this.name)+'</strong> first?</p>'+alertBox,
      button('dialog-cancel','Cancel','','outline')+button('db-discard','Open without saving','','danger')+
      button('db-first','Save first','save','primary'));
    key(d,'discard',apply);
    key(d,'first',async()=>{
      const content=d.querySelector('.dialog-content');
      try{
        const records=await savedDesigns();
        if(!d.open||!content.isConnected)return;
        this.records=records;
        // Reopening the saved version of this very design must preserve it.
        this.saveForm(!!record&&record.id===this.active.id,apply);
      }catch(error){errorMessage(error);}
    });
  }
}
