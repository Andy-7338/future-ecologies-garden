import {W,H,WIDTH,DEPTH,DECK_HEIGHT,ROOF,BORDERS,clamp} from './site.js?v=e14ebf2d0bc8';
import {equipment,rotatedOffset,EQUIPMENT} from './pieces.js?v=e14ebf2d0bc8';
import {contains} from './solar.js?v=e14ebf2d0bc8';

// Straight ramp to the existing deck. ADA section 405 uses horizontal run, not
// surface length. Leave extra run and flat space beyond the US minima.
// https://www.access-board.gov/ada/chapter/ch04/#405-ramps
export const RAMP={run:EQUIPMENT.ramp.depth,width:EQUIPMENT.ramp.width,clear:1.36,landing:1.60,rise:DECK_HEIGHT,curb:.11};
export const isRamp=o=>o?.kind==='ramp';
export function snapRamp(x,z){
  const high=[z,W-1-x,H-1-z,x];
  const turn=high.indexOf(Math.min(...high));
  const X=clamp(x-1,0,W-3),Z=clamp(z-1,0,H-3);
  return {...equipment('ramp',[X,W-3,X,0][turn],[0,Z,H-3,Z][turn],turn),manual:true};
}
export function landings(r){
  const x=r.x/2,z=r.z/2,{landing:l,width:w,run:d}=RAMP;
  const deck=[[x,z-l,w,l],[x+d,z,l,w],[x,z+d,w,l],[x-l,z,l,w]];
  const slab=[[x,z+d,w,l],[x-l,z,l,w],[x,z-l,w,l],[x+d,z,l,w]];
  return [deck[r.turn],slab[r.turn]];
}
export function rampError(r){
  if(![r.z===0,r.x===W-3,r.z===H-3,r.x===0][r.turn])
    return 'The high end must touch the timber deck. Choose a slab edge.';
  const [[x,z,w,d]]=landings(r);
  if(![x,x+w].every(X=>[z,z+d].every(Z=>contains(ROOF,X,Z)))||
    BORDERS.some(([a,b,c,e])=>x<a+c&&x+w>a&&z<b+e&&z+d>b))
    return 'No room for a 1.60 m level landing on this deck. Try a wider edge.';
  return null;
}
export function rampAt(objects,x,z){
  if(!objects||x<0||x>WIDTH||z<0||z>DEPTH)return null;
  for(const ramp of objects)if(isRamp(ramp)){
    const [u,v]=rotatedOffset(x-ramp.x/2,z-ramp.z/2,RAMP.width,RAMP.run,4-ramp.turn);
    if(u>=0&&u<=RAMP.width&&v>=0&&v<=RAMP.run)
      return {ramp,side:Math.min(u,RAMP.width-u),height:RAMP.rise*(1-v/RAMP.run)};
  }
  return null;
}
