import {isBed,objectName,footprint} from './site.js?v=aa8544ea5842';
import {objectLocked} from './access.js?v=aa8544ea5842';
import {bedContents} from './plants.js?v=aa8544ea5842';
import {modal,footer} from './modal.js?v=aa8544ea5842';
import {button,thumb} from './controls.js?v=aa8544ea5842';
import {illustrations} from './thumbnails.js?v=aa8544ea5842';
import {icon} from './icons.js?v=aa8544ea5842';

export function decide(title,message,label,yes) {
  const d=modal(title,'<p>'+message+'</p>',footer('dialog-yes',label));
  d.querySelector('[data-action=dialog-yes]').onclick=()=>{d.close();yes();};
}
export function inventory(app) {
  const {doc}=app;
  const body=['Furniture & equipment','Planters'].map((name,index)=>{
    const rows=doc.objects.filter(o=>Number(isBed(o))===index).map(o=>{
      const {w,h}=footprint(o);
      const details=isBed(o)?bedContents(o):w*.5+' × '+h*.5+' m on grid';
      return button('locate:'+o.id,thumb(o.kind)+'<span>'+objectName(o)+'<small>'+details+' · '+o.x*.5+', '+o.z*.5+' m</small></span>'+
        (objectLocked(doc,o)?icon('lock'):'')+icon('next'),'','locate block');
    }).join('');
    return rows?'<div><h3>'+name+'</h3>'+rows+'</div>':'';
  }).join('');
  const d=modal('Find an object','<div class="stack">'+(body||'<p>Use Planters, Furniture or Generate to add your first piece.</p>')+'</div>');
  illustrations(d,app.view.renderer);
  for(const b of d.querySelectorAll('.locate'))b.onclick=()=>{
    d.close();app.locate(Number(b.dataset.action.split(':')[1]));
  };
}
export function help() {
  const list=[
    ['Drag background','Pan the view. Hold Space while using a drawing tool.'],
    ['Scroll or pinch','Zoom towards the pointer.'],
    ['F / T','Fit the roof or toggle the top view.'],
    ['[ / ]','Rotate the view a quarter turn.'],
    ['V / Z','Choose Select or Zoning.'],
    ['P / B / L / G','Choose Planters, Furniture, Labels or Generate.'],
    ['Click or tap','Place a copy at each spot in Planters or Furniture. Choose Select to finish.'],
    ['Shift + click','Add or remove an object from a selection.'],
    ['Alt + click','Select the shade structure above the furniture.'],
    ['R / Delete','Turn or remove the selection.'],
    ['⌘ / Ctrl + S','Save a design. Add Shift to save a copy.'],
    ['⌘ / Ctrl + O','Open Designs to explore saved layouts or load a file.'],
    ['⌘ / Ctrl + D','Duplicate, then click a destination.'],
    ['⌘ / Ctrl + Z','Undo. Add Shift to redo.'],
    ['Arrows / Enter','Move on the grid and use the selected tool. For a rectangle, choose two corners.'],
    ['Esc','Cancel the active action or close the panel.']
  ];
  modal('Using the garden','<div class="stack"><p>Use Overview to explore the garden, switch Labels and People on or off, and change the sun. Open Edit to make changes. The slab measures 18 × 15 m. Each grid cell is 0.5 m square.</p>'+
    '<div><h3>Save and compare</h3><p>Choose Save to name your design. Save a copy keeps the original as you experiment. In Designs, choose Compare on a saved layout, then use the two menus to pick a pair. Drag either view to move both. Choose Open to work on one of them.</p></div>'+
    '<div><h3>Keep a backup</h3><p>Save updates the library in this browser. Download file keeps a separate copy of the current design. Choose Open file to load it on another device. Use Save there to add it to that browser’s library.</p></div>'+
    '<div><h3>Try a layout</h3><p>Choose Zoning and drag a rectangle. Generate variations shows arrangements for just that zone. Generate in the bottom toolbar designs the whole roof. Apply a preview to move, rotate or replant individual pieces.</p></div>'+
    '<div><h3>Plant a bed</h3><p>Choose Planters and a size. Pick a plant and click the slab. Select a bed to refill it or place plants by hand. Productive beds need a metre on both long sides. The raised timber deck counts as working space.</p></div>'+
    '<div><h3>Browse plants</h3><p>Open the garden menu and choose Plant library to see all sizes. Search by common, Chinese or scientific name and filter by plant type. In a planter, use the information button for care notes and sources. Clumping bamboo fits Medium or Tall.</p></div>'+
    '<div><h3>Label an area</h3><p>Choose Labels, type a name, then click the roof. Select the floating name to drag, rename or delete it. The garden menu can hide all labels.</p></div>'+
    '<div><h3>Position people</h3><p>Drag a person with Select. You can also choose Position people in the garden menu, pick a person and enter coordinates or use Move. Tap People to reopen the panel on a phone.</p></div>'+
    '<div><h3>Adjust furniture</h3><p>In Equipment, choose a shade canopy, timber pergola or vegetation canopy. Set width, depth and height before placement or select it to change its size. Select a tiered bench and use Add left or Add right to extend the row by one metre.</p></div>'+
    '<div><h3>Protect an area</h3><p>Lock a selection or zone before generating. Hand edits are protected by default. Undo and redo work in this tab. Save the layout before you close it.</p></div>'+
    '<div><h3>Shortcuts</h3><dl class="shortcuts">'+list.map(([key,text])=>'<dt><kbd>'+key+'</kbd></dt><dd>'+text+'</dd>').join('')+
    '</dl></div><p class="hint">For design review. Shadows, plant requirements and capacities are estimates. Structural loads and installation details need separate review.</p></div>');
}
