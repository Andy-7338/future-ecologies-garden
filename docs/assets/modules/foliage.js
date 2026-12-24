import {botanicalForm,bloom} from './botany.js?v=e14ebf2d0bc8';
import {pick,rng,TAU,tone} from './geometry.js?v=e14ebf2d0bc8';

const greens={
  citrus:['#285238','#376636','#588237','#5d873b','#7c9f39'],
  bamboo:['#457343','#799545','#a2b95c','#8baf48','#5c873e'],
  perilla:['#472f42','#7c3e52','#86536a','#7f504b','#6c334c'],
  mint:['#5b9547','#7ab155','#4d8142','#428046','#81a946'],
  gardenia:['#235936','#43723f','#315e36','#427c4a'],
  marigold:['#5b762e','#718f34','#75934d','#547835'],
  salvia:['#3a643c','#658451','#537445','#779557'],
  kale:['#467457','#6e9560','#5b8957','#83ab70','#477660'],
  lettuce:['#6d9e36','#9dbd47','#abc858','#82ae46','#a7c262'],
  ruby:['#61383d','#8f4740','#9c5851','#713444','#80473c'],
  border:['#6c8651','#95a668','#88a265','#6b8955','#557b51','#99ad72']
};

function forms(B,random,palette) {
  return (type,x,y,z,width,length,yaw,angle,twist,brightness=1)=>{
    B.foliage(type,x,y,z,width,length,yaw,angle,twist,tone(pick(random,palette),brightness*(.84+random()*.27)));
  };
}
function kumquat(B,random,x,y,z,scale=1) {
  const rad=scale*.97,height=scale*2.08;
  const leaf=forms(B,random,greens.citrus);
  const bark='#795939',detail=rng(Math.round((x+30)*1437+(z+23)*918));
  const fleck=['#acb436','#52813d','#76a341','#658f3b'];
  const stem=[x+.061*scale,y+height*.31,z-.056*scale];
  B.rod([x,y-.025,z],stem,.113*scale,bark);
  for(let i=0;i<8;i++) {
    const a=2.4*i+random()*.3, r=(i<5?.45:.22)*rad;
    const k=i<5?.52+random()*.13:.70+random()*.1;
    const fork=[x+Math.sin(a)*r,y+height*k,z+Math.cos(a)*r];
    B.rod(stem,fork,.055*scale,tone(bark,.85+random()*.28));
    for(let j=0;j<4;j++) {
      const t=a+(j-1.5)*.81, f=rad*(.1+.32*random());
      const px=fork[0]+Math.sin(t)*f, pz=fork[2]+Math.cos(t)*f;
      const py=fork[1]+height*(.03+.13*random());
      B.rod(fork,[px,py,pz],.024*scale,bark);
      for(let m=0;m<14;m++) {
        const b=t+random()*TAU, len=(.21+random()*.33)*rad;
        leaf('spray',px,py,pz,len*.81,len,b,random()*2-.62,random()*2.2-1.1,.62+.53*k);
      }
      // Individual outer leaves catch raking light at the edge of a crown.
      for(let q=0;q<5;q++){
        const yaw=t+(detail()-.5)*2.6,tilt=detail()*1.7-.58;
        const L=(.083+.058*detail())*scale,R=(.08+.22*detail())*scale;
        const joint=[px+Math.sin(yaw)*R,py+.5*R*Math.sin(tilt),pz+Math.cos(yaw)*R];
        B.rod([px,py,pz],joint,.006*scale,'#827249');
        for(const side of [-1,1])B.foliage('leaf',...joint,L*.41,L,yaw+side*.64,tilt,side*.37,pick(detail,fleck));
      }
      if(random()>.28) {
        const d=scale*(.068+.047*random());
        const X=px+Math.sin(t)*.18,Y=py-.082,Z=pz+Math.cos(t)*.18;
        B.rod([px,py,pz],[X,Y+d*.71,Z],.007,'#657337');
        B.rod([X,Y+d*.71,Z],[X,Y+d*.43,Z],.006,'#667335');
        B.shape('fruit',X,Y,Z,d,d*1.12,d,pick(random,['#f5a823','#ec8a23','#f9b849']));
        B.ball(X,Y+d*.535,Z,d*.22,d*.083,d*.22,'#70803a');
        B.foliage('leaf',X,Y+d*.61,Z,d*.44,d*1.03,t+.46,.17,.22,'#507328');
      }
    }
  }
}
function bamboo(B,random,x,y,z) {
  for(let c=0;c<16;c++) {
    const sx=x+(random()-.5)*.78,sz=z+(random()-.5)*.78;
    const height=1.56+random()*1.32,dx=(random()-.5)*.5,dz=(random()-.5)*.5;
    const leaf=forms(B,random,greens.bamboo);
    B.rod([sx,y,sz],[sx+dx,y+height,sz+dz],.027+random()*.017,pick(random,['#9da150','#738337','#5d7339']));
    for(let j=2;j<=9;j++) {
      const r=j/9, a=c*2.39+j*1.15;
      const X=sx+dx*r,Y=y+height*r,Z=sz+dz*r;
      B.ball(X,Y,Z,.046,.023,.046,'#657132');
      const len=(.21+random()*.38)*(j===9?.75:1);
      const tx=X+Math.sin(a)*len*.50,tz=Z+Math.cos(a)*len*.50;
      B.rod([X,Y,Z],[tx,Y+.132,tz],.012,'#8e9542');
      for(let k=-1;k<=1;k++){
        leaf('reed',tx,Y+.132,tz,len*.94,len*1.18,a+k*.89,.61-random()*.8,random()*2.3-1.15,.63+.48*r);
        B.foliage('leaf',tx,Y+.132,tz,.029,len*.53,a+k*1.05,.72-.51*r+k*.26,.56*k,
          tone(greens.bamboo[(c+j+k)%5],.77+r*.43));
      }
    }
  }
}
function rosette(B,random,x,y,z,kind,size) {
  const leaf=forms(B,random,greens[kind]);
  const mustard=kind==='kale',n=mustard?11:15,phase=random()*TAU;
  for(let i=0;i<n;i++) {
    const k=i/n, length=size*(1.03-.36*k)*(.84+random()*.29);
    const a=phase+2.4*i,tilt=.24+k*1.27+(random()-.5)*.25;
    leaf(mustard?'bok':'lettuce',x,y,z,length*((mustard?.54:.77)+random()*.24),
      length,a,tilt,random()*.52-.26,.93+k*.53);
    if(mustard)B.rod([x,y,z],[x+.34*length*Math.sin(a)*Math.cos(tilt),
      y+length*(.31*Math.sin(tilt)+.13),z+.34*length*Math.cos(a)*Math.cos(tilt)],.014,'#d7e6a9');
  }
}
function clump(B,random,x,y,z,kind,size) {
  const leaf=forms(B,random,greens[kind]);
  for(let i=0;i<9;i++) {
    const a=i*2.4+random()*.31, l=size*(.72+random()*.52);
    leaf('spray',x,y,z,l*.73,l,a,.31+random()*1.14,random()*1.6-.8);
  }
  if(kind==='salvia'||kind==='marigold'||kind==='gardenia') {
    for(let j=0;j<3;j++) {
      const a=random()*TAU, tx=x+Math.sin(a)*random()*.15,tz=z+Math.cos(a)*random()*.15;
      const ty=y+size*(.84+random()*.67);
      B.rod([x,y,z],[tx,ty,tz],.009,'#6d833a');
      if(kind==='salvia') {
        B.foliage('spike',tx,ty-.065,tz,.128,.16+random()*.157,a,1.3+random()*.28,random()*.35,
          pick(random,['#8557b3','#9e66bf','#9f79d1','#b58fce','#8066b4']));
      } else {
        const d=kind==='marigold'?.044+random()*.033:.057;
        const petal=kind==='gardenia'?'#fffbef':pick(random,['#ffb113','#e59211','#fa901b','#fbc334']);
        const marigold=kind==='marigold';
        bloom(B,[tx,ty,tz],d*1.8,petal,a,marigold?10:6);
        bloom(B,[tx,ty+.01,tz],d*1.06,marigold?'#ffc840':'#f6edd1',a+.36,marigold?7:5);
      }
    }
  }
}
export function specimen(B,id,x,y,z,kind) {
  const random=rng(id*8021+109);
  if(kind==='citrus'||kind==='bamboo') {
    if(kind==='bamboo')bamboo(B,random,x,y,z);
    else kumquat(B,random,x,y,z,.87+random()*.11);
    for(let i=0;i<11;i++) {
      const a=i*2.4;
      clump(B,random,x+Math.cos(a)*.32,y,z+Math.sin(a)*.32,'border',.16+random()*.13);
    }
  } else if(['bok','lettuce','ruby'].includes(kind)) {
    const size=(kind==='lettuce'?.201:.206)*(.86+.29*random());
    rosette(B,random,x,y,z,kind==='bok'?'kale':kind,size);
  } else if(kind==='gardenia') {
    for(let i=0;i<12;i++) {
      const a=i*2.4, r=.23*Math.sqrt(i/11);
      clump(B,random,x+Math.cos(a)*r,y,z+Math.sin(a)*r,i%4===0?'gardenia':'border',.53-r*.81);
    }
  } else {
    const size={salvia:.33,perilla:.48,mint:.37,marigold:.29}[kind];
    if(!size)return botanicalForm(B,random,kind,x,y,z);
    clump(B,random,x,y,z,kind,size*(.85+random()*.30));
    if(kind==='perilla'||kind==='mint') {
      const sprig=forms(B,random,greens[kind]);
      for(let i=0;i<18;i++) {
        const a=i*2.4,t=(i+1)/18;
        sprig('leaf',x,y+t*size*.8,z,.105,.15-.055*t,a,.4+random()*.3,.4-random()*.8);
      }
    }
  }
}

