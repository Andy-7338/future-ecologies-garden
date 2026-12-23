import * as T from './three.module.min.js';

const vertexShader=`
  varying vec2 coord;
  void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const fragmentShader=`
  varying vec2 coord;
  uniform sampler2D colourMap;
  uniform sampler2D zMap;
  uniform vec3 zenith,horizon,ground;
  uniform vec2 inverse;
  uniform mat4 unproject;
  uniform float occlusion,contrast,sat,gold,glow,paper,ambient;
  uniform sampler2D vapour;
  uniform vec3 sunDirection;
  uniform mat3 cameraBasis;
  uniform float pixel;
  uniform bool perspective;
  float noise(vec2 p){return fract(52.982*.00001+52.982*fract(dot(p,vec2(.06711056,.00583715))));}
  vec3 positionAt(vec2 uv){
    float z=texture2D(zMap,uv).r;
    vec4 p=unproject*vec4(uv*2.-1.,z*2.-1.,1.);
    return p.xyz/p.w;
  }
  float contact(vec3 p){
    vec3 a=positionAt(coord+vec2(inverse.x,0.))-p;
    vec3 b=p-positionAt(coord-vec2(inverse.x,0.));
    vec3 c=positionAt(coord+vec2(0.,inverse.y))-p;
    vec3 d=p-positionAt(coord-vec2(0.,inverse.y));
    vec3 cr=cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d);
    vec3 n=cr/max(length(cr),1.e-9);
    vec2 v=vec2(1.,0.);
    float angle=noise(gl_FragCoord.xy)*6.2831853;
    v=vec2(cos(angle),sin(angle));
    mat2 spin=mat2(-.73737,.67549,-.67549,-.73737);
    float pix=pixel*(perspective?-p.z:1.);
    float sum=0.;
    const int steps=AO_SAMPLES;
    for(int i=0;i<steps;i++){
      float r=(float(i)+.5)/float(steps);
      vec2 uv=coord+v*(1.9+r*r*.86/pix)*inverse;
      vec3 delta=positionAt(uv)-p;
      float len=max(.00001,length(delta));
      float att=(1.-smoothstep(.06,1.36,len));
      sum+=att*max(0.,(dot(n,delta)-.003)/len-.06);
      v=spin*v;
    }
    return max(.32,1.-occlusion*2.35*sum/float(steps));
  }
  vec3 film(vec3 x){
    // Leave dark tones open. Compress just the upper end of the range.
    float brightest=max(x.r,max(x.g,x.b));
    float white=.72;
    if(brightest>white){
      float reduced=1.-(.28*.28)/(brightest-.44);
      x=mix(x*reduced/brightest,vec3(reduced),1.-1./(1.+.21*(brightest-reduced)));
    }
    x=pow(max(x,vec3(0.)),vec3(contrast));
    vec3 grey=vec3(dot(x,vec3(.2126,.7152,.0722)));
    return mix(grey,x,sat);
  }
  vec3 air(){
    vec2 uv=coord;
    if(perspective){
      vec3 ray=normalize(cameraBasis*positionAt(coord));
      float toward=max(dot(sunDirection,ray),0.);
      float height=clamp(ray.y,0.,1.);
      vec3 sky=mix(horizon,zenith,smoothstep(.01,.47,height));
      sky=mix(sky,zenith*.64,smoothstep(.42,.99,height));
      sky=mix(ground*.65,sky,smoothstep(-.4,.015,ray.y));
      // Thin high clouds stay in world directions while the visitor turns.
      // Mip levels suppress the high frequencies of the shared noise field.
      vec2 uvCloud=ray.xz/(.16+height)*vec2(.079,.12);
      float layer=textureLod(vapour,uvCloud,5.).r*.72
        +textureLod(vapour,uvCloud*1.77,4.).r*.28;
      float mist=smoothstep(.494,.554,layer)*smoothstep(.028,.22,height);
      sky=mix(sky,mix(horizon,vec3(1.,.92,.8),.12*gold),mist*.37);
      float solar=pow(toward,9.)*gold;
      vec3 haze=vec3(1.,.51,.19)*solar;
      float sun=smoothstep(-.02,.01,sunDirection.y);
      vec3 aureole=vec3(1.,.78,.51)*sun*(.14*pow(toward,95.)+.42*pow(toward,840.));
      return mix(sky+.51*haze+aureole,vec3(1.,.95,.79),smoothstep(.99995,.99998,toward)*sun);
    }
    vec3 grad=mix(ground,horizon,smoothstep(-.2,.53,uv.y));
    grad=mix(grad,zenith,smoothstep(.43,1.13,uv.y));
    vec2 p=(uv-vec2(.38,.57))*vec2(1.33,1.);
    vec3 reflected=vec3(1.,.51,.19)*exp(-dot(p,p)*3.9)*glow*gold;
    return grad*(1.-dot(uv-.5,uv-.5)*glow*.42)+reflected;
  }
  void main(){
    vec4 scene=texture2D(colourMap,coord);
    vec3 sky=air();
    vec3 color=sky;
    float z=texture2D(zMap,coord).r;
    if(z<.99999){
      float atten=contact(positionAt(coord));
      color=film(scene.rgb*atten);
      color+=(paper+.027*(1.-ambient))*mix(vec3(.16,.265,.42),vec3(.42,.55,.69),ambient);
      color=mix(sky,color,scene.a);
    }else if(scene.a>0.){
      // Solid roof base has an existing transparent contact plane.
      color=mix(sky,scene.rgb/max(.001,scene.a),scene.a*(.46+.47*ambient));
    }
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
    gl_FragColor.rgb+=(noise(gl_FragCoord.xy)-.5)*.004;
  }
