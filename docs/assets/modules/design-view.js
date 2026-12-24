import * as T from './three.module.min.js';
import {GardenView} from './view.js?v=aa8544ea5842';
import {clearGroup} from './geometry.js?v=aa8544ea5842';
import {paintSurface} from './map.js?v=aa8544ea5842';
import {paintMarks} from './annotations.js?v=aa8544ea5842';

// Use the editor's renderer and the fixed roof assets, but separate cameras,
// lights and gardens. A comparison never touches the live editing session.
export class DesignView extends GardenView {
  constructor(source,canvas) {
    super(canvas,source);
    this.lamps=source.lamps;
  }
  display(doc,people,iso,minutes,zoning=false) {
    const changed=this.doc!==doc||this.zoning!==zoning;
    if(this.doc!==doc)this.setDocument(doc);
    if(this.figures!==people||this.zoning!==zoning)this.show(zoning?'edit':'overview',false,people,zoning);
    if(zoning&&!this.overlay)this.makeOverlay();
    if(changed&&this.overlay)paintSurface(this,{});
    this.setSun(iso,minutes);
  }
  render(width,height,ratio=1,showLabels=false) {
    this.width=width;this.height=height;this.updateCamera();
    const w=Math.round(width*ratio),h=Math.round(height*ratio);
    const {canvas,renderer}=this;
    const c=canvas.getContext('2d',{alpha:false});
    if(!this.target||this.target.width!==w||this.target.height!==h) {
      this.target?.dispose();
      this.target=new T.WebGLRenderTarget(w,h,{samples:4});
      this.target.texture.colorSpace=T.SRGBColorSpace;
      canvas.width=w;canvas.height=h;
      this.pixels=new Uint8Array(w*h*4);
      this.image=c.createImageData(w,h);
    }
    const previous=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate;
    try {
      renderer.shadowMap.needsUpdate=false;
      renderer.setRenderTarget(this.target);
      this.renderScene();
      renderer.readRenderTargetPixels(this.target,0,0,w,h,this.pixels);
    } finally {
      renderer.setRenderTarget(previous);
      renderer.shadowMap.needsUpdate=dirty;
    }
    // WebGL reads the bottom row first.
    const stride=w*4;
    for(let i=0;i<h;i++)this.image.data.set(this.pixels.subarray((h-i-1)*stride,(h-i)*stride),i*stride);
    c.putImageData(this.image,0,0);
    if(showLabels){
      c.save();c.scale(w/width,h/height);
      paintMarks(canvas,this,{mode:'overview',showLabels:true});
      c.restore();
    }
  }
  dispose(){
    this.target?.dispose();
    this.light.shadow.dispose();
    this.pass?.dispose();this.fields.dispose();this.surfaces.dispose();
    for(const group of [this.garden,this.people,this.masses,this.ink])clearGroup(group);
    // Only the instance buffers are owned by this copy of the roof.
    this.roof.traverse(n=>{if(n.isInstancedMesh)n.dispose();});
    this.scene.clear();
  }
}
export function designThumbnail(source,data){
  if(source.contextLost)return '';
  const canvas=document.createElement('canvas'),v=new DesignView(source,canvas);
  try{
    // Use the same light and camera in every thumbnail, even at night.
    v.display(data.doc,data.view.people,'2026-06-21',555);
    v.render(512,320);
    return canvas.toDataURL('image/webp',.91);
  }finally{v.dispose();}
}
