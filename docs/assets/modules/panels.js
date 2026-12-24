import {ZONES,MODULES,FURNISHABLE,squareMetres,isBed,footprint,objectName} from './site.js?v=a9a6e5c0a0a4';
import {EQUIPMENT,pieces,dimensions,isCover,coverDraft,pieceSpec} from './pieces.js?v=a9a6e5c0a0a4';
import {objectLocked,pathReport} from './access.js?v=a9a6e5c0a0a4';
import {PLANTS,bedContents,makeBed,plantingKeys} from './plants.js?v=a9a6e5c0a0a4';
import {plantChooser,activePlant} from './plant-library.js?v=a9a6e5c0a0a4';
import {lightCheck} from './light.js?v=a9a6e5c0a0a4';
import {surround} from './arrangements.js?v=a9a6e5c0a0a4';
import {STUDY_DAYS,clockText,dayText} from './solar.js?v=a9a6e5c0a0a4';
import {button,header,showDetails,divider,press,thumb,toggle,number,segment,square,swatch,check,terms} from './controls.js?v=a9a6e5c0a0a4';
import {icon} from './icons.js?v=a9a6e5c0a0a4';

export function zonePanel(doc,ui) {
  const p=doc.patches[ui.patch];
  const painting=ui.tool==='zones';
  const narrow=pathReport(doc);
  let html=header(painting?'Zoning':'Selected zone')+'<div class="stack">';
  if(painting)html+='<div class="zone-list" role="group" aria-label="Activity">'+
    Object.entries(ZONES).map(([k,v])=>button('zone:'+k,swatch(v.color)+v.name,'','',press(ui.kind===k&&ui.brush!=='erase'&&ui.brush!=='pick'))).join('')+'</div>';
  if(painting&&ui.brush!=='pick') {
    const erase=ui.brush==='erase',path=!erase&&ui.kind==='path';
    const note={erase:'Drag to remove zoning. Placed objects stay in the garden.',brush:'Drag to paint a new zone.',
      rect:'Drag between opposite corners to draw a new zone.',fill:'Click to fill one connected area.'}[ui.brush];
    html+='<p class="hint">'+note+(path?' Paths can be 1 m wide.':'')+'</p>';
    if(['brush','erase'].includes(ui.brush)) {
      const sizes=(path?[2,3,4]:[1,2,3,4]).map(n=>[n,n*.5+' m']);
      html+='<div class="stack tight"><h3>Brush width</h3>'+segment('size',sizes,Math.max(path?2:1,ui.size),'Brush width')+'</div>';
    }
  }
  if(p) {
    const z=ZONES[p.kind],area=squareMetres(doc.grid.filter(id=>id===p.id).length);
    html+='<div class="stack rule"><div class="spread"><div class="area-title">'+swatch(z.color)+z.name+'</div><strong class="numeric">'+area+'</strong></div>';
    if(FURNISHABLE.includes(p.kind)&&!p.locked)html+=button('vary-zone','Generate variations','sparkles','primary block');
    if(p.locked)html+='<p class="hint">Unlock this zone to edit it or its contents.</p>';
    if(painting&&ui.brush!=='pick'&&ui.brush!=='erase'&&!p.locked&&ui.kind===p.kind)
      html+=toggle('extend','Add to this zone',ui.extend);
    html+='<div class="row">'+button('patch-lock',p.locked?'Unlock':'Lock',p.locked?'unlock':'lock','outline')+
      button('patch-delete','Erase','erase','outline danger',p.locked?'disabled':'')+'</div></div>';
  } else if(painting&&ui.brush==='pick')html+='<p class="hint">Click a coloured zone to select it.</p>';
  if(painting)html+='<p class="small rule">Select a zone with the arrow tool to try a layout, lock it or erase its boundary.</p>';
  return html+check(narrow.length,'Widen the hatched path cells to 1 m.')+'</div>';
}
export function zoneTools(ui) {
  return showDetails(ui.patch?'Zone':'Activity')+'<div class="group" role="group" aria-label="Zoning tools">'+
    [['pick','Select zone','select'],['rect','Rectangle','rect'],['brush','Brush','brush'],['fill','Fill','fill'],['erase','Erase','erase']]
      .map(([k,name,img])=>button('brush:'+k,'<span>'+name+'</span>',img,'paint-tool',press(ui.brush===k)+' title="'+name+'" aria-label="'+name+'"')).join('')+'</div>';
}
function soilView(bed,ui) {
  const {w,h}=MODULES[bed.kind];
  return '<div class="stack tight soil-pin"><div id="soil" class="'+(w===h?'tall':'')+'" role="group" tabindex="0" aria-label="Planting surface. Use arrow keys and Enter to place a plant.">'+
    bed.plants.map((p,j)=>{
      const s=PLANTS[p.species],size=Math.min(46,s.spacing*92);
      return button('specimen:'+j,'','','specimen','style="left:'+p.u*200/w+'%;top:'+p.v*200/h+'%;--leaf:'+s.color+';--size:'+size+'px" aria-label="'+
        s.name+' '+(j+1)+'" title="'+s.name+'" '+press(ui.at===j));
    }).join('')+'<span id="seed-cursor" hidden></span></div></div>'+
    (bed.plants[ui.at]?'<div class="spread"><strong>'+PLANTS[bed.plants[ui.at].species].name+'</strong>'+button('remove-plant','Remove plant','trash','compact danger outline')+'</div>':'')+
    '<p class="small">Click the soil or drag a thumbnail onto it. Drag a plant to move it.</p>';
}
export function planterPanel(doc,ui,view,o) {
  const fresh=!o;
  const bed=o||makeBed(ui.module,0,0,ui.turn,ui.scheme);
  const {w,h}=footprint(bed),locked=!fresh&&objectLocked(doc,bed);
  const hand=!fresh&&ui.byHand,chosen=fresh?ui.scheme:ui.plant;
  const exposure=fresh?null:lightCheck(doc,bed,view.iso);
  const items=bed.plants.length;
  let html=header(objectName(bed))+'<div class="stack"><div class="spread"><span class="numeric">'+w*.5+' × '+h*.5+
    ' m · '+MODULES[bed.kind].height+' m high</span><strong>'+items+(items===1?' plant':' plants')+'</strong></div>';
  if(!fresh)html+='<div class="spread"><span>'+bedContents(bed)+'</span><span class="sun-estimate" title="Estimated direct sun on '+dayText(view.iso)+'">'+
    icon('sun',15)+exposure.hours+' h · '+dayText(view.iso)+'</span></div>';
  if(locked)return html+'<p class="hint">Unlock this planter or its zone to change the planting.</p>'+plantingKeys(bed).map(activePlant).join('')+'</div>';
  if(!fresh){
    const stakes=bed.stakes||[];
    html+='<details class="stake-list" data-detail="stakes"'+(stakes.length?' open':'')+'><summary>Solar stakes'+(stakes.length?' · '+stakes.length:'')+'</summary>'+
      stakes.map((p,i)=>'<div class="spread"><span>Light '+(i+1)+'</span><div class="row">'+
        button('stake-move:'+i,'Move','move','compact outline','aria-label="Move solar stake '+(i+1)+'"')+
        square('stake-delete:'+i,'Remove solar stake '+(i+1),'trash')+'</div></div>').join('')+
      button('stake-add','Add solar stake','plus','compact outline block')+'</details>';
  }
  if(fresh&&ui.sheet)html+=segment('module',Object.entries(MODULES).map(([k,v])=>[k,v.name]),bed.kind,'Planter size')+
    '<p class="hint">Pick a plant, then tap each spot on the slab. Choose Select to finish.</p>';
  else if(fresh)html+='<p class="hint">Choose a plant or leave the bed empty. Click each spot on the slab, then choose Select.</p>';
  else html+=segment('planting',[['fill','Fill planter'],['hand','By hand']],hand?'hand':'fill','Planting method');
  if(hand)html+=soilView(bed,ui);
  const clear=button('clear-bed',fresh&&ui.sheet?'Place empty':'Empty bed','','compact outline',!items&&!(fresh&&ui.sheet)?'disabled':'');
  html+=activePlant(chosen);
  if(!fresh&&!hand)html+='<p class="small">Click a plant to refill this bed. Individual placements stay in place.</p>';
  html+=check(exposure?.low.length,'Less estimated sun than this planting prefers on '+dayText(view.iso)+'.');
  if(bed.productive)html+='<p class="small">Leave 1 m free along both long sides. The timber deck counts.</p>';
  html+=check(exposure?.high.length,'More direct sun than this planting prefers on '+dayText(view.iso)+'.');
  return html+plantChooser(bed,chosen,hand,ui,clear)+'</div>';
}
export function planterTools(ui) {
  return showDetails('Plants')+'<div class="group" role="group" aria-label="Planter size">'+
    Object.entries(MODULES).map(([k,m])=>button('module:'+k,thumb(k)+'<span>'+m.name+'<small>'+m.w*.5+' × '+m.h*.5+' m</small></span>',
    '','module-btn',press(ui.module===k))).join('')+'</div>'+divider+square('rotate','Rotate planter (R)','right');
}
function pieceOptions(o,fresh=false,locked=false) {
  if(isCover(o)&&!locked) {
    const {width,depth,height}=pieceSpec(o);
    const vines=o.kind==='trellis'?'<p class="small">Vines climb square steel posts and spread across tension wires for dappled shade.</p>':'';
    return '<div class="stack tight rule cover-form"><h3>'+(fresh?pieceSpec(o).name+' · metres':'Size in metres')+'</h3><div class="size-fields">'+
      number('width','Width',width,1.5,18,.5)+number('depth','Depth',depth,1.5,18,.5)+number('height','Height',height,2.65,5,.01)+'</div>'+
      '<div class="row">'+button('reset-size','Default','','outline')+
      button('resize',fresh?'Use size':'Apply size','check','primary')+'</div>'+
      '<p class="small">Width and depth turn with the structure. Use 0.5 m steps. '+(fresh?'Set the size before placing.':'The top-left corner stays fixed in plan.')+'</p>'+vines+'</div>';
  }
  if(o.kind==='solar')return '<p class="hint">Click inside a planter to insert a light. Its small solar panel sits above the soil. Check for shade from tall plants.</p>';
  if(o.kind==='ramp')return '<p class="hint">'+(fresh?'Choose a green mark along the edge of the slab. The ramp turns automatically.':'Drag to another edge to turn the ramp.')+' The outlines show the level landings.</p>'+
    terms([['Rise and run','10 cm over 1.50 m'],['Slope','1:15 · 6.7%'],['Clear width','1.36 m'],['Level landings','1.60 m each']])+
    '<details data-detail="ramp"><summary>US accessibility guidance</summary><p class="small">A 10 cm rise needs a horizontal run of at least 1.20 m at the US maximum slope of 1:12. Cross slope is limited to 1:48. Allow at least 915 mm clear width and 1,525 mm of level space at each end. Allow 1,525 mm square to turn.</p>'+
    '<p class="small">The model uses a straight run, no cross slope and 110 mm side curbs. Have facilities verify the actual rise, approach, slip resistance, drainage, fixings and local rules before installation.</p>'+
    '<a href="https://www.access-board.gov/ada/guides/chapter-4-ramps-and-curb-ramps/" target="_blank" rel="noopener noreferrer">US Access Board · Section 405</a></details>';
  if(o.kind==='tiers')return '<p class="hint">Three 45 cm levels. Each module adds 1 m to the row. Keep 1 m open in front.</p>'+
    (fresh||locked?'':'<div class="row">'+button('join:left','Add left','plus','outline')+button('join:right','Add right','plus','outline')+'</div>');
  if(o.kind==='rock')return '<p class="hint">A 1 × 1 m stone basin with a short cascade. Allow for the weight of the rock and water.</p>';
  if(o.kind==='tumbler')return '<p class="hint">Two compost chambers on a shared axle. Leave the front clear for loading.</p>';
  return '';
}
export function furniturePanel(ui) {
  const k=ui.piece,draft=coverDraft(ui),v=pieceSpec(draft),combined=v.group&&ui.integrated;
  const items=surround(k,0,0,ui.turn);
  const width=Math.max(...items.map(o=>o.x+footprint(o).w)),depth=Math.max(...items.map(o=>o.z+footprint(o).h));
  // Keep the entire catalogue in view until the user chooses a cover.
  // Place the controls just below the row of the chosen item.
  const keys=pieces.filter(key=>EQUIPMENT[key].section===ui.category);
  const cards=keys.map(key=>button('piece:'+key,
    thumb(key)+'<span>'+EQUIPMENT[key].name+'</span><small>'+dimensions(key===k?draft:key,key===k?ui.turn:0)+'</small>','','tile',press(k===key)));
  const inline=v.overhead&&ui.sizeOpen||k==='ramp'||k==='solar';
  if(inline)cards.splice(2*Math.ceil((keys.indexOf(k)+1)/2),0,'<div class="piece-info stack">'+pieceOptions(draft,true)+'</div>');
  return header('Furniture & equipment')+'<div class="stack">'+
    segment('category',['Seating','Tables','Equipment'].map(k=>[k,k]),ui.category,'Furniture type')+
    '<div class="tiles pieces">'+cards.join('')+'</div>'+
    (inline?'':pieceOptions(draft,true))+(v.group?toggle('integrated','Add planters on two sides',ui.integrated):'')+
    (k==='ramp'||k==='solar'?'':'<div class="stack tight rule"><div class="spread"><strong>'+v.name+'</strong><span class="numeric">'+
      (combined?width*.5+' × '+depth*.5+' m':dimensions(draft))+'</span></div><p class="hint">Click the slab to place '+
      (combined?'the group. You can edit each planter separately.':v.overhead?'the shade structure. Leave all four posts clear.':
       v.apron?'the unit. The shaded strip marks its working space.':'the piece. Press R to rotate.')+'</p></div>')+'</div>';
}
export function furnitureTools(ui) {
  return showDetails('Catalogue')+'<span class="inline-label desktop-only">'+EQUIPMENT[ui.piece].name+'</span>'+
    (ui.piece==='solar'?'<span class="hint">'+(ui.stakeFrom?'Move to a bed':'Choose a bed')+'</span>':
      ui.piece==='ramp'?'<span class="hint">Choose an edge</span>':button('rotate','Rotate','right','outline'))+button('cancel','Done','check','primary');
}
export function selectedPanel(doc,ui,view,objects) {
  if(ui.patch)return zonePanel(doc,ui);
  if(!objects.length)return '';
  const o=objects[0];
  if(objects.length>1)return header(objects.length+' selected')+
    '<p class="hint">Drag the selection to move it together. Shift-click a piece to change the selection.</p>';
  if(isBed(o))return planterPanel(doc,ui,view,o);
  const v=pieceSpec(o);
  return header(v.name)+'<div class="stack"><div class="piece-hero">'+thumb(o.kind)+'</div>'+
    (o.kind==='ramp'?'':terms([['Footprint',dimensions(o)],['Height',v.height+' m'],...(v.seats?[['Seats',v.seats]]:[])]))+
    pieceOptions(o,false,objectLocked(doc,o))+
    '<p class="hint">'+(objectLocked(doc,o)?'Unlock the object and its zone to edit.':isCover(o)?'Objects can sit under the roof between its posts.':
      v.apron?'Keep the working strip in front of this unit clear.':'Drag to move. Shift-click to select more pieces.')+'</p>'+
    (o.assembly?button('select-group','Select planted group','layers','outline block'):'')+'</div>';
}
export function selectTools(doc,ui,objects) {
  if(ui.placing)return '<span class="inline-label">Choose a new position</span>'+button('cancel','Cancel','close','outline');
  if(ui.patch)return showDetails('Zone')+button('cancel','Deselect','close');
  if(!objects.length)return '';
  const locked=objects.some(o=>objectLocked(doc,o)),unlock=objects.every(o=>o.locked);
  return showDetails(objects.length===1&&isBed(objects[0])?'Plants':'Details')+
    [['move','Move','move'],['rotate','Rotate','right'],['copy','Duplicate','copy'],['lock',unlock?'Unlock':'Lock',unlock?'unlock':'lock'],
      ['remove','Delete','trash']].filter(([a])=>a!=='rotate'||!objects.some(o=>o.kind==='ramp')).map(([a,label,img])=>button(a,'<span>'+label+'</span>',img,a==='remove'?'danger object-tool':'object-tool',
        'aria-label="'+label+'" title="'+label+'" '+(locked&&!['lock','copy'].includes(a)?'disabled':''))).join('')+
    square('cancel','Deselect','close');
}
export function sunPanel(view,ui) {
  const year=view.iso.slice(0,4);
  const roof=
    segment('roof',[['garden','With garden'],['existing','Existing roof']],ui.existing?'existing':'garden','Shadow scene');
  const date='<label>Date<input type="date" id="date" min="1900-01-01" max="2199-12-31" value="'+view.iso+'"></label>';
  const time='<div class="stack tight"><div class="spread"><label for="minutes">Shanghai time</label>'+
    '<input aria-label="Shanghai time" type="time" id="clock" value="'+clockText(view.minutes)+'"></div>'+
    '<input type="range" min="0" max="1439" value="'+view.minutes+'" id="minutes" aria-label="Time of day">'+
    button('play',ui.playing?'Pause':'Play through day',ui.playing?'pause':'play','primary block')+'</div>';
  const presets='<div class="stack tight rule"><h3>Seasonal presets</h3>'+
    STUDY_DAYS.map(day=>'<div class="preset"><span>'+dayText(year+'-'+day)+'</span>'+
      [540,900].map(m=>button('preset:'+day+':'+m,clockText(m),'','',press(view.iso.endsWith(day)&&view.minutes===m))).join('')+'</div>').join('')+'</div>'+
    '<div class="small" id="altitude"></div>'+
    '<div class="spread"><label class="check"><input type="checkbox" id="evening" '+(ui.lamps?'checked ':'')+(ui.existing?'disabled':'')+'>Evening lights</label>'+
    button('dusk','Dusk','moon','outline compact','title="Jump to dusk on this date"')+'</div>'+
    '<p class="hint">Solar stakes and built-in lighting fade in at dusk. Solar charge and light levels aren’t measured.</p>'+
    '<details data-detail="site"><summary>Site assumptions</summary><div class="stack tight">'+
    '<p class="hint">Approximate shadows. North and building heights are estimates relative to the slab.</p>'+
    number('north','North clockwise from plan up (°)',view.doc.site.north,-180,180,.1)+
    '<div class="pair">'+number('east','East (m)',view.doc.site.east,0,100,.1)+number('west','West (m)',view.doc.site.west,0,100,.1)+'</div>'+
    button('default-site','Restore estimates','','outline block')+'</div></details>';
  if(ui.compactSun) {
    return '<div class="mini-sun"><div class="spread">'+
      button('play','',ui.playing?'pause':'play','primary square','aria-label="Play through day"')+
      '<input type="range" min="0" max="1439" value="'+view.minutes+'" id="minutes" aria-label="Shanghai time">'+
      '<input aria-label="Shanghai time" type="time" id="clock" value="'+clockText(view.minutes)+'">'+
      square('panel-close','Close sun controls','close')+'</div>'+
      '<details data-detail="sun-more"><summary><span id="sun-more-label">'+dayText(view.iso)+' · Shanghai · '+(ui.existing?'Existing roof':'With garden')+'</span></summary>'+
      '<div class="stack">'+roof+date+presets+'</div></details></div>';
  }
  return header('Sun &amp; shade')+'<div class="stack">'+roof+date+time+presets+'</div>';
}
