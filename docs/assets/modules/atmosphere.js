import * as T from './three.module.min.js';

const shade=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
const interval=(x,low,high)=>T.MathUtils.smoothstep(x,low,high);
// Solar elevation drives every transition, including the sky after sunset.
const natural={
    day:['#abc6d9','#f6f5ea','#cfd9dd'],gold:['#849fbc','#ffd2a0','#cd9b72'],
    dusk:['#294569','#9992a0','#3d566e'],night:['#0e192c','#233c53','#112e46'],
    sky:1.61,direct:3.72,edge:2.65,contrast:1.045,occlusion:1.38,sat:.956,
    bounce:.83,paper:.012,tex:1.13,glow:.32,cold:'#d6e8ff',warm:'#ffedce'
};
export function atmosphere(sun,v){
  const k=natural,e=sun.elevation;
  const daylight=interval(e,0,13),high=interval(e,11,45);
  const gold=interval(e,-5,4)*(1-interval(e,5,24));
  const evening=interval(e,-9,2),sky=interval(e,-5,20);
  const light=interval(e,-10,5);
  const backdrop=k.day.map((color,i)=>shade(k.night[i],k.dusk[i],interval(e,-12,-4))
    .lerp(new T.Color(k.gold[i]),interval(e,-5.5,4))
    .lerp(new T.Color(color),interval(e,4,22)));
  const lamp=1-interval(e,-3,6);
  // Keep the solar vector and the neighbouring shadow volumes. Sky and
  // reflected light change continuously on both sides of the horizon.
  v.light.visible=e>0&&!v.zoning;
  v.light.intensity=k.direct*daylight*(.74+.26*high);
  v.light.shadow.radius=k.edge*v.light.shadow.mapSize.x/3072;
  v.light.color.copy(shade('#ffa261',k.warm,interval(e,0,36)));
  const night=.64;
  v.hemi.intensity=night+(.64*light+.36*sky)*(k.sky-night);
  v.hemi.color.copy(shade('#a1bffa',k.cold,sky)).lerp(new T.Color('#fee2ce'),gold*.73);
  v.hemi.groundColor.copy(shade('#667697','#edc9a7',evening)).lerp(new T.Color('#dbc6b4'),high);
  v.fill.position.set(-4.2,5+3.1*gold,-12);
  v.fill.color.copy(shade('#87aff3','#ffeacf',evening)).lerp(new T.Color('#ff9b50'),gold)
    .lerp(new T.Color('#e3f1ff'),high);
  v.fill.intensity=.16+.39*sky+k.bounce*gold;

  // Keep the zoning overlay legible at any clock setting.
  if(v.zoning){
    v.hemi.intensity=2.76;v.hemi.color.set('#fffef9');v.hemi.groundColor.set('#eae5da');
    v.fill.intensity=.46;v.fill.color.set('#e7f2ff');
  }
  return {...k,backdrop,gold,sky,lamp,light,direction:new T.Vector3(sun.x,sun.y,sun.z)};
}
