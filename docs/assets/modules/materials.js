import * as T from './three.module.min.js';
import {rng,canvasOf} from './geometry.js?v=a9a6e5c0a0a4';

// Two seamless maps in metres, independent of the camera and sun angle.
// Fine grain and soft mottling get separate mip levels for the full roof.
function noiseMap(wood){
  const n=1024,rand=rng(wood?5267:788);
  const c=canvasOf(n),ctx=c.getContext('2d');
  ctx.fillStyle='#808080';ctx.fillRect(0,0,n,n);
  const octaves=wood?
    [[5,34,.5],[12,128,.34],[35,512,.32],[181,900,.31],[820,1024,.17]]:
    [[4,4,.45],[10,10,.37],[33,33,.36],[148,148,.33],[564,564,.38],[1024,1024,.40]];
  for(const [w,h,mix] of octaves){
    const src=canvasOf(w+1,h+1),s=src.getContext('2d'),img=s.createImageData(w+1,h+1);
    const dots=Float32Array.from({length:w*h},()=>rand()*255);
    for(let i=0;i<=w;i++)for(let j=0;j<=h;j++){
      const v=dots[(i%w)+(j%h)*w],p=4*(i+j*(w+1));
      img.data[p]=img.data[p+1]=img.data[p+2]=v;img.data[p+3]=255;
    }
    s.putImageData(img,0,0);ctx.globalAlpha=mix;
    ctx.drawImage(src,.5,.5,w,h,0,0,n,n);
  }
  ctx.globalAlpha=1;
  if(wood){
    for(let j=0;j<600;j++){
      const x=rand()*n,y=rand()*n,l=rand()*440+30,delta=rand()*3-1.5;
      ctx.strokeStyle=rand()<.52?'#34291f29':'#f9f9ee24';ctx.lineWidth=.4+rand()*1.75;
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+l*.5,y+delta,x+l,y+.35);ctx.stroke();
    }
  }else{
    for(let j=0;j<31000;j++){
      const x=rand()*n,y=rand()*n;
      ctx.fillStyle=rand()<.5?'#181c24b0':'#efe8d981';
      const size=.4+2.6*Math.pow(rand(),3);
      ctx.beginPath();ctx.ellipse(x,y,size,size*(.4+rand()*.45),rand()*6.28,0,6.29);ctx.fill();
    }
  }
  const tex=new T.CanvasTexture(c);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.anisotropy=8;
  return tex;
}

