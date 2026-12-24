import * as T from './three.module.min.js';
import {TAU,tone} from './geometry.js?v=aa8544ea5842';

// Contours in metres around the eye line. The same profile guides the
// features, so eyelids and brows sit on the cheek instead of floating.
const profile=[
  [1.476,.028,.032,0,.065,.75],[1.482,.042,.044,0,.059,.91],
  [1.492,.054,.064,0,.039],[1.503,.065,.079,0,.024],
  [1.519,.073,.088,0,.018],[1.536,.077,.096,0,.011],
  [1.555,.081,.099,0,.008],[1.57,.082,.099,0,.007],
  [1.582,.083,.100,0,.006],[1.592,.084,.102,0,.006],
  [1.61,.086,.102,0,.005],[1.636,.087,.101,0,.003],
  [1.669,.079,.089,0,.002],[1.701,.059,.073],[1.717,.025,.032]
];
const sculpt=(x,y,z)=>{
  if(z<.045)return z;
  const gauss=(w,h)=>Math.exp(-w*w-h*h);
  return z+.006*gauss((Math.abs(x)-.049)/.025,(y-1.553)/.016)
    -.004*gauss((Math.abs(x)-.033)/.018,(y-1.574)/.009)
    +.003*gauss((Math.abs(x)-.031)/.023,(y-1.589)/.011);
};
function at(x,y){
  const n=profile.findIndex(p=>p[0]>=y);
  const a=profile[n-1],b=profile[n],s=(y-a[0])/(b[0]-a[0]);
  const d=p=>(p[4]||0)+p[2]*Math.sqrt(Math.max(0,1-(x/p[1])**2));
  return sculpt(x,y,d(a)*(1-s)+d(b)*s);
}
function face(B,id,skin,hair){
  const light=tone(skin,1.08),dark=tone(skin,.58);
  const lip=new T.Color(skin).lerp(new T.Color('#823c30'),.37);
  B.rings(profile,skin,52,(x,y,z)=>[x,y,sculpt(x,y,z)]);
  for(const s of [-1,1]){
    B.oval(s*.081,1.556,.003,.026,.056,.039,skin,14);
    B.oval(s*.092,1.558,.005,.006,.034,.023,dark,10);
    if(id===1||id===2)B.oval(s*.089,1.537,.012,.008,.008,.008,'#dfbf7d',8);
    const x=s*.032,y=1.573,z=at(x,y);
    // Warm whites and a dark upper lid cast a little shade over each iris.
    B.oval(x,y,z+.0009,.024,.0074,.0057,tone('#eddac5',.51),16);
    B.oval(x,y+.0003,z+.0032,.010,.008,.0031,'#432f23',12);
    B.oval(x,y+.0004,z+.004,.005,.005,.002,'#201a17',10);
    B.oval(x+.0015,y+.0014,z+.0049,.0019,.0019,.0007,'#ebdfce',6);
    B.tube([x-.013*s,y,z+.002],[x-.003*s,y+.004,z+.003],.0011,.0013,dark,8);
    B.tube([x-.003*s,y+.004,z+.003],[x+.014*s,y+.001,z-.003],.0013,.0009,hair,8);
    const p=(u,v)=>[u*s,v,at(u,v)+.0008];
    B.tube(p(.016,1.588),p(.037,1.592),.0025,.0029,tone(hair,1.44),9);
    B.tube(p(.037,1.592),p(.054,1.588),.0028,.0006,tone(hair,1.36),9);
    B.oval(s*.009,1.544,.111,.011,.009,.012,tone(skin,.86),10);
    B.oval(s*.0075,1.541,.116,.005,.002,.003,tone(skin,.39),8);
    B.tube([0,1.521,.107],[.019*s,1.523,.103],.0025,.0008,lip,10);
    B.tube([.003*s,1.524,.107],[.019*s,1.523,.103],.0019,.0008,lip,8);
    B.tube([0,1.521,.1093],[.018*s,1.523,.104],.00075,.00048,tone(lip,.49),7);
  }
  B.oval(0,1.518,.106,.026,.0055,.006,lip);
  B.rings([[1.54,.005,.005,0,.111],[1.544,.009,.009,0,.114],
    [1.55,.009,.012,0,.114],[1.562,.007,.01,0,.108],[1.577,.006,.006,0,.105],
    [1.588,.007,.004,0,.105]],light,16);
  if(id===0||id===3){
    const rim=id===3?'#293131':'#87684c';
    const width=id===3?.0021:.00128;
    for(const s of [-1,1]){
      const points=[[.008,1.58,.121],[.022,1.584,.122],[.046,1.584,.118],[.06,1.58,.108],
        [.057,1.562,.107],[.045,1.556,.113],[.025,1.555,.118],[.014,1.56,.119],[.008,1.58,.121]];
      const pos=([x,y,z])=>[x*s,y,z];
      for(let j=1;j<points.length;j++)B.tube(pos(points[j-1]),pos(points[j]),width,width,rim,7);
      B.tube(pos(points[3]),[s*.089,1.578,.009],width*1.35,width*1.04,rim,7);
    }
    B.tube([-.01,1.577,.121],[.01,1.577,.121],width,width,rim,7);
  }
}

