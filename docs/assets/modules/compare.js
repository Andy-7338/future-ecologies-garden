import {modal} from './modal.js?v=e14ebf2d0bc8';
import {escapeText,button,square,segment,swatch} from './controls.js?v=e14ebf2d0bc8';
import {counts} from './layouts.js?v=e14ebf2d0bc8';
import {clockText} from './solar.js?v=e14ebf2d0bc8';
import {ZONES} from './site.js?v=e14ebf2d0bc8';
import {studyDate} from './design-file.js?v=e14ebf2d0bc8';
import {DesignView} from './design-view.js?v=e14ebf2d0bc8';
import {stepTurn} from './camera.js?v=e14ebf2d0bc8';

function panel(items,i){
  const options=items.map(({data},index)=>'<option value="'+index+'">'+
    (index?'':'Current · ')+escapeText(data.doc.name)+'</option>').join('');
  return '<section class="pair-design"><div class="pair-pick">'+
    '<select aria-label="Design '+(i+1)+'">'+options+'</select>'+
    '<button type="button" class="outline"></button></div>'+
    '<canvas tabindex="0" role="img"></canvas><dl class="pair-counts"></dl></section>';
}
function metrics(doc) {
  const {beds,plants,seats,shade}=counts(doc.objects);
  return [['Beds',beds],['Plants',plants],['Seats',seats],['<span class="long-metric">Canopy &amp; pergola</span><span class="short-metric">Cover</span>',Number(shade.toFixed(2))+' m²']]
    .map(([term,value])=>'<div><dt>'+term+'</dt><dd>'+value+'</dd></div>').join('');
}

