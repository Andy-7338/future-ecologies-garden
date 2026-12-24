import {$} from './controls.js?v=aa8544ea5842';

const steps=[
  ['#document-switch','Start fresh','Choose “Start with a blank roof” from the garden menu to start designing your garden.'],
  ['[data-tool="zones"]','Paint a zone','In Zoning, choose an activity. Drag a rectangle or choose Brush to paint freely.'],
  ['[data-tool="planters"]','Plant a bed','In Planters, choose a size and a plant. Click an empty spot on the light grey concrete to place your planter.'],
  ['[data-tool="furniture"]','Place furniture','Choose a bench, table or canopy in Furniture. Click each spot to place a copy. Choose Select to move a piece.'],
  ['[data-tool="labels"]','Name an area','In Labels, type a name, choose Place on roof and click where the label belongs.'],
  ['[data-tool="generate"]','Generate a garden','Preview whole layouts and choose Apply design to keep one. For just one zone, select it and choose Generate variations.']
];

// The highlighted control is a shortcut. Walking through the steps never
// switches tools or changes a document, including the unsaved working copy.
export function startTour(app){
  const tour=$('#tour'),card=$('#tour-card'),spot=$('#tour-target'),next=$('#tour-next'),back=$('#tour-back');
  if(tour.open||app.ui.mode!=='edit'||app.ui.generation||app.ui.sheet)return;
  app.abortPointer();
  let index=0,target;
  function place(){
    if(!tour.open||!target)return;
    const rect=target.getBoundingClientRect(),width=tour.clientWidth,height=tour.clientHeight;
    if(!rect.width||!rect.height){tour.close();return;}
    Object.assign(spot.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px'});
    const above=rect.top>height-rect.bottom;
    const centre=rect.left+rect.width/2;
    const left=Math.max(10,Math.min(centre-card.offsetWidth/2,width-card.offsetWidth-10));
    card.dataset.side=above?'above':'below';
    card.style.left=left+'px';
    card.style.setProperty('--tip',Math.min(card.offsetWidth-22,Math.max(22,centre-left))+'px');
    card.style.maxHeight=Math.max(60,(above?rect.top:height-rect.bottom)-30)+'px';
    card.style.top=(above?rect.top-20-card.offsetHeight:rect.bottom+20)+'px';
  }
  function show(n){
    index=n;
    const [selector,title,text]=steps[index];
    target=$(index?'#toolbar '+selector:selector);
    $('#tour-heading').textContent=title;
    $('#tour-text').textContent=text;
    $('#tour-count').textContent=(n+1)+' of '+steps.length;
    const name=index?target.textContent.trim():'garden menu';
    spot.title='Open '+name+' and leave the tutorial';
    spot.setAttribute('aria-label',spot.title);
    back.hidden=!index;
    next.textContent=index===steps.length-1?'Done':'Next';
    next.focus({preventScroll:true});
    place();
  }
  function advance(){
    if(index===steps.length-1)tour.close();
    else show(index+1);
  }
  tour.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    if(e.key==='ArrowRight'){e.preventDefault();advance();}
    if(e.key==='ArrowLeft'&&index){e.preventDefault();show(index-1);}
  };
  next.onclick=advance;
  back.onclick=()=>show(index-1);
  $('#tour-close').onclick=()=>tour.close();
  spot.onclick=e=>{
    e.stopPropagation();
    tour.close();
    target.focus({preventScroll:true});
    target.click();
  };
  // WebKit does not always focus a button when clicked. Anchor native
  // dialog focus restoration to the same control for mouse and keyboard.
  $('#quick-tour').focus({preventScroll:true});
  tour.showModal();
  show(0);
  const observer=new ResizeObserver(place);
  for(const node of [tour,card,$('#toolbar'),$('#document-switch')])observer.observe(node);
  tour.onclose=()=>observer.disconnect();
}
