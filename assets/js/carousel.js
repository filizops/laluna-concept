/* Photo carousel: scroll-snap track, swipe, keyboard, arrows, live region. No dependencies. */
(function(){
  var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.cx').forEach(function(root){
    var track=root.querySelector('.cx-track'),slides=[].slice.call(root.querySelectorAll('.cx-slide'));
    var prev=root.querySelector('.cx-prev'),next=root.querySelector('.cx-next'),live=root.querySelector('.cx-live');
    var cur=-1,raf=0,total=slides.length,pad=function(n){return(n<10?'0':'')+n};
    slides.forEach(function(s,i){
      s.setAttribute('role','group');s.setAttribute('aria-roledescription','slide');
      s.setAttribute('aria-label',(i+1)+' of '+total);
      var n=s.querySelector('.cx-n');
      if(n)n.innerHTML='<span>'+pad(i+1)+'</span><i></i><span>'+pad(total)+'</span>';
      var im=s.querySelector('img');if(im){im.draggable=false;if(i>2)im.loading='lazy'}
    });
    function target(i){var s=slides[i];return s.offsetLeft-(track.clientWidth-s.offsetWidth)/2}
    var want=null,wt=0;
    function go(i){i=Math.max(0,Math.min(total-1,i));want=i;clearTimeout(wt);wt=setTimeout(function(){want=null},700);track.scrollTo({left:target(i),behavior:rm?'auto':'smooth'})}
    function update(){
      raf=0;var c=track.scrollLeft+track.clientWidth/2,best=0,d=1e9;
      slides.forEach(function(s,i){var m=Math.abs(s.offsetLeft+s.offsetWidth/2-c);if(m<d){d=m;best=i}});
      if(best!==cur){cur=best;slides.forEach(function(s,i){s.classList.toggle('is-active',i===best);if(i===best)s.setAttribute('aria-current','true');else s.removeAttribute('aria-current')});
        if(live){var t=slides[best].querySelector('b');live.textContent=(t?t.textContent+', ':'')+(best+1)+' of '+total}}
      if(prev)prev.setAttribute('aria-disabled',best===0);
      if(next)next.setAttribute('aria-disabled',best===total-1);
    }
    track.addEventListener('scroll',function(){if(want!==null){clearTimeout(wt);wt=setTimeout(function(){want=null},150)}if(!raf)raf=requestAnimationFrame(update)},{passive:true});
    window.addEventListener('resize',function(){go(Math.max(cur,0))});
    if(prev)prev.addEventListener('click',function(){go((want===null?cur:want)-1)});
    if(next)next.addEventListener('click',function(){go((want===null?cur:want)+1)});
    track.addEventListener('keydown',function(e){
      if(e.key==='ArrowRight'){e.preventDefault();go((want===null?cur:want)+1)}
      else if(e.key==='ArrowLeft'){e.preventDefault();go((want===null?cur:want)-1)}
      else if(e.key==='Home'){e.preventDefault();go(0)}
      else if(e.key==='End'){e.preventDefault();go(total-1)}
    });
    /* mouse drag (touch uses native swipe) */
    var down=false,sx=0,sl=0,moved=false;
    track.addEventListener('pointerdown',function(e){if(e.pointerType!=='mouse'||e.button)return;down=true;moved=false;sx=e.clientX;sl=track.scrollLeft});
    window.addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-sx;if(Math.abs(dx)>5){moved=true;track.classList.add('drag')}if(moved)track.scrollLeft=sl-dx});
    window.addEventListener('pointerup',function(){if(!down)return;down=false;if(moved){track.classList.remove('drag');go(cur)}});
    track.addEventListener('click',function(e){if(moved){e.preventDefault();moved=false}},true);
    /* start on the first slide, centred */
    track.scrollLeft=0;update();
  });
})();
