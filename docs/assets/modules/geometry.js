import * as T from './three.module.min.js';

export function rng(seed) {
  let n=seed>>>0;
  return ()=> {
    n=(Math.imul(n,1664525)+1013904223)>>>0;
    return n/4294967296;
  };
}
export const TAU=2*Math.PI;
export const pick=(random,choices)=>choices[Math.floor(random()*choices.length)];
export const tone=(color,factor)=>new T.Color(color).multiplyScalar(factor);
export function canvasOf(w,h=w) {
  const c=document.createElement('canvas');
  c.width=w; c.height=h;
  return c;
}
export function texture(canvas) {
  const t=new T.CanvasTexture(canvas);
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}
export function floorPlane(parent,x,z,w,h,y,material) {
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),material);
  mesh.rotation.x=-Math.PI/2;
  mesh.position.set(x+w/2,y,z+h/2);
  mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
export function slab(parent,polygon,bottom,top,color,cast=true,customMaterial,opening) {
  const shape=new T.Shape(polygon.map(([x,z])=>new T.Vector2(x,-z)));
  if(opening)shape.holes.push(new T.Path(opening.map(([x,z])=>new T.Vector2(x,-z))));
  const geo=new T.ExtrudeGeometry(shape,{depth:top-bottom,bevelEnabled:false});
  geo.rotateX(-Math.PI/2);
  const mesh=new T.Mesh(geo,customMaterial || new T.MeshLambertMaterial({color}));
  mesh.position.y=bottom;
  mesh.castShadow=cast;
  mesh.receiveShadow=true;
  parent.add(mesh);
  return mesh;
}
export function clearGroup(parent) {
  parent.traverse(node=>{
    if(node.isInstancedMesh) node.dispose();
    if(node.geometry && !node.geometry.userData.shared)node.geometry.dispose();
    if(node.material && !node.material.userData.shared) {
      if(node.material.map && !node.material.map.userData.shared)node.material.map.dispose();
      node.material.dispose();
    }
  });
  parent.clear();
}
function shaded(geom,low=.8) {
  const pos=geom.getAttribute('position'), colors=[];
  for(let i=0;i<pos.count;i++) {
    const v=low+(1-low)*Math.min(1,Math.max(0,pos.getY(i)+.5));
    colors.push(v,v,v);
  }
  geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  return geom;
}

