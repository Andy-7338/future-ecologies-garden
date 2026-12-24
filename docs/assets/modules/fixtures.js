import {TAU,tone,pick} from './geometry.js?v=a9a6e5c0a0a4';

// The front is local +z. Leave the sides flat so adjacent one-metre
// modules can form a continuous run of three timber seating levels.
export function tiers(B,pos,box,wood) {
  const trim='#594735',frame='#3d4a47';
  for(let i=0;i<3;i++) {
    const z=.5-i*.5,h=(i+1)*.45;
    box(0,.035,z,.94,.06,.47,frame);
    box(0,h/2,z,.947,h-.04,.477,trim);
    for(let j=0;j<4;j++) {
      box(0,h-.024,z-.1875+.125*j,.998,.048,.12,wood(1.05));
      box(0,h-.10-j*.10,z+.239,.984,.092,.017,wood(.79));
    }
    for(const k of [-1,1]) {
      box(.483*k,h*.5-.01,z,.026,h-.071,.487,wood(.9));
      for(let j=0;j<=i;j++)for(const d of [-.178,.178])
        B.ball(...pos(.497*k,.25+j*.45,z+d),.006,.024,.022,frame);
    }
    box(0,h-.049,z+.244,.999,.013,.012,'#8e653e');
    if(i===2)for(let j=0;j<13;j++)box(0,.085+j*.1,z-.243,.969,.091,.012,wood(.72));
  }
}

export function tumbler(B,pos,box,a) {
  const body='#364a44',edge='#22332e',steel='#858f86',strap='#708663',H=.746;
  const tube=(p,q,d,c=steel)=>B.rod(pos(...p),pos(...q),d,c,'drum');
  // Axle with an A-frame and offset crank. Faceted panels run around two
  // separate chambers, each with a top hatch and a row of air holes.
  for(const k of [-1,1]) {
    const x=k*.482;
    tube([x,.043,-.377],[x,.043,.377],.055,edge);
    for(const j of [-1,1]) {
      tube([x,.057,j*.354],[x,H,0],.047);
      box(x,.025,j*.357,.11,.049,.103,edge);
    }
    tube([x-.038,H,0],[x+.038,H,0],.164,'#7c826c');
    tube([k*.448,H,0],[k*.464,H,0],.63,body);
    tube([k*.463,H,0],[k*.471,H,0],.55,edge);
    for(let i=0;i<6;i++) {
      const t=i*Math.PI/3;
      tube([k*.472,H,0],[k*.472,H+.28*Math.cos(t),.28*Math.sin(t)],.026,strap);
    }
    const center=k*.216;
    tube([center-.211,H,0],[center+.211,H,0],.72,body);
    for(let i=0;i<12;i++) {
      const t=i*TAU/12,Y=H+.357*Math.cos(t),Z=.357*Math.sin(t);
      B.shape('box',...pos(center,Y,Z),.416,.027,.184,i%2?body:'#40544b',-a,t);
      for(let p=-2;p<=2;p++) {
        const yy=H+.374*Math.cos(t),zz=.374*Math.sin(t);
        B.shape('soft',...pos(center+p*.069,yy,zz),.023,.008,.023,'#152622',-a,t);
      }
    }
    for(const x of [k*.033,k*.415])tube([x-.016,H,0],[x+.016,H,0],.748,edge);
    const t=Math.PI/6;
    B.shape('box',...pos(center,H+.335,.19),.343,.028,.274,strap,-a,t);
    box(center,H+.365,.129,.19,.035,.057,edge);
    box(center,H+.281,.313,.098,.065,.037,'#d7ad64');
  }
  tube([-.524,H,0],[.545,H,0],.059);
  tube([.545,H,0],[.545,H-.121,.096],.027);
  tube([.54,H-.121,.096],[.587,H-.121,.096],.045,edge);
  tube([-.483,.145,-.31],[.483,.145,-.31],.039);
}

export function rockPool(B,pos,box,r) {
  const palette=['#857f71','#68665c','#a49a85','#92877b','#6d7369','#65615b'];
  const boulder=(x,y,z,w,h,d,c)=>B.shape('rock',...pos(x,y,z),w,h,d,c,TAU*r(),r()*.22-.12,r()*.12-.06);
  const water='#448486',glint='#accdbe';
  // Shallow recirculating bowl. Broken rings of pebbles, a mossy bank
  // and a small stone weir leave the centre open to show the water.
  B.rod(pos(0,.003,0),pos(0,.119,0),.895,'#49504a','drum');
  B.rod(pos(0,.114,0),pos(0,.126,0),.822,water,'drum');
  for(let i=0;i<16;i++) {
    const t=i*TAU/16,x=.398*Math.cos(t),z=.398*Math.sin(t),h=.14+.117*r();
    boulder(x,h*.41,z,.176+r()*.042,h,.177+r()*.041,pick(r,palette));
    for(let j=0;j<3;j++) {
      const f=t+TAU*(j+1)/62,w=.047+.033*r();
      boulder(.344*Math.cos(f),.135,.344*Math.sin(f),w,w*.7,w*1.1,tone(pick(r,palette),1.26));
    }
  }
  boulder(-.09,.231,-.227,.59,.395,.438,'#605f56');
  boulder(-.208,.401,-.224,.334,.53,.321,'#787269');
  boulder(.122,.285,-.247,.286,.413,.321,'#9b9480');
  boulder(.019,.403,-.092,.361,.134,.303,'#6c685c');
  for(let j=0;j<12;j++) {
    const t=j*2.39,x=-.246+.114*Math.cos(t),z=-.122+.085*Math.sin(t);
    B.ball(...pos(x,.336+.038*r(),z),.132,.063,.109,pick(r,['#70804c','#809954','#596c46']));
    B.foliage('leaf',...pos(x,.351,z),.023,.108+.131*r(),t,.66+.83*r(),0,'#83a667');
  }
  for(let i=-1;i<=1;i++) {
    const pt=(t)=>pos(.032+i*.022,.454-.322*t*t,-.125+.26*t);
    for(let j=0;j<10;j++)B.rod(pt(j/10),pt((j+1)/10),.026,i?glint:'#83b8bb','pole');
  }
  for(let i=1;i<=3;i++) {
    const pt=t=>pos(.034+.046*i*Math.cos(t),.13,.14+.042*i*Math.sin(t));
    for(let j=0;j<28;j++)if(r()>.18)B.rod(pt(j*TAU/28),pt((j+1)*TAU/28),.006,i===3?'#74abb0':glint,'pole');
  }
}
