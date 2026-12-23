import * as T from './three.module.min.js';
import {ROOF, WIDTH,DEPTH, definition,footprint,clamp,buildings} from './site.js';
import {sunPosition} from './solar.js';
import {slab,clearGroup,canvasOf,texture,floorPlane} from './geometry.js';
import {isCover} from './pieces.js';
import {buildRoof,buildGarden} from './architecture.js';
import {buildPeople} from './people.js';
import {peopleFor,ground} from './marks.js';

const ISO=Math.atan(1/Math.sqrt(2));
const corners=[[0,0],[WIDTH,0],[WIDTH,DEPTH],[0,DEPTH]];
export class GardenView {
  constructor(canvas,source=null) {
    this.canvas=canvas;
    this.offscreen=!!source;
    if(source)this.renderer=source.renderer;
    else {
      this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});
      this.renderer.setPixelRatio(Math.min(2,Math.max(1.5,devicePixelRatio)));
      this.renderer.shadowMap.enabled=true;
      this.renderer.shadowMap.autoUpdate=false;
      this.renderer.shadowMap.type=T.PCFSoftShadowMap;
    }
    this.scene=new T.Scene();
    this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,220);
    for(const key of ['roof','garden','people','masses','ink','ghost']) {
      const group=new T.Group();group.name=key;
      this.scene.add(group);this[key]=group;
    }
    if(source)this.roof.add(source.roof.clone());
    else this.existingGreen=buildRoof(this.roof);
    this.hemi=new T.HemisphereLight('#fffef6','#eae5da',1.8);
    this.light=new T.DirectionalLight('#fff2d6',2.24);
    this.light.castShadow=true;
    this.light.target.position.set(7.5,0,6);
    this.light.shadow.mapSize.set(3072,3072);
    Object.assign(this.light.shadow.camera,{left:-21,right:21,top:21,bottom:-21,near:.5,far:170});
    this.light.shadow.camera.updateProjectionMatrix();
    this.light.shadow.normalBias=.018;
    this.light.shadow.bias=-.00009;
    this.light.shadow.radius=2;
    this.fill=new T.DirectionalLight('#e7f2ff',.45);
    this.fill.position.set(-5,9,-12);
    this.scene.add(this.hemi,this.light,this.light.target,this.fill);
    this.top=false;this.quarter=0;this.zoom=1;
    this.focusPlot=false;
    this.panX=0;this.panY=0;
    this.insets={left:34,right:56,top:40,bottom:112};
    this.mode='overview';this.zoning=false;this.figures=true;this.existing=false;
    this.drawers=[];
    if(source){
      this.insets={left:5,right:5,bottom:5,top:5};
      this.light.shadow.mapSize.set(1536,1536);
      this.scene.background=new T.Color('#f5f5f0');
      return;
    }
    this.makeOverlay();
    this.resize();
  }
  makeOverlay(){
    this.overlay=canvasOf(1536,1280);
    this.overlayMesh=floorPlane(this.ink,0,0,WIDTH,DEPTH,.038,new T.MeshBasicMaterial({
      map:texture(this.overlay),depthWrite:false,transparent:true
    }));
    this.overlayMesh.renderOrder=3;
    this.overlayMesh.visible=false;
  }
  // Compose once per shape, then translate as the pointer crosses cells.
  // Ghosts never cast shadows or enter the document or scene inventory.
  preview(items) {
    const group=this.ghost;
    if(!items?.length||this.zoning||this.mode!=='edit') {
      if(group.visible){group.visible=false;this.invalidate();}
      return;
    }
    const {x,z}=items[0];
    const key=items.map(o=>[o.kind,o.id,o.turn,o.x-x,o.z-z,o.scheme,o.plants?.length,o.size?.width,o.size?.depth,o.size?.height].join(',')).join('|');
    const changed=this.previewKey!==key;
    if(changed) {
      clearGroup(group);
      buildGarden(group,items.map((o,i)=>({...o,id:o.id||i+1,x:o.x-x,z:o.z-z})),false);
      group.traverse(mesh=>{
        if(!mesh.material)return;
        mesh.castShadow=false;mesh.receiveShadow=false;
        if(mesh.material.userData.shared)mesh.material=mesh.material.clone();
        mesh.material.userData.shared=false;
        mesh.material.transparent=true;mesh.material.opacity=.68;
        mesh.material.depthWrite=false;mesh.renderOrder=4;
      });
      this.previewKey=key;
    }
    if(!group.visible||changed||group.position.x!==x/2||group.position.z!==z/2) {
      group.visible=true;group.position.set(x/2,.016,z/2);this.invalidate();
    }
  }
  previewPerson(ghost) {
    for(const node of this.people.children) {
      const id=node.userData.person;
      const p=ghost?.type==='person'&&ghost.id===id?ghost:this.actors.find(p=>p.id===id);
      if(!p||node.position.x===p.x&&node.position.z===p.z)continue;
      node.position.set(p.x,ground(p.x,p.z),p.z);
      this.shadowDirty=true;this.invalidate();
    }
  }
  setDocument(doc) {
    this.previewKey=null;this.ghost.visible=false;
    const site=doc.site;
    if(this.doc?.objects!==doc.objects) {
      clearGroup(this.garden);buildGarden(this.garden,doc.objects);
      this.shadowDirty=true;
    }
    if(this.doc?.objects!==doc.objects||this.doc?.people!==doc.people){
      this.actors=peopleFor(doc);
      clearGroup(this.people);buildPeople(this.people,this.actors);
      this.shadowDirty=true;
    }
    if(this.doc?.site!==site) {
      clearGroup(this.masses);
      for(const volume of buildings(site)) {
        const mat=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false});
        slab(this.masses,volume.polygon,0,volume.height,0,true,mat);
      }
      this.shadowDirty=true;
    }
    this.doc=doc;
    this.show(this.mode,this.existing,this.figures,this.zoning);
  }
  show(mode,existing,figures,zoning=false) {
    if(this.zoning!==zoning||this.existing!==existing||this.figures!==figures)this.shadowDirty=true;
    this.mode=mode;this.existing=existing;this.figures=figures;this.zoning=zoning;
    this.garden.visible=!zoning&&!existing;
    this.people.visible=this.garden.visible&&figures;
    this.masses.visible=!zoning;
    this.setSun(this.iso||'2026-06-21',this.minutes??555);
  }
  setSun(iso,minutes) {
    if(this.iso!==iso || this.minutes!==minutes) this.shadowDirty=true;
    this.iso=iso;this.minutes=minutes;
    this.sun=sunPosition(iso,minutes,this.doc.site.north);
    const {x,y,z,daylight}=this.sun;
    const design=!this.zoning;
    this.light.position.copy(this.light.target.position).addScaledVector(new T.Vector3(x,y,z),81);
    this.light.visible=design && daylight;
    this.light.intensity=2.09*Math.min(1,Math.max(0,y*6));
    this.light.color.set('#fff8eb').lerp(new T.Color('#ffbb78'),Math.max(0,1-y*2.7));
    this.hemi.intensity=design ? 1.31+.46*clamp((y+.08)*4,0,1) : 2.71;
    this.hemi.color.set(design && !daylight?'#c3d6fc':'#fffef9');
    this.fill.intensity=design?(daylight?.54:.19):.46;
    this.invalidate();
    return this.sun;
  }
  resize() {
    this.width=Math.max(2,this.canvas.clientWidth);
    this.height=Math.max(2,this.canvas.clientHeight);
    this.renderer.setSize(this.width,this.height,false);
    this.updateCamera();
  }
  setInsets(insets) {
    this.insets=insets; this.updateCamera();
  }
  updateCamera() {
    const {width:w,height:h}=this,{left,right,top,bottom}=this.insets;
    const yaw=this.quarter*Math.PI/2+(this.top?0:-Math.PI/4), angle=this.top?Math.PI/2:ISO;
    this.c=Math.cos(yaw); this.s=Math.sin(yaw);
    this.sa=Math.sin(angle);this.ca=Math.cos(angle);
    const pts=this.focusPlot ? corners : ROOF;
    const u=pts.map(([x,z])=>x*this.c-z*this.s),v=pts.map(([x,z])=>(x*this.s+z*this.c)*this.sa);
    const minU=Math.min(...u), maxU=Math.max(...u);
    const minV=Math.min(...v)-(this.top?.48:2.08),maxV=Math.max(...v)+(this.top?.48:.69);
    const availableW=Math.max(w*.41,w-left-right),availableH=Math.max(h*.31,h-top-bottom);
    this.ppm=Math.min(availableW/(maxU-minU+1.6),availableH/(maxV-minV+.76))*this.zoom;
    const midU=(minU+maxU)/2-(left-right)/2/this.ppm;
    const midV=((minV+maxV)/2-(top-bottom)/2/this.ppm)/this.sa;
    this.cx=midU*this.c+midV*this.s+this.panX;
    this.cz=-midU*this.s+midV*this.c+this.panY;
    Object.assign(this.camera,{left:-w/2/this.ppm,right:w/2/this.ppm,top:h/2/this.ppm,bottom:-h/2/this.ppm});
    this.camera.position.set(this.cx+this.s*this.ca*92,this.sa*92,this.cz+this.c*this.ca*92);
    this.camera.up.set(-this.s*this.sa,this.ca,-this.c*this.sa);
    this.camera.lookAt(this.cx,0,this.cz);
    this.camera.updateProjectionMatrix();this.camera.updateMatrixWorld();
    this.invalidate();
  }
  world(px,py,y=0) {
    const u=(px-this.width/2)/this.ppm,v=((py-this.height/2)/this.ppm+y*this.ca)/this.sa;
    return [this.cx+u*this.c+v*this.s,this.cz-u*this.s+v*this.c];
  }
  project(x,z,y=0) {
    const a=x-this.cx,b=z-this.cz;
    return [this.width/2+(a*this.c-b*this.s)*this.ppm,
      this.height/2+((a*this.s+b*this.c)*this.sa-y*this.ca)*this.ppm];
  }
  pan(dx,dy) {
    const [x,z]=this.world(this.width/2-dx,this.height/2-dy);
    this.panX+=x-this.cx;this.panY+=z-this.cz;this.updateCamera();
  }
  zoomAt(factor,x=this.width/2,y=this.height/2) {
    const old=this.world(x,y);
    this.zoom=clamp(this.zoom*factor,.48,8);
    this.updateCamera();
    const now=this.world(x,y);
    this.panX+=old[0]-now[0];this.panY+=old[1]-now[1];this.updateCamera();
  }
  fit(plot=false) {
    this.focusPlot=plot;this.zoom=1;this.panX=0;this.panY=0;
    this.updateCamera();
  }
  turn(dir) {this.quarter=(this.quarter+dir+4)%4;this.updateCamera();}
  pickObject(px,py,preferCover=false) {
    if(this.existing||this.zoning)return null;
    // Intersect solid boxes from top to bottom. Tall foliage never steals
    // the click intended for an adjacent bed.
    const [x,z]=this.world(px,py), vx=this.s*this.ca/this.sa,vz=this.c*this.ca/this.sa;
    let best=null, nearest=-1,cover=null;
    for(const o of this.doc.objects) {
      const {w,h}=footprint(o),X=o.x/2,Z=o.z/2;
      const ymax=definition(o).height;
      let y0=0,y1=ymax;
      for(const [p,d,a,b] of [[x,vx,X,X+w/2],[z,vz,Z,Z+h/2]]) {
        if(Math.abs(d)<1e-8) {if(p<a||p>=b)y1=-1;}
        else {
          const yA=(a-p)/d, yB=(b-p)/d;
          y0=Math.max(y0,Math.min(yA,yB));y1=Math.min(y1,Math.max(yA,yB));
        }
      }
      if(y1<y0)continue;
      if(isCover(o)) {
        const a=x+y0*vx-X,b=z+y0*vz-Z;
        const post=Math.min(a,w/2-a)<.29 && Math.min(b,h/2-b)<.29;
        if(y1>=ymax-.25||post)cover=o;
      } else if(y1>nearest){nearest=y1;best=o;}
    }
    return preferCover?(cover||best):(best||cover);
  }
  invalidate() {
    if(this.offscreen||this.scheduled)return;
    this.scheduled=requestAnimationFrame(()=>{
      this.scheduled=0;
      if(this.shadowDirty && this.light.visible) {
        this.renderer.shadowMap.needsUpdate=true;
        this.shadowDirty=false;
      }
      this.renderer.render(this.scene,this.camera);
      for(const draw of this.drawers) draw();
    });
  }
}
