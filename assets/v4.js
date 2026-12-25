/* ARTHAVAULT website v4: scroll motion and live motion. Everything works without this file. */
(function(){
"use strict";
var D=document,R=D.documentElement,reduce=false;
try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
function $$(s,r){return [].slice.call((r||D).querySelectorAll(s))}
if(reduce)return;
R.classList.add('a4');
/* progress bar */
var bar=D.createElement('div');bar.className='sprog';bar.setAttribute('aria-hidden','true');D.body.appendChild(bar);
var tk=false;
function pr(){tk=false;var h=R.scrollHeight-innerHeight;bar.style.setProperty('--p',h>0?Math.min(1,(window.pageYOffset||R.scrollTop)/h).toFixed(4):0)}
addEventListener('scroll',function(){if(!tk){tk=true;requestAnimationFrame(pr)}},{passive:true});pr();
/* reveal directions: first half slides from the left, second from the right, odd cards pop */
$$('.split').forEach(function(s){var k=s.children;if(k[0])k[0].classList.add('rl');if(k[1])k[1].classList.add('rr')});
$$('.pillars>.rv,.wg>.rv').forEach(function(n,i){n.classList.add(i%2?'rr':'rl')});
$$('.stl>.rv,.steps>.rv,.plist>.rv').forEach(function(n){n.classList.add('rz')});
$$('.lgrid>.rv,.plats>.rv').forEach(function(n){n.classList.add('rz')});
/* headings: words rise one after another */
$$('.sec .h2').forEach(function(h){
  if(h.children.length||h.textContent.length>90)return;
  var t=h.textContent.trim().split(/\s+/);if(t.length<2)return;
  h.setAttribute('aria-label',h.textContent.trim());
  h.innerHTML=t.map(function(w,i){return '<span class="w4" aria-hidden="true" style="--i:'+i+'">'+w.replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</span>'}).join(' ');
});
/* i18n rewrites headings when the language changes: keep them whole afterwards */
D.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('[data-lang],.lang,#lang')){setTimeout(function(){$$('.h2 .w4').forEach(function(s){s.classList.remove('w4')})},60)}});
/* gallery shots */
var gs=$$('.gs');gs.forEach(function(g,i){g.style.setProperty('--d',Math.min(i,6)*90+'ms')});
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in2');io.unobserve(e.target)}})},{threshold:.15});
  gs.forEach(function(g){io.observe(g)});
}else gs.forEach(function(g){g.classList.add('in2')});
setTimeout(function(){gs.forEach(function(g){g.classList.add('in2')})},4500);
/* headings that are not inside an .rv also need the trigger */
if('IntersectionObserver' in window){
  var ho=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');ho.unobserve(e.target)}})},{threshold:.2});
  $$('.sec .h2').forEach(function(h){ho.observe(h)});
}else $$('.sec .h2').forEach(function(h){h.classList.add('in')});
/* coins rising in the hero */
var hero=D.querySelector('.hero2');
var lite=false;try{lite=matchMedia('(hover: none)').matches||matchMedia('(max-width: 820px)').matches||(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=4}catch(e){}
if(hero&&!lite){
  var box=D.createElement('div');box.className='coins';box.setAttribute('aria-hidden','true');
  var n=6,h='';
  for(var i=0;i<n;i++){
    var s=16+Math.round(((i*37)%22)),x=(6+((i*83)%88)),t=11+((i*5)%9),dl=-((i*2.3)%t),dx=(((i*29)%60)-30);
    h+='<span class="coin" style="--s:'+s+'px;--x:'+x+'%;--t:'+t+'s;--dl:'+dl.toFixed(1)+'s;--dx:'+dx+'px">₨</span>';
  }
  box.innerHTML=h;hero.insertBefore(box,hero.firstChild);
}
/* pause live motion when the tab is hidden */
D.addEventListener('visibilitychange',function(){R.style.setProperty('--pp',D.hidden?'paused':'running')});
})();
