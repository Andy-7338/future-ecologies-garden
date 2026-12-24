import {$,button,square} from './controls.js?v=a9a6e5c0a0a4';
export function modal(title,content,footer='',wide=false) {
  const d=$('#dialog');
  const entering=!d.open;
  if(!entering)d.onclose=null;
  d.className=wide?'wide':'';
  d.innerHTML='<header class="dialog-top"><h2 id="dialog-title" tabindex="-1">'+title+'</h2>'+
    square('dialog-close','Close dialog','close')+'</header><div class="dialog-content">'+content+
    '</div>'+(footer?'<div class="dialog-foot">'+footer+'</div>':'');
  if(entering)d.showModal();
  $('[data-action=dialog-close]').onclick=()=>d.close();
  d.querySelector('[data-action=dialog-cancel]')?.addEventListener('click',()=>d.close());
  $('#dialog-title').focus({preventScroll:true});
  return d;
}
export function footer(action,label,cancel='Cancel') {
  return button('dialog-cancel',cancel,'','outline')+button(action,label,'','primary');
}