const vary=`
  varying vec3 vSurface;
  varying vec2 vStock;
  varying float vTimber;
  varying float vMasonry;
`;
const vCode=`
  #include <begin_vertex>
  vTimber=0.;vMasonry=0.;
  #ifdef USE_INSTANCING
    vSurface=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
    vec3 extent=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    vec3 local=position*extent;
    vStock=extent.y>max(extent.x,extent.z)?vec2(local.y,local.x-local.z):
      (extent.z>extent.x?vec2(local.z,local.x-local.y):vec2(local.x,local.z+local.y));
    vStock+=vec2(instanceMatrix[3].x*1.78+instanceMatrix[3].z*2.9,instanceMatrix[3].z*.18+instanceMatrix[3].y*.7);
    #ifdef USE_INSTANCING_COLOR
      vTimber=step(.24,instanceColor.r)*step(1.34*instanceColor.g,instanceColor.r)*step(1.44*instanceColor.b,instanceColor.g);
      vMasonry=step(.36,instanceColor.g)*(1.-vTimber);
    #endif
  #else
    vSurface=(modelMatrix*vec4(position,1.)).xyz;
    vStock=vSurface.xz;
  #endif
`;
const fragments=`
  uniform sampler2D skyBlock;
  uniform sampler2D fibres;
  uniform sampler2D sand;
  uniform float weather;
  uniform float skylight;
  uniform vec3 sunlight;
  uniform float glow;
  uniform float evening;
  uniform sampler2D pools;
  uniform float skyPower;

  vec3 reliefNormal(vec3 surf,vec3 norm,float height){
    vec3 dx=dFdx(surf),dy=dFdy(surf);
    vec3 xdir=cross(dy,norm),ydir=cross(norm,dx);
    float det=dot(dx,xdir);
    vec3 grad=sign(det)*(dFdx(height)*xdir+dFdy(height)*ydir);
    return normalize(max(1.e-12,abs(det))*norm-grad);
  }
`;
const stone=`
  vec2 ground=vSurface.xz+vSurface.y*vec2(.65,1.);
  float large=texture2D(sand,ground/5.33).r-.5;
  float small=texture2D(sand,ground/.93).r-.5;
  float mottling=texture2D(sand,ground/9.81).r-.5;
  float grit=large*.56+small*.5+mottling*.65;
  float heightStone=(large*.006+small*.0032);
`;
const timber=`
  vec2 flow=vStock*vec2(.32,1.43);
  flow.y+=.004*sin(21.*flow.x+flow.y*28.)+.0032*sin(12.*flow.x-37.*flow.y);
  float thread=texture2D(fibres,flow).r-.5;
  float cloud=texture2D(fibres,flow*vec2(.47,.33)).r-.5;
  float pores=texture2D(fibres,flow*vec2(4.,2.)).r-.5;
  float rings=thread*.87+cloud*.95+pores*.49;
  float heightWood=(thread*.0025+pores*.0015);
`;
// Coordinates in metres along each individual board. The stain doubles
// as a stable sample offset, so moving a bed never changes its knot pattern.
const boardVertex=`
  #ifdef USE_INSTANCING_COLOR
    vStock=vec2(local.x,local.y+local.z)+fract(instanceColor.rg*vec2(193.,547.))*vec2(8.,3.);
    vPanel=vec4(local.xy,extent.xy*.5);
    vFace=normal.z;
  #endif
`;
const effects={
  'Concrete teaching slab':stone+`
    vec2 joint=abs(fract(vSurface.xz/vec2(4.5,3.75)+.5)-.5)*vec2(4.5,3.75);
    vec2 fw=max(fwidth(vSurface.xz),vec2(.001));
    vec2 cut=1.-smoothstep(vec2(.003),fw+.008,joint);
    float valley=max(cut.x,cut.y);
    float edge=min(min(vSurface.x,18.-vSurface.x),min(vSurface.z,15.-vSurface.z));
    float stale=(.14+grit*.45)*exp(-max(edge,0.)*4.);
    float variation=1.+weather*(.76*grit-.18*valley-.41*stale);
    diffuseColor.rgb*=vec3(1.,.992,.973)*variation;
    heightSample=heightStone-.006*valley;
    surfaceR=.79+grit*.25;
  `,
  'Raised timber deck':timber+`
    float g=abs(fract(vSurface.z*8.+.5)-.5)*.125;
    float seam=1.-smoothstep(.002,.006+fwidth(vSurface.z)*.55,g);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722))),.1);
    diffuseColor.rgb*=vec3(.91,.935,.96)*(1.+weather*(rings*.85-.28*seam));
    heightSample=heightWood-.007*seam;
    surfaceR=clamp(.615+.37*cloud+.22*seam,.35,.92);
  `,
  board:`
    // Bend the fibres around scattered oval knots, with fine growth rings
    // resolving only at close range. Filter highlights as they shrink.
    vec2 cell=vStock*vec2(1.26,3.91);
    vec3 hash=fract(floor(cell).xyx*vec3(.1031,.103,.0973));
    hash+=dot(hash,hash.yzx+33.33);
    vec3 offset=fract((hash.xxy+hash.yzz)*hash.zyx);
    vec2 local=fract(cell)-.5;
    vec2 delta=(local-(offset.xy-.5)*.53)*vec2(.794,.256);
    vec2 knotUV=vec2(delta.x,delta.y+delta.x*(offset.x-.5)*.51);
    float radius=length(knotUV*vec2(.77,1.24))*(.74+.63*offset.z);
    vec2 warp=delta*vec2(6.,19.);
    float flow=exp(-dot(warp,warp))*(1.-smoothstep(.37,.5,max(abs(local.x),abs(local.y))));
    float core=1.-smoothstep(.009,.016,radius);
    vec2 wood=vStock;
    wood.y+=.006*sin(wood.x*6.+wood.y*11.)+.002*sin(wood.x*13.-wood.y*27.);
    wood.y-=delta.y*flow*.88;
    float wave=texture2D(fibres,wood*vec2(.23,.41)).r-.5;
    float fibre=texture2D(fibres,wood*vec2(.41,1.45)).r-.5;
    float pores=texture2D(fibres,wood*vec2(1.5,2.4)).r-.5;
    float patina=texture2D(sand,wood*vec2(.48,2.4)).r-.5;
    float ring=wood.y*53.+1.14*sin(wood.y*48.+1.04*sin(wood.x*4.+wood.y*9.))+.29*wave+patina*.09;
    float visible=1.-smoothstep(.13,.7,fwidth(ring));
    float streak=(pow(.5+.5*cos(ring*6.283),5.)-.24)*visible;
    float whorl=radius*(930.+42.*sin(knotUV.x*114.))+.84*wave+1.4*patina;
    float knot=cos(whorl)*exp(-37.*radius)*(1.-smoothstep(.001,.006,fwidth(radius)));
    float grain=wave*.93+fibre*.73+pores*.34+patina*.19-.21*streak+.31*knot-.53*core;
    vec2 edge=vPanel.zw-abs(vPanel.xy);
    float joint=(1.-smoothstep(.003,.012,edge.y))*abs(vFace);
    float end=1.-smoothstep(0.,.007,edge.x);
    diffuseColor.rgb*=max(.24,1.+grain*weather)*(1.-.48*joint-.24*end);
    diffuseColor.rgb+=vec3(.051,.044,.036)*max(0.,grain)+vec3(.003,.003,.004)*flow;
    surfaceR=.64+.29*wave+.15*fibre;
    heightSample=.0011*fibre+.00052*pores-.00024*streak-.0013*core;
    // Flush hardware recessed at the ends. Fade before sub-pixel screws
    // can sparkle during an orbit, without adding meshes to the shadow pass.
    vec2 screw=edge-vec2(.028,.026);
    float d=length(screw),aa=max(.0002,.53*fwidth(d));
    float closeUp=step(.99,vFace)*(1.-smoothstep(.004,.012,aa));
    float rim=(1.-smoothstep(.007-aa,.007+aa,d))*closeUp;
    float head=(1.-smoothstep(.0057-aa,.0057+aa,d))*closeUp;
    float recess=1.-smoothstep(.0018-aa,.0018+aa,d);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.018,.014,.011),rim);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.54,.44,.32)*(1.-.84*recess),head);
    surfaceR=mix(surfaceR,.32,head);
    heightSample=heightSample*(1.-rim)+.0016*head*(1.-recess)-.0007*rim;
  `,
  box:timber+stone+`
    float lumber=vTimber;
    vec3 tinted=diffuseColor.rgb*vec3(.81,.758,.733)*(1.+weather*.84*rings);
    vec3 precast=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.299,.587,.114))),.57)*(1.+weather*grit*.9);
    diffuseColor.rgb=mix(mix(diffuseColor.rgb,precast,vMasonry),tinted,lumber);
    heightSample=mix(heightStone*vMasonry,heightWood,lumber);
    surfaceR=mix(.78,.59+cloud*.27,lumber);
  `,
  leaves:`
    vec3 foliage=diffuseColor.rgb;
    float green=step(foliage.r*.94,foliage.g);
    vec3 muted=mix(foliage,vec3(dot(foliage,vec3(.22,.7,.08))),.08);
    diffuseColor.rgb=mix(foliage,muted*vec3(.9,1.1,.94),green);
    surfaceR=.68;
  `,
  steel:`
    // Fine, broken oxide on the square sections, with a satin edge.
    float patina=texture2D(sand,vStock*vec2(.72,1.08)).r-.5;
    float pitting=texture2D(sand,vStock*5.7).r-.5;
    diffuseColor.rgb*=1.+weather*(patina*vec3(1.7,1.1,.83)+pitting*.78);
    heightSample=pitting*.00052+patina*.00048;
    surfaceR=.63+patina*.2;
  `,
  soil:`
    vec2 bed=vSurface.xz;
    float earth=texture2D(sand,bed*1.73).r-.5;
    float mulch=texture2D(sand,bed*.58).r-.5;
    float granules=texture2D(fibres,bed*vec2(4.,2.)).r-.5;
    diffuseColor.rgb*=vec3(.92,.9,.81)*(.98+earth*1.94+mulch*1.2+granules*.55);
    heightSample=earth*.011+mulch*.024+granules*.008;
    surfaceR=.94;
  `,
  fruit:`
    vec2 uvFruit=(vSurface.xz+vSurface.y*vec2(.52,-.72))*4.3;
    float peel=texture2D(sand,uvFruit).r-.5;
    heightSample=peel*.00076;
    diffuseColor.rgb*=1.+peel*.35;
    surfaceR=.51+peel*.28;
  `,
  stem:`
    vec2 grain=vec2((vSurface.x+vSurface.z)*4.,vSurface.y*.76);
    float bark=texture2D(fibres,grain.yx).r-.5;
    diffuseColor.rgb*=1.+bark*.87;
    heightSample=bark*.00166;
    surfaceR=.88;
  `,
  fabric:`
    vec2 weave=vSurface.xy+vSurface.z*vec2(.48,.16);
    float threads=texture2D(fibres,weave*5.).r-.5;
    diffuseColor.rgb*=1.+threads*.47;
    heightSample=threads*.00046;
    surfaceR=.85;
  `,
  structure:stone+`
    diffuseColor.rgb*=1.+weather*.62*grit;
    heightSample=.6*heightStone;
  `
};
const transmission=`
  // Backlit leaf edges get a restrained diffuse green transmission.
  vec3 sunView=normalize(mat3(viewMatrix)*sunlight);
  float silhouette=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
  float passThrough=pow(max(0.,dot(-sunView,normal)),2.);
  outgoingLight+=diffuseColor.rgb*vec3(1.07,1.25,.78)*(skyPower*(.056+.19*silhouette)+skylight*passThrough*.21);
`;

