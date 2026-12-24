import {EQUIPMENT,isCover,pieceSpec} from './pieces.js?v=aa8544ea5842';
// Plan coordinates in metres. +x runs along the long edge to the offices,
// +z runs down the drawing. Only the red teaching rectangle is editable.
export const STEP = 0.5, W = 36, H = 30, N = W * H;
export const WIDTH = W * STEP, DEPTH = H * STEP;
export const index = (x, z) => z * W + x;
export const point = i => [i % W, Math.floor(i / W)];
export const inside = (x, z) => x >= 0 && z >= 0 && x < W && z < H;
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const cellsOf = (x, z, w, h) => {
  const out = [];
  for (let b = z; b < z + h; b++) for (let a = x; a < x + w; a++)
    if (inside(a, b)) out.push(index(a, b));
  return out;
};
export function neighbours(i) {
  const [x, z] = point(i);
  return [x > 0 && i - 1, x < W - 1 && i + 1, z > 0 && i - W, z < H - 1 && i + W]
    .filter(n => n !== false);
}
export const squareMetres = count => (count * STEP * STEP).toLocaleString('en', { maximumFractionDigits: 2 }) + ' m²';

// 7F drawing outline registered to the 270 m² rectangle. The last four
// vertices follow the timber connection beyond the western parapet. The
// west notch differs from the earlier concept, outside the editing grid.
export const ROOF = [[-7.22,-2.9],[5.45,-2.9],[5.45,-5.9],[22.5,-5.9],
  [22.5,17.4],[-3.95,17.4],[-3.95,5.39],[-9.17,5.39],[-8.78,3.7],
  [-9.5,3.7],[-8.09,-2.2],[-7.38,-2.2]];
// The drawing labels 96 m². This simplified overlay follows its two
// clear runs and the doors. It is not a measured floor area.
export const CORRIDOR = [[-8.09,-2.2],[22.5,-2.2],[22.5,-.2],[21,-.2],
  [21,6.6],[22.5,6.6],[22.5,9],[21,9],[21,16.1],[19,16.1],[19,-.2],[-8.56,-.2]];
// Rectangular extents of the fixed perimeter planting, in metres.
export const BORDERS=[
  [-3.88,5.34,1.63,10.83],[-3.88,16.17,26.28,1.12],
  [21.04,.02,1.38,6.55],[21.04,9.02,1.38,5.96],
  [5.53,-5.80,16.87,1.78],[5.53,-4.02,1.98,1.78],[20.92,-4.02,1.48,1.78],
  [10.55,-4.02,7.37,.79],[-7.27,-2.81,12.8,.57],
  [-8.74,3.8,6.49,1.54]
];
export const DECK_HEIGHT=.10;
export const BASE_SITE = {north:23.5, east:12, west:20.4};
export const CAMPUS = {lat:31.2,lon:121.5,tz:'Asia/Shanghai'};

// Simple shadow volumes clipped out of the design camera. Heights are relative
// to the garden plane, not total building heights. The west façade is oblique.
export function buildings(site) {
  const front = z => -7.9 - .236 * z;
  return [
    { id: 'east', height: site.east, polygon: [[22.5,-25],[43,-25],[43,15],[22.5,15]] },
    { id: 'west', height: site.west, polygon: [[-37,-25],[front(-25),-25],[front(16.5),16.5],[-37,16.5]] }
  ].filter(b => b.height > 0);
}
export const ZONES={
  planting:{name:'Planting',color:'#9ac689',ink:'#2b5d37',icon:'sprout'},
  seating:{name:'Seating',color:'#eec976',ink:'#744b10',icon:'bench'},
  teaching:{name:'Teaching',color:'#e8a180',ink:'#803d24',icon:'teach'},
  service:{name:'Garden service',color:'#c7b5db',ink:'#59417a',icon:'tools'},
  path:{name:'Paths',color:'#afc8dd',ink:'#355874',icon:'path'},
  open:{name:'Open space',color:'#e4d8be',ink:'#665435',icon:'expand'},
  clear:{name:'Keep clear',color:'#e8b4b1',ink:'#883b36',icon:'ban'}
};
export const FURNISHABLE=['planting','seating','teaching','service'];
export const MODULES={
  L:{name:'Low',w:4,h:2,height:.50},
  M:{name:'Medium',w:4,h:2,height:.70},
  T:{name:'Tall',w:2,h:2,height:1}
};
export const isBed=o=>!!MODULES[o.kind];
export const definition=o=>MODULES[o.kind]||pieceSpec(o)||o;
export const objectName=o=>isBed(o)?MODULES[o.kind].name+' planter':EQUIPMENT[o.kind].name;
export function footprint(o) {
  const {w,h}=definition(o);
  return o.turn%2?{w:h,h:w}:{w,h};
}
export function occupied(o) {
  const {w,h}=footprint(o);
  return cellsOf(o.x,o.z,w,h);
}
export function floorCells(o) {
  if(!isCover(o))return occupied(o);
  const {x,z}=o,{w,h}=footprint(o);
  return [[x,z],[x+w-1,z],[x,z+h-1],[x+w-1,z+h-1]]
    .filter(([a,b])=>inside(a,b)).map(([a,b])=>index(a,b));
}
export function aisles(o) {
  const {x,z}=o,{w,h}=footprint(o);
  const sides=[[x,z-2,w,2],[x+w,z,2,h],[x,z+h,w,2],[x-2,z,2,h]];
  // Protect all half-metre cells touched by the 1.60 m lower landing.
  if(o.kind==='ramp')return [[[x,z+h,w,4],[x-4,z,4,h],[x,z-4,w,4],[x+w,z,4,h]][o.turn]];
  if(o.productive)return [sides[o.turn%2],sides[o.turn%2+2]];
  if(EQUIPMENT[o.kind]?.apron||EQUIPMENT[o.kind]?.front)return [sides[(o.turn+2)%4]];
  return [];
}
export const strips=o=>aisles(o).map(a=>cellsOf(...a));
export const insidePlot=o=>{
  const {w,h}=footprint(o);
  return Number.isInteger(o.x)&&Number.isInteger(o.z)&&inside(o.x,o.z)&&inside(o.x+w-1,o.z+h-1);
};
