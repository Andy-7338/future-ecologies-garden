import {ROOF,WIDTH,DEPTH,clamp} from './site.js?v=e14ebf2d0bc8';

const RIGHT_ANGLE=Math.PI/2;
const plot=[[0,0],[WIDTH,0],[WIDTH,DEPTH],[0,DEPTH]];

// Orthogonal stops share the same two axes, with signs and order swapped.
// Derive one pivot from them. Recentring the irregular outline on every
// animation frame would make the garden slide sideways as a corner passes.
function bounds(points,top){
  const yaw=top?0:-Math.PI/4,c=Math.cos(yaw),s=Math.sin(yaw);
  const u=points.map(([x,z])=>x*c-z*s),v=points.map(([x,z])=>x*s+z*c);
  const mid=a=>(Math.min(...a)+Math.max(...a))/2;
  const x=mid(u)*c+mid(v)*s,z=mid(v)*c-mid(u)*s;
  return {x,z,yaw,offsets:points.map(([a,b])=>[a-x,b-z]),
    width:Math.max(...u)-Math.min(...u),depth:Math.max(...v)-Math.min(...v)};
}
const roof=[bounds(ROOF,false),bounds(ROOF,true)];
const slab=[bounds(plot,false),bounds(plot,true)];

export function projection(view){
  const {width:w,height:h,top,focusPlot,zoom,panX,panY,insets}=view;
  const area=(focusPlot?slab:roof)[Number(top)];
  const turn=(view.orbit?.angle??view.quarter)*RIGHT_ANGLE;
  const yaw=area.yaw+turn,c=Math.cos(yaw),s=Math.sin(yaw);
  const sa=top?1:1/Math.sqrt(3),ca=top?0:Math.sqrt(2/3);
  const availableW=Math.max(w*.41,w-insets.left-insets.right);
  const availableH=Math.max(h*.31,h-insets.top-insets.bottom);
  const scale=(u,v)=>Math.max((u+1.6)/availableW,(v*sa+(top?1.72:3.53))/availableH);
  // Interpolate the two stop scales without zooming into the short axis.
  // Ease back only where a diagonal would run into the tool panels.
  const a=scale(area.width,area.depth),b=scale(area.depth,area.width);
  let metres=a+(b-a)*Math.sin(turn)**2;
  if(view.orbit){
    let u=0,v=0;
    for(const [x,z] of area.offsets){
      u=Math.max(u,Math.abs(x*c-z*s));
      v=Math.max(v,Math.abs(x*s+z*c));
    }
    metres+=Math.max(0,scale(2*u,2*v)-metres)*clamp(2-zoom,0,1);
  }
  const ppm=zoom/metres;
  const du=(insets.right-insets.left)/2/ppm;
  const dv=((insets.bottom-insets.top)/2/ppm-(top?0:.695))/sa;
  return {c,s,sa,ca,ppm,cx:area.x+panX+du*c+dv*s,cz:area.z+panY-du*s+dv*c};
}

// Keep the destination as an integer in saved designs. The display angle
// can pass through zero in either direction without taking the long way.
export function startTurn(view,dir,now){
  const previous=view.orbit;
  const from=previous?.angle??view.quarter;
  const to=(previous?.to??view.quarter)+dir;
  view.quarter=(view.quarter+dir+4)%4;
  if(view.motion.matches||from===to)return null;
  const distance=Math.abs(to-from);
  const duration=clamp(740*Math.sqrt(distance),240,740)+Math.max(0,distance-1)*420;
  const slope=clamp((previous?.speed??0)*duration/(to-from),0,2);
  return {from,to,angle:from,speed:0,slope,duration,start:now};
}
export function stepTurn(view,now){
  const o=view.orbit;
  if(!o)return;
  const t=clamp((now-o.start)/o.duration,0,1);
  if(t===1||view.motion.matches){view.orbit=null;return;}
  // Cubic Hermite easing preserves velocity when another click extends a turn.
  const progress=t*t*(3-2*t)+o.slope*t*(1-t)*(1-t);
  o.angle=o.from+(o.to-o.from)*progress;
  o.speed=(o.to-o.from)*(1-t)*(6*t+o.slope*(1-3*t))/o.duration;
}