export function borderPlanting(B,random,x,z,width,depth,base) {
  // Bands of fine grass and low shrubs, with no central trunks. Keep
  // foliage close to the metal lip along the walkways as on the roof.
  const horizontal=width>depth;
  const nx=Math.max(2,Math.round(width/.207)),nz=Math.max(2,Math.round(depth/.207));
  const shrub=['#3c6638','#416c42','#537746','#718745','#3c5b40','#51794d'];
  const lawn=['#89ad4a','#97ab4a','#7ca044','#7a9941','#a2b951','#809646'];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++) {
    const X=x+(i+.5+random()*.38-.19)*width/nx,Z=z+(j+.5+random()*.38-.19)*depth/nz;
    const run=horizontal?X:Z;
    const hedge=Math.sin(run*.78+x*.35-z*.83)+.39*Math.cos(Z*2+X)>.42;
    const height=hedge?.23+random()*.135:.16+random()*.10;
    const palette=hedge?shrub:lawn;
    const hue=pick(random,palette);
    for(let m=0;m<(hedge?7:5);m++) {
      const a=m*2.39+random()*.34,l=height*(.84+.37*random());
      B.foliage(hedge?'spray':'grass',X,base,Z,hedge?l*.94:l*1.41,l*1.22,a,.45+random()*1.08,
        random()*1.5-.75,tone(hue,.78+random()*.45));
    }
    if(!hedge&&random()>.33) {
      // Narrow blade tips arch in different directions above the cutouts.
      for(let m=0;m<3;m++)B.foliage('leaf',X,base+.04,Z,.013,height*1.26,
        m*2.09+random()*.8,.18+random()*.82,.3,tone(hue,1.08));
    }
  }
}