// Three-dimensional, gently cupped leaves with a raised midrib. Alpha-masked
// branch sprays supply the finer silhouettes between the larger leaves.
function leafGeometry() {
  const points=[],tri=[],colors=[],uv=[];
  const profile=[.05,.68,.94,1,.88,.69,.45,.21,.01];
  for(let s=0;s<profile.length;s++) {
    const z=s/(profile.length-1);
    for(let i=-1;i<=1;i++) {
      const x=i*.5*profile[s];
      const y=Math.sin(z*Math.PI)*.15+Math.abs(x)*.18-.13*z*z+Math.sin(z*7.4)*x*.095;
      points.push(x,y,z);
      const v=.57+.43*z+(i===0?.12:0);
      colors.push(v,v,v); uv.push((i+1)/2,z);
      if(s && i>-1) {
        const a=s*3+i+1;
        tri.push(a-4,a-1,a-3,a-3,a-1,a);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(tri); geo.computeVertexNormals();
  return geo;
}
// Broad blades have a pale midrib and irregular edges. A rounded outer
// profile and tighter centre give leafy crops a different habit from herbs.
function cropLeaf(mustard) {
  const pos=[],tri=[],uv=[],colors=[],steps=12,cols=6;
  for(let i=0;i<=steps;i++)for(let j=0;j<=cols;j++) {
    const t=i/steps,u=j*2/cols-1;
    const edge=Math.abs(u),body=Math.sin(Math.PI*(t**(mustard?1.64:1.32)));
    const curly=mustard?.25:1;
    const corrugation=Math.sin(t*35+u*2.7)*edge*edge*t*curly;
    const radius=.035+.49*Math.max(0,body)**(mustard?.73:.45);
    const x=(radius+.054*corrugation)*u;
    const bend=.19*Math.sin(Math.PI*t)-.066*t*t;
    const fold=edge**1.5*body*(mustard?.065:.128);
    const y=bend+fold+corrugation*.066+Math.sin(u*6+t*12)*.009;
    const z=t-edge*edge*.04*body+.035*curly*Math.cos(u*11)*t*t;
    pos.push(x,y,z);uv.push((u+1)*.5,t);
    const v=.65+.35*t+edge*.078+.056*corrugation;
    colors.push(v,v,v);
    if(i&&j) {
      const q=pos.length/3-1;
      tri.push(q-cols-2,q-1,q-cols-1,q-cols-1,q-1,q);
    }
  }
  const geo=new T.BufferGeometry();
  for(const [attr,array,n] of [['position',pos,3],['uv',uv,2],['color',colors,3]])
    geo.setAttribute(attr,new T.Float32BufferAttribute(array,n));
  geo.setIndex(tri);geo.computeVertexNormals();
  // Prepare a reusable greyscale venation map. The instanced leaf colours
  // supply the green or red hue without a separate image for each plant.
  const cv=canvasOf(128,192),g=cv.getContext('2d'),random=rng(307);
  g.fillStyle='#deded9';g.fillRect(0,0,128,192);
  for(let j=0;j<7;j++)for(const side of [-1,1]){
    const y=187-j*24;
    g.beginPath();g.moveTo(64,y);
    g.bezierCurveTo(64+side*9,y-12,64+side*48,y-13,64+side*60,y-31);
    g.lineWidth=2.1-.16*j;g.strokeStyle='#ffffff9a';g.stroke();
    g.beginPath();g.moveTo(64+side*30,y-16);g.lineTo(64+side*47,y-32);
    g.lineWidth=1.35;g.strokeStyle='#ffffff63';g.stroke();
  }
  g.beginPath();g.moveTo(mustard?53:59,193);
  g.bezierCurveTo(62,157,63,59,64,5);g.lineTo(66,117);g.lineTo(mustard?75:69,193);
  g.fillStyle='#fff';g.fill();
  for(let i=0;i<420;i++){
    g.fillStyle=random()>.5?'#ffffff23':'#60745219';
    g.fillRect(random()*128,random()*192,1+random()*3,1+random()*2);
  }
  return {geo,map:texture(cv)};
}
// A branching spray has a fold and changing curvature from root to tip.
// Four spans are enough to bend it in a gust without a dense vertex grid.
function sprayGeometry(kind) {
  const geo=shaded(new T.PlaneGeometry(1,1,2,4),.6);
  const position=geo.getAttribute('position');
  for(let i=0;i<position.count;i++){
    const u=position.getX(i),v=position.getY(i)+.5;
    const curve=Math.sin(v*Math.PI);
    const bend=kind==='grass'?.19:kind==='reed'?.132:kind==='spike'?.036:.095;
    position.setXYZ(i,u+.044*curve*v,bend*(curve-.79*v*v)+(.16+.075*Math.sin(v*9))*Math.abs(u)*v,v);
  }
  geo.computeVertexNormals();
  return geo;
}
function sprayTexture(kind) {
  const cv=canvasOf(256,384), ctx=cv.getContext('2d'), random=rng(495);
  if(kind==='grass') {
    // A fan of tapered blades with several arching back over the rim.
    for(let i=0;i<34;i++) {
      const x=86+random()*84,tip=7+random()*242,y=20+random()*192;
      const apex=Math.max(2,y-100),mid=(tip+x)*.5+(random()-.5)*68;
      const c=Math.floor(165+random()*90);
      ctx.fillStyle='rgb('+c+','+c+','+Math.floor(c*.87)+')';
      ctx.beginPath();ctx.moveTo(x-3,383);ctx.quadraticCurveTo(mid-5,apex,tip,y);
      ctx.quadraticCurveTo(mid+7,apex+10,x+4,383);ctx.fill();
    }
    return texture(cv);
  }
  ctx.strokeStyle='#b9bc90'; ctx.lineWidth=3.5; ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(132,388);ctx.quadraticCurveTo(102,215,132,22);ctx.stroke();
  function drawLeaf(x,y,r,width,length) {
    ctx.save();ctx.translate(x,y);ctx.rotate(r);
    const v=Math.floor(179+75*random());
    ctx.fillStyle='rgb('+v+','+v+','+Math.floor(v*.93)+')';
    ctx.beginPath();ctx.moveTo(0,0);
    ctx.bezierCurveTo(-width,-length*.2,-width*.50,-length*.76,0,-length);
    ctx.bezierCurveTo(width*.78,-length*.69,width,-length*.28,0,0);ctx.fill();
    ctx.fillStyle='rgba(255,255,255,.25)';ctx.beginPath();ctx.moveTo(0,0);
    ctx.lineTo(-2,-length*.48);ctx.lineTo(0,-length*.93);
    ctx.bezierCurveTo(width*.75,-length*.64,width*.91,-length*.22,0,0);ctx.fill();
    ctx.strokeStyle='#fffee869';ctx.lineWidth=1.15;
    ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(0,-length*.94);ctx.stroke();
    if(width>18){
      ctx.strokeStyle='#f9ffe74b';ctx.lineWidth=.9;
      for(let j=1;j<=4;j++)for(const side of [-1,1]){
        const t=j/6,u=side*width*(.43+.16*Math.sin(t*5));
        ctx.beginPath();ctx.moveTo(0,-t*length);
        ctx.quadraticCurveTo(u*.6,-(t+.055)*length,u,-(t+.17)*length);ctx.stroke();
      }
    }
    ctx.restore();
  }
  if(kind==='spike') {
    for(let i=0;i<45;i++) {
      const k=i/45,x=128+(.5-random())*56*(1-k*.63);
      drawLeaf(x,341-i*6.8,(i%2?1:-1)*random()*1.16,13+random()*11,27+random()*25);
    }
  } else {
    for(let i=0;i<12;i++) {
      const s=i%2?1:-1;
      drawLeaf(119+Math.abs(i-6)*1.6,370-i*23,
        s*(1.15-i*.045+random()*.19),kind==='reed'?13:31+random()*15,
        (116+random()*11)*(1-i*.012));
    }
    drawLeaf(121,85,.13,kind==='reed'?12:27,81);
  }
  return texture(cv);
}
// Uneven, flattened stone with a broken profile and a lighter upper face.
function fieldstone() {
  const geo=new T.IcosahedronGeometry(.465,1),p=geo.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const f=.96+.084*Math.sin(13*x+5*y-7*z)+.064*Math.sin(3*x-14*y+5*z);
    p.setXYZ(i,x*f+.06*y,Math.min(.4,Math.max(-.4,y*f+.11*x-.075*z)),z*f);
  }
  geo.computeVertexNormals();
  return shaded(geo,.51);
}
// A small chamfer catches light above the dark joint between two boards.
// Local X follows the grain, and +Z is the outer face on all four sides.
function boardGeometry(){
  const profile=[[-.48,.5],[.48,.5],[.5,.436],[.5,-.436],[.48,-.5],[-.48,-.5],[-.5,-.436],[-.5,.436]];
  const p=[];
  for(const [i,a] of profile.entries()){
    const b=profile[(i+1)%profile.length];
    p.push(-.5,...a, .5,...a, .5,...b, -.5,...a, .5,...b, -.5,...b);
    p.push(-.5,0,0, -.5,...a, -.5,...b, .5,0,0, .5,...b, .5,...a);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.computeVertexNormals();
  return shaded(geo,.86);
}
const library=new Map();
function family(type) {
  if(library.has(type))return library.get(type);
  let geo,options={vertexColors:true};
  if(type==='box'||type==='strip'||type==='soil') geo=shaded(new T.BoxGeometry(),.74);
  else if(type==='board'||type==='steel')geo=boardGeometry();
  else if(type==='stem') geo=shaded(new T.CylinderGeometry(.375,.5,1,7));
  else if(type==='pole') geo=shaded(new T.CylinderGeometry(.5,.5,1,8));
  else if(type==='rock')geo=fieldstone();
  else if(type==='soft'||type==='fruit')geo=shaded(new T.SphereGeometry(.5,18,14),.84);
  else if(type==='drum'||type==='lamp')geo=shaded(new T.CylinderGeometry(.5,.5,1,24),.83);
  else if(type==='ball') geo=shaded(new T.IcosahedronGeometry(.5,1),.68);
  else if(type==='lettuce'||type==='bok') {
    const blade=cropLeaf(type==='bok');
    geo=blade.geo;options={...options,map:blade.map,side:T.DoubleSide};
  }
  else if(type==='petal'){
    geo=leafGeometry();
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const t=p.getZ(i),x=p.getX(i);
      p.setXYZ(i,x*(.5+t),p.getY(i)*.47+t*t*.26,t-.19*x*x);
    }
    geo.computeVertexNormals();options.side=T.DoubleSide;
  }else if(type==='leaf') {
    geo=leafGeometry();
    const cv=canvasOf(96,160),s=cv.getContext('2d');
    const g=s.createLinearGradient(0,0,96,0);
    for(const [k,c] of [[0,'#e1e4ce'],[.47,'#ffffff'],[.50,'#fffed8'],[.52,'#d1d6c1'],[1,'#fafbf6']])
      g.addColorStop(k,c);
    s.fillStyle=g;s.fillRect(0,0,96,160);s.strokeStyle='#ffffff93';
    for(let i=0;i<9;i++)for(const a of [-1,1]){
      s.beginPath();s.moveTo(48,157-16*i);s.quadraticCurveTo(48+a*31,147-16*i,48+a*49,131-16*i);s.stroke();
    }
    options={...options,map:texture(cv),side:T.DoubleSide};
  } else {
    geo=sprayGeometry(type);
    options={...options,map:sprayTexture(type),alphaTest:.33,side:T.DoubleSide};
  }
  geo.userData.shared=true;
  const mat=['lamp','strip'].includes(type)?
    new T.MeshStandardMaterial({...options,emissive:'#ffbc65',emissiveIntensity:0}):new T.MeshLambertMaterial(options);
  mat.userData.shared=true;
  if(mat.map)mat.map.userData.shared=true;
  library.set(type,{geo,mat});
  return {geo,mat};
}
const up=new T.Vector3(0,1,0);
const temp=new T.Object3D();
const rotation=new T.Euler(0,0,0,'YXZ');
const vec=new T.Vector3(), color=new T.Color();

// One draw call per geometry family. Batch matrices are built once when
// the model changes. Camera movement and sun scrubbing only redraw.
export class Batch {
  constructor() {this.groups=new Map();}
  emit(type,c) {
    if(!this.groups.has(type))this.groups.set(type,{transforms:[],colors:[]});
    const group=this.groups.get(type);
    temp.updateMatrix();
    group.transforms.push(...temp.matrix.elements);
    color.set(c);
    group.colors.push(color.r,color.g,color.b);
  }
  shape(type,x,y,z,w,h,d,c,yaw=0,pitch=0,roll=0) {
    temp.position.set(x,y,z);temp.scale.set(w,h,d);
    temp.quaternion.setFromEuler(rotation.set(pitch,yaw,roll,'YXZ'));
    this.emit(type,c);
  }
  box(x,y,z,w,h,d,c,rotation=0) { this.shape('box',x,y,z,w,h,d,c,rotation); }
  ball(x,y,z,w,h,d,c) { this.shape('ball',x,y,z,w,h,d,c); }
  rod(a,b,d,c,type='stem') {
    vec.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    temp.position.set(a[0]+vec.x/2,a[1]+vec.y/2,a[2]+vec.z/2);
    temp.scale.set(d,vec.length(),d);
    temp.quaternion.setFromUnitVectors(up,vec.normalize());
    this.emit(type,c);
  }
  foliage(type,x,y,z,width,length,yaw,angle,twist,c) {
    this.shape(type,x,y,z,width,length,length,c,yaw,-angle,twist);
  }
  pack() {
    // Match the GPU buffer format when keeping a batch between edits.
    for(const g of this.groups.values()){
      g.transforms=new Float32Array(g.transforms);
      g.colors=new Float32Array(g.colors);
    }
    return this;
  }
  finish(parent,cast=true) {
    Batch.finishAll(parent,[this],cast);
    this.groups.clear();
  }
  // Batches are independent on the CPU. Submit one mesh per geometry
  // family, regardless of how many planters contributed instances.
  static finishAll(parent,batches,cast=true) {
    const families=new Map();
    for(const batch of batches)for(const [type,g] of batch.groups){
      if(!families.has(type))families.set(type,[]);
      families.get(type).push(g);
    }
    for(const [type,parts] of families) {
      const {geo,mat}=family(type);
      const count=parts.reduce((sum,g)=>sum+g.colors.length/3,0);
      const mesh=new T.InstancedMesh(geo,mat,count);
      mesh.name=type;
      mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(count*3),3);
      let offset=0;
      for(const g of parts){
        mesh.instanceMatrix.array.set(g.transforms,offset*16);
        mesh.instanceColor.array.set(g.colors,offset*3);
        offset+=g.colors.length/3;
      }
      mesh.castShadow=cast;
      mesh.receiveShadow=true;
      mesh.computeBoundingSphere();
      parent.add(mesh);
    }
  }
}
