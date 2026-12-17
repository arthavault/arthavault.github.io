/* ARTHAVAULT website v3: small touches of motion. Everything still works without this file. */
(function(){
"use strict";
var D=document,R=D.documentElement,reduce=false;
try{reduce=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
function $$(s,r){return [].slice.call((r||D).querySelectorAll(s))}
/* staggered reveal: each card in a row comes in a little after the one before */
$$('.fg,.wg,.stl,.pillars,.lgrid,.plats,.plist,.pills').forEach(function(box){
  $$(':scope > .rv, :scope > li.rv',box).forEach(function(n,i){n.style.setProperty('--d',Math.min(i,8)*70+'ms')});
});
/* top bar gets a shadow once the page moves */
var nav=D.querySelector('.v2n'),ticking=false,hp=D.querySelector('.hphones'),orbs=$$('.orb');
function frame(){
  ticking=false;var y=window.pageYOffset||R.scrollTop;
  if(nav)nav.classList.toggle('sc',y>12);
  if(!reduce&&y<1400){
    if(hp)hp.style.setProperty('--py',(y*-.06).toFixed(1)+'px');
    orbs.forEach(function(o,i){o.style.translate='0 '+(y*(.05+i*.03)).toFixed(1)+'px'});
  }
}
addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(frame)}},{passive:true});frame();
/* light follows the pointer on cards (mouse only) */
if(!reduce&&matchMedia('(hover:hover)').matches){
  D.addEventListener('pointermove',function(e){
    var c=e.target.closest&&e.target.closest('.glass');if(!c)return;
    var r=c.getBoundingClientRect();c.style.setProperty('--mx',(e.clientX-r.left)+'px');c.style.setProperty('--my',(e.clientY-r.top)+'px');
  },{passive:true});
  /* the phones lean toward the pointer */
  var hg=D.querySelector('.hphones');
  if(hg){
    var P=$$('.hp',hg);
    hg.addEventListener('pointermove',function(e){
      var r=hg.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;
      P.forEach(function(p,i){p.style.rotate='';p.style.setProperty('--tx',(x*(10+i*4)).toFixed(1)+'px');p.style.setProperty('--ty',(y*(8+i*3)).toFixed(1)+'px')});
    });
    hg.addEventListener('pointerleave',function(){P.forEach(function(p){p.style.setProperty('--tx','0px');p.style.setProperty('--ty','0px')})});
  }
}
/* phones: tap a feature card to read the whole text */
D.addEventListener('click',function(e){
  var c=e.target.closest&&e.target.closest('.fc');
  if(!c||!matchMedia('(max-width:640px)').matches)return;
  c.classList.toggle('open');
});
})();
