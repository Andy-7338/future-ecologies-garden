import {footprint} from './site.js?v=e14ebf2d0bc8';
import {equipment,rotatedOffset,groups} from './pieces.js?v=e14ebf2d0bc8';
import {makeBed} from './plants.js?v=e14ebf2d0bc8';

// Furniture, planters and a possible overhead element remain independently
// editable after placement. For a turn, rotate their true local offsets.
export function arrange(items,x=0,z=0,turn=0) {
  const width=Math.max(...items.map(o=>o.x+footprint(o).w));
  const depth=Math.max(...items.map(o=>o.z+footprint(o).h));
  return items.map(o=>{
    const {w,h}=footprint(o);
    const [a,b]=rotatedOffset(o.x+w/2,o.z+h/2,width,depth,turn);
    const current={...o,turn:(o.turn+turn)%4};
    const size=footprint(current);
    return {...current,x:x+a-size.w/2,z:z+b-size.h/2};
  });
}
export function surround(kind,x=0,z=0,turn=0) {
  if(!groups.includes(kind))return [equipment(kind,x,z,turn)];
  const side=kind==='pair'?4:kind==='eight'?8:6;
  const items=[equipment(kind,2,2),makeBed('M',0,2,1,'salvia')];
  if(side===4)items.push(makeBed('L',0,0,0,'marigold'));
  else {
    items.push(makeBed('T',0,0,0,'gardenia'),makeBed('L',2,0,0,'flowers'));
    if(side===8)items.push(makeBed('T',6,0,0,'gardenia'));
  }
  return arrange(items,x,z,turn);
}
export function classroom(style,large) {
  const cover=equipment(large?'pergola':'canopy');
  const inside=[];
  if(large) {
    if(style===0)inside.push(equipment('six',1,2),equipment('six',7,2));
    if(style===1)inside.push(equipment('longWork',1,2),equipment('longWork',7,2),
      equipment('longBench',1,6,2),equipment('longBench',7,6,2));
    if(style===2)inside.push(equipment('longWork',4,0),equipment('longBench',1,4,2),
      equipment('longBench',7,4,2),equipment('longBench',1,7,2),equipment('longBench',7,7,2));
  } else {
    if(style===0)inside.push(equipment('six',2,1));
    if(style===1)inside.push(equipment('longWork',2,1),equipment('longBench',2,4,2));
    if(style===2)inside.push(equipment('longBench',2,0),equipment('longBench',2,3,2));
  }
  return [cover,...inside];
}