// Travel across the roof in world space while each stem stays planted.
// Work on the local tip under the instance transform, not the whole mesh.
const bend=`
  #include <begin_vertex>
  #ifdef USE_INSTANCING
    vec3 anchor=instanceMatrix[3].xyz;
    float phase=dot(anchor.xz,vec2(.82,.51));
    float gust=sin(.86*breeze-phase*.74)+.54*sin(1.43*breeze-phase*.49);
    float flutter=sin(4.5*breeze-phase*2.7+anchor.y*4.+instanceMatrix[0].x*9.);
    float flex=clamp(position.z,0.,1.);
    float swing=windGain*flex*flex*(.031*gust+.012*flutter);
    vec3 push=vec3(.92,.08,.37)*swing*length(instanceMatrix[2].xyz);
    mat3 frame=mat3(instanceMatrix);
    transformed+=vec3(dot(push,frame[0]),dot(push,frame[1]),dot(push,frame[2]))/
      max(vec3(.000001),vec3(dot(frame[0],frame[0]),dot(frame[1],frame[1]),dot(frame[2],frame[2])));
  #endif
`;
const motion=`uniform float breeze;
  uniform float windGain;
`;
const indirect=`
  vec2 uvSky=vec2((vSurface.x+10.)/33.,1.-(vSurface.z+6.)/24.);
  float shade=texture2D(skyBlock,uvSky).r;
  vec3 skylit=reflectedLight.indirectDiffuse;
  outgoingLight-=min(outgoingLight*.82,skylit*clamp(1.11*shade,0.,.925));
  outgoingLight*=1.-.18*shade;
`;
const warm=`
  if(evening>0.){
    vec3 pool=texture2D(pools,vec2((vSurface.x+10.)/33.,1.-(vSurface.z+6.)/24.)).rgb;
    float stake=pool.r*(.77+.78*pool.r)*(1.-smoothstep(.72,1.56,vSurface.y));
    float stepLight=pool.g*(1.-smoothstep(.04,.47,vSurface.y));
    float overhead=pool.b*(1.-smoothstep(1.45,3.,vSurface.y));
    outgoingLight+=diffuseColor.rgb*vec3(1.,.51,.19)*evening*(stake+.94*stepLight+overhead);
  }
`;
let fibres,sand;
// Comparison views clone the fixed meshes. They share only the original
// texture data. Uniforms, emissive materials and local lighting are per view.
const originals=new WeakMap();
export function createSurfaces(fields){
  fibres??=noiseMap(true);sand??=noiseMap(false);
  const uni={
    skyBlock:{value:fields.sky},pools:{value:fields.pools},fibres:{value:fibres},sand:{value:sand},
    weather:{value:1},skylight:{value:1},sunlight:{value:new T.Vector3()},
    glow:{value:0},skyPower:{value:1},evening:{value:0},breeze:{value:0}
  };
  const shared=new Map(),luminous=new Map();
  function install(node,roof){
    const old=originals.get(node.material)||node.material;
    if(!old)return;
    const keep=roof||old.userData.shared;
    if(shared.has(old)){
      const m=shared.get(old);
      node.material=m;
      if(m.depthPass)node.customDepthMaterial=m.depthPass;
      return;
    }
    function assign(m){
      node.material=m;
      if(keep){
        originals.set(m,old);shared.set(old,m);
        m.userData.shared=true;
      }
    }
    if(old.isMeshBasicMaterial&&old.transparent&&!old.map){
      const pane=new T.MeshStandardMaterial({transparent:true,side:T.DoubleSide,roughness:.16,
        color:'#a3c4cb',depthWrite:false,opacity:.105});
      pane.onBeforeCompile=s=>{
        Object.assign(s.uniforms,uni);
        s.fragmentShader='uniform float glow;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
          diffuseColor.a=.068+grazing*.47;
          outgoingLight=mix(outgoingLight,vec3(.99,.48,.21),glow*.52);
          #include <opaque_fragment>`);
      };
      assign(pane);return;
    }
    if(node.name==='lamp'||node.name==='strip'){
      const m=old.clone();
      luminous.set(m,node.name==='lamp'?3.45:1.55);
      assign(m);return;
    }
    if(!old.isMeshLambertMaterial)return;
    const leaf=node.isInstancedMesh&&old.side===T.DoubleSide;
    const type=leaf?'leaves':node.userData.person!=null?'fabric':effects[node.name]?node.name:'structure';
    const m=new T.MeshStandardMaterial({map:old.map,side:old.side,color:old.color,alphaTest:old.alphaTest,
      vertexColors:old.vertexColors,roughness:.79,metalness:type==='steel'?.28:0});
    const gain={value:({grass:1.66,reed:1.85,spray:1,leaf:1.27,lettuce:.62,bok:.57})[node.name]||1};
    function wind(s,code){
      s.uniforms.breeze=uni.breeze;s.uniforms.windGain=gain;
      s.vertexShader=motion+s.vertexShader.replace('#include <begin_vertex>',code.replace('#include <begin_vertex>',bend));
    }
    if(leaf){
      // Use the same vertex deformation on each directional shadow update.
      const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:old.map,alphaTest:old.alphaTest,side:T.DoubleSide});
      depth.onBeforeCompile=s=>wind(s,'#include <begin_vertex>');
      node.customDepthMaterial=m.depthPass=depth;
    }
    m.customProgramCacheKey=()=>type;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uni);
      const header=vary+(type==='board'?'varying vec4 vPanel; varying float vFace;\n':'');
      s.vertexShader=header+s.vertexShader;
      if(leaf)wind(s,vCode);
      else s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',type==='board'?vCode+boardVertex:vCode);
      const shading=leaf?transmission:type==='Concrete teaching slab'||type==='Raised timber deck'?indirect:'';
      s.fragmentShader=header+fragments+s.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          float surfaceR=roughness;
          float heightSample=0.;
          `+effects[type]+`
          #include <roughnessmap_fragment>
          roughnessFactor=clamp(surfaceR,.3,1.);
        `)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
          normal=reliefNormal(-vViewPosition,normal,heightSample*weather);
        `)
        .replace('#include <opaque_fragment>',shading+warm+'\n#include <opaque_fragment>');
    };
    assign(m);
  }
  return {
    cloudMap:sand,
    apply(group,roof=false){group.traverse(node=>install(node,roof));},
    time(now){uni.breeze.value=now;},
    update(config,lamps){
      uni.weather.value=config.tex;
      uni.sunlight.value.copy(config.direction);
      uni.skylight.value=config.sky;
      uni.skyPower.value=.1+.9*config.light;
      uni.glow.value=config.gold;uni.evening.value=lamps;
      for(const [m,gain] of luminous)m.emissiveIntensity=gain*lamps;
    },
    dispose(){
      for(const m of shared.values()){m.depthPass?.dispose();m.dispose();}
      shared.clear();luminous.clear();
    }
  };
}
