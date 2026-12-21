(function(){
  var doc=document.documentElement;
  function fitRot(){
    var rot=document.getElementById('rot');
    if(!rot) return;
    var ws=rot.querySelectorAll('span');
    if(!ws.length) return;
    var w=0;
    for(var i=0;i<ws.length;i++){ w=Math.max(w,Math.ceil(ws[i].getBoundingClientRect().width)); }
    if(w) rot.style.width=(w+2)+'px';
  }

  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasGSAP=typeof window.gsap!=='undefined';
  var hasST=hasGSAP&&typeof window.ScrollTrigger!=='undefined';
  if(hasST) gsap.registerPlugin(ScrollTrigger);

  var boot=document.getElementById('boot');
  var bar=boot?boot.querySelector('.boot-bar i'):null;
  var n=0;
  var tick=setInterval(function(){
    n=Math.min(100,n+9);
    if(bar) bar.style.transform='scaleX('+(n/100)+')';
    if(n>=100){clearInterval(tick);setTimeout(finish,140);}
  },38);

  function finish(){
    if(boot){boot.classList.add('done');setTimeout(function(){boot.remove();},520);}
    start();
  }

  function clock(){
    var s=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Cairo',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());
    var a=document.getElementById('clock'),b=document.getElementById('clock2');
    if(a)a.textContent=s+' EET'; if(b)b.textContent=s;
  }
  clock(); setInterval(clock,20000);

  var btn=document.getElementById('lang');
  try{ if(localStorage.getItem('ma-lang')==='en'){doc.setAttribute('lang','en');doc.setAttribute('dir','ltr');btn.textContent='ع';} }catch(e){}
  btn.addEventListener('click',function(){
    var ar=doc.getAttribute('lang')==='ar';
    doc.setAttribute('lang',ar?'en':'ar'); doc.setAttribute('dir',ar?'ltr':'rtl');
    btn.textContent=ar?'ع':'EN';
    try{localStorage.setItem('ma-lang',ar?'en':'ar');}catch(e){}
    fitName(); fitRot(); setTimeout(fitRot,80);
    if(hasST) setTimeout(function(){ScrollTrigger.refresh();},120);
  });

  var cur=document.getElementById('cursor');
  var fine=matchMedia('(pointer:fine)').matches;
  if(cur&&fine&&!reduce){
    var cx=innerWidth/2,cy=innerHeight/2,tx=cx,ty=cy;
    var glow=document.createElement('div');
    glow.className='glow'; document.body.appendChild(glow);
    var gx=cx,gy=cy;
    var craf=0;
    function cloop(){
      craf=0;
      cx+=(tx-cx)*.2; cy+=(ty-cy)*.2; gx+=(tx-gx)*.06; gy+=(ty-gy)*.06;
      cur.style.transform='translate('+cx+'px,'+cy+'px) translate(-50%,-50%)';
      glow.style.transform='translate('+gx+'px,'+gy+'px) translate(-50%,-50%)';
      /* it has arrived: stop the loop instead of painting every frame forever */
      if(Math.abs(tx-cx)+Math.abs(ty-cy)+Math.abs(tx-gx)+Math.abs(ty-gy)>0.4) craf=requestAnimationFrame(cloop);
    }
    addEventListener('mousemove',function(e){tx=e.clientX;ty=e.clientY;if(!craf)craf=requestAnimationFrame(cloop);},{passive:true});
    cloop();
    document.querySelectorAll('a,button').forEach(function(el){
      el.addEventListener('mouseenter',function(){cur.style.width='34px';cur.style.height='34px';});
      el.addEventListener('mouseleave',function(){cur.style.width='12px';cur.style.height='12px';});
    });
  }


  /* ---------- fit the name to the full width ---------- */
  function fitName(){
    var name=document.getElementById('name');
    if(!name)return;
    var line=[].slice.call(name.querySelectorAll('.fitline')).filter(function(e){return e.offsetParent!==null;})[0];
    if(!line)return;
    name.style.fontSize='100px';
    var w=line.getBoundingClientRect().width;
    if(!w)return;
    var target=name.clientWidth;
    var size=Math.max(34,Math.min(300,100*target/w));
    name.style.fontSize=size.toFixed(2)+'px';
  }
  fitName();
  addEventListener('resize',fitName);
  if(document.fonts) document.fonts.ready.then(fitName);

  function start(){
    doc.classList.remove('pre');
    if(!hasST||reduce){doc.classList.add('no-motion');return;}

    var lenis=null;
    if(typeof window.Lenis!=='undefined'){
      lenis=new Lenis({lerp:0.14,smoothWheel:true,smoothTouch:false,syncTouch:false,overscroll:false});
      lenis.on('scroll',ScrollTrigger.update);
      gsap.ticker.add(function(t){lenis.raf(t*1000);});
      gsap.ticker.lagSmoothing(0);
    }

    var tl=gsap.timeline({defaults:{ease:'expo.out'}});
    tl.from('.name .w',{yPercent:112,duration:1.15,stagger:.09})
      .from('.kicker',{y:14,opacity:0,duration:.7},'-=.85')
      .from('.role',{y:18,opacity:0,duration:.8},'-=.7')
      .from('.pitch',{y:16,opacity:0,duration:.8},'-=.72')
      .from('.strip',{opacity:0,duration:.7},'-=.6');

    var rotBox=document.getElementById('rot');
    var words=[].slice.call(document.querySelectorAll('.rot span'));
    fitRot();
    if(document.fonts&&document.fonts.ready){document.fonts.ready.then(fitRot);}
    addEventListener('resize',fitRot);
    if(words.length>1){
      // one word always sits inside the mask: the next word is already fading in
      // before the current one is gone, and neither ever leaves the line box.
      gsap.set(words,{y:14,opacity:0});
      gsap.set(words[0],{y:0,opacity:1});
      var ri=0;
      var swap=function(){
        var cur=words[ri], nxt=words[(ri+1)%words.length];
        gsap.to(cur,{y:-14,opacity:0,duration:.36,ease:'power2.in'});
        gsap.fromTo(nxt,{y:14,opacity:0},{y:0,opacity:1,duration:.55,ease:'power2.out',delay:.42,
          onComplete:function(){
            gsap.set(cur,{y:14,opacity:0});
            ri=(ri+1)%words.length;
            setTimeout(swap,2100);
          }});
      };
      setTimeout(swap,2100);
    }

    gsap.utils.toArray('.sec-head').forEach(function(h){
      var r=h.querySelector('.rule');
      if(r) gsap.from(r,{scaleX:0,duration:1.1,ease:'power3.inOut',
        scrollTrigger:{trigger:h,start:'top 88%'}});
    });

    gsap.from('.skill',{y:34,opacity:0,duration:.9,stagger:.09,ease:'power3.out',
      scrollTrigger:{trigger:'.skills',start:'top 84%'}});

    gsap.from('.work',{y:44,opacity:0,duration:1,stagger:.14,ease:'power3.out',
      scrollTrigger:{trigger:'.works',start:'top 85%'}});

    var cta=document.getElementById('cta');
    if(cta){
      [].slice.call(cta.querySelectorAll('i')).forEach(function(el){
        if(getComputedStyle(el).display==='none')return;
        el.innerHTML=el.innerHTML.trim().split(/\s+/).map(function(w){
          return '<span class="wd"><span class="wi">'+w+'</span></span>';
        }).join(' ');
      });
      gsap.from('.cta .wi',{yPercent:112,duration:1,stagger:.045,ease:'expo.out',
        scrollTrigger:{trigger:cta,start:'top 85%'}});
    }

    gsap.fromTo('.strip',{x:0},{x:-50,ease:'none',
      scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:1}});


    /* scroll progress + name drift */
    var prog=document.createElement('div');
    prog.className='prog'; document.body.appendChild(prog);
    gsap.to(prog,{scaleX:1,ease:'none',scrollTrigger:{trigger:document.body,start:'top top',end:'bottom bottom',scrub:.3}});
    gsap.to('.name',{xPercent:-3.2,ease:'none',
      scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:1}});

    document.querySelectorAll('a[href^="#"]').forEach(function(a){
      a.addEventListener('click',function(e){
        var el=document.querySelector(a.getAttribute('href'));
        if(!el)return; e.preventDefault();
        if(lenis) lenis.scrollTo(el,{offset:-10}); else el.scrollIntoView({behavior:'smooth'});
      });
    });

    if(document.fonts) document.fonts.ready.then(function(){ScrollTrigger.refresh();});
    addEventListener('load',function(){ScrollTrigger.refresh();});
  }
})();

