/* The live strip: his four sites sit on a track, then fly into the sentence as
   you scroll into it, and go back up onto the track when you scroll back.
   FLIP: measure both boxes, move with transform only. */
(function () {
  var fly = document.getElementById('fly');
  if (!fly) return;
  var slots = [].slice.call(fly.querySelectorAll('.fly-slot'));
  var arHoles = [].slice.call(fly.querySelectorAll('.ar .fly-hole'));
  var enHoles = [].slice.call(fly.querySelectorAll('.en .fly-hole'));
  var holes = arHoles;
  var clips = [].slice.call(fly.querySelectorAll('.fly-clip'));
  var sentence = fly.querySelector('.fly-sentence');
  var play = fly.querySelector('.fly-play');
  if (!sentence || !clips.length || arHoles.length !== clips.length) return;

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var inSentence = false, busy = false, targets = [];
  var hasGSAP = typeof window.gsap !== 'undefined';

  slots.forEach(function (s) {
    var img = s.querySelector('img');
    if (!img) return;
    var g = document.createElement('span');
    g.className = 'fly-ghost';
    var im = document.createElement('img');
    im.src = img.getAttribute('src'); im.alt = '';
    g.appendChild(im);
    s.appendChild(g);
  });

  function measure() {
    holes = document.documentElement.lang === 'en' ? enHoles : arHoles;
    /* on a phone the slots are small, so the clip fills its hole almost edge to
       edge; otherwise it reads as a thumbnail instead of his work */
    var fill = innerWidth <= 620 ? 0.97 : 0.9;
    targets = clips.map(function (c, i) {
      var sr = slots[i].getBoundingClientRect();
      var hr = holes[i].getBoundingClientRect();
      var sc = Math.min(hr.width / sr.width, hr.height / sr.height) * fill;
      var senBox = sentence.getBoundingClientRect();
      return {
        x: (hr.left + hr.width / 2) - (sr.left + sr.width / 2),
        y: (hr.top + hr.height / 2) - (sr.top + sr.height / 2),
        drop: (senBox.bottom + 26) - (sr.top + sr.height / 2),
        s: sc
      };
    });
  }

  function mark(on) {
    holes.forEach(function (h) { h.classList.toggle('on', on); });
  }

  function toSentence(instant) {
    if (busy || inSentence) return;
    busy = true; inSentence = true; mark(true);
    measure();
    clips.forEach(function (c, i) {
      var t = targets[i];
      if (instant || !hasGSAP) {
        c.style.transform = 'translate(' + t.x + 'px,' + t.y + 'px) scale(' + t.s + ')';
        c.style.zIndex = 3;
        return;
      }
      var ang = (i % 2 ? -1 : 1) * (7 + i * 2);
      /* come up from the empty space under the sentence, then rise into the slot
         so no frame of the path crosses a word */
      var drop = targets[i].drop;
      gsap.timeline()
        .to(c, { x: t.x, y: drop, scale: t.s, duration: 0.85, ease: 'power2.inOut' }, i * 0.09)
        .to(c, { y: t.y, duration: 0.6, ease: 'power2.out' }, i * 0.09 + 0.85)
        .to(c, { rotation: ang, duration: 0.4, ease: 'power2.in' }, i * 0.09)
        .to(c, { rotation: 0, duration: 0.6, ease: 'power2.out' }, i * 0.09 + 0.4);
      c.style.zIndex = 3;
    });
    setTimeout(function () { busy = false; }, reduce ? 0 : 1350);
  }

  function toTrack(instant) {
    if (busy || !inSentence) return;
    busy = true; inSentence = false; mark(false);
    clips.forEach(function (c, i) {
      if (instant || !hasGSAP) {
        c.style.transform = 'translate(0,0) scale(1)';
        c.style.zIndex = 1;
        return;
      }
      gsap.timeline()
        .to(c, { x: 0, y: 0, scale: 1, duration: 1.05, ease: 'power2.inOut' }, i * 0.05)
        .to(c, { rotation: (i % 2 ? 1 : -1) * 5, duration: 0.4, ease: 'power2.in' }, i * 0.05)
        .to(c, { rotation: 0, duration: 0.6, ease: 'power2.out' }, i * 0.05 + 0.4);
      c.style.zIndex = 1;
    });
    setTimeout(function () { busy = false; }, reduce ? 0 : 1150);
  }

  function sentenceOnScreen() {
    var r = sentence.getBoundingClientRect();
    return r.top < innerHeight - 40 && r.bottom > 80;
  }

  var lastY = window.scrollY || 0;
  function onScroll() {
    var y = window.scrollY || 0;
    var dy = y - lastY;
    lastY = y;
    if (play) {
      var br = fly.getBoundingClientRect();
      var p = Math.max(0, Math.min(1, (innerHeight * 0.8 - br.top) / Math.max(1, br.height)));
      play.style.insetInlineStart = (p * 96) + '%';
    }
    if (Math.abs(dy) < 1) return;
    if (!sentenceOnScreen()) return;
    if (dy > 0) toSentence(reduce);
    else toTrack(reduce);
  }

  var st = 0;
  addEventListener('scroll', function () {
    clearTimeout(st);
    st = setTimeout(onScroll, 40);
  }, { passive: true });

  var rt = 0;
  addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      measure();
      if (inSentence) {
        clips.forEach(function (c, i) {
          var t = targets[i];
          c.style.transform = 'translate(' + t.x + 'px,' + t.y + 'px) scale(' + t.s + ')';
        });
      }
    }, 150);
  });

  measure();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
})();
