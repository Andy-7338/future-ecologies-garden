import {icon} from './icons.js?v=aa8544ea5842';
export const $=s=>document.querySelector(s);
export const button=(act,label,img='',classes='',attr='')=>
  '<button type="button" class="'+classes+'" data-action="'+act+'" '+attr+'>'+(img?icon(img):'')+label+'</button>';
export const square=(a,name,img,extra='')=>button(a,'',img,'square','aria-label="'+name+'" title="'+name+'" '+extra);
export const toggle=(key,title,on)=>'<label class="check"><input type="checkbox" data-field="'+key+'"'+(on?' checked':'')+'>'+title+'</label>';
export const number=(key,label,value,min=1,max=250,step=1)=>'<label>'+label+'<input type="number" required inputmode="decimal" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'" data-field="'+key+'"></label>';
export const terms=items=>'<dl class="terms">'+items.map(([a,b])=>'<dt>'+a+'</dt><dd>'+b+'</dd>').join('')+'</dl>';
export const swatch=color=>'<span class="swatch" style="background:'+color+'"></span>';
export const header=title=>'<header><h2>'+title+'</h2>'+square('panel-close','Close panel','close')+'</header>';
export const showDetails=label=>button('panel-open',label,'details','outline mobile-only','aria-label="'+label+'"');
export const divider='<span class="divider"></span>';
export const press=on=>'aria-pressed="'+!!on+'"';
export const thumb=k=>'<img data-thumb="'+k+'" alt="" width="82" height="58">';
export const segment=(name,pairs,value,label)=>'<div class="segment" role="group" aria-label="'+label+'">'+
  pairs.map(([key,text])=>button(name+':'+key,text,'','',press(key===value))).join('')+'</div>';
export const check=(on,txt)=>on?'<p class="warning">'+icon('alert',15)+txt+'</p>':'';
// Escape both text nodes and double-quoted attributes generated from user input.
export const escapeText=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
