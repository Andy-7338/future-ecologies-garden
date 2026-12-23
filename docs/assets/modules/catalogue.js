// Horticultural notes describe the species. Dimensions and light cutoffs
// describe the *modelled* specimen, often a dwarf form or a young plant.
// Geometry is [spacing, height, spread, target direct hours], in metres.
// The optional upper light limit is for shade-loving plants.
const nc=latin=>'https://plants.ces.ncsu.edu/plants/'+latin.toLowerCase().replaceAll(' ','-')+'/';
const rhs=path=>'https://www.rhs.org.uk/plants/'+path+'/details';
const powo=id=>'https://powo.science.kew.org/taxon/'+(id.startsWith('*')?'urn%3Alsid%3Aipni.org%3Anames%3A'+id.slice(1):id);
const herbs='https://yxy.wnzy.net/info/1062/1775.htm';
const full='Full sun',part='Sun to partial shade',morning='Morning sun, afternoon shade',shade='Dappled or partial shade';
const even='Moderate · keep evenly moist',regular='Moderate · water as the surface dries',
  dry='Low · let the mix dry between waterings',moist='High · keep consistently moist';
function plant(name,cn,latin,category,beds,model,look,season,sun,water,note,options={}) {
  const [spacing,height,spread,light,maxLight]=model,[form,color,accent]=look;
  return {name,cn,latin,category,beds,spacing,height,spread,light,maxLight,form,color,accent,
    season,sun,water,note,life:'Perennial',productive:category==='Vegetable',source:nc(latin),...options};
}
const original={
  bok:plant('Bok choy','小白菜','Brassica rapa Chinensis Group','Vegetable','LM',[.29,.29,.29,3],['bok','#488256'],
    'Cool-season greens',part,even,'Sow in spring or autumn. Heat and long days encourage premature flowering.',
    {life:'Biennial, grown as an annual'}),
  lettuce:plant('Leaf lettuce','生菜','Lactuca sativa','Vegetable','LM',[.29,.22,.29,4],['lettuce','#80a543'],
    'Spring and autumn',morning,even,'Sow small batches in cool weather. Pick the outer leaves first and shade the plants during hot spells.',{life:'Annual'}),
  ruby:plant('Red lettuce','红叶生菜','Lactuca sativa','Vegetable','LM',[.29,.24,.29,4],['ruby','#914357'],
    'Cool-season red foliage',morning,even,'Give the leaves good light for colour. Shade the roots and water early to prevent wilting in hot weather.',{life:'Annual'}),
  perilla:plant('Perilla','紫苏','Perilla frutescens','Herb','LM',[.43,.68,.44,4],['perilla','#694464'],
    'Aromatic summer foliage',part,regular,'Pinch the growing tips for bushy shoots. Remove seed heads before they scatter into neighbouring beds.',
    {life:'Annual',range:'*190343-2',alias:'Shiso'}),
  mint:plant('Spearmint','留兰香','Mentha spicata','Herb','LM',[.36,.42,.4,3],['mint','#408355'],
    'Fresh shoots from spring to autumn',part,moist,'Grow in its own container within the bed to keep spreading runners in check. Cut back after flowering.',
    {range:'*451162-1'}),
  salvia:plant('Blue salvia','粉萼鼠尾草','Salvia farinacea','Pollinator','LM',[.4,.58,.38,5],['salvia','#8056ac'],
    'Blue flower spikes in summer',full,regular,'Drain freely and trim spent spikes for repeat flowers. Replace after a hard winter.',
    {life:'Tender perennial, often grown as an annual'}),
  marigold:plant('Marigold','孔雀草','Tagetes patula','Pollinator','LM',[.33,.36,.33,5],['marigold','#cf7429'],
    'Warm orange flowers from summer to autumn',full,regular,'Plant after frost. Leave air between the stems and remove faded flower heads during humid weather.',{life:'Annual'}),
  gardenia:plant('Gardenia','小叶栀子','Gardenia jasminoides ‘Radicans’','Shrub','MT',[.76,.6,.88,4],['gardenia','#327457'],
    'Fragrant white flowers on evergreen foliage',morning,even,'Use a free-draining acidic mix. Shelter buds from hot reflected sun and cold winds.',
    {source:nc('gardenia jasminoides radicans'),range:'751073-1'}),
  citrus:plant('Dwarf kumquat','金桔','Citrus japonica','Fruit tree','T',[.84,2,1.56,6],['citrus','#e69029'],
    'Orange fruit and glossy evergreen leaves',full,'Moderate · less in winter','Choose a compact grafted tree. Provide sharp drainage and a sheltered position. Protect the root ball from frost.',
    {source:rhs('83394/citrus-japonica-f'),range:'*771939-1'}),
  bamboo:plant('Clumping bamboo','箭竹','Fargesia rufa','Screen','MT',[.82,2.4,1.18,3,6],['bamboo','#789549'],
    'Evergreen screen of fine, arching canes',morning,moist,'Protect from afternoon heat and drying wind. Drain freely, mulch the roots and divide congested clumps. Medium fits two clumps, tall fits one.',
    {source:nc('fargesia rufa green panda'),range:'*906117-1',alias:'Green Panda'})
};

