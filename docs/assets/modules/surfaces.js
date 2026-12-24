import * as T from './three.module.min.js';
import {WIDTH,DEPTH,DECK_HEIGHT,ROOF,BORDERS} from './site.js?v=aa8544ea5842';
import {canvasOf,texture,slab,rng,pick,floorPlane} from './geometry.js?v=aa8544ea5842';

// All surface detail is generated in local metres. The photographs provide
// colour and scale references only. No photo pixels are embedded here.
function grain(ctx,random,w,h,strength,sourceW,sourceH) {
  const tile=canvasOf(sourceW,sourceH),c=tile.getContext('2d');
  const noise=c.createImageData(sourceW,sourceH);
  for(let i=0;i<noise.data.length;i+=4) {
    const t=Math.floor(random()*256);
    noise.data[i]=noise.data[i+1]=noise.data[i+2]=t;
    noise.data[i+3]=255;
  }
  c.putImageData(noise,0,0);
  ctx.save();
  ctx.globalAlpha=strength;ctx.globalCompositeOperation='overlay';
  ctx.drawImage(tile,0,0,w,h);ctx.restore();
}
export function concreteTexture() {
  const scale=112,cv=canvasOf(WIDTH*scale,DEPTH*scale),g=cv.getContext('2d'),random=rng(9228);
  g.scale(scale,scale);
  g.fillStyle='#cacbc9';g.fillRect(0,0,WIDTH,DEPTH);
  // Fine saw cuts on a continuous grey surface, with slight panel variation.
  for(let i=0;i<4;i++)for(let j=0;j<4;j++) {
    g.fillStyle=pick(random,['#c8c9c8','#c9cac9','#c9cac8','#cbcbc9','#cacac8']);
    g.fillRect(i*4.5,j*3.75,4.5,3.75);
  }
  for(const [w,h,amount] of [[11,10,.13],[28,22,.12],[74,65,.105],[260,230,.12],[830,700,.17],[1680,1420,.19]])
    grain(g,random,WIDTH,DEPTH,amount,w,h);
  for(let i=0;i<3800;i++) {
    const r=.002+random()**3*.017;
    g.fillStyle=random()>.13?'#363e4219':'#ffffff53';
    g.beginPath();g.ellipse(random()*18,random()*15,r,r*.75,random()*6,0,Math.PI*2);g.fill();
  }
  for(const [color,lineWidth,shift] of [['#f0f3f1b3',.024,.012],['#555b6170',.016,0]]) {
    g.beginPath();g.lineWidth=lineWidth;g.strokeStyle=color;
    for(let i=1;i<4;i++) {
      g.moveTo(i*4.5+shift,0);g.lineTo(i*4.5+shift,DEPTH);
      g.moveTo(0,i*3.75+shift);g.lineTo(WIDTH,i*3.75+shift);
    }
    g.stroke();
  }
  for(const [w,alpha] of [[.33,.045],[.14,.08],[.058,.16],[.019,.28]]) {
    g.lineWidth=w;g.strokeStyle='rgba(43,38,34,'+alpha+')';g.strokeRect(0,0,WIDTH,DEPTH);
  }
  return texture(cv);
}
function deckTexture() {
  const scale=96,cv=canvasOf(33*scale,24*scale),g=cv.getContext('2d'),random=rng(90511);
  g.scale(scale,scale);
  g.fillStyle='#443732';g.fillRect(0,0,33,24);
  const width=.125,planks=['#8c655b','#96685b','#a67869','#88645b','#946b61','#a47a6c','#88635a','#956e62','#9d7468'];
  for(let i=0;i<24/width;i++) {
    const z=i*width,offset=random()*3;
    for(let x=-offset;x<33;x+=3.8) {
      // Narrow dark gaps between weathered reddish boards.
      g.fillStyle=pick(random,planks);
      g.fillRect(x+.004,z+.005,3.791,width-.011);
      g.fillStyle='#eed6b733';g.fillRect(x,z+.008,3.79,.009);
      for(let k=0;k<8;k++) {
        const y=z+.017+random()*.09;
        g.fillStyle=random()>.48?'#3e2d2626':'#fff4dd20';
        g.fillRect(x+.04+random()*1.7,y,.36+random()*1.63,.002+.006*random());
      }
      for(let p=0;p<4;p++)for(const dz of [.029,.094]) {
        g.fillStyle='#3024239a';
        g.fillRect(x+.03+p*.945,z+dz,.012,.012);
      }
    }
  }
  for(const [w,h,s] of [[56,334,.14],[530,1306,.15],[2350,1900,.14]])
    grain(g,random,33,24,s,w,h);
  g.translate(10,6);
  for(const [x,z,w,h] of BORDERS) {
    g.shadowColor='#210d0366';g.shadowBlur=scale*.2;
    g.fillStyle='#5e4d43';g.fillRect(x,z,w,h);g.shadowBlur=0;
  }
  g.lineWidth=.043;g.strokeStyle='#4b3329c7';g.strokeRect(-.02,-.02,WIDTH+.04,DEPTH+.04);
  return texture(cv);
}
export function foundation(parent) {
  const cv=canvasOf(1536,1152),g=cv.getContext('2d');
  g.scale(36,36);g.translate(14,10);
  for(const [blur,offset,strength] of [[55,.76,.18],[16,.20,.17]]) {
    g.shadowBlur=blur;g.shadowColor='rgba(51,48,37,'+strength+')';g.shadowOffsetY=offset*36;
    g.fillStyle='#777669';g.beginPath();ROOF.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z));g.closePath();g.fill();
  }
  floorPlane(parent,-14,-10,1536/36,32,-.565,new T.MeshBasicMaterial({
    map:texture(cv),transparent:true,depthWrite:false,opacity:.88
  }));
  slab(parent,ROOF,-.55,-.41,'#a8aca9',false);
  slab(parent,ROOF,-.41,-.09,'#e0e1dc',false);
  slab(parent,ROOF,-.09,-.01,'#919995',false);
  slab(parent,ROOF,-.01,-.0004,'#bdbeb9',false);
  const concrete=floorPlane(parent,0,0,WIDTH,DEPTH,0,
    new T.MeshLambertMaterial({map:concreteTexture()}));
  concrete.name='Concrete teaching slab';
  const cutout=[[0,0],[WIDTH,0],[WIDTH,DEPTH],[0,DEPTH]];
  slab(parent,ROOF,0,.056,'#a7a59d',true,null,cutout);
  slab(parent,ROOF,.056,.073,'#473934',true,null,cutout);
  const deck=slab(parent,ROOF,.073,DECK_HEIGHT,'#ffffff',true,null,cutout);
  deck.name='Raised timber deck';
  const pos=deck.geometry.attributes.position,uv=deck.geometry.attributes.uv;
  for(let i=0;i<pos.count;i++)uv.setXY(i,(pos.getX(i)+10)/33,1-(pos.getZ(i)+6)/24);
  deck.material.map=deckTexture();
}