export function compareDesigns(library,record) {
  const {app,records}=library;
  const items=[{data:library.current},...records];
  const indices=[0,items.indexOf(record)];
  if(record.id===library.active.id&&record.revision===library.active.revision&&!library.dirty&&records.length>1){
    indices[0]=items.findIndex(o=>o.id&&o!==record);
  }
  let iso=app.view.iso,minutes=app.view.minutes,mode='iso',frame=0,disposed=false;
  const time='<div class="pair-time">'+
    '<input aria-label="Comparison date" type="date" min="1900-01-01" max="2199-12-31" required value="'+iso+'">'+
    '<label for="pair-minutes">Shanghai <output>'+clockText(minutes)+'</output></label>'+
    '<input aria-label="Comparison time in Shanghai" id="pair-minutes" type="range" min="0" max="1439" value="'+minutes+'">'+
    '<label class="check"><input type="checkbox" id="pair-labels">Labels</label>'+
    '<label class="check"><input type="checkbox" id="pair-people"'+(app.ui.people?' checked':'')+'>People</label></div>';
  const legend='<div class="pair-zones" hidden>'+Object.values(ZONES).map(z=>'<span>'+swatch(z.color)+z.name+'</span>').join('')+'</div>';
  const d=modal('Compare designs',
    '<div class="pair-tools">'+segment('pair-mode',[['iso','3D'],['plan','Plan'],['zones','Zones']],'iso','Comparison view')+
    '<div class="design-commands">'+square('pair-left','Rotate both left','left')+square('pair-right','Rotate both right','right')+
    square('pair-out','Zoom out','minus')+square('pair-in','Zoom in','plus')+button('pair-fit','<span>Fit</span>','fit','outline','aria-label="Fit both designs" title="Fit both designs"')+'</div></div>'+
    '<div class="pair-panels">'+panel(items,0)+panel(items,1)+'</div>'+time+legend+
    '<p class="hint" id="pair-estimates" hidden>These designs use different site estimates. Shadows reflect the settings of each design.</p>'+
    '<p id="pair-error" class="error-text" role="alert" hidden></p>',
    button('pair-back','Back to designs','','outline')+'<p class="hint">Drag either view to move both. Changes here leave your designs untouched.</p>');
  d.classList.add('design-comparison');
  delete d.dataset.rendered;
  const get=s=>d.querySelector(s),on=(key,fn)=>{get('[data-action="pair-'+key+'"]').onclick=fn;};
  const panels=[...d.querySelectorAll('.pair-design')];
  const views=panels.map(el=>new DesignView(app.view,el.querySelector('canvas')));
  const [camera,other]=views,date=get('[type=date]'),range=get('#pair-minutes');
  const selected=i=>items[indices[i]];
  const observer=new ResizeObserver(schedule);
  function restore(){
    for(const v of views)v.shadowDirty=true;
    schedule();
  }
  app.view.canvas.addEventListener('webglcontextrestored',restore);
  function cleanup(){
    if(disposed)return;
    disposed=true;observer.disconnect();cancelAnimationFrame(frame);
    app.view.canvas.removeEventListener('webglcontextrestored',restore);
    for(const v of views)v.dispose();
    d.onclose=null;delete d.dataset.rendered;
    if(!d.open)d.replaceChildren();
  }
  d.onclose=cleanup;
  function schedule(){
    if(!frame&&!disposed)frame=requestAnimationFrame(draw);
  }
  function draw(now){
    frame=0;
    if(disposed||app.view.contextLost||!d.open||!camera.canvas.isConnected)return;
    const w=camera.canvas.clientWidth,h=camera.canvas.clientHeight;
    if(w<2||h<2)return;
    stepTurn(camera,now);
    Object.assign(other,camera.frame(),{orbit:camera.orbit});
    try{
      views.forEach((v,i)=>{
        const {doc}=selected(i).data;
        v.display(doc,get('#pair-people').checked,iso,minutes,mode==='zones');
        v.render(w,h,Math.min(2,Math.max(1.5,devicePixelRatio)),get('#pair-labels').checked);
      });
      if(camera.orbit)schedule();
      d.dataset.rendered=mode;
      get('#pair-error').hidden=true;
    }catch(error){
      const warning=get('#pair-error');
      warning.textContent='The previews could not be drawn. You can still open the designs individually.';
      warning.hidden=false;
    }
  }
  function refresh(){
    panels.forEach((el,i)=>{
      const {doc}=selected(i).data,select=el.querySelector('select');
      select.value=indices[i];select.title=doc.name;
      el.querySelector('button').textContent=indices[i]?'Open':'Return';
      el.querySelector('button').setAttribute('aria-label',indices[i]?'Open '+doc.name:'Return to current design');
      el.querySelector('dl').innerHTML=metrics(doc);
      views[i].canvas.setAttribute('aria-label',doc.name+'. Use arrow keys to pan both designs.');
    });
    const [a,b]=indices.map(j=>items[j].data.doc.site);
    get('#pair-estimates').hidden=['north','east','west'].every(key=>a[key]===b[key])||mode==='zones';
    schedule();
  }
  panels.forEach((el,i)=>{
    const canvas=views[i].canvas;
    el.querySelector('button').onclick=()=>{
      if(!indices[i]){d.close();return;}
      cleanup();library.open(selected(i).data,selected(i));
    };
    el.querySelector('select').onchange=e=>{
      const index=Number(e.target.value);
      if(indices[1-i]===index)indices[1-i]=indices[i];
      indices[i]=index;refresh();
    };
    let drag;
    canvas.onpointerdown=e=>{
      if(!camera.ppm||e.button!==0||!e.isPrimary)return;
      canvas.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,id:e.pointerId};
    };
    canvas.onpointermove=e=>{
      if(drag?.id!==e.pointerId)return;
      camera.pan(e.clientX-drag.x,e.clientY-drag.y);schedule();
      drag.x=e.clientX;drag.y=e.clientY;
    };
    canvas.onlostpointercapture=()=>{drag=null;};
    canvas.onwheel=e=>{
      if(!camera.ppm)return;
      e.preventDefault();
      camera.zoomAt(Math.exp(-Math.max(-180,Math.min(e.deltaY,180))*.002),e.offsetX,e.offsetY);schedule();
    };
    canvas.onkeydown=e=>{
      const step={ArrowUp:[0,28],ArrowDown:[0,-28],ArrowLeft:[28,0],ArrowRight:[-28,0]}[e.key];
      if(!step||!camera.ppm)return;
      e.preventDefault();camera.pan(...step);schedule();
    };
  });
  for(const key of ['iso','plan','zones'])on('mode:'+key,()=>{
    mode=key;
    for(const b of d.querySelectorAll('.segment button'))b.setAttribute('aria-pressed',String(b.dataset.action==='pair-mode:'+key));
    get('.pair-time').hidden=mode==='zones';get('.pair-zones').hidden=mode!=='zones';
    camera.top=mode!=='iso';camera.fit(mode==='zones');refresh();
  });
  on('left',()=>{camera.turn(-1);schedule();});
  on('right',()=>{camera.turn(1);schedule();});
  on('fit',()=>{camera.fit(mode==='zones');schedule();});
  on('in',()=>{if(camera.ppm)camera.zoomAt(1.25);schedule();});
  on('out',()=>{if(camera.ppm)camera.zoomAt(.8);schedule();});
  on('back',()=>{cleanup();library.gallery();});
  date.onchange=()=>{
    if(!studyDate(date.value)){date.value=iso;return;}
    iso=date.value;schedule();
  };
  range.oninput=()=>{
    minutes=range.valueAsNumber;
    range.setAttribute('aria-valuetext',clockText(minutes)+' Shanghai');
    get('output').value=clockText(minutes);schedule();
  };
  range.setAttribute('aria-valuetext',clockText(minutes)+' Shanghai');
  get('#pair-labels').onchange=get('#pair-people').onchange=schedule;
  observer.observe(camera.canvas);
  refresh();
}
