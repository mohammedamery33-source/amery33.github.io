/* The strip of tools under the hero: drifts on its own and whips with the scroll. */
(function () {
  var strip = document.getElementById('strip');
  if (!strip) return;
  var list = strip.querySelector('.tk-list');
  if (!list) return;
  strip.classList.add('tk-on');

  var x = 0, boost = 0, w = 0, last = null, visible = true, raf = 0;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function measure() {
    w = list.getBoundingClientRect().width;
    var need = Math.ceil((innerWidth * 2) / Math.max(120, w));
    need = Math.min(6, Math.max(2, need));
    var guard = 0;
    while (strip.children.length < need && guard++ < 8) {
      var c = list.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      strip.appendChild(c);
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden) { last = now; return; }
    if (last === null) last = now;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (reduce) { strip.style.transform = 'none'; return; }
    var speed = (isNarrow() ? 46 : 64) + boost;
    x -= speed * dt * Math.min(1.6, innerWidth / 1440);
    boost *= Math.pow(0.045, dt);
    if (w > 0 && -x >= w) x += w;
    strip.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0)';
  }

  function isNarrow() { return innerWidth <= 620; }

  function scrolled() {
    var y = window.scrollY || 0;
    document.body.classList.toggle('scrolled', y > 40);
  }
  addEventListener('scroll', scrolled, { passive: true });
  scrolled();

  var lastY = window.scrollY || 0;
  addEventListener('scroll', function () {
    var y = window.scrollY || 0;
    boost = Math.min(900, boost + Math.abs(y - lastY) * 2.4);
    lastY = y;
  }, { passive: true });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(strip);
  }
  addEventListener('resize', measure);
  measure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  raf = requestAnimationFrame(frame);
})();
