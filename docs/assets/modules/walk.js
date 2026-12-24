import {ground,personError} from './marks.js?v=e14ebf2d0bc8';
import {isRamp,rampAt,RAMP} from './ramp.js?v=e14ebf2d0bc8';

// The camera lives in world metres. Paths are not limited to painted zones.
// A hidden design also hides its physical obstacles and elevation changes.
export function footfall(objects,actors,{x,z}){
  const onRamp=rampAt(objects,x,z);
  const height=onRamp?.height??ground(x,z);
  const error=onRamp&&onRamp.side<(RAMP.width-RAMP.clear)/2+.15?
    'Choose a spot between the ramp curbs.':personError(objects.filter(o=>!isRamp(o)),{x,z},actors);
  return {x,z,height,error};
}
export function step(objects,actors,from,angle,distance){
  // Sample the whole move to prevent a long step from going through a post,
  // planter corner or curb. Stop at the last unoccupied point.
  const n=Math.ceil(Math.abs(distance)/.065);
  let next=from;
  for(let i=1;i<=n;i++){
    const p=footfall(objects,actors,{x:from.x+Math.sin(angle)*distance*i/n,z:from.z-Math.cos(angle)*distance*i/n});
    if(p.error)return i===1?p:next;
    next=p;
  }
  return next;
}
