import {blank,repaint,editObject} from './model.js?v=e14ebf2d0bc8';
import {cellsOf} from './site.js?v=e14ebf2d0bc8';
import {makeBed} from './plants.js?v=e14ebf2d0bc8';
import {equipment} from './pieces.js?v=e14ebf2d0bc8';
import {writeLabel,movePerson} from './marks.js?v=e14ebf2d0bc8';

import {template,openingView,eveningView} from './example-data.js?v=e14ebf2d0bc8';
export {openingView,eveningView};

// The author placed the objects by hand. Keep that information intact in
// downloads, but let visitors generate variations on the built-in pieces.
// An edited object is a new instance and gets normal hand-edit protection.
// Files opened from the library never go through this registration step.
const defaults=new WeakSet();
export const handEdited=o=>o.manual&&!defaults.has(o);
export function example(site) {
  const doc=structuredClone(template);
  if(site)doc.site={...site};
  for(const o of doc.objects)if(o.kind!=='ramp')defaults.add(o);
  return doc;
}

// Several of the example labels sit in an aisle or beside the feature
// they describe. Follow the actual pieces, not the cell under the text.
const landmarks={
  'Water feature':[165],
  'Vine canopy':[64],
  'Productive garden':[84,85,95,96,107,108],
  'Medicinal plants':[93,94,99,118],
  'Compost Area':[102,103,142],
  'Teaching area':[153,154]
};
export function labelsForVariation(source,next){
  return source.labels.filter(({id,text,x,z})=>{
    const ids=landmarks[text];
    if(!Array.isArray(ids)||!template.labels.some(l=>l.id===id&&l.text===text&&l.x===x&&l.z===z))return true;
    const matches=doc=>ids.some(key=>{
      const original=template.objects.find(o=>o.id===key);
      return original&&doc.objects.some(o=>o.id===key&&o.kind===original.kind&&o.scheme===original.scheme);
    });
    return !matches(source)||matches(next);
  });
}

// A second, fully editable design for exploring the expanded library. The
// crossing paths are 1.5 m wide, marked out in 0.5 m cells like the editor.
export function study(site) {
  const regions=[
    ['path',[16,0,3,30],[0,13,36,3]],
    ['seating',[0,0,16,13]],['teaching',[19,0,17,13]],
    ['planting',[0,16,16,14]],['planting',[19,16,6,14]],
    ['seating',[25,16,11,9]],['service',[25,25,11,5]]
  ].map(([kind,...areas])=>({kind,cells:areas.flatMap(rect=>cellsOf(...rect))}));
  let doc={...repaint(blank(site),regions).next,name:'Planting study'};
  function apply({next,error}) {
    if(!next)throw new Error('Planting study · '+error);
    doc=next;
  }
  function add(o) {
    const result=editObject(doc,o);
    if(result.error)throw new Error(o.kind+' at '+o.x+','+o.z+' · '+result.error);
    apply(result);
  }
  function bed(kind,x,z,crop,turn=0){add(makeBed(kind,x,z,turn,crop));}

  // A bamboo screen behind a continuous row of five modular seats.
  for(const x of [20,24,28])bed('M',x,0,'bamboo');
  for(const x of [21,23,25,27,29])add(equipment('tiers',x,3));
  add(equipment('longWork',24,9));
  bed('T',34,0,'myrtle');
  bed('M',34,2,'abelia',1);
  bed('M',34,6,'beautyberry',1);
  bed('T',34,10,'osmanthus');

  // A communal table by the pool, with plants that take partial shade.
  add({...equipment('pergola',3,2),size:{width:5.5,depth:4,height:3.05}});
  add(equipment('six',6,4));
  add(equipment('rock',4,10));
  bed('T',0,0,'redbud');
  bed('M',2,0,'kerria');
  bed('M',6,0,'tea');
  bed('M',10,0,'hydrangea');
  bed('T',14,0,'crabapple');
  bed('L',0,5,'roofiris',1);
  bed('L',0,10,'roofiris');
  bed('L',6,10,'pink');
  bed('L',10,10,'liriope');

  // Three open-sided teaching beds of herbs and flowering perennials.
  for(const [z,...crops] of [[17,'chrysanthemum','balloon','danshen'],
    [22,'balloon','danshen','chrysanthemum'],[27,'danshen','chrysanthemum','balloon']]) {
    crops.forEach((key,i)=>bed(z===17?'M':'L',i*4+2,z,key));
  }
  bed('L',20,17,'pink',1);
  bed('M',20,21,'fountain',1);
  bed('M',20,25,'silvergrass',1);

  // The posts leave the table group clear. Equipment faces the garden.
  add({...equipment('canopy',26,17),size:{width:4,depth:3.5,height:3.1}});
  add(equipment('pair',29,18));
  bed('M',34,17,'tea',1);
  bed('M',34,21,'kerria',1);
  add(equipment('tumbler',32,28,2));
  add(equipment('tools',28,29,2));
  for(const [text,x,z] of [['Medicinal plants · 药草',5.65,8.85],['Outdoor classroom',12.9,.75],['Water garden',2.45,5.55]])
    apply(writeLabel(doc,null,{text,x,z}));
  for(const [id,x,z,angle] of [[0,12.85,4,185],[1,3.8,9.95,315],[2,4.6,10.1,62],[3,15.65,13.2,218],[4,2.4,6.45,193]])
    apply(movePerson(doc,id,{x,z,angle}));
  return doc;
}
