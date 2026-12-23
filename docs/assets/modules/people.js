import * as T from './three.module.min.js';
import {FIGURES,ground} from './marks.js';
import {TAU,tone} from './geometry.js';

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
function figure(id) {
  const B=new Tailor(),jacket=FIGURES[id].color;
  const skin=['#b57650','#d2996f','#87503a','#d89b6d','#bb8562'][id];
  const pants=['#424c50','#4f5967','#55655b','#927961','#394853'][id];
  const hair=['#45382e','#271e1e','#352625','#473329','#392c24'][id];
  const boots=['#644534','#a06d4d','#353634','#513a28','#353833'][id];
  const stride=[.042,.125,.061,.17,.073][id],narrow=id===1||id===2;
  for(const s of [-1,1]) {
    const x=(narrow?.087:.095)*s,z=s*stride;
    B.rings([
      [.096,.054,.06,x*1.1,z,.7],[.115,.056,.064,x*1.1,z,.98],[.14,.051,.056,x*1.1,z],
      [.16,.061,.064,x*1.1,z,.85],[.21,.055,.064,x*1.1,z],[.34,.067,.077,x,z*.86-.012],
      [.45,.063,.072,x,z*.59+.013],[.49,.07,.081,x,z*.51+.026,.93],[.51,.069,.076,x,z*.47+.021],
      [.57,.074,.085,x*.99,z*.43+.017],[.76,.086,.102,x*.91,z*.17],
      [.87,.094,.115,x*.86,-.002],[.96,.085,.101,x*.86,-.012]
    ],pants);
    const foot=x*1.13;
    B.rings([[.004,.052,.125,foot,z+.052],[.012,.063,.136,foot,z+.052],[.03,.064,.136,foot,z+.052]],
      id===0||id===4?'#302e27':'#e0d9c8');
    B.rings([[.027,.064,.133,foot,z+.052],[.055,.065,.129,foot,z+.049],[.075,.061,.103,foot,z+.028],
      [.105,.056,.075,foot,z+.009],[.136,.055,.062,foot,z-.009]],boots);
    for(let j=0;j<3;j++)B.tube([foot-.032,.086+j*.009,z+.104-j*.019],[foot+.032,.086+j*.009,z+.104-j*.019],.003,.003,'#c6b6a0',6);
  }
  const w=narrow?.92:1;
  B.rings([[.865,.166*w,.115,0,-.013,.78],[.891,.173*w,.123,0,-.012,.88],[.94,.163*w,.12,0,-.01],
    [.986,.164*w,.122,0,-.012,.86],[1.018,.156*w,.116,0,-.012],[1.09,.152*w,.111,0,-.01],
    [1.24,.185*w,.129,0,.002],[1.32,.194*w,.119,0,.003],[1.383,.204*w,.103,0,-.013],
    [1.405,.185*w,.096,0,-.012],[1.439,.088,.071],[1.448,.064,.060]],jacket,24);
  B.oval(0,1.45,.002,.131,.171,.124,skin);
  B.rings([[1.419,.102,.084],[1.436,.101,.084],[1.459,.078,.073]],tone(jacket,.75),20);
  if(id===0||id===3||id===4) {
    // Open collar, placket, cuffs and stitching.
    for(const s of [-1,1])B.tube([.071*s,1.44,.053],[.035*s,1.377,.094],.034,.012,tone(jacket,1.25));
    B.tube([0,1.385,.097],[0,1.285,.134],.006,.007,'#393e37');
    B.tube([0,1.29,.134],[0,.91,.11],.007,.005,'#393e37');
    for(let j=0;j<4;j++)B.oval(0,1.25-.088*j,.132-.007*j,.012,.012,.009,'#d7cfc2',8);
  }
  for(const s of [-1,1]) {
    const folded=s===1&&(id===1||id===2),walking=id===3;
    const sx=s*.185*w,ex=s*(narrow?.218:.243);
    const shoulder=[sx,1.344,-.008],elbow=[ex,1.061,folded?.067:-s*stride*.74-.015];
    const wrist=folded?[s*.125,1.118,.224]:[ex*.95,.836+(walking?.04:0),.064-s*stride*1.21];
    const short=id===1||id===2;
    const mid=elbow.map((v,i)=>v*.61+shoulder[i]*.39);
    if(short)B.tube(mid,elbow,.048,.042,skin);
    B.oval(...shoulder,.14,.133,.154,jacket);
    B.tube(shoulder,short?mid:elbow,.076,short?.062:.057,jacket);
    B.oval(...elbow,.098,.104,.102,short?skin:jacket);
    const rolled=id===0||id===4;
    if(rolled) {
      B.tube(elbow,[elbow[0],1.009,elbow[2]],.062,.062,tone(jacket,1.34));
    }
    B.tube(elbow,wrist,short?.047:.051,short||rolled?.032:.041,short||rolled?skin:jacket);
    if(id===3)B.oval(...wrist,.087,.05,.083,tone(jacket,.72));
    const hand=[wrist[0],wrist[1]-(folded?.014:.055),wrist[2]+(folded?.044:.02)];
    B.oval(...hand,.063,folded?.066:.118,folded?.115:.079,skin);
    B.oval(hand[0]-s*.025,hand[1]+.005,hand[2]+.025,.028,.056,.029,skin,8);
    if(!folded)for(let i=0;i<4;i++)B.oval(hand[0],hand[1]-.042,hand[2]+(i-1.5)*.014,.028,.063-.007*Math.abs(i-1),.017,skin,8);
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
  if(id===1||id===2) {
    B.tube([.132,1.025,.178],[.132,1.182,.205],.075,.062,'#49685c');
    B.tube([.132,1.181,.205],[.132,1.19,.207],.06,.06,'#473422');
    for(let i=0;i<7;i++)B.tube([.132,1.187,.207],[.132+.059*Math.sin(i*2.4),1.25+.045*Math.cos(i),.207+.064*Math.cos(i*2.4)],.019,.003,i%2?'#7fa848':'#4e8d42',8);
  }
  // Jaw, cheek, eye line, ears and hair use separate profiles. The
  // figures face local +z so their placement and rotation share one axis.
  B.rings([[1.478,.039,.043,0,.036],[1.492,.064,.065,0,.033],[1.522,.078,.082,0,.021],
    [1.567,.085,.095,0,.014],[1.616,.09,.099,0,.009],[1.662,.086,.091,0,.005],
    [1.703,.067,.074,0,0],[1.72,.035,.038]],skin,24);
  for(const s of [-1,1]) {
    B.oval(s*.085,1.561,.003,.031,.056,.038,skin);
    B.oval(s*.033,1.575,.104,.018,.009,.006,'#342b29',8);
    B.tube([s*.018,1.59,.104],[s*.053,1.588,.092],.003,.004,hair,8);
  }
  B.oval(0,1.555,.105,.023,.041,.025,tone(skin,1.06));
  B.oval(0,1.522,.103,.038,.006,.003,tone(skin,.48),8);
  B.oval(0,1.628,-.022,.202,.215,.199,hair,20);
  B.oval(id===1?.021:-.018,1.665,.046,.169,.103,.134,tone(hair,1.14),20);
  if(id===1) {
    B.oval(0,1.627,-.114,.105,.092,.127,hair);
    B.oval(0,1.52,-.159,.097,.238,.104,hair);
  }
  if(id===2)for(let i=0;i<25;i++){
    const t=i*2.399963,f=i/24;
    B.oval(.087*Math.cos(t)*(1-f*.47),1.625+f*.092,.09*Math.sin(t)*(1-f*.47)-.01,.066,.059,.067,tone(hair,.87+.36*f));
  }
  if(id===0) {
    B.rings([[1.652,.192,.20,0,.004,.8],[1.665,.198,.204,0,.004],[1.681,.122,.13],
      [1.691,.117,.127],[1.768,.105,.115],[1.78,.086,.093]],'#d5b479',32);
    B.rings([[1.684,.121,.133],[1.71,.118,.128]],'#79533a',32);
  }
  if(id===4) {
    B.oval(0,1.666,.007,.21,.157,.237,'#36483f',20);
    B.oval(0,1.644,.109,.19,.018,.164,'#34463d',20);
  }
  return B.finish();
}
const cache=new Map();
const fabric=new T.MeshLambertMaterial({vertexColors:true});
fabric.userData.shared=true;
export function buildPeople(parent,positions) {
  for(const {id,x,z,angle} of positions) {
    if(!cache.has(id))cache.set(id,figure(id));
    const actor=new T.Mesh(cache.get(id),fabric);
    actor.name=FIGURES[id].name;
    actor.userData.person=id;
    actor.scale.y=FIGURES[id].height;
    actor.castShadow=true;actor.receiveShadow=true;
    actor.position.set(x,ground(x,z),z);
    actor.rotation.y=-angle*Math.PI/180;
    parent.add(actor);
  }
}
