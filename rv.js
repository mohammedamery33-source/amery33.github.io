/* Section reveals without ScrollTrigger.
   One IntersectionObserver per group, the same distances, durations, easings and
   stagger as the old tweens, carried by CSS transitions instead of a library
   measuring every frame. Content is visible by default: an item is only hidden
   once this script has run and knows it is below the fold, and a sweep after the
   scrolling stops lands anything the observer missed. */
(function () {
  if (!('IntersectionObserver' in window)) return;
  if (!window.matchMedia('(prefers-reduced-motion:no-preference)').matches) return;

  var E3 = 'cubic-bezier(.16,.84,.44,1)';   /* power3.out */
  var E2 = 'cubic-bezier(.25,.46,.45,.94)'; /* power2.out */

  var groups = [
    { items: '#programs .lrow',  trig: '#programs',   at: 0.74, y: 16, dur: 650, st: 45, e: E3 },
    { items: '#code .crow',      trig: '#code',       at: 0.76, x: 16, dur: 550, st: 35, e: E3 },
    { items: '.case',            each: true,          at: 0.86, y: 30, dur: 900, st: 0,  e: E3 },
    { items: '.step',            trig: '.steps',      at: 0.85, y: 20, dur: 700, st: 80, e: E3 },
    { items: '.avail',           each: true,          at: 0.92, y: 10, dur: 600, st: 0,  e: E2 },
    { items: '.num',             trig: '.nums',       at: 0.88, y: 18, dur: 600, st: 60, e: E3 },
    { items: '.cases-intro',     each: true,          at: 0.90, y: 14, dur: 700, st: 0,  e: E2 }
  ];

  var all = [];
  var left = 0;

  function prep(el, g, i) {
    if (el.__rv) return false;
    if (el.style.opacity || el.style.transform) return false; /* someone else owns it */
    el.__rv = 1;
    el.classList.add('rv');
    el.style.setProperty('--rv-d', g.dur + 'ms');
    el.style.setProperty('--rv-e', g.e);
    el.style.setProperty('--rv-s', (i * g.st) + 'ms');
    if (g.x) { el.classList.add('rv-x'); el.style.setProperty('--rv-x', g.x + 'px'); }
    else { el.classList.add('rv-y'); el.style.setProperty('--rv-y', g.y + 'px'); }
    all.push(el);
    left++;
    return true;
  }

  function land(el) {
    if (!el.__rv || el.__rv === 2) return;
    el.__rv = 2;
    el.classList.add('rv-in');
    left--;
  }

  function observerFor(target, items, at) {
    var io = new IntersectionObserver(function (es) {
      for (var i = 0; i < es.length; i++) {
        if (!es[i].isIntersecting) continue;
        if (target) { items.forEach(land); io.disconnect(); }
        else { land(es[i].target); io.unobserve(es[i].target); }
      }
    }, { rootMargin: '0px 0px -' + Math.round((1 - at) * 100) + '% 0px', threshold: 0 });
    if (target) io.observe(target);
    else items.forEach(function (el) { io.observe(el); });
  }

  groups.forEach(function (g) {
    var items = [].slice.call(document.querySelectorAll(g.items));
    if (!items.length) return;

    if (g.each) {
      var list = items.filter(function (el) { return prep(el, g, 0); });
      if (list.length) observerFor(null, list, g.at);
      return;
    }
    /* a group can have more than one container: watch the one each item lives in */
    var buckets = [];
    var trigs = [];
    items.forEach(function (el, i) {
      var t = el.closest(g.trig);
      if (!t) return;
      var k = trigs.indexOf(t);
      if (k < 0) { k = trigs.length; trigs.push(t); buckets.push([]); }
      if (prep(el, g, buckets[k].length)) buckets[k].push(el);
    });
    trigs.forEach(function (t, k) { if (buckets[k].length) observerFor(t, buckets[k], g.at); });
  });

  /* nothing can be left half way: whatever the observer missed is landed after
     the scrolling stops, and once more after everything has settled */
  function sweep() {
    if (!left) return;
    var vh = window.innerHeight, i, el, r;
    var ready = [];
    for (i = 0; i < all.length; i++) {
      el = all[i];
      if (el.__rv === 2) continue;
      r = el.getBoundingClientRect();
      if (r.top < vh * 0.95) ready.push(el);
    }
    for (i = 0; i < ready.length; i++) land(ready[i]);
  }
  var settle = 0;
  addEventListener('scroll', function () {
    if (!left) return;
    clearTimeout(settle);
    settle = setTimeout(sweep, 180);
  }, { passive: true });
  addEventListener('resize', sweep);
  setTimeout(sweep, 2600);
})();