// The supplied names are retained even where the accepted name differs.
// Multiple observations of the same species share one catalogue record.
const snapshots={
  bitter:plant('Bitter orange','酸橙','Citrus × aurantium','Fruit tree','T',[.84,2.1,1.52,6],['tree','#437338','#f19225'],
    'Fragrant white blossom and orange fruit',full,'Moderate · reduce in winter','Choose a dwarf graft with a free-draining citrus mix. Shelter from cold winds and keep thorny branches clear of paths.',
    {source:rhs('3887/citrus-%C3%97-aurantium-f'),alias:'Seville orange Citrus x aurantium',flag:'Protect from frost'}),
  spindle:plant('Evergreen spindle','冬青卫矛','Euonymus japonicus','Shrub','MT',[.78,1.08,.88,3],['topiary','#7c9c42'],
    'Dense evergreen leaves for clipped shapes',part,regular,'Clip lightly and inspect the inner leaves for scale insects. Give it some shade on very hot afternoons. Keep the fruit out of harvests.',
    {alias:'Japanese spindle 大叶黄杨'}),
  holly:plant('Japanese holly','齿叶冬青','Ilex crenata','Shrub','MT',[.81,.87,.94,4],['round','#376445'],
    'Compact evergreen mound',part,regular,'Select a dwarf form and use slightly acidic soil. Avoid waterlogging in summer rain. The berries are ornamental.',
    {range:'*83193-1'}),
  olive:plant('Olive','油橄榄','Olea europaea','Tree','T',[.84,2.15,1.6,6],['willow','#87966b'],
    'Silvery grey-green foliage',full,'Low to moderate · dry slightly between waterings','Trial a compact tree in a gritty mix away from humid corners. China is within the species range. The origin of a cultivated olive may differ.',
    {range:'*610675-1',flag:'Sheltered trial'}),
  oak:plant('Live oak','南方活栎','Quercus virginiana','Tree','T',[.84,2.25,1.9,6],['tree','#416442'],
    'Broad evergreen crown',full,regular,'Model a young nursery tree only. Mature live oaks need far more root room and crown space. Plan to relocate it to ground level.',
    {flag:'Temporary sapling only',alias:'Southern live oak 弗吉尼亚栎'}),
  podocarpus:plant('Buddhist pine','罗汉松','Podocarpus macrophyllus','Tree','T',[.84,1.88,1.25,3],['pine','#285543'],
    'Tiered sprays of dark evergreen needles',part,even,'Choose a compact trained form. Keep the mix slightly acidic and avoid soggy roots. Seeds are toxic if eaten.',
    {range:'263522-1',alias:'Yew pine',flag:'Ornamental only'}),
  sago:plant('Sago palm','苏铁','Cycas revoluta','Cycad','T',[.84,1.31,1.48,1,4],['cycad','#355d36'],
    'Stiff arching fronds in a symmetrical crown','Bright filtered light','Low · allow the surface to dry','All parts are highly toxic if eaten, especially the seeds. Keep away from food crops, children and pets. Shelter from frost and keep the crown dry.',
    {range:'328823-2',flag:'Toxic if eaten',alias:'铁树'}),
  ti:plant('Ti plant','朱蕉','Cordyline fruticosa','Foliage','MT',[.72,1.1,.84,1,4],['ti','#902654','#df5573'],
    'Broad tropical leaves in wine and rose tones','Bright filtered light',even,'Use a loose, fertile mix out of strong wind. Move into bright, warm shelter before nights turn cold.',
    {life:'Tender perennial',flag:'Overwinter indoors'}),
  wormwood:plant('Chinese wormwood','芙蓉菊','Crossostephium chinense','Shrub','LM',[.47,.51,.55,6],['shrub','#a4b9af'],
    'Fine silver foliage on a compact coastal shrub',full,regular,'Give it a sunny, ventilated spot with excellent drainage. Protect container roots during cold spells. Kew lists this name under Artemisia chinensis.',
    {range:'179341-1',source:'https://www.nparks.gov.sg/florafaunaweb/flora/1/8/1889',alias:'Artemisia chinensis'}),
  citron:plant('Citron','香橼','Citrus medica','Fruit tree','T',[.84,1.78,1.36,6],['tree','#568540','#f9ca3c'],
    'Large yellow fruit, sometimes fingered',full,'Regular in growth · sparse in winter','The fingered form is called Buddha’s hand. Give it a warm, bright position and bring it under cover before frost.',
    {source:rhs('29388/citrus-medica-f'),alias:'Buddha’s hand 佛手',flag:'Frost-free shelter'}),
  blueberry:plant('Highbush blueberry','高丛蓝莓','Vaccinium corymbosum','Fruit shrub','MT',[.84,.99,.97,6],['shrub','#578160','#49528e'],
    'Spring bells, summer berries and autumn colour',full,even,'Use a separate acidic mix near pH 5. Choose a compact variety with a winter chill requirement suited to the site. Keep shallow roots cool.',
    {extra:['Cultivar trials','https://ucanr.edu/site/integrated-pest-management-southern-california/blueberries']}),
  flax:plant('New Zealand flax','新西兰麻','Phormium tenax','Foliage','MT',[.84,1.05,1.15,4],['fan','#728578','#ad826a'],
    'Fans of long sword-like evergreen leaves',part,regular,'Select a compact form. Leave space for arching leaves and protect from cold wind. Remove damaged blades at the base.',
    {alias:'新西兰剑麻'}),
  bristle:plant('Japanese bristlegrass','大狗尾草','Setaria faberi','Grass','LM',[.38,.83,.44,5],['grass','#819947','#a4aa5e'],
    'Nodding seed heads in late summer',full,regular,'The supplied name refers to giant foxtail. Verify the identification before sourcing. It self-seeds readily, so remove flower heads before seed ripens.',
    {life:'Annual',range:'421548-1',extra:['Shanghai flora','https://shflora.ibiodiversity.net/Pages/Setaria_faberi.html'],source:'https://weedid.missouri.edu/weedinfo.cfm?weed_id=256',alias:'Giant foxtail',flag:'Control self-seeding'}),
  fountain:plant('Chinese fountaingrass','狼尾草','Cenchrus alopecuroides','Grass','LM',[.69,.84,.83,6],['grass','#82934a','#dab583'],
    'Arching grass with soft autumn plumes',full,'Low to moderate · drain freely','Choose a compact cultivar. Cut the old foliage back in late winter before new growth and remove unwanted seedlings.',
    {range:'*395190-1',alias:'Chinese fountain grass Pennisetum alopecuroides'}),
  sweetgum:plant('Sweetgum','北美枫香','Liquidambar styraciflua','Tree','T',[.84,2.32,1.52,5],['tree','#bd5b30','#efac3d'],
    'Star-shaped leaves in autumn colours',part,even,'The American species becomes a large tree. Grow only a young specimen here in a moist, slightly acidic mix. Plan an early move to open ground.',
    {flag:'Temporary sapling only',alias:'American sweetgum'}),
  polypody:plant('Golden polypody','金黄水龙骨','Phlebodium aureum','Fern','LM',[.42,.47,.54,0,3],['fern','#56927c'],
    'Blue-green lobed fern fronds','Bright shade, shield from direct sun','Moderate · moist, never sodden','Leave the creeping rhizome near the surface of an airy mix. Protect from drying wind and bring indoors for cool weather.',
    {life:'Tender perennial',flag:'Overwinter indoors',alias:'Blue star fern'}),
  manuka:plant('Broom tea-tree','松红梅','Leptospermum scoparium','Shrub','MT',[.83,1.1,.92,6],['shrub','#607951','#ea719c'],
    'Small flowers among aromatic narrow leaves',full,regular,'Select a compact, hardy cultivar and grow in a sheltered spot. Use a freely draining acidic to neutral mix and avoid root disturbance.',
    {source:rhs('9978/leptospermum-scoparium'),alias:'Manuka Mānuka'}),
  arenga:plant('Formosa palm','山棕','Arenga engleri','Palm','T',[.84,1.96,1.66,1,4],['palm','#4f7b40'],
    'Feathery evergreen fronds on clumping stems',shade,moist,'Use rich, free-draining soil and protect the clump from cold wind. The fruit can irritate skin. Keep it away from handling areas.',
    {source:'https://www.uffizi.it/en/artworks/palm_arenga_engleri',extra:['Fruit and handling','https://www.palmpedia.net/palmsforcal/Arenga_engleri'],alias:'Dwarf sugar palm',flag:'Irritant fruit'}),
  cattail:plant('Cat’s tail euphorbia','白银珊瑚','Euphorbia alluaudii subsp. oncoclada','Succulent','LM',[.45,.65,.46,6],['pencil','#96ac38'],
    'Sculptural branching green stems',full,dry,'Keep under rain cover in gritty, fast-draining mix and overwinter indoors. The milky sap is irritating. Avoid skin and eye contact.',
    {life:'Tender perennial',source:'https://toptropicals.com/catalog/uid/euphorbia_alluaudii.htm',extra:['Species at Kew',powo('*345541-1')],flag:'Irritant sap',alias:'Cat tails euphorbia'}),
  stone:plant('Spanish stonecrop','西班牙景天','Sedum hispanicum','Succulent','LM',[.21,.11,.24,6],['mat','#8da680','#ede4d9'],
    'Low mat of fleshy blue-grey leaves',full,dry,'Use a lean gritty mix, away from frequently watered greens. Some forms complete their cycle in one year and others persist.',
    {source:rhs('16959/sedum-hispanicum'),extra:['Life cycle at Kew',powo('*275520-1/general-information')],life:'Annual to short-lived perennial'}),
  lavender:plant('Fern-leaf lavender','羽叶薰衣草','Lavandula multifida','Herb','LM',[.48,.61,.53,6],['spike','#74866d','#6854bd'],
    'Scented divided foliage and purple flower spikes',full,dry,'Provide sharp drainage and plenty of airflow in humid weather. Shelter from prolonged rain and overwinter frost-free.',
    {source:rhs('25423/lavandula-multifida'),life:'Tender perennial',flag:'Frost-free shelter'})
};

