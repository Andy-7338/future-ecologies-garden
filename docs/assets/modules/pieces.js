// Nominal dimensions remain in metres. Only the anchor and reserved envelope
// snap to the half-metre lattice. Rendering uses the original offsets.
function item(name,section,width,depth,height,props={}) {
  return {name,section,width,depth,height,w:Math.ceil(width*2),h:Math.ceil(depth*2),...props};
}
export const EQUIPMENT={
  bench:item('Short bench','Seating',.9,.45,.45,{seats:1}),
  longBench:item('Long bench','Seating',1.8,.45,.45,{seats:3}),
  tiers:item('Tiered bench','Seating',1,1.5,1.35,{seats:3,front:true}),
  pair:item('Table for 2','Seating',.9,1.8,.7,{seats:2,group:true}),
  four:item('Table for 4','Seating',2,2,.7,{seats:4,group:true}),
  six:item('Table for 6','Seating',1.8,1.8,.7,{seats:6,group:true}),
  eight:item('Table for 8','Seating',2.25,1.8,.7,{seats:8,group:true}),
  desk:item('Small table','Tables',.9,.7,.7),
  table:item('Long table','Tables',1.8,.7,.7),
  pedestal:item('Centre support','Tables',1.8,.7,.7),
  work:item('Work table','Tables',.9,.9,.7),
  longWork:item('Workbench','Tables',1.8,.9,.7),
  canopy:item('Shade canopy','Equipment',4,3,2.85,{overhead:true}),
  pergola:item('Timber pergola','Equipment',6,4.5,3.14,{overhead:true,shade:.66}),
  trellis:item('Vegetation canopy','Equipment',4,4,3.05,{overhead:true,shade:.45,postInset:.2,postRadius:.186}),
  solar:item('Solar stake','Equipment',.12,.12,.58,{inBed:true}),
  ramp:item('Wheelchair ramp','Equipment',1.5,1.5,.1),
  compost:item('Compost bays','Equipment',3,1,1,{apron:true}),
  tumbler:item('Compost tumbler','Equipment',1.2,.9,1.14,{apron:true}),
  rock:item('Rock water feature','Equipment',1,1,.62),
  tools:item('Tool cabinet','Equipment',1.5,.5,1.24,{apron:true}),
  water:item('Water bowl','Equipment',1,1,.65)
};
export const pieces=Object.keys(EQUIPMENT);
export const groups=pieces.filter(k=>EQUIPMENT[k].group);
export const isCover=o=>!!EQUIPMENT[o.kind]?.overhead;
// Sizes live on individual objects in their unturned local axes. All
// users of the layout (posts, picking, shade and rendering) read this spec.
export function pieceSpec(o) {
  const base=EQUIPMENT[o.kind];
  if(!base?.overhead||!o.size)return base;
  const {width,depth,height}=o.size;
  return {...base,width,depth,height,w:width*2,h:depth*2};
}
export const postInset=o=>EQUIPMENT[o.kind]?.postInset??.14;
export const postRadius=o=>EQUIPMENT[o.kind]?.postRadius??.09;
export function sizeError({width,depth,height}) {
  if(![width,depth].every(m=>Number.isFinite(m)&&Number.isInteger(2*m)&&m>=1.5&&m<=18)||Math.min(width,depth)>15)
    return 'Use 0.5 m steps from 1.5 m up to the 18 × 15 m slab.';
  if(!Number.isFinite(height)||height<2.65||height>5)return 'Choose a height from 2.65 to 5 m.';
  return null;
}
export function coverDraft(ui) {
  const o=equipment(ui.piece,0,0,ui.turn);
  if(isCover(o)&&ui.sizes[o.kind])o.size=ui.sizes[o.kind];
  return o;
}
export const pieceLabel=kind=>EQUIPMENT[kind].name;
export function equipment(kind,x=0,z=0,turn=0) {
  if(!EQUIPMENT[kind])throw Error('Unknown piece '+kind);
  return {kind,x,z,turn,locked:false};
}
export function dimension(n){return Number(n.toFixed(2)).toString();}
export function dimensions(item,turn=item.turn||0) {
  if((item.kind||item)==='solar')return '58 cm · in a bed';
  if((item.kind||item)==='ramp')return '1.50 m · 1:15';
  const {width,depth}=typeof item==='string'?EQUIPMENT[item]:pieceSpec(item);
  return (turn%2?[depth,width]:[width,depth]).map(dimension).join(' × ')+' m';
}

// Subassemblies of the page 5 seating combinations. Positions are relative
// to the centre of the group, orientation rotates with the grid envelope.
export function components(kind) {
  if(kind==='pair')return [['desk',0,0,0],['bench',0,-.675,0],['bench',0,.675,2]];
  if(kind==='four')return [['work',0,0,0],['bench',0,-.77,0],['bench',0,.77,2],
    ['bench',-.77,0,3],['bench',.77,0,1]];
  if(kind==='six')return [['pedestal',0,0,0],['longBench',0,-.675,0],['longBench',0,.675,2]];
  if(kind==='eight')return [['pedestal',-.225,0,0],['longBench',-.225,-.675,0],
    ['longBench',-.225,.675,2],['longBench',.90,0,1]];
  return [[kind,0,0,0]];
}

// Turn a point about a fixed anchor, keeping all grid offsets integral.
export function rotatedOffset(x,z,w,h,turn) {
  switch(turn%4) {
    case 1:return [h-z,x];
    case 2:return [w-x,h-z];
    case 3:return [z,w-x];
    default:return [x,z];
  }
}
