import { CAMPUS, buildings } from './site.js?v=a9a6e5c0a0a4';

export const STUDY_DAYS=['03-21','06-21','09-21','12-21'];
export const DEG=Math.PI/180;
export const clockText=m=>[Math.floor(m/60),Math.floor(m%60)].map(n=>String(n).padStart(2,'0')).join(':');
const dateFormat=new Intl.DateTimeFormat('en-GB',{month:'short',day:'numeric',timeZone:'UTC'});
export const dayText=iso=>dateFormat.format(new Date(iso+'T00:00:00Z'));

// NOAA General Solar Position Calculations. Input is the Shanghai wall
// clock, independent of the computer's time zone. No refraction correction.
export function sunPosition(iso,minutes,north) {
  const [year,month,day]=iso.split('-').map(Number);
  const start=Date.UTC(year,0,1), length=Date.UTC(year+1,0,1)-start;
  const g=2*Math.PI*(Date.UTC(year,month-1,day)-start+(minutes-720)*60000)/length;
  const {sin,cos}=Math;
  const eq=229.18*(.000075+.001868*cos(g)-.032077*sin(g)-.014615*cos(2*g)-.040849*sin(2*g));
  const decl=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)
    -.002697*cos(3*g)+.00148*sin(3*g);
  const lat=CAMPUS.lat*DEG, ha=((minutes+eq+4*CAMPUS.lon-8*60)/4-180)*DEG;
  const y=sin(lat)*sin(decl)+cos(lat)*cos(decl)*cos(ha);
  const a=Math.atan2(-cos(decl)*sin(ha),cos(lat)*sin(decl)-sin(lat)*cos(decl)*cos(ha));
  const alt=Math.asin(y), azimuth=(a/DEG+360)%360, bearing=a+north*DEG;
  return {x:sin(bearing)*cos(alt), y, z:-cos(bearing)*cos(alt),
    azimuth, elevation:alt/DEG, daylight:y>0};
}
export function hull(pts) {
  const sorted=[...pts].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function chain(ps) {
    const out=[];
    for(const p of ps) {
      while(out.length>=2 && cross(out.at(-2),out.at(-1),p)<=0)out.pop();
      out.push(p);
    }
    out.pop(); return out;
  }
  return chain(sorted).concat(chain(sorted.reverse()));
}
export function contains(poly,x,z) {
  let yes=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) {
    const [a,b]=poly[i],[c,d]=poly[j];
    if((b>z)!==(d>z) && x<(c-a)*(z-b)/(d-b)+a) yes=!yes;
  }
  return yes;
}
export function existingShadows(site,sun) {
  if(!sun.daylight)return [];
  return buildings(site).map(({polygon,height})=>hull(polygon.concat(
    polygon.map(([x,z])=>[x-sun.x*height/sun.y,z-sun.z*height/sun.y])
  )));
}

// Pick the first Shanghai evening minute with the sun 5° below the
// horizon. This keeps Dusk useful in both June and December.
export function duskMinute(iso){
  let a=720,b=1439;
  while(b-a>1){
    const t=Math.floor((a+b)/2);
    if(sunPosition(iso,t,0).elevation>-5)a=t;else b=t;
  }
  return b;
}
