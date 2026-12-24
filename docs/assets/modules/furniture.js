import * as T from './three.module.min.js';
import {rampMesh,solarStake} from './equipment.js?v=a9a6e5c0a0a4';
import {tiers,tumbler,rockPool} from './fixtures.js?v=a9a6e5c0a0a4';
import {vegetationCanopy} from './trellis.js?v=a9a6e5c0a0a4';
import {EQUIPMENT,components,pieceSpec} from './pieces.js?v=a9a6e5c0a0a4';
import {footprint} from './site.js?v=a9a6e5c0a0a4';
import {rng,tone} from './geometry.js?v=a9a6e5c0a0a4';

const WOOD='#dbac76',DARK='#4c5049',RIM='#52594f';

// A double-curved textile between four staggered mast tips. The surface
// is a real two-sided mesh, so the shade follows the changing sun.
function sail(parent,X,Z,angle,w,d,height) {
  const pos=[],tri=[],n=16;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++) {
    const u=i/n*2-1,v=j/n*2-1;
    const x=(w/2-.14)*u*(1-.083*(1-v*v));
    const z=(d/2-.14)*v*(1-.095*(1-u*u));
    const y=height-.32+.22*u*v+.04*(u*u+v*v);
    pos.push(x,y,z);
    if(i&&j){const a=j*(n+1)+i;tri.push(a-n-2,a-1,a-n-1,a-n-1,a-1,a);}
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setIndex(tri);geo.computeVertexNormals();
  const cloth=new T.Mesh(geo,new T.MeshLambertMaterial({color:'#f4e4c1',side:T.DoubleSide}));
  cloth.name='Tensile shade';cloth.position.set(X,0,Z);cloth.rotation.y=-angle;
  cloth.castShadow=true;cloth.receiveShadow=true;parent.add(cloth);
}

