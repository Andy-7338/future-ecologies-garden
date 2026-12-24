import {pick,rng,TAU,tone} from './geometry.js?v=a9a6e5c0a0a4';

const iron='#754934',edge='#8a5840',tie='#8e8879';
const greens=['#315830','#416936','#49703c','#628541','#719347','#86a44f'];

// All stems grow in the local frame. Moving or turning a canopy preserves
// the growth pattern. Resizing re-spaces its rails and its tension wires.
export function vegetationCanopy(B,pos,angle,{width,depth,height,postInset,postRadius}){
  const X=width/2-postInset,Z=depth/2-postInset,Y=height-.17;
  const rand=rng(78403),halfTurn=Math.PI/2;
  const box=(x,y,z,w,h,d,c)=>B.box(...pos(x,y,z),w,h,d,c,-angle);
  const beam=(x,y,z,length,w,h,axis,c)=>B.shape('steel',...pos(x,y,z),length,h,w,c,
    -angle+(axis==='z'?halfTurn:0),0,axis==='y'?halfTurn:0);
  const rod=(a,b,t,c,type='pole')=>B.rod(pos(...a),pos(...b),t,c,type);
  const leaf=(p,yaw,tilt,twist,scale=1)=>{
    const l=scale*(.093+rand()*.067);
    B.foliage('leaf',...pos(...p),l*(.54+rand()*.18),l,yaw-angle,tilt,twist,
      tone(pick(rand,greens),.83+rand()*.31));
  };
  function climbingStem(points,thickness,upright=false){
    let yaw=rand()*TAU;
    for(let i=1;i<points.length;i++){
      const p=points[i],f=i/points.length;
      rod(points[i-1],p,thickness*(1-.63*f),f<.53?'#604630':'#6d733f','stem');
      yaw+=2.4+rand()*.54;
      const tilt=(upright?.38:0)+rand()*.58-.26;
      leaf(p,yaw,tilt,rand()-.5);
      leaf(p,yaw+2.7,tilt-.25,rand()-.5,.91);
      if(rand()<(upright?.7:.53)){
        // Fine sprays sit between the larger, cupped individual leaves.
        B.foliage('spray',...pos(...p),.17+rand()*.1,.22+rand()*.1,
          yaw+1.6-angle,tilt-.21,rand()-.5,pick(rand,greens));
      }
      if(rand()<.04){
        const q=[p[0]+.079*Math.sin(yaw),p[1]+.065,p[2]+.079*Math.cos(yaw)];
        rod(p,q,.003,'#8e954d','stem');
        const pt=pos(...q);
        for(let k=0;k<5;k++)B.foliage('petal',...pt,.018,.029,yaw-angle+TAU*k/5,.22,.35,'#fff6dc');
        B.ball(...pt,.016,.018,.016,'#dfba54');
      }
    }
  }
  function grow(distance,point,t=.012,up=false){
    const steps=Math.ceil(distance/.092);
    climbingStem(Array.from({length:steps+1},(_,i)=>point(i/steps)),t,up);
  }

  for(const s of [-1,1]){
    beam(0,Y,s*Z,width-.1,.088,.122,'x',iron);
    beam(s*X,Y,0,2*Z-.088,.088,.122,'z',iron);
    for(const k of [-1,1]){
      const x=k*X,z=s*Z;
      // Sleeved corner posts run through square planting pockets.
      box(x,.027,z,.305,.054,.305,'#40352d');
      box(x,.21,z,.36,.33,.36,iron);
      box(x,.378,z,2*postRadius,.026,2*postRadius,edge);
      B.shape('soil',...pos(x,.392,z),.343,.007,.343,'#493928',-angle);
      beam(x,(Y+.329)/2,z,Y-.451,.096,.096,'y',edge);
      box(x,Y-.098,z,.113,.096,.113,'#50392e');
      for(const sign of [-1,1]){
        for(const y of [Y-.076,Y-.122]){
          rod([x+.053*sign,y,z],[x+.064*sign,y,z],.021,tie);
          rod([x,y,z+.053*sign],[x,y,z+.064*sign],.021,tie);
        }
      }
      const phase=rand()*TAU;
      for(const sign of [-1,1]){
        grow((Y-.38)*1.25,t=>{
          const a=phase+t*(Y-.38)*5.13+.34*Math.sin(phase+t*16)+(sign<0?Math.PI:0);
          const r=.096+.02*Math.sin(t*21+phase)+.014*Math.sin(t*9);
          return [x+r*Math.cos(a),.38+t*(Y-.33),z+r*Math.sin(a)];
        },.024,true);
      }
    }
    // Main runners track the frame and send shoots down selected wires.
    for(const side of [-1,1]){
      grow(X,t=>[side*X*(1-t),Y+.066+.031*Math.sin(t*22),s*Z+.047*Math.sin(t*15)],.019);
      grow(Z,t=>[s*X+.04*Math.sin(t*17),Y+.059+.027*Math.sin(t*19),side*Z*(1-t)],.017);
    }
  }

  const rails=Math.max(1,Math.round(Z*2/1.45));
  for(let i=1;i<rails;i++)beam(0,Y-.015,Z*(2*i/rails-1),2*X-.088,.057,.077,'x',edge);
  const wires=Math.max(4,Math.round(X*2/.26));
  for(let i=1;i<wires;i++){
    const x=X*(2*i/wires-1);
    rod([x,Y+.03,-Z],[x,Y+.03,Z],.007,tie);
    for(const s of [-1,1]){
      rod([x,Y+.03,s*(Z-.045)],[x,Y+.03,s*(Z-.15)],.019,'#645f54');
      // Keep patches of sky at the centre, with fuller growth at the edges.
      const reach=Z*Math.min(1,.36+.65*rand()+.24*(x/X)**2);
      const runner=t=>[x+.057*Math.sin(t*15),Y+.054+.027*Math.cos(t*22),s*(Z-t*reach)];
      grow(reach,runner);
      if(rand()<.36){
        const [u,v,w]=runner(1);
        grow(.32,t=>[u+.059*Math.sin(5*t),v-.295*t*t,w-s*.14*t],.007);
      }
    }
  }
}