`;

// One drawing buffer per active view. The post pass adds contact shading
// and rolls off highlights without changing the zoning colours underneath.
export function makePass(renderer,lightweight,cloudMap){
  const scene=new T.Scene(),screen=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const hdr=renderer.extensions.has('EXT_color_buffer_float');
  const target=new T.WebGLRenderTarget(1,1,{
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    samples:Math.min(lightweight?0:2,renderer.capabilities.maxSamples),
    generateMipmaps:false
  });
  const unis={vapour:{value:cloudMap},colourMap:{value:target.texture},zMap:{value:target.depthTexture},inverse:{value:new T.Vector2()},
    unproject:{value:new T.Matrix4()},pixel:{value:1},perspective:{value:false},
    cameraBasis:{value:new T.Matrix3()},sunDirection:{value:new T.Vector3()}};
  for(const name of ['zenith','horizon','ground','gold','glow','occlusion','contrast','sat','paper','ambient'])unis[name]={value:0};
  const m=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:unis,depthWrite:false,depthTest:false,
    defines:{AO_SAMPLES:lightweight?10:14}});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),m);
  quad.frustumCulled=false;scene.add(quad);
  return {
    render(model,cam,options){
      const dest=renderer.getRenderTarget();
      const w=dest?.width||renderer.domElement.width,h=dest?.height||renderer.domElement.height;
      target.setSize(w,h);
      try{
        renderer.setRenderTarget(target);renderer.render(model,cam);
      }finally{renderer.setRenderTarget(dest);}
      unis.inverse.value.set(1/w,1/h);
      const [zenith,horizon,ground]=options.backdrop;
      unis.zenith.value=zenith;unis.horizon.value=horizon;unis.ground.value=ground;
      unis.unproject.value.copy(cam.projectionMatrixInverse);
      unis.pixel.value=cam.projectionMatrixInverse.elements[0]*2/w;
      unis.perspective.value=!!cam.isPerspectiveCamera;
      unis.cameraBasis.value.setFromMatrix4(cam.matrixWorld);
      unis.sunDirection.value.copy(options.direction);
      for(const name of ['gold','glow','occlusion','contrast','sat','paper'])unis[name].value=options[name];
      unis.ambient.value=options.light;
      renderer.render(scene,screen);
    },
    dispose(){
      target.depthTexture?.dispose();target.dispose();m.dispose();quad.geometry.dispose();
    }
  };
}
