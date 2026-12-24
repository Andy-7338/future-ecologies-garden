import * as T from './three.module.min.js';
import {portrait} from './portraits.js?v=a9a6e5c0a0a4';
import {FIGURES,ground} from './marks.js?v=a9a6e5c0a0a4';
import {TAU,tone} from './geometry.js?v=a9a6e5c0a0a4';

// Five original scale figures. Profiles describe sections of a body or
// garment in its own local frame. Bake the coloured surfaces into one
// reusable indexed mesh per person. Moving never rebuilds the geometry.
class Tailor {
  constructor() {this.positions=[];this.colours=[];this.triangles=[];}
  rings(profiles,colour,segments=16,point=(x,y,z)=>[x,y,z]) {
    const base=this.positions.length/3,ink=new T.Color(colour);
    for(const [j,[y,w,d,x=0,z=0,light=1]] of profiles.entries()) {
      for(let i=0;i<segments;i++) {
        const a=i/segments*TAU;
        this.positions.push(...point(x+w*Math.sin(a),y,z+d*Math.cos(a)));
        this.colours.push(ink.r*light,ink.g*light,ink.b*light);
        if(j) {
          const u=base+(j-1)*segments+i,v=base+(j-1)*segments+(i+1)%segments;
          this.triangles.push(u,v,u+segments,v,v+segments,u+segments);
        }
      }
    }
    const last=base+(profiles.length-1)*segments;
    for(let i=1;i<segments-1;i++)this.triangles.push(base,base+i+1,base+i,last,last+i,last+i+1);
  }
  oval(x,y,z,w,h,d,c,n=12) {
    const rows=[],steps=Math.max(6,Math.ceil(n*.6));
    for(let i=0;i<=steps;i++) {
      const t=(i/steps-.5)*Math.PI,f=Math.max(.006,Math.cos(t));
      rows.push([y+h*.5*Math.sin(t),w*.5*f,d*.5*f,x,z,.79+.21*i/steps]);
    }
    this.rings(rows,c,n);
  }
  tube(from,to,a,b,c,n=12) {
    const v=new T.Vector3(...to).sub(new T.Vector3(...from)),len=v.length();
    const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    const p=new T.Vector3(),start=new T.Vector3(...from);
    this.rings([[0,a*.9,a*.9],[len*.1,a,a],[len*.82,b,b],[len,b*.94,b*.94]],c,n,
      (x,y,z)=>p.set(x,y,z).applyQuaternion(rot).add(start).toArray());
  }
  finish(){
    const geo=new T.BufferGeometry();
    geo.setIndex(this.triangles);
    geo.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colours,3));
    geo.computeVertexNormals();geo.computeBoundingBox();geo.userData.shared=true;
    geo.translate(0,-geo.boundingBox.min.y,0);
    geo.scale(1,1/geo.boundingBox.max.y,1);
    return geo;
  }
}
const strides=[.042,.096,.061,.17,.073];
function figure(id) {
  const B=new Tailor(),jacket=FIGURES[id].color;
  const skin=['#b57650','#d2996f','#87503a','#d89b6d','#bb8562'][id];
  const pants=['#424c50','#4f5967','#55655b','#927961','#394853'][id];
  const hair=['#45382e','#271e1e','#352625','#473329','#392c24'][id];
  const boots=['#644534','#a06d4d','#353634','#513a28','#353833'][id];
  const stride=strides[id],narrow=id===1||id===2;
  const seam=tone(jacket,.73),hem=tone(jacket,1.12);
  for(const s of [-1,1]) {
    const x=(narrow?.087:.095)*s,z=s*stride;
    B.rings([
      [.096,.054,.06,x*1.1,z,.7],[.115,.056,.064,x*1.1,z,.98],[.14,.051,.056,x*1.1,z],
      [.16,.061,.064,x*1.1,z,.85],[.21,.055,.064,x*1.1,z],[.34,.067,.077,x,z*.86-.012],
      [.45,.063,.072,x,z*.59+.013],[.49,.07,.081,x,z*.51+.026,.93],[.51,.069,.076,x,z*.47+.021],
      [.57,.074,.085,x*.99,z*.43+.017],[.76,.086,.102,x*.91,z*.17],
      [.87,.088,.109,x*.86,-.008],[.945,.065,.09,x*.83,-.012]
    ],pants,22,(u,v,t)=>{
      const fold=.0019*Math.cos(v*114+u*58+t*35)*Math.sin(v*25);
      return [u+s*fold,v,t+fold];
    });
    B.rings([[.113,.057,.063,x*1.1,z,.88],[.12,.057,.064,x*1.1,z,.9],[.141,.053,.057,x*1.1,z,1.25]],pants,18);
    // Flat-felled seam along the side of each trouser leg.
    B.tube([x*1.1+s*.053,.145,z],[x+s*.065,.345,z*.86-.012],.0022,.0023,tone(pants,1.3),7);
    B.tube([x+s*.065,.345,z*.86-.012],[x+s*.068,.49,z*.51+.026],.0023,.0021,tone(pants,1.3),7);
    B.tube([x+s*.068,.49,z*.51+.026],[x*.91+s*.086,.779,z*.17],.0021,.0024,tone(pants,1.3),7);
    const foot=x*1.13;
    B.rings([[.004,.052,.125,foot,z+.052],[.012,.063,.136,foot,z+.052],[.03,.064,.136,foot,z+.052]],
      id===0||id===4?'#302e27':'#e0d9c8');
    B.rings([[.027,.064,.133,foot,z+.052],[.055,.065,.129,foot,z+.049],[.075,.061,.103,foot,z+.028],
      [.105,.056,.075,foot,z+.009],[.136,.055,.062,foot,z-.009]],boots);
    for(let j=0;j<3;j++)B.tube([foot-.032,.086+j*.009,z+.104-j*.019],[foot+.032,.086+j*.009,z+.104-j*.019],.003,.003,'#c6b6a0',6);
  }
  const w=narrow?.92:1;
  const loose=narrow?1.06:1;
  B.rings([[.862,.188*w,.134,0,-.013,.78],[.875,.193*w,.137,0,-.012,.98],[.882,.19*w,.134,0,-.01,.92],
    [.907,.191*w,.133,0,-.013],[.949,.18*w,.129,0,-.013,.95],[.962,.18*w,.132,0,-.012],
    [.986,.169*w,.12,0,-.012,.86],[1.018,.163*w,.12,0,-.012],[1.09,.157*w,.115,0,-.009],
    [1.18,.174*w,.119,0,.002],[1.24,.185*w,.129,0,.002],[1.32,.194*w,.119,0,.003],
    [1.356,.214*w,.107,0,-.003],[1.387,.201*w,.103,0,-.007],
    [1.405,.184*w,.096,0,-.007],[1.439,.088,.071],[1.448,.064,.06]],jacket,42,
    (x,y,z)=>{
      const f=Math.min(1,Math.max(0,(1.27-y)*4));
      const fold=.0038*Math.sin(x*92+z*13+y*3)*(.24+.76*f);
      return [x*(1+f*(loose-1)),y+.003*Math.cos(x*28)*f,z+fold];
    });
  B.rings([[1.395,.065,.052,0,.008,.66],[1.45,.058,.053,0,.009,.83],[1.524,.05,.052,0,.007]],skin,24);
  if(narrow){
    B.rings([[1.428,.097,.083],[1.436,.096,.082],[1.447,.079,.07]],seam,26);
    B.rings([[1.432,.097,.083],[1.439,.092,.079],[1.448,.08,.07]],hem,26);
  }else B.rings([[1.419,.102,.084],[1.436,.101,.084],[1.459,.078,.073]],seam,24);
  // A folded field pocket with a flap, snap and seam.
  if(id===0||id===4){
    B.rings([[1.142,.044,.009,-.092,.1,.76],[1.16,.052,.016,-.092,.105],
      [1.238,.052,.017,-.092,.115]],tone(jacket,.94),22);
    B.rings([[1.211,.045,.009,-.092,.13,.8],[1.23,.055,.012,-.092,.126],
      [1.244,.055,.013,-.092,.12]],hem,20);
    B.oval(-.092,1.222,.139,.009,.009,.006,'#ceb68e');
  }
  if(id===0||id===3||id===4) {
    // Open collar, placket, cuffs and stitching.
    for(const s of [-1,1])B.tube([.071*s,1.44,.053],[.035*s,1.377,.094],.034,.012,tone(jacket,1.25));
    B.tube([0,1.385,.097],[0,1.285,.134],.006,.007,'#393e37');
    B.tube([0,1.29,.134],[0,1.089,.109],.005,.004,seam);
    B.tube([0,1.089,.109],[0,.871,.125],.004,.005,seam);
    for(let j=0;j<4;j++)B.oval(0,1.25-.088*j,.132-.007*j,.012,.012,.009,'#d7cfc2',8);
  }
  for(const s of [-1,1]) {
    const folded=s===1&&(id===1||id===2),walking=id===3;
    const sx=s*.18*w,ex=s*(narrow?.223:.242);
    const shoulder=[sx,1.348,-.012],elbow=[ex,1.068,folded?.067:-s*stride*.74-.015];
    const wrist=folded?[s*.178,1.12,.239]:[ex*.95,.816+(walking?.046:0),.049-s*stride*1.21];
    const [X,Y,Z]=elbow,short=narrow,rolled=id===0||id===4;
    const at=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    const sleeve=(profiles,base,tip,colour)=>{
      B.rings(profiles.map(([t,r,l=1])=>{
        const [u,v,w]=at(base,tip,t);
        return [v,r,r*1.07,u,w,l];
      }),colour,24,(x,y,z)=>[x+.0018*Math.sin(z*61+y*38),y,z+.0028*Math.sin(x*76-y*16)]);
    };
    // Continuous shoulder caps and overlapping cloth hems hide the joints.
    const bottom=short?.65:1;
    sleeve([[bottom,.059,.88],[bottom-.018,.064,.93],[bottom-.062,.064,1.1],
      [bottom-.077,.063,.95],[.45,.067],[.16,.075],[.03,.076],[-.07,.069],[-.15,.053],[-.2,.027]],
      shoulder,elbow,jacket);
    if(short&&!folded){
      // A single profile crosses the bare elbow. The bent arm below
      // uses a separate forearm to allow the sharper turn at the joint.
      const rows=[[1,.041],[.91,.043],[.76,.047]];
      B.rings([...[1,.89,.53,.27,.11].map(t=>[at(elbow,wrist,t),.027+.015*Math.sin((1-t)*1.95)]),
        ...rows.map(([t,r])=>[at(shoulder,elbow,t),r]),
        [at(shoulder,elbow,.57),.052]
      ].map(([[x,y,z],r])=>[y,r,r*1.1,x,z]),skin,20);
    }else if(short){
      sleeve([[1,.04,.94],[.86,.044],[.59,.05,.89]],shoulder,elbow,skin);
      B.oval(X,Y,Z,.082,.086,.084,skin);
    }else{
      B.oval(X,Y,Z,.11,.111,.112,jacket);
      if(rolled)sleeve([[.26,.055,.71],[.238,.057,1.09],[.165,.056,1.14],[.14,.06,.87],
        [.012,.062,1.15],[-.08,.06]],elbow,wrist,hem);
      else sleeve([[1.03,.043,.8],[.93,.047],[.89,.047,.76],[.855,.05],[.36,.055],[.14,.056,.89],[-.09,.057]],elbow,wrist,jacket);
    }
    if(short||rolled){
      const start=at(elbow,wrist,rolled?.164:0);
      if(rolled||folded)B.tube(start,wrist,.042,.029,skin,18);
      B.oval(...wrist,.054,.06,.054,skin);
      if(s===-1){
        const p=at(elbow,wrist,.89);
        B.tube(at(elbow,wrist,.847),at(elbow,wrist,.935),.034,.033,'#3f4138');
        B.oval(p[0]-.034,p[1],p[2],.013,.038,.038,'#bab39b');
        B.oval(p[0]-.041,p[1],p[2],.005,.031,.031,'#304047');
      }
    }
    const hand=[wrist[0],wrist[1]-(folded?.006:.046),wrist[2]+.012];
    B.oval(...hand,.049,folded?.083:.103,folded?.092:.074,skin,16);
    if(folded){
      for(let j=0;j<4;j++){
        const fy=hand[1]+(j-1.5)*.015;
        const wrap=id===2?.279:.299;
        B.tube([.175,fy,.272],[.137,fy-.005,wrap],.009,.008,skin,10);
        B.tube([.137,fy-.005,wrap],[.111,fy-.004,wrap],.008,.006,skin,10);
      }
      B.tube([.162,hand[1]+.027,.239],[.122,hand[1]+.031,.22],.014,.011,skin,10);
    }else{
      B.tube([hand[0],hand[1]+.02,hand[2]+.025],[hand[0]-s*.021,hand[1]-.031,hand[2]+.05],.015,.009,skin);
      for(let i=0;i<4;i++){
        const [a,b,c]=hand,u=c+(i-1.5)*.015,l=.094-.009*Math.abs(i-2);
        B.tube([a,b-.028,u],[a-.008*s,b-l*.77,u],.009,.008,skin,10);
        B.tube([a-.008*s,b-l*.77,u],[a-.018*s,b-l,u],.008,.005,skin,8);
      }
    }
    if(id===3) {
      B.tube([s*.115,1.406,.066],[s*.142,1.211,.107],.02,.022,'#3b3f37');
      B.tube([s*.142,1.211,.107],[s*.135,1.081,-.163],.021,.02,'#3b3f37');
    }
  }
  if(id===3) {
    B.rings([[.99,.129,.072,0,-.177],[1.035,.155,.087,0,-.169],[1.276,.144,.082,0,-.166],
      [1.322,.15,.089,0,-.166],[1.365,.112,.063,0,-.152]],'#b37b44');
    B.oval(0,1.141,-.239,.239,.189,.081,'#916441');
  }
  if(id===2){
    // A clothbound field notebook, a paper block and an elastic strap.
    const book=(x,z,w,d,y,h,color)=>{
      const corners=[[-1,1],[1,1],[1,-1],[-1,-1]];
      B.rings([[y,1,1],[y+h,1,1]],color,4,(a,b,c)=>{
        const i=Math.round((Math.atan2(a,c)/TAU+1)*4)%4;
        const [u,v]=corners[i];
        return [x+u*w/2,b,z+v*d/2];
      });
    };
    book(.05,.242,.226,.059,1.02,.246,'#7d4835');
    book(.05,.245,.224,.056,1.022,.242,'#e1d6b6');
    book(.05,.273,.226,.007,1.02,.246,'#85523b');
    book(.106,.277,.01,.004,1.02,.246,'#432d25');
    book(-.001,.278,.078,.002,1.197,.038,'#e6d9bb');
  }
  if(id===1) {
    const pot='#94523c';
    B.rings([[1.033,.049,.049,.112,.239,.66],[1.044,.051,.051,.112,.239],
      [1.152,.064,.064,.112,.239],[1.154,.07,.07,.112,.239,.86],[1.171,.07,.07,.112,.239]],pot,22);
    B.tube([.112,1.17,.239],[.112,1.173,.239],.064,.064,'#473422',22);
    for(let i=0;i<12;i++){
      const a=i*2.4,r=i/12;
      const end=[.112+.071*Math.sin(a),1.25+.045*Math.cos(i),.239+.074*Math.cos(a)];
      const root=[.112,1.172,.239];
      B.tube(root,end,.003,.001,'#598241',7);
      const mid=root.map((x,j)=>.21*x+.79*end[j]);
      B.oval(...mid,.023+r*.015,.056,.039,i%2?'#7fa848':'#4e8d42',9);
      if(i%4===0)B.oval(...end,.02,.019,.02,'#ffd265',8);
    }
  }
  portrait(B,id,skin,hair);
  return B.finish();
}
const cache=new Map();
// Soft contact at the soles remains visible under the pergola and after
// sunset. The small patch follows its figure on either roof level.
const atFeet=new Map();
function shoeShadow(id){
  if(!atFeet.has(id)){
    const size=64,pixels=new Uint8Array(size*size*4);
    const halfStride=(id===1||id===2?.087:.095)*1.1;
    for(let i=0;i<size*size;i++){
      const x=(i%size+.5)/size-.5,z=.5-(Math.floor(i/size)+.5)/size;
      let alpha=0;
      for(const s of [-1,1]){
        const r=Math.hypot((x-s*halfStride)/.17,(z-.055-s*strides[id])/.28);
        const t=Math.max(0,1-r);
        alpha=Math.max(alpha,t*t*(3-2*t));
      }
      pixels.set([255,255,255,Math.round(174*alpha)],4*i);
    }
    const geometry=new T.PlaneGeometry(1,1),map=new T.DataTexture(pixels,size,size);
    map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
    const mat=new T.MeshBasicMaterial({map,color:0x1b1812,transparent:true,depthWrite:false,opacity:.83});
    mat.userData.shared=map.userData.shared=geometry.userData.shared=true;
    atFeet.set(id,new T.Mesh(geometry,mat));
  }
  const shade=atFeet.get(id).clone();
  shade.rotation.x=-Math.PI/2;shade.position.y=.006;
  shade.renderOrder=1;
  return shade;
}
const fabric=new T.MeshLambertMaterial({vertexColors:true});
fabric.userData.shared=true;
export function buildPeople(parent,positions) {
  for(const {id,x,z,angle} of positions) {
    if(!cache.has(id))cache.set(id,figure(id));
    const actor=new T.Mesh(cache.get(id),fabric);
    actor.name=FIGURES[id].name;
    actor.add(shoeShadow(id));
    actor.userData.person=id;
    actor.scale.y=FIGURES[id].height;
    actor.castShadow=true;actor.receiveShadow=true;
    actor.position.set(x,ground(x,z),z);
    actor.rotation.y=-angle*Math.PI/180;
    parent.add(actor);
  }
}
