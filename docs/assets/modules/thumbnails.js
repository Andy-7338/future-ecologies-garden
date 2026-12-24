import * as T from './three.module.min.js';
import {canvasOf,clearGroup,Batch} from './geometry.js?v=e14ebf2d0bc8';
import {buildGarden} from './architecture.js?v=e14ebf2d0bc8';
import {equipment,EQUIPMENT} from './pieces.js?v=e14ebf2d0bc8';
import {specimen} from './foliage.js?v=e14ebf2d0bc8';
import {makeBed,cropsFor} from './plants.js?v=e14ebf2d0bc8';
import {MODULES} from './site.js?v=e14ebf2d0bc8';

const cache=new Map();
// Render the actual catalogue models at a small size using the garden's
// existing renderer. No image downloads or extra WebGL contexts.
function thumbnail(renderer,key) {
  const w=208,h=146;
  const scene=new T.Scene(),group=new T.Group();
  scene.add(group);
  const piece=!!EQUIPMENT[key],planter=!!MODULES[key];
  if(piece||planter) {
    const o=piece?equipment(key):makeBed(key);
    buildGarden(group,[{...o,id:99}],false);
  } else {
    const B=new Batch(),species=cropsFor(key);
    for(const [j,k] of species.entries()) {
      const dx=(j-(species.length-1)/2)*.255;
      specimen(B,4213+j,dx,0,j%2*.045,k);
    }
    B.finish(group,false);
  }
  const box=new T.Box3().setFromObject(group);
  const center=box.getCenter(new T.Vector3());
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,100);
  camera.position.copy(center).add(new T.Vector3(4,piece||planter?7:5,10));
  camera.lookAt(center);camera.updateMatrixWorld();
  const bounds=new T.Box3();
  // Projecting the corners of a single bounding box would make the
  // silhouettes of sparse foliage much too small.
  const transform=new T.Matrix4(),point=new T.Vector3();
  group.traverse(mesh=>{
    if(!mesh.geometry)return;
    const geometry=mesh.geometry;
    if(!geometry.boundingBox)geometry.computeBoundingBox();
    const {min,max}=geometry.boundingBox;
    for(let i=0;i<(mesh.isInstancedMesh?mesh.count:1);i++) {
      if(mesh.isInstancedMesh)mesh.getMatrixAt(i,transform);else transform.identity();
      transform.premultiply(mesh.matrixWorld).premultiply(camera.matrixWorldInverse);
      for(let j=0;j<8;j++)bounds.expandByPoint(point.set(j&1?min.x:max.x,j&2?min.y:max.y,j&4?min.z:max.z).applyMatrix4(transform));
    }
  });
  const mid=bounds.getCenter(new T.Vector3()),d=bounds.getSize(new T.Vector3());
  const k=Math.max(d.x/w,d.y/h)*.57;
  Object.assign(camera,{left:mid.x-w*k,right:mid.x+w*k,bottom:mid.y-h*k,top:mid.y+h*k});
  camera.updateProjectionMatrix();
  const sun=new T.DirectionalLight('#fff0d6',2.4);
  sun.position.set(-5,9,5);
  scene.add(new T.HemisphereLight('#fffef6','#eadcce',1.96),sun);
  const prev=renderer.getRenderTarget();
  const target=new T.WebGLRenderTarget(w,h,{samples:4});
  target.texture.colorSpace=T.SRGBColorSpace;
  const pixels=new Uint8Array(w*h*4);
  try {
    renderer.setRenderTarget(target);
    renderer.render(scene,camera);
    renderer.readRenderTargetPixels(target,0,0,w,h,pixels);
  } finally {
    renderer.setRenderTarget(prev);target.dispose();clearGroup(group);
  }
  const cv=canvasOf(w,h),c=cv.getContext('2d'),im=c.createImageData(w,h);
  for(let y=0;y<h;y++)im.data.set(pixels.subarray((h-y-1)*w*4,(h-y)*w*4),y*w*4);
  c.putImageData(im,0,0);
  return cv.toDataURL();
}
// Only draw plant swatches as they enter the scrolling catalogue. Keeping
// a single synchronous GPU readback per species avoids repeated work.
const observers=new WeakMap();
export function illustrations(root,renderer) {
  const prior=observers.get(root);
  prior?.disconnect();
  const images=root.querySelectorAll('img[data-thumb]');
  if(!images.length){observers.delete(root);return;}
  function draw(image) {
    const key=image.dataset.thumb;
    if(!cache.has(key)){
      if(renderer.getContext().isContextLost()){
        renderer.domElement.addEventListener('webglcontextrestored',()=>{
          if(image.isConnected)draw(image);
        },{once:true});
        return;
      }
      cache.set(key,thumbnail(renderer,key));
    }
    image.src=cache.get(key);
  }
  const lazy=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting) {
      lazy.unobserve(entry.target);
      if(entry.target.isConnected)draw(entry.target);
    }
  },{rootMargin:'90px'});
  observers.set(root,lazy);
  for(const image of images) {
    if(!cache.has(image.dataset.thumb)&&image.closest('.plants,.library-grid'))lazy.observe(image);
    else draw(image);
  }
}
