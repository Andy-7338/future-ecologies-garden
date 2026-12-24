import {TAU,tone} from './geometry.js?v=a9a6e5c0a0a4';
import {PLANTS} from './catalogue.js?v=a9a6e5c0a0a4';

// All plant forms share the same small set of instanced geometries. Each
// root has its own stable seed so the plant keeps its silhouette when moved.
const angle=2.399963;
function polar(x,y,z,a,r) {return [x+Math.sin(a)*r,y,z+Math.cos(a)*r];}
export function bloom(B,at,size,hue,seed,petals=5) {
  const [x,y,z]=at;
  for(let i=0;i<petals;i++) {
    const a=seed+TAU*i/petals;
    B.foliage('petal',...polar(x,y,z,a,size*.039),size*(petals>6?.31:.43),size*.53,
      a,.09+Math.sin(a*3+seed)*.14,.11*Math.cos(a*2),tone(hue,i%2?1.16:.97));
  }
  B.ball(x,y+size*.086,z,size*.31,size*.26,size*.31,'#e5ad46');
}
function crown(B,s,r,k,x,y,z,H,R) {
  const {form,color,accent}=s;
  const clipped=form==='round'||form==='topiary',pine=form==='pine',fine=form==='willow'||pine;
  const tree=['tree','willow','topiary','pine'].includes(form);
  const h=tree?(form==='topiary'?.53:.32):.09;
  const fork=[x+(tree?.028:0),y+H*h,z];
  const bark=fine?'#8f8067':'#836040';
  B.rod([x,y-.014,z],fork,(tree?.054:.04)*H,bark);
  const branches=tree?10:8;
  for(let i=0;i<branches;i++) {
    const a=i*angle+r()*.36;
    const t=(i+1)/branches;
    const radius=(clipped?.55:pine?.69:.58)*R*Math.sqrt(1-t*t);
    const v=pine?h+(.89-h)*t:h+(.80-h)*(.33+.67*t);
    const end=polar(fork[0],y+H*v,fork[2],a,radius);
    B.rod(pine?[fork[0],end[1]-.06,fork[2]]:fork,end,H*(tree?.022:.014),bark);
    if(pine&&i===0)B.rod(fork,[fork[0],y+H*.87,fork[2]],.052,bark);
    const n=tree?4:3;
    for(let j=0;j<n;j++) {
      const b=a+j*TAU/n+r()*.44;
      const cluster=polar(end[0],end[1]+H*(.007+r()*.073),end[2],b,R*(.13+r()*.17));
      B.rod(end,cluster,H*.011,bark);
      const sprays=clipped?12:tree?8:6;
      for(let m=0;m<sprays;m++) {
        const yaw=angle*m+b;
        const len=(tree?.355:.428)*R*(.83+r()*.54);
        const tilt=pine?.05+.56*r():-.47+2.01*r();
        const c=tone(color,(.61+.56*t)*(.68+.69*r()));
        B.foliage(fine?'reed':'spray',...cluster,len*(fine?.83:1),len,yaw,tilt,r() *2-1,c);
        if(m%3===0)B.foliage('leaf',...cluster,len*(fine?.14:.43),len*.74,yaw,tilt,.72-r(),c);
      }
      if(!accent||r()>.72)continue;
      const tip=polar(cluster[0],cluster[1]+R*.126,cluster[2],b,R*.22);
      if(k==='bitter'||k==='citron') {
        const d=R*(.12+r()*.052);
        B.rod(cluster,tip,.008,bark);
        B.rod(tip,[tip[0],tip[1]-R*.14,tip[2]],.005,'#719348');
        B.shape('fruit',tip[0],tip[1]-R*.165,tip[2],d,d*(k==='citron'?1.39:1),d,accent);
        if(k==='citron')for(let m=0;m<5;m++)B.shape('ball',...polar(tip[0],tip[1]-R*.263,tip[2],m*1.257,d*.31),d*.32,d*.94,d*.31,accent,m*1.257,.16);
      } else if(k==='blueberry'||k==='beautyberry') {
        for(let m=0;m<7;m++)B.ball(...polar(tip[0],tip[1]-.012*m,tip[2],m*angle,.027),.033,.033,.033,tone(accent,.72+.69*r()));
      } else if(k==='sweetgum') {
        for(let m=0;m<4;m++)B.foliage('spray',...cluster,.19,.28,m*angle+b,.28+r(),r(),accent);
      } else if(form==='panicle') {
        for(let m=0;m<7;m++)B.ball(...polar(tip[0],tip[1]+.021*m,tip[2],m*angle,.044-.006*m),.106-.01*m,.077,.102-.01*m,tone(accent,.86+r()*.25));
      } else {
        const d=R*(k==='rose'?.22:k==='osmanthus'?.063:.129);
        bloom(B,tip,d,accent,b);
        if(['myrtle','redbud','spirea','rose','crabapple'].includes(k))
          bloom(B,polar(tip[0],tip[1]+d*.25,tip[2],a,d*.75),d*.84,accent,a);
      }
    }
  }
}

