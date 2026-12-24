import {ZONES} from './site.js?v=a9a6e5c0a0a4';
import {STRATEGIES,PREFERENCES} from './layouts.js?v=a9a6e5c0a0a4';
import {button,header,toggle,segment,number,press,showDetails,square} from './controls.js?v=a9a6e5c0a0a4';
import {icon} from './icons.js?v=a9a6e5c0a0a4';
const note=txt=>'<p class="small">'+txt+'</p>';
function row(option,index,active,specific) {
  const {beds,seats,pieces}=specific?option.local:option.counts;
  const stats=[[beds,'bed'],[seats,'seat'],[pieces,'piece']].filter(([n])=>n)
    .map(([n,k])=>n+' '+k+(n===1?'':'s')).join(' · ');
  return button('variant:'+index,'<span class="rank">'+(index+1)+'</span><span class="variant-name"><strong>'+option.title+
    '</strong><small>'+stats+'</small></span>'+(active?icon('check'):''),
    '','variant block',press(active));
}
export function generatePanel(doc,g) {
  const {scope,zone,part,strategy,protect,fill,prefs,seed}=g.config;
  const selected=g.options[g.index],local=scope==='zone';
  let html=header(local?'Zone variations':'Generate garden')+'<div class="stack">';
  if(local)html+='<h3>'+ZONES[doc.patches[zone].kind].name+' · Selected zone only</h3>';
  else html+=segment('scope',[['new','New garden'],['map','Keep zones']],scope,'Area to generate');
  if(scope!=='new')html+=segment('part',[['all','Layout'],['plants','Plants'],['furniture','Furniture']],part,'Change only');
  if(scope==='new')html+=note('Try new zones, beds and furniture. Locked areas and pieces stay in place.');
  else html+=note(part==='plants'?'Change planting inside existing planters.':part==='furniture'?
    'Keep planters and shade structures where they are.':'Keep zone boundaries and try new arrangements inside them.');
  if(g.options.length) {
    html+='<div class="stack tight" role="group" aria-label="Layout previews">'+
      g.options.map((o,i)=>row(o,i,i===g.index,local)).join('')+'</div>';
    if(selected.notes.length)html+=note(selected.notes.join(' '));
    if(g.message)html+=note(g.message);
  } else html+='<p class="warning">'+g.error+'</p>';
  html+=toggle('protect','Keep hand edits',protect);
  if(scope==='map'&&part==='all')html+=toggle('fill','Plant unassigned areas',fill);
  html+='<details data-detail="generation"><summary>Generation settings</summary><div class="stack tight">'+
    (scope==='new'?'<label>Design priority<select data-field="strategy"><option value="mix">One of each</option>'+
      STRATEGIES.map((name,i)=>'<option value="'+i+'"'+(strategy===i?' selected':'')+'>'+name+'</option>').join('')+'</select></label>':'')+
    number('seed','Seed',seed,0,4294967295,1);
  if(part!=='plants')for(const [key,name,a,b] of PREFERENCES) {
    if(part==='furniture'&&key!=='social')continue;
    html+='<label>'+name+'<input type="range" min="0" max="100" step="1" value="'+prefs[key]+'" data-pref="'+key+
      '"><span class="spread small"><span>'+a+'</span><span>'+b+'</span></span></label>';
  }
  html+=button('reset-prefs','Reset sliders','','outline block')+'</div></details>'+
    '<p class="small rule">Preview only. Apply to edit the result. Undo restores the previous garden.</p></div>';
  return html;
}
export function generateTools(g) {
  const count=g.options.length;
  return '<span class="desktop-only preview-label">Preview '+(count?(g.index+1)+' of '+count:'')+'</span>'+
    showDetails('Options')+(count>1?'<div class="group mobile-only">'+square('prev','Previous variation','back')+
      '<span class="numeric">'+(g.index+1)+'/'+count+'</span>'+square('next','Next variation','next')+'</div>':'')+
    button('reroll','<span>New options</span>','sparkles','outline reroll','aria-label="New options" title="New options"')+
    button('cancel-generation','Cancel')+button('apply',g.config.scope==='zone'?'Apply variation':'Apply design','check','primary',count?'':'disabled');
}
