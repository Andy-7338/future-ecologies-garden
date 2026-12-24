import {MODULES,isBed} from './site.js?v=e14ebf2d0bc8';
import {objectLocked} from './access.js?v=e14ebf2d0bc8';
import {PLANTS,plantReferences,matchesPlant,CATEGORIES,RANGE} from './catalogue.js?v=e14ebf2d0bc8';
import {optionsFor,cropsFor,plantingName,fillBed,makeBed} from './plants.js?v=e14ebf2d0bc8';
import {icon} from './icons.js?v=e14ebf2d0bc8';
import {button,thumb,terms,press,check,escapeText} from './controls.js?v=e14ebf2d0bc8';
import {modal} from './modal.js?v=e14ebf2d0bc8';
import {illustrations} from './thumbnails.js?v=e14ebf2d0bc8';

const total=Object.keys(PLANTS).length;
const sizes=p=>[...p.beds].map(b=>MODULES[b].name).join(', ');
const ref=(href,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+href+'">'+label+' ↗</a>';
export function plantFacts(chosen) {
  const keys=cropsFor(chosen);
  return keys.map(k=>{
    const s=PLANTS[k];
    const target=s.maxLight!=null?s.light+'–'+s.maxLight+' h':s.light+' h or more';
    return '<article class="plant-facts stack"><div class="plant-hero">'+thumb(k)+
      '<div><small>'+s.category+(RANGE[k]?' · Native to China':'')+'</small><h3>'+s.name+' <span lang="zh">'+s.cn+'</span></h3><i>'+s.latin+'</i></div></div>'+
      check(s.flag,s.flag)+terms([['Life cycle',s.life],['Sun exposure',s.sun],['Water',s.water]])+
      '<p><strong>'+s.season+'.</strong> '+s.note+'</p>'+
      (s.category==='Medicinal'?'<small>For a medicinal plant study garden. No preparation or treatment guidance is implied.</small>':'')+
      '<div class="stack tight rule"><h3>In this design</h3>'+terms([['Group',s.category],['Planters',sizes(s)],['Height × spread',s.height+' × '+s.spread+' m'],
      ['Spacing',Math.round(s.spacing*100)+' cm'],['Direct sun target',target]])+
      '<small>Sizes are for the specimen shown. Check mature size and local conditions before planting.</small></div>'+
      '<div class="plant-links">'+plantReferences(k).map(([label,url])=>ref(url,label)).join('')+'</div></article>';
  }).join('');
}
function filters(state,wide=false) {
  const option=([key,label])=>'<option value="'+key+'"'+(key===state.plantType?' selected':'')+'>'+label+'</option>';
  return '<div class="plant-filters'+(wide?' large':'')+'"><input type="search" aria-label="Search plants" placeholder="Search English, 中文 or Latin" '+
    'autocomplete="off" data-field="query" value="'+escapeText(state.query)+'">'+
    '<select data-field="plantType" aria-label="Plant type">'+option(['all','All plant types'])+
    CATEGORIES.map(c=>option([c,c])).join('')+'</select></div>';
}
const filtered=s=>s.query.trim()||s.plantType!=='all';
export function plantTiles(bed,chosen,hand,ui) {
  const available=optionsFor(bed.kind).filter(k=>matchesPlant(k,ui));
  if(!filtered(ui)&&!hand&&bed.kind!=='T')available.splice(Math.min(7,available.length),0,'greens','flowers');
  if(!available.length)return '<p class="hint">No matches for this planter. Try another size or open the full library.</p>'+
    button('reset-filter','Clear filters','','compact outline');
  return '<div class="tiles plants" role="group" aria-label="Available plants">'+available.map(k=>{
    const count=hand?1:fillBed(bed,k).plants.length;
    const label=plantingName(k),hint=label+(hand?'':' · '+count+(count===1?' plant':' plants'));
    const flag=PLANTS[k]?.flag;
    return '<div class="plant-option">'+button('plant:'+k,thumb(k)+'<span>'+label+'</span>'+
      (flag?'<small>'+flag+'</small>':''),'','tile',press(k===chosen)+' title="'+hint+'"'+(hand?' draggable="true"':''))+
      button('about:'+k,icon('info',16),'','plant-info','title="About '+label+'" aria-label="About '+label+'"')+'</div>';
  }).join('')+'</div>';
}
export function plantChooser(bed,chosen,hand,ui,clear) {
  return '<div class="stack tight"><div class="spread"><h3>Available plants</h3>'+clear+'</div>'+
    filters(ui)+button('library','Full library · '+total,'sprout','outline compact block')+
    '<div id="plant-results">'+plantTiles(bed,chosen,hand,ui)+'</div></div>';
}
export function activePlant(chosen) {
  if(!chosen)return '';
  return '<div class="current-plant">'+button('about:'+chosen,'About '+plantingName(chosen),'info','compact outline block')+
    (PLANTS[chosen]?.flag?check(true,PLANTS[chosen].flag):'')+'</div>';
}
// Update just the results on keystrokes, leaving native IME composition,
// focus, touch keyboard and the current search selection undisturbed.
export function filterPlants(app) {
  const u=app.ui,results=document.querySelector('#plant-results');
  if(!results)return;
  const fresh=u.tool==='planters';
  const bed=fresh?makeBed(u.module,0,0,u.turn,u.scheme):app.selected[0];
  results.innerHTML=plantTiles(bed,fresh?u.scheme:u.plant,!fresh&&u.byHand,u);
  illustrations(results,app.view.renderer);
}
export function showPlant(app,key,back=null) {
  const u=app.ui,bed=app.selected[0],fresh=u.tool==='planters';
  const selected=u.tool==='select'&&app.selected.length===1&&isBed(bed)&&!objectLocked(app.doc,bed);
  const size=fresh?u.module:selected?bed.kind:null;
  const plant=PLANTS[key],name=plantingName(key);
  const match=size&&cropsFor(key).every(id=>PLANTS[id].beds.includes(size));
  const target=match?size:plant?.beds[0];
  const use=match?(fresh?'Choose plant':u.byHand?'Place by hand':'Fill planter'):
    target?'New '+MODULES[target].name.toLowerCase()+' planter':'';
  const footer=(back?button('library-back','Library','back','outline'):'')+(use?button('use-plant',use,'planters','primary'):'');
  const dialog=modal('About '+name,'<div class="stack">'+plantFacts(key)+'</div>',footer);
  illustrations(dialog,app.view.renderer);
  const returnButton=dialog.querySelector('[data-action=library-back]');
  if(returnButton)returnButton.onclick=back;
  const apply=dialog.querySelector('[data-action=use-plant]');
  if(apply)apply.onclick=()=>{
    dialog.close();
    if(!match) {
      app.ui.module=target;app.ui.scheme=key;
      app.tool('planters');
    }
    if(!matchesPlant(key,u))Object.assign(u,{query:'',plantType:'all'});
    app.plant(key);
  };
}
export function library(app,state={query:'',plantType:'all'},scroll=0,focus=null) {
  const dialog=modal('Plant library','<div class="library-bar">'+filters(state,true)+'</div>'+
    '<div id="library-list"></div>','',true);
  const list=dialog.querySelector('#library-list');
  const update=()=>{
    const keys=Object.keys(PLANTS).filter(k=>matchesPlant(k,state));
    const note='Open a plant to see its care and compatible planter sizes.';
    list.innerHTML='<div class="library-caption"><strong role="status">'+keys.length+' of '+total+'</strong><span>'+note+'</span></div>'+
      '<div class="library-grid">'+keys.map(key=>{
        const p=PLANTS[key];
        return button('profile:'+key,thumb(key)+'<span><strong>'+p.name+'</strong> <span lang="zh">'+p.cn+'</span>'+
          '<i>'+p.latin+'</i><small>'+(p.flag||sizes(p))+'</small></span>','','profile'+(p.flag?' caution':''));
      }).join('')+'</div>'+(keys.length?'':'<p class="hint">No plants match. Try a shorter name or another filter.</p>');
    illustrations(list,app.view.renderer);
  };
  dialog.querySelector('.plant-filters').oninput=e=>{
    const field=e.target.dataset.field;
    state[field]=e.target.value;
    update();
  };
  list.onclick=e=>{
    const action=e.target.closest('button')?.dataset.action;
    if(!action)return;
    const y=dialog.querySelector('.dialog-content').scrollTop;
    showPlant(app,action.split(':')[1],()=>library(app,state,y,action));
  };
  update();
  dialog.querySelector('.dialog-content').scrollTop=scroll;
  if(focus)dialog.querySelector('[data-action="'+focus+'"]')?.focus({preventScroll:true});
  else dialog.querySelector('input[type=search]').focus({preventScroll:true});
}
