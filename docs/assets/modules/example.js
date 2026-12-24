import {blank,repaint,editObject} from './model.js?v=aa8544ea5842';
import {cellsOf,index} from './site.js?v=aa8544ea5842';
import {makeBed} from './plants.js?v=aa8544ea5842';
import {equipment} from './pieces.js?v=aa8544ea5842';
import {writeLabel,movePerson} from './marks.js?v=aa8544ea5842';

// Each of the default labels describes particular features in its zone.
// Never carry a sample seating count into an unrelated generated layout.
const areas=[
  {text:'Table for 4',x:4,z:5.45,features:['four']},
  {text:'Vine canopy · 6',x:13.5,z:5,features:['trellis','six']},
  {text:'Outdoor classroom · 14',x:9,z:11.8,features:['six','eight']},
  {text:'Staff garden',x:1.7,z:11.6,features:['bok','lettuce','ruby','greens']},
  {text:'Medicinal plants',x:16,z:11.3,features:['chrysanthemum','balloon','danshen','houttuynia']}
];
export function labelsForVariation(source,next){
  return source.labels.filter(({text,x,z})=>{
    const area=areas.find(a=>a.text===text&&a.x===x&&a.z===z);
    if(!area)return true; // Custom, renamed and repositioned annotations stay.
    const zone=source.grid[index(Math.floor(x*2),Math.floor(z*2))];
    function matches(doc){
      return area.features.every(k=>doc.objects.some(o=>
        (o.kind===k||o.scheme===k)&&source.grid[index(o.x,o.z)]===zone));
    }
    return !zone||!matches(source)||matches(next);
  });
}

// The two opposed ramps, north planting and paired tumblers retain the
// coordinates, orientation, planting and object IDs from the starting layout.
// Units for placements and zoning are 0.5 m cells. Labels use metres.
export function example(site) {
  function north(id,x,crop='bamboo'){
    return {...makeBed('M',x,0,0,crop),manual:true,id};
  }
  function fixture(id,kind,x,z,turn){
    return {...equipment(kind,x,z,turn),manual:true,id};
  }
  let doc={...blank(site),name:'Example garden',next:44,objects:[
    north(2,0),north(3,4),
    fixture(10,'tumbler',33,28,2),fixture(11,'tumbler',30,28,2),
    fixture(13,'ramp',0,2,3),fixture(14,'ramp',33,2,1),
    north(37,8),north(38,12,'abelia'),north(39,32),north(40,28),
    north(41,24),north(43,20,'abelia')
  ]};
  const patches=[];
  function area(kind,...rects){
    patches.push({kind,cells:rects.flatMap(r=>cellsOf(...r))});
  }
  // An uninterrupted connection between the ramps and a second cross-path
  // serving the classroom. The two side aisles pass the corner posts.
  area('path',[0,2,36,3],[16,0,4,16],[0,16,36,3],[8,19,3,11],[25,19,3,11]);
  area('planting',[0,0,16,2]);
  area('planting',[20,0,16,2]);
  area('seating',[0,5,16,11]);
  area('seating',[20,5,16,11]);
  area('planting',[0,19,8,11]);
  area('teaching',[11,19,14,11]);
  area('planting',[28,19,8,7]);
  area('service',[28,26,8,4]);
  const zoned=repaint(doc,patches);
  if(zoned.conflicts.length)throw Error('The example zones obstruct an existing piece.');
  doc=zoned.next;
  function add(o){
    const {next,error}=editObject(doc,o);
    if(error)throw Error(o.kind+' at '+o.x+','+o.z+' · '+error);
    doc=next;
  }
  function bed(kind,x,z,scheme,turn=0,light){
    const o=makeBed(kind,x,z,turn,scheme);
    if(light)o.stakes=[{u:light[0],v:light[1]}];
    add(o);
  }

  // A square table with four separate seats. Two planting heights wrap
  // the outer corner, interrupted on the south and east for entry.
  add(equipment('four',6,9));
  bed('T',0,5,'redbud');
  bed('M',2,5,'tea');
  bed('M',6,5,'hydrangea');
  bed('T',10,5,'osmanthus');
  bed('M',0,7,'gardenia',1);
  bed('L',0,11,'fountain',1);
  bed('L',2,14,'roofiris',0,[1.82,.82]);
  bed('L',10,14,'flowers',0,[.18,.82]);
  bed('M',14,10,'fringe',1);
  bed('T',14,14,'myrtle');

  // A second meeting place, framed by a wire-trained canopy and a
  // lower border so that the six seats look out across the garden.
  add({...equipment('trellis',22,5),size:{width:5,depth:5,height:3.05}});
  add(equipment('six',25,8));
  bed('M',20,5,'abelia',1);
  bed('L',20,12,'pink',1,[1.82,.82]);
  bed('T',34,5,'crabapple');
  bed('M',34,7,'gardenia',1);
  bed('M',34,11,'spirea',1);
  bed('L',26,14,'liriope',0,[.18,.82]);

  // A clear central teaching aisle, fourteen seats and a separate
  // demonstration bench. The slatted timber above also carries lights.
  add({...equipment('pergola',11,19),size:{width:7,depth:5.5,height:3.14}});
  add(equipment('six',12,22));
  add(equipment('eight',19,22));
  add(equipment('longWork',16,28,2));
  bed('M',12,28,'salvia');
  bed('M',20,28,'salvia');

  // The staff plot has two continuous runs with access to both sides.
  bed('L',0,19,'bok',1);
  bed('L',0,23,'lettuce',1);
  bed('M',5,19,'ruby',1,[.18,.18]);
  bed('M',5,23,'greens',1);
  bed('L',0,28,'marigold');
  add(equipment('tools',5,29,2));

  // Four medicinal species in separate beds, leaving the full service
  // strip north of the two compost tumblers free.
  bed('L',28,19,'chrysanthemum',0,[.18,.18]);
  bed('L',32,19,'balloon');
  bed('M',28,24,'danshen');
  bed('M',32,24,'houttuynia');

  for(const {text,x,z} of areas){
    const label=writeLabel(doc,null,{text,x,z});
    if(label.error)throw Error(label.error);
    doc=label.next;
  }
  // Keep the approaches to the ramps clear. These are movable figures,
  // independent of the planting, seating and teaching capacity.
  for(const [id,x,z,angle] of [[0,8.85,13.55,168],[1,1.9,12.7,266],[2,15.25,4.7,78],
    [3,17.4,11.55,154],[4,-1.55,3.35,226]]){
    const person=movePerson(doc,id,{x,z,angle});
    if(person.error)throw Error(person.error);
    doc=person.next;
  }
  return doc;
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