function fronds(B,s,r,k,x,y,z,H,R) {
  const fern=s.form==='fern',cycad=s.form==='cycad';
  const base=fern?.04:cycad?.38:.30;
  const n=cycad?16:fern?10:12;
  if(cycad) {
    for(let i=0;i<9;i++)B.ball(x,y+H*base*i/9,z,.29-.005*i,.13,.29-.005*i,i%2?'#7b5734':'#674d36');
  }
  for(let i=0;i<n;i++) {
    const a=i*angle+r()*.15,t=i/n;
    const X=x+(cycad?0:R*.29*(r()-.5)),Z=z+(cycad?0:R*.29*(r()-.5));
    const radius=R*(1-.59*t)*(.91+.14*r());
    const height=H*(1-base)*(.44+.55*t);
    const point=u=>polar(X,y+H*base+height*u+Math.sin(u*Math.PI)*H*(.26-.16*t),Z,a,radius*u);
    if(!fern&&!cycad)B.rod([X,y,Z],point(0),.05,'#7c7954');
    const sections=fern?8:cycad?15:11;
    for(let j=0;j<sections;j++) {
      const v=(j+1)/sections,A=point(j/sections),P=point(v);
      B.rod(A,P,fern?.005:.014,tone(s.color,1.42));
      if(v<.18)continue;
      const L=R*(fern?.38:cycad?.26:.4)*(1.03-v*.62)*(.92+r()*.15);
      for(const sign of [-1,1]) {
        const width=L*(fern?.54:cycad?.145:.24);
        B.foliage('leaf',...P,width,L,a+sign*(1.07-.43*v),.64+t*.25-v*(fern?.91:1.04),sign*.33,tone(s.color,.73+r()*.65));
      }
    }
  }
}
function blades(B,s,r,k,x,y,z,H,R) {
  const {form,color,accent}=s;
  const fan=form==='fan',ti=form==='ti',grass=form==='grass';
  const iris=fan&&k!=='flax';
  const phase=r()*TAU;
  const n=fan?23:ti?25:32;
  if(ti)B.rod([x,y,z],[x,y+H*.66,z],.05,'#8a594d');
  for(let i=0;i<n;i++) {
    const v=i/n,a=phase+(fan?(i%2)*Math.PI+(r()-.5)*1.12:i*angle);
    const h=(ti?.36:.14)+v*(ti?.26:1.17);
    const b=ti?h:0;
    const height=(ti?.51:grass?.73:iris?.81:1)*H;
    const L=Math.hypot((1-v)*R,height*(.57+.43*v))*(.91+.14*r());
    const tilt=ti?-.28+v*1.62:Math.atan2(h*height,(1-v*.74)*R);
    const hue=(ti||k==='flax')&&i%3===0?accent:color;
    B.foliage('leaf',...polar(x,y+H*b,z,a,ti?0:R*r()*.18),L*(ti?.34:fan?.104:.038),L,a,tilt,r()*.83-.39,tone(hue,.69+r()*.78));
    if((grass||form==='ribbon')&&i%4===0)B.foliage('grass',x,y,z,R,L*1.19,a,tilt,.36,tone(color,1.13));
  }
  if(ti||k==='flax'||!accent)return;
  for(let i=0;i<(grass?10:4);i++) {
    const a=angle*i+phase,v=.43+r()*.57;
    const P=polar(x,y+H*(.48+.32*v),z,a,R*(1.12-v)*.94);
    B.rod([x,y,z],P,.007,tone(color,1.21));
    if(iris)bloom(B,P,.098,accent,a,6);
    else for(const twist of [0,1.54]) {
      const L=H*(grass?.26:.34);
      B.foliage('spike',...P,L*(grass?.37:.64),L,a,grass?.64+v*.74:1.44,twist,tone(accent,.94+r()*.29));
    }
  }
}
function low(B,s,r,k,x,y,z,H,R) {
  if(s.form==='pencil') {
    for(let i=0;i<17;i++) {
      const a=i*angle,v=r();
      const P=polar(x,y+H*(.35+.30*v),z,a,R*(.23+.46*r()));
      B.rod([x,y,z],P,.027,tone(s.color,.68+r()*.61),'pole');
      for(const j of [-1,1]) {
        const Q=polar(P[0],P[1]+H*(.13+r()*.24),P[2],a+j*.97,R*.29);
        B.rod(P,Q,.022,tone(s.color,.95+r()*.34),'pole');B.ball(...Q,.022,.022,.022,'#bfce57');
      }
    }
    return;
  }
  const mat=s.form==='mat',heart=s.form==='heart';
  for(let i=0;i<(mat?12:8);i++) {
    const a=i*angle+r()*.2,v=(i+1)/(mat?12:8);
    const P=polar(x,y+H*(.49+.15*v),z,a,R*(.69-.46*v));
    const C=tone(s.color,.78+.55*r());
    B.rod([x,y,z],P,mat?.005:.009,C);
    if(mat) {
      for(let j=0;j<6;j++)B.foliage('leaf',...P,R*.16,R*(.45-.023*j),j*angle+a,.31+.19*j,.02,tone(C,.63+.15*j));
      if(i%5===0)bloom(B,[P[0],P[1]+H*.25,P[2]],.026,s.accent,a);
      continue;
    }
    const blade=heart?'bok':'spray';
    B.foliage(blade,x,y,z,R*1.09,H*.74,a,.48+r()*.93,.47-r(),C);
    B.foliage(blade,...P,R*(heart?.74:.87),R*.91,a,.53,r()-.5,C);
    if(i%2&&k!=='chrysanthemum')continue;
    const tip=polar(P[0],y+H*(.75+.17*r()),P[2],a,.11*R);
    B.rod(P,tip,.007,C);
    if(s.form==='spike'||s.form==='plume') {
      const plume=s.form==='plume';
      for(let j=0;j<(plume?5:2);j++)B.foliage('spike',...tip,H*(plume?.21:.12),H*(plume?.27:.22),a+j*angle,plume?1.05+r()*.42:1.36,j*1.26,tone(s.accent,.74+.68*r()));
    } else bloom(B,tip,Math.min(.083,R*.36),s.accent,a,k==='chrysanthemum'?8:5);
  }
}
export function botanicalForm(B,r,k,x,y,z) {
  const s=PLANTS[k],h=s.height*(.94+.08*r()),rad=s.spread*(.47+.05*r());
  const fn=['tree','willow','pine','round','topiary','shrub','panicle'].includes(s.form)?crown:
    ['fern','palm','cycad'].includes(s.form)?fronds:['ribbon','fan','grass','ti'].includes(s.form)?blades:low;
  fn(B,s,r,k,x,y,z,h,rad);
}
