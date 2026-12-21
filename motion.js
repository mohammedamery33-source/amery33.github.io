/* The red glow that follows the pointer across the sections.
   The section boxes are measured once and cached, so a pointer move never asks
   the browser for layout: it reads the scroll offset, computes the same
   translate the old code did, and writes only when the value changed. */
(function () {
  var d = document, secs = [].slice.call(d.querySelectorAll('main section'));
  if (!secs.length) return;
  secs.forEach(function (s) {
    var o = d.createElement('span');
    o.className = 'mv-open';
    o.setAttribute('aria-hidden', 'true');
    s.insertBefore(o, s.firstChild);
    s.classList.add('mv-sec');
  });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('mv-in'); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    secs.forEach(function (s) { io.observe(s); });
  } else secs.forEach(function (s) { s.classList.add('mv-in'); });

  var glow = secs.map(function (s) {
    var g = d.createElement('span');
    g.className = 'mv-glow';
    g.setAttribute('aria-hidden', 'true');
    var bg = getComputedStyle(s).backgroundColor || '';
    var m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (m) { var lum = (+m[1] * 0.299 + +m[2] * 0.587 + +m[3] * 0.114); if (lum > 110) g.setAttribute('data-light', '1'); }
    if (s.closest('.band-cream') || s.querySelector('.band-cream')) g.setAttribute('data-light', '1');
    s.appendChild(g);
    return [s, g];
  });

  var geo = [];
  function measure() {
    var sy = window.scrollY || 0;
    geo = glow.map(function (p) {
      var r = p[0].getBoundingClientRect();
      return { top: r.top + sy, left: r.left, h: r.height };
    });
  }

  var raf = 0, mx = innerWidth / 2, my = innerHeight / 2;

  function draw() {
    raf = 0;
    var sy = window.scrollY || 0, vh = innerHeight;
    for (var i = 0; i < glow.length; i++) {
      var g = geo[i], el = glow[i][1];
      if (!g) continue;
      var top = g.top - sy;
      if (top + g.h < -100 || top > vh + 100) {
        if (el.__on) { el.style.opacity = 0; el.__on = 0; el.__v = ''; }
        continue;
      }
      var tx = mx - g.left, ty = my - top;
      var v = tx.toFixed(0) + ',' + ty.toFixed(0);
      if (el.__v === v) continue;
      el.__v = v;
      el.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
      if (!el.__on) { el.style.opacity = 1; el.__on = 1; }
    }
  }

  function move(e) {
    var p = e.touches ? e.touches[0] : e;
    if (!p) return;
    mx = p.clientX; my = p.clientY;
    if (!raf) raf = requestAnimationFrame(draw);
  }
  addEventListener('pointermove', move, { passive: true });
  addEventListener('touchmove', move, { passive: true });
  addEventListener('touchstart', move, { passive: true });

  measure();
  draw();
  addEventListener('resize', function () { measure(); draw(); });
  addEventListener('load', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { measure(); draw(); });
  setTimeout(function () { measure(); draw(); }, 1200);
  setTimeout(function () { measure(); draw(); }, 3200);
})();
