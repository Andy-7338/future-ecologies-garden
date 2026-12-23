import {blank,repaint,editObject} from './model.js';
import {cellsOf} from './site.js';
import {makeBed} from './plants.js';
import {equipment} from './pieces.js';
import {writeLabel,movePerson} from './marks.js';

// Hand-composed starting point. All pieces use the same catalogue, access
// checks and editing operations as the generated proposals.
export function example(site) {
  let doc=blank(site);
  const patches=[];
  function area(kind,...rects) {
    patches.push({kind,cells:rects.flatMap(r=>cellsOf(...r))});
  }
  area('path',[0,0,36,3],[16,3,3,27],[0,14,36,3]);
  area('planting',[0,3,16,11]);
  area('teaching',[19,3,14,11]);
  area('planting',[33,3,3,11]);
  area('seating',[0,17,13,13]);
  area('planting',[13,17,3,13]);
  area('planting',[19,17,8,13]);
  area('planting',[27,17,4,13]);
  area('seating',[31,17,5,9]);
  area('service',[30,26,6,4]);
  doc=repaint(doc,patches).next;
  doc.name='Example garden';
  function add(o) {
    const {next,error}=editObject(doc,o);
    if(error)throw new Error('Example at '+o.x+','+o.z+' · '+error);
    doc=next;
  }
  function bed(kind,x,z,crop,turn=0) {
    const o=makeBed(kind,x,z,turn,crop);
    // Standalone solar accents where the main paths meet teaching beds.
    const corners={'10,10':[1.82,.82],'14,5':[.82,.18],'14,18':[.18,.18],
      '20,19':[.18,.18],'20,23':[1.82,.18],'28,22':[1.82,.82]};
    const p=corners[x+','+z];
    if(p)o.stakes=[{u:p[0],v:p[1]}];
    add(o);
  }
  add(equipment('pergola',20,4));
  add(equipment('six',21,6));
  add(equipment('six',27,6));
  add(equipment('eight',5,21));
  add(equipment('longBench',33,20,1));
  add(equipment('compost',30,28,2));

  bed('T',0,5,'citrus');
  bed('T',0,10,'gardenia');
  for(let j=0;j<3;j++) {
    bed('M',2+j*4,5,['mint','bok','salvia'][j],0);
    bed('L',2+j*4,10,['lettuce','ruby','bok'][j],0);
  }
  bed('T',14,5,'citrus');
  bed('T',14,10,'gardenia');
  for(const z of [3,5,7,9,11])bed('T',34,z,'bamboo');

  bed('T',0,18,'citrus');
  bed('M',2,18,'marigold');
  bed('L',6,18,'salvia');
  bed('T',10,18,'citrus');
  bed('M',0,20,'mint',1);
  bed('T',0,24,'gardenia');
  bed('L',3,28,'salvia');
  bed('M',7,28,'marigold');
  bed('T',11,28,'gardenia');
  bed('L',14,18,'ruby',1);
  bed('M',14,22,'salvia',1);
  bed('L',14,26,'marigold',1);

  for(const x of [20,24]) {
    bed('L',x,19,'bok',1);
    bed('L',x,23,x===20?'lettuce':'ruby',1);
  }
  bed('M',28,18,'mint',1);
  bed('M',28,22,'salvia',1);
  bed('L',28,26,'mint',1);
  bed('T',33,17,'gardenia');
  bed('T',33,24,'citrus');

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