export function buildPiece(B,parent,o) {
  const spec=pieceSpec(o),{w,h}=footprint(o),ox=o.x*.5+w*.25,oz=o.z*.5+h*.25;
  // Exact quarter-turns keep edge-mounted ramps flush with the slab.
  const angle=o.turn*Math.PI/2,c=Math.round(Math.cos(angle)),s=Math.round(Math.sin(angle)),random=rng((o.id||1)*73);
  const wood=(k=1)=>tone(WOOD,(.89+.19*random())*k);
  // A local coordinate frame for each item within a multi-seat combination.
  for(const [kind,x0,z0,turn] of components(o.kind)) {
    const a=angle+turn*Math.PI/2,C=Math.round(Math.cos(a)),S=Math.round(Math.sin(a));
    const cx=ox+x0*c-z0*s,cz=oz+x0*s+z0*c;
    const pos=(x,y,z)=>[cx+x*C-z*S,y,cz+x*S+z*C];
    const box=(x,y,z,l,b,d,color)=>B.box(...pos(x,y,z),l,b,d,color,-a);
    const {width:l,depth:d,height:H}=kind===o.kind?spec:EQUIPMENT[kind];
    const plankTop=(height,thick,count=5)=>{
      for(let j=0;j<count;j++)box(0,height-thick/2,(j+.5-count/2)*d/count,l,thick,d/count-.004,wood());
    };
    if(kind==='solar')solarStake(B,cx,.08,cz);
    else if(kind==='ramp')rampMesh(B,parent,pos,a);
    else if(kind==='trellis')vegetationCanopy(B,pos,a,spec);
    else if(kind==='tiers')tiers(B,pos,box,wood);
    else if(kind==='tumbler')tumbler(B,pos,box,a);
    else if(kind==='rock')rockPool(B,pos,box,random);
    else if(kind==='bench'||kind==='longBench') {
      box(0,.026,0,l-.09,.052,d-.09,DARK);
      box(0,.222,0,l-.007,.349,d-.006,wood(.91));
      plankTop(.45,.055,4);
      B.shape('strip',...pos(0,.085,d/2+.003),l-.18,.012,.008,'#d7c6a9',-a);
      for(const k of [-1,1]) {
        box(k*(l/2-.011),.219,0,.022,.354,d-.009,wood(.85));
        for(let j=0;j<3;j++)box(0,.136+j*.091,k*(d/2-.002),l-.023,.004,.004,'#845832');
      }
    } else if(['desk','table','pedestal','work','longWork'].includes(kind)) {
      plankTop(.7,.1,kind==='work'||kind==='longWork'?7:5);
      if(kind==='pedestal')box(0,.30,0,.98,.6,.1,wood(.88));
      else if(kind==='work'&&o.kind==='four') {
        // A central foot leaves all four sides of the square table open.
        box(0,.026,0,.62,.052,.62,DARK);
        box(0,.32,0,.16,.56,.16,DARK);
        box(0,.572,0,.49,.048,.49,DARK);
      } else if(kind==='work') {
        box(l/2-.05,.3,0,.1,.6,d,wood(.94));
        box(.05,.3,-d/2+.05,l-.1,.6,.1,wood(.86));
      } else {
        for(const sign of kind==='desk'?[1]:[-1,1]) {
          const panelDepth=kind==='table'?d*.65:d;
          box(sign*(l/2-.05),.30,kind==='table'?sign*(d-panelDepth)*.5:0,.1,.6,panelDepth,wood(.94));
        }
      }
      box(0,.596,0,l-.01,.018,d-.014,wood(.66));
    } else if(spec.overhead) {
      const px=l/2-.14,pz=d/2-.14;
      for(const i of [-1,1])for(const j of [-1,1]) {
        const height=kind==='canopy'?H-.22+.22*i*j:H-.18;
        const x=i*px,z=j*pz;
        box(x,.085,z,.212,.17,.212,DARK);
        if(kind==='canopy')B.rod(pos(x,.16,z),pos(x,height,z),.084,'#858983','pole');
        else box(x,height/2,z,.138,height,.138,wood());
      }
      if(kind==='canopy')sail(parent,cx,cz,a,l,d,H);
      else {
        for(const x of [-px,0,px])box(x,H-.205,0,.145,.20,d-.02,wood());
        for(const z of [-pz,pz])box(0,H-.36,z,l-.02,.21,.157,wood(.93));
        for(const x of [-px,0,px])B.shape('strip',...pos(x,H-.31,0),.035,.013,d-.45,'#ebd9b8',-a);
        const n=Math.max(2,Math.round((d-.15)/.207));
        for(let j=0;j<=n;j++)box(0,H-.055,-d/2+.075+j*(d-.15)/n,l-.012,.11,.129,wood(1.09));
      }
    } else if(kind==='compost') {
      for(let i=-1;i<=1;i++) {
        box(i,.426,0,.948,.833,.948,'#52483c');
        for(const side of [-1,1]) {
          for(const j of [-1,1])box(i+side*.451,.5,j*.451,.064,1,.064,RIM);
          for(let row=0;row<8;row++) {
            box(i,.099+row*.119,side*.471,.964,.096,.033,wood(.7));
            box(i+side*.472,.099+row*.119,0,.029,.096,.91,wood(.67));
          }
        }
        for(let k=0;k<8;k++)box(i,.957,(k-3.5)*.117,.958,.053,.108,wood(.84));
        box(i,.986,.361,.23,.025,.04,'#485245');
      }
    } else if(kind==='tools') {
      box(0,.606,0,1.48,1.167,.446,'#6d7565');
      for(const k of [-1,1]) {
        box(k*.367,.645,.23,.716,1.05,.034,'#93a28c');
        box(.06*k,.665,.252,.035,.15,.029,DARK);
        for(let i=0;i<4;i++)box(.367*k,.97+i*.04,.248,.42,.012,.008,'#475842');
      }
      box(0,1.21,0,1.5,.06,.5,wood());
    } else if(kind==='water') {
      B.rod(pos(0,.014,0),pos(0,.5,0),.48,'#a8a696','pole');
      B.rod(pos(0,.495,0),pos(0,.65,0),.98,'#a9aca5','pole');
      B.rod(pos(0,.65,0),pos(0,.654,0),.84,'#699aa2','pole');
      B.rod(pos(0,.654,0),pos(0,.673,0),.094,'#555c56','pole');
    }
  }
}
