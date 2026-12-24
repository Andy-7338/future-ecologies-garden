import * as T from './three.module.min.js';
import {$} from './controls.js?v=e14ebf2d0bc8';
import {clamp,ROOF,BORDERS,footprint,isBed} from './site.js?v=e14ebf2d0bc8';
import {isCover} from './pieces.js?v=e14ebf2d0bc8';
import {DEG} from './solar.js?v=e14ebf2d0bc8';
import {footfall,step} from './walk.js?v=e14ebf2d0bc8';

// Keep the editor's orthographic camera intact while walking the model.
// No viewpoint, camera height or input state is written to the design.
export class PathView {
  constructor(app){
    this.app=app;this.v=app.view;this.camera=this.v.eye;
    this.height=1.6;this.zoom=1;this.state='';this.pointers=new Map();
    const canvas=this.v.canvas;
    for(const type of ['pointerdown','pointermove','pointerup','pointercancel','wheel']){
      canvas.addEventListener(type,e=>{
        if(!this.active)return;
        e.preventDefault();e.stopImmediatePropagation();
        this.input(e);
      },{capture:true,passive:false});
    }
    window.addEventListener('blur',()=>this.pointers.clear());
    document.addEventListener('keydown',e=>this.keyboard(e));
  }
  get active(){return !!this.state;}
  get walking(){return this.state==='walk';}
  get objects(){return this.v.garden.visible?this.v.doc.objects:[];}
  get people(){return this.v.people.visible?this.v.actors:[];}
  location(p){return footfall(this.objects,this.people,p);}
  focus(){this.v.canvas.focus({preventScroll:true});}
  sync(){
    if(!this.active)return;
    const point=this.location(this.point);
    if(this.walking&&point.error){
      this.pin(point);
      this.app.notify('The view is obstructed. Choose a new viewpoint.');
    }else{
      this.point=point;
      if(this.walking)this.update();
    }
  }
  setState(state){
    cancelAnimationFrame(this.glide);
    this.state=state;
    this.v.walking=this.walking;
    this.pointers.clear();
    $('#stage').dataset.path=state;
    const canvas=this.v.canvas;
    canvas.setAttribute('aria-describedby',this.active?'path-help':'canvas-help label-description');
    canvas.setAttribute('aria-label',this.walking?'Eye-level garden':this.active?'Place a viewpoint':'Garden editor');
    this.app.cursor();this.app.tip('');this.v.invalidate();
  }
  pin(point){
    this.app.abortPointer();
    this.setState('pin');this.point=this.location(point);
    this.focus();this.app.announce('Choose a path or a clear part of the deck. Use arrows to move the pin and Enter to look around.');
  }
  exit(render=true){
    if(!this.active)return;
    this.setState('');this.point=null;
    this.v.restoreFrame(this.savedFrame);
    this.savedFrame=null;
    if(render){this.app.notify('');$('#path-start').focus({preventScroll:true});this.app.hud();}
  }
  suggestedPoint(){
    const v=this.v,{left,right,top,bottom}=v.insets;
    const width=v.width-left-right,height=v.height-top-bottom;
    const candidate=(a,b)=>{
      const [x,z]=v.world(left+a*width,top+b*height);
      return {x,z};
    };
    const clear=p=>{
      const [x,y]=v.project(p.x,p.z);
      return x>left&&y>20&&x<v.width-35&&y<v.height-50&&!this.location(p).error;
    };
    // Start near the planting rows when visible. Probe around the centre
    // if this design blocks the usual positions or the camera is zoomed in.
    const preferred=[{x:1.65,z:8.75},{x:13.7,z:6.65},candidate(.5,.5),{x:9,z:-1}].find(clear);
    if(preferred)return preferred;
    for(let i=1;i<=5;i++)for(let j=0;j<8*i;j++){
      const a=j*Math.PI/(4*i);
      const p=candidate(.5+Math.cos(a)*i*.09,.5+Math.sin(a)*i*.09);
      if(clear(p))return p;
    }
    // A close-up can be entirely inside a planter or off the roof. The
    // deck remains clear of furniture. Exit restores the previous framing.
    v.fit();
    // These six points are more than a figure's diameter apart. There
    // are five scale figures at most, so at least one must be free.
    return [9,10.5,12,13.5,15,16.5].map(x=>({x,z:-1})).find(p=>!this.location(p).error);
  }
  action(action){
    switch(action){
      case 'start': {
        this.savedFrame=this.v.frame();this.zoom=1;
        if(this.v.orbit)this.v.restoreFrame(this.savedFrame);
        this.pin(this.suggestedPoint());return;
      }
      case 'move':this.pin(this.point);return;
      case 'exit':this.exit();return;
      case 'height':
        this.height=this.height===1.6?1.2:1.6;
        $('#path-map span').textContent=this.height.toFixed(2)+' m';
        $('#path-map button').setAttribute('aria-label','Change eye height, currently '+this.height.toFixed(2)+' metres');
        this.app.announce('Eye height '+this.height.toFixed(2)+' metres');
        this.update();break;
      case 'left':case 'right':this.turn(action==='left'?-.42:.42,0,true);break;
      case 'forward':case 'back':this.advance(action==='forward'?.6:-.6);break;
    }
  }
  enter(){
    if(this.point.error){this.app.notify(this.point.error,true);this.app.announce(this.point.error);return;}
    const {x,z}=this.point;
    this.angle=Math.atan2(9.8-x,z-4.85);this.pitch=-.068;
    this.setState('walk');this.update();this.focus();
    this.app.notify('Drag to look around. Use the arrows to walk.');
  }
  turn(dx,dy,animate=false){
    this.angle+=dx;this.pitch=clamp(this.pitch+dy,-1.34,1.3);
    this.update(animate);
  }
  advance(distance,offset=0){
    const p=step(this.objects,this.people,this.point,this.angle+offset,distance);
    if(p.error){this.app.notify('Path blocked. Turn or move the pin.');return;}
    this.app.notify('');this.point=p;this.update(true);
  }
  update(animate=false){
    cancelAnimationFrame(this.glide);
    const c=this.camera,p=this.point;
    c.zoom=this.zoom;
    c.fov=clamp(50/Math.sqrt(c.aspect/1.53),46,78);
    c.updateProjectionMatrix();
    const start=performance.now(),from=c.position.clone(),yaw=-c.rotation.y;
    const duration=animate&&!this.v.motion.matches?172:0;
    const tick=now=>{
      const t=duration?clamp((now-start)/duration,0,1):1;
      const f=1-(1-t)**3;
      const x=from.x+(p.x-from.x)*f,z=from.z+(p.z-from.z)*f;
      const h=t===1?p.height:this.location({x,z}).height;
      c.position.set(x,h+this.height,z);
      c.rotation.set(this.pitch,-(yaw+(this.angle-yaw)*f),0,'YXZ');
      c.updateMatrixWorld();this.v.invalidate();
      if(t<1)this.glide=requestAnimationFrame(tick);
    };
    tick(start);
  }
  target(px,py){
    let h=0;
    for(let i=0;i<3;i++){
      const [x,z]=this.v.world(px,py,h);
      this.point=this.location({x,z});h=this.point.height;
    }
    if(!this.point.error&&$('#notice.error:not([hidden])'))this.app.notify('');
    this.app.hud();
  }
  input(e){
    const v=this.v,rect=v.canvas.getBoundingClientRect();
    const x=e.clientX-rect.left,y=e.clientY-rect.top;
    if(e.type==='wheel'){
      const d=Math.exp(-clamp(e.deltaY*(e.deltaMode?12:1)*.0016,-.33,.33));
      if(this.walking){this.zoom=clamp(this.zoom*d,.77,2.4);this.update();}
      else {v.zoomAt(d,x,y);this.target(x,y);}
      return;
    }
    const last=this.pointers.get(e.pointerId);
    if(e.type==='pointerdown'){
      const pan=!this.walking&&(e.button===1||e.button===2||this.app.ui.space);
      if(e.button!==0&&!pan)return;
      this.app.notify('');this.focus();
      v.canvas.setPointerCapture(e.pointerId);
      const [u,w]=v.project(this.point.x,this.point.z,this.point.height);
      // A fingertip can land on the head or the base of the pin. At phone
      // scale, rounding its base to a whole pixel can otherwise move it into a bed.
      const hit=!this.walking&&e.pointerType!=='mouse'&&
        (Math.hypot(u-x,w-y-19)<16||!this.point.error&&Math.hypot(u-x,w-y)<6);
      this.pointers.set(e.pointerId,{x,y,pan,hit});
      if(this.pointers.size===1&&!this.walking&&!hit&&!pan)this.target(x,y);
      if(this.walking||pan)v.canvas.style.cursor='grabbing';
      return;
    }
    if(!last){
      if(e.type==='pointermove'&&!this.walking&&!this.pointers.size&&e.pointerType!=='touch')this.target(x,y);
      return;
    }
    if(e.type==='pointermove'){
      if(this.pointers.size===2){
        const other=Array.from(this.pointers.values()).find(p=>p!==last);
        other.pinch=last.pinch=true;
        const d=Math.hypot(x-other.x,y-other.y)/Math.max(1,Math.hypot(last.x-other.x,last.y-other.y));
        if(this.walking){this.zoom=clamp(this.zoom*d,.77,2.4);this.update();}
        else{
          v.pan((x-last.x)/2,(y-last.y)/2);
          v.zoomAt(d,(x+other.x)/2,(y+other.y)/2);
        }
      }else if(!last.pinch){
        if(last.pan)v.pan(x-last.x,y-last.y);
        else if(!this.walking){
          if(Math.hypot(x-last.x,y-last.y)>2)last.hit=false;
          if(!last.hit)this.target(x,y);
        }
        else {
          const gain=this.camera.fov*DEG/(this.zoom*v.height)*1.48;
          this.turn((last.x-x)*gain,(y-last.y)*gain);
        }
      }
      last.x=x;last.y=y;return;
    }
    this.pointers.delete(e.pointerId);
    if(!this.pointers.size)this.app.cursor();
    if(e.type==='pointerup'&&!this.walking&&!last.pinch&&!last.pan){
      if(!last.hit)this.target(x,y);
      this.enter();
    }
  }
  keyboard(e){
    if(!this.active||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.isComposing||
      e.target.closest('dialog,input,textarea,select,summary')||$('dialog[open]'))return;
    const key=e.key.toLowerCase();
    if(key==='escape'){e.preventDefault();this.exit();return;}
    const dx={a:-1,d:1,arrowleft:-1,arrowright:1}[key]||0;
    const dz={w:-1,s:1,arrowup:-1,arrowdown:1}[key]||0;
    if(dx||dz){
      e.preventDefault();
      if(this.walking){
        if(dz)this.advance(-.32*dz);
        else if(key.startsWith('arrow'))this.turn(.135*dx,0,true);
        else this.advance(.32*dx,Math.PI/2);
      }else{
        const {x,z}=this.point,{c,s}=this.v;
        this.point=this.location({x:x+.25*(dx*c+dz*s),z:z+.25*(dz*c-dx*s)});
        this.app.announce(this.point.error||'Open spot, '+this.point.x.toFixed(1)+' by '+this.point.z.toFixed(1)+' metres');
        this.app.hud();
      }
    }else if(key==='enter'&&!this.walking&&e.target===this.v.canvas){e.preventDefault();this.enter();}
    else if(this.walking&&['+','=','-','t','f','[',']'].includes(key)){
      e.preventDefault();
      if(key==='['||key===']')this.turn(key==='['?-.45:.45,0,true);
      else {this.zoom=key==='f'?1:clamp(this.zoom*(key==='-'?.87:key==='t'?1:1.15),.77,2.4);this.update();}
    }
  }
  paint(hud){
    if(!this.point)return;
    const ctx=hud.getContext('2d');
    ctx.save();
    if(!this.walking){
      const p=this.point;
      ctx.translate(...this.v.project(p.x,p.z,p.height));
      ctx.fillStyle=p.error?'#ae4126':'#174e3c';
      ctx.lineWidth=2;ctx.strokeStyle='#fff';
      ctx.beginPath();ctx.ellipse(0,0,9,5,0,0,2*Math.PI);ctx.fill();ctx.stroke();
      ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-40,-41,40,-41,0,0);ctx.fill();ctx.stroke();
      ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,-19.5,4,0,2*Math.PI);ctx.fill();
    }else{
      this.plan();
      if(this.app.ui.showLabels&&!this.v.existing)this.labels(ctx);
    }
    ctx.restore();
  }
  labels(ctx){
    const {width:w,height:h}=this.v,seen=[];
    ctx.font='550 12px system-ui, sans-serif';ctx.textAlign='center';
    for(const l of this.v.doc.labels){
      const p=new T.Vector3(l.x,1.93,l.z).project(this.camera);
      const x=w*(1+p.x)/2,y=h*(1-p.y)/2,a=Math.min(w*.33,ctx.measureText(l.text).width/2+10);
      if(p.z<=0||p.z>=1||x<a+4||x>w-a-4||y<20||y>h-68||seen.some(([u,v,r])=>Math.abs(x-u)<a+r&&Math.abs(y-v)<29))continue;
      seen.push([x,y,a]);
      ctx.fillStyle='#fffef4de';ctx.beginPath();ctx.roundRect(x-a,y-14,a*2,24,7);ctx.fill();
      ctx.fillStyle='#214636';ctx.fillText(l.text,x,y+2,2*a-10);
    }
  }
  plan(){
    const c=$('#path-plan').getContext('2d');
    c.setTransform(8,0,0,8,83,60);c.clearRect(-12,-9,36,29);
    c.fillStyle='#cfae92';c.beginPath();for(const [x,z] of ROOF)c.lineTo(x,z);c.closePath();c.fill();
    c.fillStyle='#e6e5db';c.fillRect(0,0,18,15);
    c.fillStyle='#82a37a';for(const b of BORDERS)c.fillRect(...b);
    for(const o of this.objects){
      if(isCover(o))continue;
      const {w,h}=footprint(o);
      c.fillStyle=isBed(o)?'#709063':'#98826a';c.fillRect(o.x/2,o.z/2,w/2,h/2);
    }
    c.translate(this.camera.position.x,this.camera.position.z);c.rotate(-this.camera.rotation.y);
    const angle=Math.atan(this.camera.aspect*Math.tan(this.camera.fov*DEG/2)/this.zoom);
    c.fillStyle='#1f5769ab';c.beginPath();c.moveTo(0,0);c.arc(0,0,5,-Math.PI/2-angle,-Math.PI/2+angle);c.fill();
    c.fillStyle='#0a4553';c.strokeStyle='#fff';c.lineWidth=.47;c.beginPath();c.arc(0,0,1.18,0,Math.PI*2);c.fill();c.stroke();
  }
}
