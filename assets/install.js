/* Platform cards: install guide dialog and "For your device" mark. */
(function(){
"use strict";
var D=document,$=function(s,r){return(r||D).querySelector(s)},A=function(s,r){return[].slice.call((r||D).querySelectorAll(s))};
var dlg=$('#ins');if(!dlg)return;
function pick(os){A('.tb',dlg).forEach(function(b){var on=b.dataset.os===os;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1});
 A('.tp',dlg).forEach(function(p){p.hidden=p.dataset.os!==os})}
function open(os){pick(os);if(dlg.showModal)dlg.showModal();else dlg.setAttribute('open','');var t=$('.tb[aria-selected=true]',dlg);if(t)t.focus()}
function close(){if(dlg.close)dlg.close();else dlg.removeAttribute('open')}
A('.how').forEach(function(b){b.addEventListener('click',function(){open(b.dataset.os)})});
A('.tb',dlg).forEach(function(b){b.addEventListener('click',function(){pick(b.dataset.os)})});
$('#insx').addEventListener('click',close);$('#insc').addEventListener('click',close);
dlg.addEventListener('click',function(e){if(e.target===dlg)close()});
/* mark the card that fits this device */
var ua=navigator.userAgent||'',os='';
try{var ipad=/Macintosh/.test(ua)&&navigator.maxTouchPoints>1;
 if(/Android/i.test(ua))os='android';else if(/iPhone|iPad|iPod/i.test(ua)||ipad||/Macintosh/.test(ua))os='ios';else if(/Windows/i.test(ua))os='windows';else if(/Linux|X11|CrOS/i.test(ua))os='linux'}catch(e){}
if(os){var c=$('.pc[data-os="'+os+'"]');if(c){c.classList.add('isrec');var r=$('.rec',c);if(r)r.hidden=false}}
})();