/* ================= v4: montage reel + section motion ================= */
(function(){
  var cards=[].slice.call(document.querySelectorAll('.reel-card'));
  if(cards.length){
    var visMap=new Map();
    var activeLive=null;
    function vof(c){ return c.querySelector('video'); }

    var loader=new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting) return;
        var c=e.target, v=vof(c);
        if(v && !v.getAttribute('src')){
          v.src=c.getAttribute('data-loop'); v.load();
          v.addEventListener('canplay',function(){ tryPlay(c); },{once:true});
          tryPlay(c);
        }
        loader.unobserve(c);
      });
    },{rootMargin:'320px 0px'});
    cards.forEach(function(c){
      var v=vof(c);
      if(v){ try{ v.disableRemotePlayback=true; }catch(e){} v.controls=false; }
      loader.observe(c);
    });

    function bestCard(){
      var best=null,br=0;
      visMap.forEach(function(r,c){ if(r>br){br=r;best=c;} });
      return br>0.3? best : null;
    }
    function tryPlay(c){
      var v=vof(c); if(!v) return;
      if(c.classList.contains('is-live')) return;
      if(!v.getAttribute('src')) return;
      if(c===bestCard() && !document.hidden){
        var p=v.play(); if(p&&p.catch) p.catch(function(){});
      } else if(!v.paused){ v.pause(); }
    }
    function stopLive(c){
      var v=vof(c); if(!v) return;
      c.classList.remove('is-live','is-loading');
      v.pause(); v.muted=true; v.loop=true;
      var loop=c.getAttribute('data-loop');
      if(v.getAttribute('src')!==loop){ v.src=loop; v.load(); }
      v.currentTime=0;
      var pr=c.querySelector('.reel-prog i'); if(pr) pr.style.transform='scaleX(0)';
      if(activeLive===c) activeLive=null;
      setTimeout(function(){ tryPlay(c); },60);
    }

    var view=new IntersectionObserver(function(es){
      es.forEach(function(e){ visMap.set(e.target, e.isIntersecting? e.intersectionRatio : 0); });
      cards.forEach(function(c){
        if(c.classList.contains('is-live')){
          if((visMap.get(c)||0) < 0.2) stopLive(c);
        } else { tryPlay(c); }
      });
    },{threshold:[0,.2,.4,.6,.8,1]});
    cards.forEach(function(c){ view.observe(c); });

    cards.forEach(function(c){
      var v=vof(c), pr=c.querySelector('.reel-prog i');
      new IntersectionObserver(function(es,o){
        es.forEach(function(e){ if(e.isIntersecting){ c.classList.add('in-view'); o.unobserve(c); } });
      },{threshold:.15}).observe(c);

      c.addEventListener('click',function(ev){
        if(ev.target.closest('.reel-stop')){ ev.preventDefault(); stopLive(c); return; }
        if(c.classList.contains('is-live')){ stopLive(c); return; }
        cards.forEach(function(o){ if(o!==c && o.classList.contains('is-live')) stopLive(o); });
        c.classList.add('is-live','is-loading');
        activeLive=c;
        v.loop=false; v.muted=false;
        v.src=c.getAttribute('data-full');
        v.load();
        try{ v.currentTime=0; }catch(e){}
        var p=v.play(); if(p&&p.catch) p.catch(function(){});
        v.addEventListener('playing',function(){ c.classList.remove('is-loading'); },{once:true});
        v.addEventListener('ended',function(){ stopLive(c); },{once:true});
      });

      v.addEventListener('playing',function(){
        var shown=false;
        function reveal(){ if(shown) return; shown=true; c.classList.add('v-on'); }
        if(v.requestVideoFrameCallback){ v.requestVideoFrameCallback(reveal); }
        setTimeout(reveal,500);
      });
      v.addEventListener('pause',function(){ if(!c.classList.contains('is-live')) c.classList.remove('v-on'); });
      v.addEventListener('emptied',function(){ c.classList.remove('v-on'); });

      v.addEventListener('timeupdate',function(){
        if(!pr) return;
        var d=v.duration||0;
        pr.style.transform='scaleX('+(d? Math.min(1,v.currentTime/d) : 0)+')';
      });
    });

    addEventListener('keydown',function(e){ if(e.key==='Escape'&&activeLive) stopLive(activeLive); });
    document.addEventListener('visibilitychange',function(){
      if(document.hidden){ cards.forEach(function(c){ if(!c.classList.contains('is-live')){ var v=vof(c); if(v) v.pause(); } }); }
    });
  }

  function fx(){
    if(!window.gsap) return;
    var hasST=!!window.ScrollTrigger;
    if(hasST) gsap.registerPlugin(ScrollTrigger);

    var links=gsap.utils.toArray('.rail a');
    var bands=gsap.utils.toArray('.band');
    if(hasST){
      /* the rail highlight is a class toggle, not an animation: one observer on
         the 45% line does the same job without a library measuring each frame */
      function railFor(b){
        links.forEach(function(a){ a.classList.toggle('on', a.getAttribute('href')==='#'+b.id); });
        document.body.classList.toggle('on-light', b.classList.contains('band-cream'));
      }
      if('IntersectionObserver' in window && bands.length){
        var railIO=new IntersectionObserver(function(es){
          var line=innerHeight*0.45,best=null,bestTop=-1e9;
          for(var i=0;i<es.length;i++){
            if(!es[i].isIntersecting) continue;
            var t=es[i].boundingClientRect.top;
            if(t<=line+1&&t>bestTop){best=es[i].target;bestTop=t;}
          }
          if(best) railFor(best);
        },{rootMargin:'-45% 0px -55% 0px',threshold:0});
        bands.forEach(function(b){ railIO.observe(b); });
      } else {
        bands.forEach(function(b){
          ScrollTrigger.create({trigger:b,start:'top 45%',end:'bottom 45%',
            onToggle:function(self){ if(self.isActive) railFor(b); }});
        });
      }
      gsap.utils.toArray('.ghost').forEach(function(g){
        var d=g.classList.contains('ghost-reel')? -1 : 1;
        gsap.fromTo(g,{xPercent:d*3},{xPercent:d*-5,ease:'none',
          scrollTrigger:{trigger:g.parentElement,start:'top bottom',end:'bottom top',scrub:.8}});
      });
      var works=gsap.utils.toArray('.work');
      works.forEach(function(w,i){
        if(i===works.length-1) return;
        gsap.to(w,{scale:.93,opacity:.45,ease:'none',
          scrollTrigger:{trigger:works[i+1],start:'top 78%',end:'top 34%',scrub:true}});
      });
      gsap.to('.hero .name',{scale:.95,yPercent:-4,opacity:.4,ease:'none',
        scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.4}});
      gsap.to('.hero .strip',{xPercent:-7,ease:'none',
        scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.4}});
    }
    if(links.length) links[0].classList.add('on');
  }
  if(window.gsap) fx(); else setTimeout(fx,900);
})();