// Additional species native somewhere in China. Choose locally grown,
// compact forms for woody plants. The medicinal group is for study.
const candidates={
  myrtle:plant('Crape myrtle','紫薇','Lagerstroemia indica','Small tree','T',[.84,2.1,1.58,6],['tree','#4d783f','#d25689'],
    'Clusters of pink summer flowers',full,regular,'Choose a compact cultivar that resists mildew. Keep air moving through the crown and thin out crossing stems.',
    {range:'553576-1',alias:'Crepe myrtle'}),
  redbud:plant('Chinese redbud','紫荆','Cercis chinensis','Small tree','T',[.84,1.94,1.62,4],['tree','#68934c','#b5448d'],
    'Rose-purple spring blossom before heart-shaped leaves',part,even,'Choose a compact, multi-stem form. Use a well-drained loam and keep the young root ball from drying out.',
    {range:'485670-1'}),
  crabapple:plant('Hall crabapple','垂丝海棠','Malus halliana','Small tree','T',[.84,2.12,1.63,6],['tree','#517245','#f1b5b7'],
    'Drooping pink spring flowers followed by small fruits',full,even,'Specify a dwarfing rootstock. Leave the crown open to the breeze, water at soil level and collect fallen fruit.',
    {range:'726306-1',alias:'Hall crab apple'}),
  wintersweet:plant('Wintersweet','蜡梅','Chimonanthus praecox','Shrub','T',[.84,1.77,1.32,4],['shrub','#798343','#ecd450'],
    'Fragrant yellow flowers on bare winter stems',part,regular,'Keep as a small trained shrub near a winter viewing spot. Prune after flowering. The seeds are poisonous.',
    {range:'139248-1',alias:'腊梅',flag:'Ornamental only'}),
  osmanthus:plant('Sweet osmanthus','桂花','Osmanthus fragrans','Small tree','T',[.84,1.87,1.45,4],['tree','#43613a','#f7da8a'],
    'Fragrant clusters among glossy evergreen leaves',morning,even,'Use a compact form near a seating area. Mulch the surface to protect the roots from summer heat and water during dry spells.',
    {range:'610878-1',alias:'Sweet olive'}),
  fringe:plant('Chinese fringe flower','檵木','Loropetalum chinense','Shrub','MT',[.79,.86,1,4],['shrub','#79334e','#e24e92'],
    'Ribbon-like spring flowers and evergreen leaves',morning,even,'The model shows a compact purple-leaved cultivar. Use rich, acidic soil and protect it from hot reflected afternoon sun.',
    {range:'*430722-1/general-information',alias:'红花檵木'}),
  abelia:plant('Chinese abelia','糯米条','Abelia chinensis','Shrub','MT',[.84,.93,.97,4],['shrub','#668043','#f4e4dc'],
    'White summer flowers followed by pink calyces',part,even,'Choose a compact selection. Plant in an airy, slightly acidic mix with drainage, leaving room for arching shoots.',
    {range:'148187-1'}),
  spirea:plant('Japanese spirea','绣线菊','Spiraea japonica','Shrub','MT',[.68,.74,.85,5],['shrub','#839343','#ea759f'],
    'Flat clusters of summer flowers on a low mound',part,regular,'Choose a compact form. Trim off spent blooms to limit self-seeding. Avoid prolonged saturation during rainy weeks.',
    {range:'742319-1',alias:'Japanese spiraea 日本绣线菊'}),
  hydrangea:plant('Panicle hydrangea','圆锥绣球','Hydrangea paniculata','Shrub','MT',[.83,1.06,1.08,4],['panicle','#587949','#eee8ce'],
    'Creamy summer flower cones that age to blush',morning,moist,'Choose a dwarf variety. Mulch the surface and keep the roots cool in July heat. Prune in late winter for flowers on new growth.',
    {range:'*791653-1'}),
  tea:plant('Tea plant','茶树','Camellia sinensis','Shrub','MT',[.76,.91,.85,3],['shrub','#3c703a','#f7f1d8'],
    'Evergreen shoots and small white autumn flowers',part,even,'Use acidic, humus-rich soil with good drainage. Give young plants afternoon shade and clip lightly to encourage branching.',
    {range:'828548-1',alias:'Tea camellia'}),
  beautyberry:plant('Bodinier’s beautyberry','紫珠','Callicarpa bodinieri','Shrub','MT',[.84,1.12,1.02,6],['shrub','#71874e','#9046bc'],
    'Clusters of violet berries in autumn',full,regular,'Grow a compact selection in freely draining soil. Give it strong light for autumn colour. Prune before spring growth.',
    {range:'861269-1',alias:'Bodinier beautyberry'}),
  kerria:plant('Kerria','棣棠花','Kerria japonica','Shrub','MT',[.8,1.01,.92,2,5],['shrub','#629449','#f5bf29'],
    'Golden spring flowers on green arching stems',shade,even,'Choose a shaded edge to preserve flower colour. Remove spreading suckers and cut old flowering stems at the base after bloom.',
    {range:'*725814-1',alias:'Japanese kerria'}),
  rose:plant('China rose','月季花','Rosa chinensis','Shrub','MT',[.71,.97,.86,6],['shrub','#466745','#d74965'],
    'Repeat flowers from spring into autumn',full,regular,'Choose a compact, disease-resistant rose. Water at the base, leave good airflow and keep prickly shoots away from walkways.',
    {range:'*732029-1',alias:'Chinese rose'}),
  balloon:plant('Balloon flower','桔梗','Platycodon grandiflorus','Medicinal','LM',[.38,.54,.39,4],['herb','#5b8465','#7362c3'],
    'Inflated buds that open into blue stars in summer',part,regular,'Plant in a deep, free-draining pocket. Mark the crown over winter because shoots emerge late. Avoid disturbing the fleshy root.',
    {range:'*144523-1',extra:['Medicinal garden',herbs],alias:'Chinese bellflower Jie geng'}),
  houttuynia:plant('Fish mint','鱼腥草','Houttuynia cordata','Medicinal','LM',[.32,.32,.4,2],['heart','#4c8748','#f4f3d9'],
    'Heart-shaped leaves and white bracts in summer',part,moist,'Reserve a separate container for the spreading rhizomes. Keep damp through warm weather and check for escaping runners.',
    {range:'927252-1',extra:['Medicinal garden',herbs],alias:'蕺菜 Chameleon plant',flag:'Contain rhizomes'}),
  chrysanthemum:plant('Wild chrysanthemum','野菊','Chrysanthemum indicum','Medicinal','LM',[.48,.57,.53,6],['herb','#627d46','#edbf28'],
    'Small golden flowers in autumn',full,even,'Pinch the stems in spring to encourage a low, branched mound. Keep the mix fertile and leave airflow between plants.',
    {range:'*193510-1',source:rhs('157673/chrysanthemum-indicum'),extra:['Medicinal collection','https://portal.smu.edu.cn/lnzcykpjd/info/1052/1097.htm'],alias:'Wild Chinese chrysanthemum 野菊花'}),
  danshen:plant('Danshen','丹参','Salvia miltiorrhiza','Medicinal','LM',[.42,.64,.44,5],['spike','#426d4e','#7956b1'],
    'Violet flower spikes above textured leaves',part,even,'Use a light, humus-rich mix that sheds excess rain quickly. Leave the red-rooted crown undisturbed through winter.',
    {range:'*456707-1/general-information',source:rhs('139833/salvia-miltiorrhiza'),extra:['Medicinal garden',herbs],alias:'Red sage Dan shen'}),
  mondo:plant('Mondo grass','麦冬','Ophiopogon japonicus','Medicinal','LM',[.23,.23,.27,0,4],['ribbon','#386036'],
    'Low evergreen tufts for shady edges',shade,even,'Plant in small drifts in a shaded, free-draining bed. Divide dense clumps in spring. The grass-like leaves stay low beside a path.',
    {range:'*429781-1/general-information',extra:['Medicinal garden',herbs],alias:'Mai dong Dwarf lilyturf'}),
  liriope:plant('Big blue lilyturf','阔叶山麦冬','Liriope muscari','Groundcover','LM',[.35,.39,.42,2],['ribbon','#526f33','#876cb3'],
    'Violet flower spikes among strappy evergreen leaves',part,regular,'Use as a clumping edge in sun or light shade. Cut away weathered foliage before spring shoots emerge. Treat berries as ornamental.',
    {range:'*537868-1',alias:'Lily turf'}),
  roofiris:plant('Roof iris','鸢尾','Iris tectorum','Flower','LM',[.4,.51,.46,4],['fan','#598464','#7361b2'],
    'Lilac spring flowers and broad fans of leaves',part,regular,'Set rhizomes near the surface of an open, rich mix. Allow the fans to spread. Keep rhizomes separate from edible crops.',
    {range:'*439168-1',alias:'Japanese roof iris'}),
  fringediris:plant('Fringed iris','蝴蝶花','Iris japonica','Flower','LM',[.36,.44,.47,2,5],['fan','#59895c','#d6d1ed'],
    'Pale, fringed spring flowers',shade,even,'Grow beneath light shade with room for creeping stems. Drain the mix well, thin after flowering and keep separate from food crops.',
    {range:'438741-1',alias:'Butterfly flower'}),
  astilbe:plant('Chinese astilbe','落新妇','Astilbe chinensis','Flower','LM',[.45,.64,.51,1,4],['plume','#4f7a4b','#dc85aa'],
    'Feathery pink summer plumes',shade,moist,'Choose a shaded pocket where the mix retains moisture. Mulch in summer. Dry wind and afternoon heat can scorch the leaves.',
    {range:'*790271-1/general-information',source:rhs('1825/astilbe-chinensis')}),
  pink:plant('China pink','石竹','Dianthus chinensis','Flower','LM',[.27,.28,.3,5],['herb','#508078','#dc487e'],
    'Fringed pink flowers in the cooler months',morning,'Low to moderate · avoid wet crowns','Plant in an open, sharply draining mix. Shelter from the hottest afternoon sun. Replace tired plants after a humid summer.',
    {range:'153215-1',life:'Short-lived perennial, often grown as an annual'}),
  silvergrass:plant('Chinese silver grass','芒','Miscanthus sinensis','Grass','MT',[.84,1.2,.96,6],['grass','#81935d','#ddc9ae'],
    'Silver plumes and warm autumn blades',full,regular,'Use a dwarf, low-seed selection. Give the crown room to expand. Cut spent stems before spring shoots emerge.',
    {range:'*408768-1',alias:'Maiden grass 芒草'}),
  carpet:plant('Carpet sedum','佛甲草','Sedum lineare','Succulent','LM',[.24,.14,.29,6],['mat','#92ac42','#f3d045'],
    'Low evergreen mat and yellow star flowers',full,dry,'A good choice for sunny, exposed edges. Use a lean, gritty mix and separate from plants that need frequent watering.',
    {range:'275621-1',alias:'Needle stonecrop'})
};

