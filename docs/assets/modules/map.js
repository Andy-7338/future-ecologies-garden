import {N,W,H,STEP,ZONES,point,footprint,floorCells,definition,aisles,isBed} from './site.js?v=aa8544ea5842';
import {landings,isRamp} from './ramp.js?v=aa8544ea5842';
import {stakePoint} from './stakes.js?v=aa8544ea5842';
import {pathReport,rampEntries} from './access.js?v=aa8544ea5842';
import {isCover,EQUIPMENT} from './pieces.js?v=aa8544ea5842';
const DARK='#183e31', ACTIVE='#036947', ALERT='#ae372c';
const poly=(c,pts)=>{
  c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();
};
const hatch=(g,x,z,w,d,color,size=.17)=>{
  g.save();g.beginPath();g.rect(x,z,w,d);g.clip();
  g.strokeStyle=color;g.lineWidth=.023;
  g.beginPath();
  for(let n=-d;n<w;n+=size){g.moveTo(x+n,z+d);g.lineTo(x+n+d,z);}
  g.stroke();g.restore();
};
function edge(g,grid,i) {
  const [a,b]=point(i),x=a*STEP,z=b*STEP,s=STEP,id=grid[i];
  if(a===0||grid[i-1]!==id){g.moveTo(x,z);g.lineTo(x,z+s);}
  if(a===W-1||grid[i+1]!==id){g.moveTo(x+s,z);g.lineTo(x+s,z+s);}
  if(b===0||grid[i-W]!==id){g.moveTo(x,z);g.lineTo(x+s,z);}
  if(b===H-1||grid[i+W]!==id){g.moveTo(x,z+s);g.lineTo(x+s,z+s);}
}
export function paintSurface(view,ui) {
  const {doc,mode,overlayMesh}=view,c=view.overlay.getContext('2d');
  const flat=view.zoning,guide=ui.placing||['planters','furniture'].includes(ui.tool);
  overlayMesh.visible=mode==='edit'&&(flat||!ui.generation&&(guide||ui.grid));
  // The placement grid is constant. The flat map also depends on the
  // document. Selection, hover and live brush feedback use the separate HUD.
  const key=flat?doc:'grid';
  if(!overlayMesh.visible||view.surfaceKey===key){view.invalidate();return;}
  view.surfaceKey=key;
  c.setTransform(view.overlay.width/18,0,0,view.overlay.height/15,0,0);
  c.clearRect(0,0,18,15);
  if(flat) {
    c.fillStyle='#f8f6ef';c.fillRect(0,0,18,15);
    doc.grid.forEach((id,i)=>{
      if(!id)return;
      const [x,z]=point(i).map(v=>v*.5),p=doc.patches[id];
      c.fillStyle=ZONES[p.kind].color;
      c.fillRect(x,z,.51,.51);
      if(p.locked||p.kind==='clear')hatch(c,x,z,.5,.5,ZONES[p.kind].ink+'69');
    });
    for(const o of doc.objects) {
      const {w,h}=footprint(o),x=o.x*.5,z=o.z*.5;
      c.save();
      c.lineWidth=.032;c.strokeStyle='#364c418f';
      if(isCover(o))c.setLineDash([.18,.12]);
      else {
        c.fillStyle='#ffffff63';
        c.fillRect(x+.065,z+.065,w*.5-.13,h*.5-.13);
        if(!isBed(o))hatch(c,x+.065,z+.065,w*.5-.13,h*.5-.13,'#6f553544',.25);
      }
      c.strokeRect(x+.065,z+.065,w*.5-.13,h*.5-.13);
      c.restore();
    }
    for(const i of pathReport(doc)) {
      const [x,z]=point(i).map(k=>k*.5);
      c.fillStyle='#ffd2c5';c.fillRect(x,z,.5,.5);hatch(c,x,z,.5,.5,ALERT);
    }
    c.beginPath();for(let i=0;i<N;i++)if(doc.grid[i])edge(c,doc.grid,i);
    c.lineWidth=.061;c.strokeStyle='#ffffffdb';c.stroke();
  }
  for(const major of [false,true]) {
    c.beginPath();
    for(let i=0;i<=W;i++)if((i%2===0)===major){c.moveTo(i/2,0);c.lineTo(i/2,15);}
    for(let i=0;i<=H;i++)if((i%2===0)===major){c.moveTo(0,i/2);c.lineTo(18,i/2);}
    c.lineWidth=major?.019:.013;c.strokeStyle=major?'#33473b51':'#33473b32';c.stroke();
  }
  c.strokeStyle='#2d5449';c.lineWidth=.076;c.strokeRect(0,0,18,15);
  overlayMesh.material.map.needsUpdate=true;view.invalidate();
}

