/* A 15 second ad, DOM only. Exposes __adSeek(ms) so a frame-accurate recording
   is possible, and __adStart/__adStop for the site. With data-lazy="1" it only
   runs while it is on screen. */
(function () {
  var root = document.getElementById('ad');
  if (!root) return;
  var items = [].slice.call(root.querySelectorAll('[data-in]')).map(function (el) {
    return { el: el, in: +el.dataset.in, out: +el.dataset.out };
  });
  var rule = root.querySelector('.ad-rule i');
  var glow = root.querySelector('.ad-glow');
  var DUR = 15000;
  var lazy = root.getAttribute('data-lazy') === '1';
  var t0 = null, manual = false, running = false, raf = 0, cur = 0;

  function eo(p) { return 1 - Math.pow(1 - p, 3); }
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }

  function seek(ms) {
    cur = ms;
    var rp = cl(ms / 900, 0, 1);
    rule.style.transform = 'scaleX(' + eo(rp).toFixed(4) + ')';
    rule.parentNode.style.opacity = (ms < 1400 ? 1 : Math.max(0, 1 - (ms - 1400) / 400)).toFixed(3);
    var g = 0;
    if (ms > 600 && ms < 8300) g = 0.55 + 0.45 * Math.sin(ms / 900);
    else if (ms >= 8300 && ms < 10000) g = 0.35 + 0.5 * Math.sin((ms - 8300) / 420);
    else if (ms >= 10000) g = 1;
    glow.style.opacity = (g * 0.9).toFixed(3);
    items.forEach(function (it) {
      if (!(ms >= it.in && ms < it.out)) { it.el.style.opacity = 0; return; }
      var p = eo(cl((ms - it.in) / 260, 0, 1));
      var isWord = it.el.classList.contains('ad-word');
      it.el.style.opacity = Math.min(1, p * 3).toFixed(3);
      it.el.style.transform = 'translate3d(0,' + ((1 - p) * (isWord ? 26 : 34)).toFixed(1) + 'px,0)';
    });
    root.classList.toggle('live', ms > 400 && ms < DUR - 200);
  }

  window.__adSeek = function (ms) { manual = true; running = false; cancelAnimationFrame(raf); stopSound(); seek(ms); };
  window.__adDur = DUR;

  /* sound: clicks on the cuts, generated here, nothing to download */
  var btn = document.getElementById('adSound');
  var ac = null, soundOn = false, nodes = [];
  /* one click per cut, and only where something is on screen: 8300 (the black
     pause) and 11400 (where the badge used to land) are gone */
  var CUTS = [[900,110,0.22],[2100,150,0.16],[3100,110,0.22],[4100,150,0.16],[4500,110,0.22],
              [4900,150,0.16],[5300,110,0.22],[5700,150,0.16],[6900,110,0.22],
              [10000,110,0.22],[12600,110,0.22]];
  function hit(when, freq, gain) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq, when);
    o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), when + 0.12);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain, when + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, when + 0.22);
    o.connect(g); g.connect(ac.destination);
    o.start(when); o.stop(when + 0.26);
    nodes.push(o);
  }
  function playSound(fromMs) {
    if (!soundOn) return;
    if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    stopSound();
    var base = ac.currentTime + 0.05;
    CUTS.forEach(function (c) {
      if (c[0] < fromMs) return;
      hit(base + (c[0] - fromMs) / 1000, c[1], c[2]);
    });
  }
  function stopSound() {
    nodes.forEach(function (o) { try { o.stop(); o.disconnect(); } catch (e) {} });
    nodes = [];
  }
  if (btn) {
    btn.addEventListener('click', function () {
      soundOn = !soundOn;
      btn.classList.toggle('on', soundOn);
      btn.querySelector('.ad-sound-txt').textContent = soundOn ? 'الصوت شغال' : 'صوت';
      if (soundOn) { if (running) playSound(cur); else { playSound(0); } }
      else stopSound();
    });
  }

  function loop(now) {
    if (!running) return;
    if (t0 === null) t0 = now;
    var t = now - t0;
    seek(t);
    if (t < DUR) raf = requestAnimationFrame(loop);
    else running = false;
  }
  function start() {
    if (running || manual) return;
    running = true; t0 = null;
    raf = requestAnimationFrame(loop);
    if (soundOn) playSound(0);
  }
  function stop(reset) {
    running = false;
    cancelAnimationFrame(raf);
    stopSound();
    if (reset) seek(0);
  }
  window.__adStart = start;
  window.__adStop = function () { stop(true); };

  if (/[?&]clean=1/.test(location.search)) root.classList.add('clean');
  seek(0);

  if (lazy) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.intersectionRatio >= 0.4) start();
          else if (!e.isIntersecting) stop(true);
        });
      }, { threshold: [0, 0.4] }).observe(root);
    } else { start(); }
    document.addEventListener('visibilitychange', function () { if (document.hidden) stop(false); else start(); });
  } else {
    requestAnimationFrame(loop);
  }
})();