function hairstyle(B,id,hair){
  const curl=id===2,ponytail=id===1;
  function point(a,t,ridge=0){
    const front=Math.max(0,Math.cos(a));
    const side=Math.abs(Math.sin(a));
    const edge=1.514+.102*Math.sqrt(front)+.038*side-.013*Math.sin(a*2.7)*front;
    const start=Math.asin(Math.max(-.99,Math.min(.95,(edge-1.61)/.127)));
    const polar=start+(Math.PI/2-start)*t;
    const w=(.101+ridge)*Math.cos(polar);
    return [w*Math.sin(a)+.004*t,1.61+(.124+ridge)*Math.sin(polar),
      w*1.23*Math.cos(a)-.004+front*.007];
  }
  const cap=Array.from({length:15},(_,j)=>[j/14,1,1,0,0,.78+.27*j/14]);
  B.rings(cap,hair,48,(x,t,z)=>point(Math.atan2(x,z),t));
  for(let i=0;i<38;i++){
    const a=TAU*i/38;
    const strand=tone(hair,1.03+.28*Math.sin(i*3.017)+.22*Math.cos(i));
    if(curl){
      const f=i/38;
      const [x,y,z]=point(i*2.399963,f*.9,.001);
      B.oval(x,y,z,.041,.046,.039,strand,10);
    }else{
      const p=point(a,.035),q=point(a+.06,.31,-.001),r=point(a+.19,.60,-.002);
      B.tube(p,q,.001,.005,strand,7);B.tube(q,r,.005,.0013,strand,7);
    }
  }
  if(ponytail){
    B.oval(0,1.63,-.121,.094,.084,.103,hair,16);
    B.oval(0,1.603,-.155,.078,.031,.067,'#af8350');
    B.rings([[1.392,.026,.023,.029,-.203],[1.413,.045,.031,.02,-.181],
      [1.48,.054,.042,.006,-.165],[1.542,.051,.041,0,-.157],[1.602,.034,.03,0,-.154]],hair,20);
    for(let i=0;i<10;i++){
      const a=i/10*TAU;
      B.tube([.034*Math.cos(a),1.595,.03*Math.sin(a)-.154],[.057*Math.cos(a),1.49,.044*Math.sin(a)-.168],
        .003,.005,tone(hair,1.34),6);
      B.tube([.057*Math.cos(a),1.49,.044*Math.sin(a)-.168],[.033*Math.cos(a)+.022,1.397,.03*Math.sin(a)-.19],
        .005,.002,tone(hair,1.34),6);
    }
  }
  if(id===0){
    B.rings([[1.652,.192,.20,0,.004,.8],[1.665,.198,.204,0,.004],[1.681,.122,.13],
      [1.691,.117,.127],[1.768,.105,.115],[1.78,.086,.093]],'#d5b479',44);
    B.rings([[1.684,.121,.133],[1.71,.118,.128]],'#79533a',40);
    for(let j=0;j<6;j++){
      const w=.193-j*.012;
      B.rings([[1.666+j*.0024,w,w+.008,0,.004],[1.667+j*.0024,w,w+.008,0,.004]],'#b79760',38);
    }
  }
  if(id===4){
    B.oval(0,1.677,.007,.214,.167,.246,'#36483f',26);
    B.oval(0,1.639,.109,.195,.017,.19,'#34463d',24);
    B.oval(0,1.668,.128,.043,.027,.009,'#d7c390');
  }
}
export function portrait(B,id,skin,hair){
  const start=B.positions.length;
  face(B,id,skin,hair);hairstyle(B,id,hair);
  const yaw=[.28,-.26,.32,-.13,.14][id],pitch=[.032,.22,.11,.015,.15][id];
  const a=Math.sin(yaw),b=Math.cos(yaw),c=Math.sin(pitch),d=Math.cos(pitch);
  for(let i=start;i<B.positions.length;i+=3){
    const x=B.positions[i],y=B.positions[i+1]-1.49,z=B.positions[i+2];
    const t=y*c+z*d;
    B.positions[i]=x*b+t*a;
    B.positions[i+1]=1.49+y*d-z*c;
    B.positions[i+2]=t*b-x*a+.009;
  }
}