export function paintHUD(canvas,view,ui) {
  const {doc,mode}=view,c=canvas.getContext('2d'),dpr=Math.max(1.5,Math.min(devicePixelRatio,2));
  if(canvas.width!==Math.round(view.width*dpr)||canvas.height!==Math.round(view.height*dpr)) {
    canvas.width=Math.round(view.width*dpr);canvas.height=Math.round(view.height*dpr);
  }
  c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,view.width,view.height);
  if(mode==='overview')return;
  const px=(x,z,y=0)=>view.project(x,z,y);
  const polygon=(points,fill,stroke,width=1)=>{
    poly(c,points.map(p=>px(...p)));
    if(fill){c.fillStyle=fill;c.fill();}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke();}
  };
  const rect=(x,z,w,h,fill,stroke,width=1,y=.04)=>polygon([[x,z,y],[x+w,z,y],[x+w,z+h,y],[x,z+h,y]],fill,stroke,width);
  function label(msg,x,z,background=DARK,color='#fff',font=11) {
    const [u,v]=px(x,z);
    c.font='600 '+font+'px system-ui, sans-serif';
    const width=c.measureText(msg).width+11,height=font+8;
    if(u<width/2+2||u>view.width-width/2-2||v<height/2+2||v>view.height-height/2-2)return;
    c.fillStyle=background;c.beginPath();c.roundRect(u-width/2,v-height/2,width,height,5);c.fill();
    c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(msg,u,v+.4);
  }
  const drawLandings=(o,col)=>{
    for(const [j,[x,z,w,d]] of landings(o).entries()){
      rect(x,z,w,d,col+'28',col,1.5,j===0?.1:0);
      if(view.ppm>40)label(j===0?'Deck':'Landing',x+w/2,z+d/2,col);
    }
  };
  const lantern=(p,col,msg)=>{
    const [x,y]=px(p.x,p.z,p.y),[X,Y]=px(p.x,p.z,p.y-.58);
    c.beginPath();c.moveTo(X,Y);c.lineTo(x,y);c.strokeStyle=col;c.lineWidth=2;c.stroke();
    c.beginPath();c.arc(x,y,10,0,Math.PI*2);c.fillStyle=col;c.fill();c.strokeStyle='#fff';c.stroke();
    c.font='600 12px system-ui';c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';c.fillText(msg,x,y);
  };
  const {grid,patches}=doc,flat=view.zoning;
  const selectedZone=ui.generation?ui.generation.config.scope==='zone'?ui.generation.config.zone:null:ui.patch;
  if(flat) {
    for(const patch of Object.values(patches)) {
      const cells=grid.flatMap((id,i)=>id===patch.id?[i]:[]);
      if(cells.length<6)continue;
      const [x,z]=cells.map(point).reduce(([a,b],[u,v])=>[a+(u+.5)/cells.length,b+(v+.5)/cells.length],[0,0]);
      const text=ZONES[patch.kind].name+(patch.locked?' · Locked':'');
      const cx=x/2,cz=z/2;
      if(grid[Math.floor(z)*W+Math.floor(x)]!==patch.id)continue;
      const p=px(cx,cz),minW=text.length*6.7+14;
      const ok=[[-minW/2,-10],[minW/2,-10],[minW/2,10],[-minW/2,10]].every(([u,v])=>{
        const [X,Z]=view.world(p[0]+u,p[1]+v);
        return X>=0&&X<18&&Z>=0&&Z<15&&grid[Math.floor(Z*2)*W+Math.floor(X*2)]===patch.id;
      });
      if(ok)label(text,cx,cz,'#fffffff2',ZONES[patch.kind].ink,12);
    }
  }
  if(selectedZone) {
    const p=px(0,0),q=px(1,0),r=px(0,1);
    c.save();
    c.transform(q[0]-p[0],q[1]-p[1],r[0]-p[0],r[1]-p[1],p[0],p[1]);
    c.beginPath();for(let i=0;i<N;i++)if(grid[i]===selectedZone)edge(c,grid,i);
    c.lineWidth=5/view.ppm;c.strokeStyle='#fff';c.stroke();
    c.lineWidth=2.7/view.ppm;c.strokeStyle=ACTIVE;c.stroke();c.restore();
  }
  if(ui.generation)return;
  if(!flat) {
    for(const o of doc.objects) {
      const hover=ui.hoverObject===o.id && ui.tool==='select',selected=ui.objects.includes(o.id);
      if(!selected && !hover)continue;
      const {w,h}=footprint(o),y=definition(o).height;
      if(selected&&o.stakes)for(const [i,s] of o.stakes.entries())lantern(stakePoint(o,s),ACTIVE,String(i+1));
      if(selected&&isRamp(o))drawLandings(o,ACTIVE);
      else if(selected)for(const [x,z,a,b] of aisles(o))rect(x/2,z/2,a/2,b/2,'#287d6019','#18714c77',1);
      const outline=(color,t)=>rect(o.x/2,o.z/2,w/2,h/2,null,color,t,y);
      outline('#fff',selected?5:3);outline(selected?ACTIVE:'#3c8160',selected?3:1.55);
      if(selected)rect(o.x/2,o.z/2,w/2,h/2,'#07785426',ACTIVE,1.6);
    }
  }
  const positioning=ui.placing&&ui.objects.length===1&&isRamp(doc.objects.find(o=>o.id===ui.objects[0]));
  if(ui.tool==='furniture'&&ui.piece==='ramp'||positioning){
    const skip=positioning&&ui.placing==='move'?ui.objects[0]:null;
    for(const [x,z] of rampEntries(doc,skip)){
      const vertical=x===0||x===W-1;
      const X=x/2+(vertical?.15:0),Z=z/2+(vertical?0:.15);
      rect(X,Z,vertical?.20:.50,vertical?.50:.20,'#168356d9','#ffffffaf',.85,.012);
    }
  }
  const b=ui.preview;
  if(b) {
    if(b.stake?.point)lantern(b.stake.point,b.error?ALERT:ACTIVE,b.error?'×':'+');
    const bad=new Set(b.conflicts||[]);
    for(const i of b.cells||[]) {
      const [x,z]=point(i).map(v=>v*.5);
      const fail=bad.has(i);
      rect(x,z,.5,.5,fail?'#d44e3de0':b.color||'#ffffffbb', fail?ALERT:ACTIVE,.75);
    }
    for(const o of b.ghosts||[]) {
      const {w,h}=footprint(o),x=o.x/2,z=o.z/2,y=definition(o).height;
      const col=b.error?ALERT:ACTIVE;
      rect(x,z,w/2,h/2,col+'44',col,2);
      if(isRamp(o))drawLandings(o,col);
      else for(const [a,d,m,n] of aisles(o))rect(a/2,d/2,m/2,n/2,col+'1a',col+'95',1);
      if(isCover(o))for(const i of floorCells(o)) {
        const [u,v]=point(i);rect(u/2,v/2,.5,.5,col+'77',col,1);
      }
      if(EQUIPMENT[o.kind]?.apron) {
        const [u,v,a,d]=aisles(o)[0];label('Front',u/2+a/4,v/2+d/4,col);
      }
      if(!view.top && !flat){
        rect(x,z,w/2,h/2,col+'13',col,1.5,y);
        for(const [u,v] of [[x,z],[x+w/2,z],[x+w/2,z+h/2],[x,z+h/2]]) {
          c.beginPath();c.moveTo(...px(u,v,0));c.lineTo(...px(u,v,y));c.stroke();
        }
      }
    }
  }
  if(ui.keyCell!=null) {
    const [x,z]=point(ui.keyCell);
    rect(x*.5,z*.5,.5,.5,'#ffffff55','#fff',5);
    rect(x*.5,z*.5,.5,.5,null,'#004cbc',2.5);
  }
}
