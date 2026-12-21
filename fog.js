/* Atmosphere: scroll distance and pointer on the smoke, plus the reveal pass.
   Everything here is a transform or an opacity, written only when the value
   actually changed, and the reveal never measures anything on a scroll frame:
   an IntersectionObserver lands each item, and one sweep runs after scrolling
   stops as a safety net. */
(function () {
  var host = document.getElementById('fog');
  var reduce = !window.matchMedia('(prefers-reduced-motion:no-preference)').matches;

  if (host && !reduce) {
    var layers = [].slice.call(host.querySelectorAll('.fl')).filter(function (el) { return getComputedStyle(el).display !== 'none'; });
    if (layers.length) {
      var cfg = [
        { y: 210, s: 0.10, px: 16 },
        { y: 330, s: 0.16, px: 26 },
        { y: 470, s: 0.24, px: 38 },
        { y: 620, s: 0.34, px: 52 },
        { y: 760, s: 0.42, px: 64 }
      ];
      var target = 0, cur = 0, mx = 0, cmx = 0, raf = 0, idle = 0;

      function draw() {
        cur += (target - cur) * 0.085;
        cmx += (mx - cmx) * 0.06;
        if (Math.abs(target - cur) < 0.4 && Math.abs(mx - cmx) < 0.2) { idle++; } else { idle = 0; }
        for (var i = 0; i < layers.length; i++) {
          var c = cfg[i] || cfg[cfg.length - 1];
          var p = cur - 0.5;
          var ty = p * c.y;
          var sc = 1 + p * c.s * 2;
          var tx = cmx * c.px;
          var v = tx.toFixed(1) + '|' + ty.toFixed(1) + '|' + sc.toFixed(3);
          if (layers[i].__v === v) continue;                 /* nothing moved: no style write */
          layers[i].__v = v;
          layers[i].style.transform = 'translate3d(' + tx.toFixed(2) + 'px,' + ty.toFixed(2) + 'px,0) scale(' + sc.toFixed(4) + ')';
        }
        raf = idle > 2 ? 0 : requestAnimationFrame(draw);
      }
      function kick() { if (!raf) { idle = 0; raf = requestAnimationFrame(draw); } }
      function onScroll() {
        var doc = document.documentElement;
        var max = Math.max(1, doc.scrollHeight - window.innerHeight);
        target = Math.min(1, Math.max(0, (window.scrollY || 0) / max));
        wake();
        kick();
      }
      /* on the phone the smoke stops drifting when the page stands still */
      var mobile = window.matchMedia('(max-width:760px)');
      var idleTimer = 0;
      var slow = false;
      function calm() { if (mobile.matches && !slow) { slow = true; host.classList.add('slow'); } }
      function wake() {
        if (slow) { slow = false; host.classList.remove('slow'); }
        clearTimeout(idleTimer); idleTimer = setTimeout(calm, 2200);
      }
      wake();
      addEventListener('scroll', onScroll, { passive: true });
      addEventListener('resize', onScroll);
      addEventListener('pointermove', function (e) {
        mx = (e.clientX / window.innerWidth - 0.5) * 2;
        kick();
      }, { passive: true });
      onScroll();
      draw();
    }
  }

  /* Everything arrives as you reach it, and nothing can stay half way.
     Content is visible by default; the .js-rise gate is the only thing that
     hides it, and every item is force-landed by a sweep as a safety net. */
  var root = document.documentElement;
  /* the site already brings in its own cards and rows; this layer only covers
     what it does not animate, so the two never fight */
  var sel = '.sec-head,.skills,.band .lede,.band .sec>p';
  var items = [].slice.call(document.querySelectorAll(sel));
  if (!items.length || reduce) return;

  function land(el, instant) {
    if (el.__landed) return;
    el.__landed = true;
    if (instant) { el.style.transition = 'none'; el.style.transitionDelay = '0ms'; }
    el.classList.add('in');
    setTimeout(function () {
      el.classList.remove('rise', 'in');
      el.style.cssText = '';
    }, instant ? 40 : 1200);
  }
  function sweep() {
    var vh = window.innerHeight, i, el, r;
    var soon = [], past = [];
    /* read every box first, then write: one layout instead of one per item */
    for (i = 0; i < items.length; i++) {
      el = items[i];
      if (el.__landed) continue;
      r = el.getBoundingClientRect();
      if (r.top < vh * 0.95 && r.bottom > -60) soon.push(el);
      else if (r.bottom <= -60) past.push(el);
    }
    for (i = 0; i < soon.length; i++) land(soon[i], false);
    for (i = 0; i < past.length; i++) land(past[i], true);
  }

  try {
    var groups = new Map();
    items.forEach(function (el) {
      var g = el.closest('section,.band,footer') || document.body;
      if (!groups.has(g)) groups.set(g, []);
      groups.get(g).push(el);
    });
    items = items.filter(function (el) {
      if (el.style.opacity || el.style.transform) return false;
      if (window.gsap && gsap.getTweensOf && gsap.getTweensOf(el).length) return false;
      return true;
    });
    groups.forEach(function (list) {
      list = list.filter(function (el) { return items.indexOf(el) > -1; });
      list.forEach(function (el, i) {
        el.classList.add('rise');
        el.style.transitionDelay = (Math.min(i, 7) * 90) + 'ms';
      });
    });
    root.classList.add('js-rise');

    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { io.unobserve(en.target); land(en.target, false); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
      items.forEach(function (el) { io.observe(el); });
    }

    /* one sweep after the scrolling stops, never on every frame */
    var settle = 0;
    addEventListener('scroll', function () {
      clearTimeout(settle);
      settle = setTimeout(sweep, 180);
    }, { passive: true });
    addEventListener('resize', sweep);
    setTimeout(sweep, 2600);
    sweep();
  } catch (e) {
    root.classList.remove('js-rise');
    items.forEach(function (el) { el.classList.remove('rise', 'in'); el.style.cssText = ''; });
  }
})();