export const PLANTS={...original,...snapshots,...candidates};
export const RANGE={};
for(const [id,p] of Object.entries(PLANTS)) {
  p.collection=id in snapshots?'photos':id in candidates?'shanghai':'original';
  if(p.range)RANGE[id]=powo(p.range);
  // Keep the new collections opt-in for automatic layouts. A designer
  // should explicitly choose nursery trees and tender or toxic plants.
  p.automatic=p.collection==='original';
}
// City references document regional context. They are separate from the
// native range and from the growing information for an individual species.
export const SHANGHAI_GUIDE='https://www.shanghai.gov.cn/cmsres/8c/8cf5035cb82141f590b312d2df4efe1e/a86dd100866d335668c7e08dc4d25ab8.pdf#page=20';
export const CLIMATE_GUIDE='https://english.shanghai.gov.cn/en-Overview/20241225/ce046a2a1e754fde8c02804d6d66db18.html';
const flora=new Set(['wintersweet','osmanthus','rose','chrysanthemum','mondo','astilbe','silvergrass','carpet']);
export function plantReferences(key) {
  const plant=PLANTS[key],links=[['Plant reference',plant.source]];
  if(RANGE[key])links.push(['Native range at Kew',RANGE[key]]);
  if(plant.extra)links.push(plant.extra);
  if(flora.has(key))links.push(['Shanghai flora','https://shflora.ibiodiversity.net/Pages/'+plant.latin.replaceAll(' ','_')+'.html']);
  else if(['myrtle','crabapple'].includes(key))links.push(['Shanghai garden guide',SHANGHAI_GUIDE]);
  return links;
}
export const CATEGORIES=[...new Set(Object.values(PLANTS).map(p=>p.category))].sort();
function normalize(value) {
  return value.toLowerCase().replace(/['’·×-]/g,' ').replace(/\s+/g,' ').trim();
}
export function matchesPlant(id,{query='',plantType='all'}={}) {
  const p=PLANTS[id];
  if(!p||plantType!=='all'&&p.category!==plantType)return false;
  const haystack=normalize([p.name,p.cn,p.latin,p.alias,p.category,p.life,p.sun].join(' '));
  return normalize(query).split(' ').every(token=>haystack.includes(token));
}
