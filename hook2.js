/* The hook: a cursor types a welcome, wipes it, types his name, the name breaks
   into the four things he does (each arriving with its own motion), then the
   name travels back and lands exactly on the hero name. DOM only, no video. */
(function () {
  var host = document.getElementById('hk');
  if (!host) return;
  var nameEl = document.getElementById('hkName');
  var caret = document.getElementById('hkCaret');
  var words = ['hk1', 'hk2', 'hk3', 'hk4'].map(function (i) { return document.getElementById(i); });
  var heroName = document.querySelector('.hero .name') || document.querySelector('h1.name');
  var DUR = 5900;

  var HELLO = 'أهلاً بك';
  var NAME = 'محمد عَمري';

  var textNode = document.createTextNode('');
  nameEl.appendChild(textNode);
  nameEl.appendChild(caret);

  var nat = null, landed = false, manual = false;

  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function eo(p) { return 1 - Math.pow(1 - p, 3); }
  function ei(p) { return p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }

  // typed text timings
  /* even rhythm: every element gets its full time, and each beat clears before
     the next one starts. Roughly 5.9s end to end. */
  var T_HELLO = 0.12, HELLO_CPS = 0.070;                  // the welcome types
  var T_ERASE = T_HELLO + HELLO.length * HELLO_CPS + 0.18; // it holds, then wipes
  var ERASE_CPS = 0.050;                                   // one char at a time
  var T_NAME = T_ERASE + HELLO.length * ERASE_CPS + 0.08;  // beat, then the name types
  var NAME_CPS = 0.065;
  var T_WORDS = T_NAME + NAME.length * NAME_CPS + 0.30;    // it settles, then breaks
  var W_DUR = 0.40, W_GAP = 0.53;                          // same time each, same pause
  var T_WOUT = T_WORDS + 3 * W_GAP + W_DUR + 0.32;         // all four stand, then collapse
  var T_FLY = T_WOUT + 0.16;                               // name flies to the hero
  var T_FADE = T_FLY + 0.75;

  function typed(t) {
    if (t < T_HELLO) return '';
    if (t < T_ERASE) return HELLO.slice(0, Math.min(HELLO.length, Math.floor((t - T_HELLO) / HELLO_CPS) + 1));
    if (t < T_NAME) {
      var gone = Math.min(HELLO.length, Math.floor((t - T_ERASE) / ERASE_CPS) + 1);
      return HELLO.slice(0, HELLO.length - gone);
    }
    var n = Math.floor((t - T_NAME) / NAME_CPS) + 1;
    return NAME.slice(0, Math.min(NAME.length, n));
  }

  function measure() {
    var tr = nameEl.style.transform;
    nameEl.style.transform = 'none';
    var r = nameEl.getBoundingClientRect();
    nat = { x: r.left, y: r.top, w: r.width, h: r.height };
    nameEl.style.transform = tr;
  }

  function seek(ms) {
    var t = ms / 1000;

    // 1. type the welcome, wipe it, type the name
    var s = typed(t);
    if (textNode.nodeValue !== s) textNode.nodeValue = s;
    var typing = (t >= T_HELLO && t < T_NAME + NAME.length * NAME_CPS + 0.02);
    caret.style.opacity = typing ? (Math.floor(t * 14) % 2 ? '0.25' : '1') : '0';

    // 2. the name breaks into the four things he does
    var brk = cl((t - T_WORDS) / 0.10, 0, 1);
    var before = t < T_WORDS;
    nameEl.style.color = before ? '#e23a2e' : '#f2ede4';
    var nameOp = before ? 1 : (t < T_FLY - 0.06 ? 1 - brk : 1);
    nameEl.style.opacity = String(nameOp);

    var out = cl((t - T_WOUT) / 0.16, 0, 1);
    words.forEach(function (w, i) {
      var st = T_WORDS + i * W_GAP;
      var p = cl((t - st) / W_DUR, 0, 1);
      var op = (t >= st ? Math.min(1, p * 2.2) : 0) * (1 - out);
      w.style.opacity = String(op);
      w.style.visibility = op <= 0.01 ? 'hidden' : 'visible';
      var e = eo(p), ox = 0, oy = 0, sc = 1, rot = 0, bl = 0;
      if (i === 0) { ox = (1 - e) * 76; bl = (1 - e) * 7; }
      if (i === 1) { oy = (1 - e) * 46; sc = 0.94 + 0.06 * e; }
      if (i === 2) { sc = 0.60 + 0.40 * e; rot = (1 - e) * -5; }
      if (i === 3) { ox = (1 - e) * -76; bl = (1 - e) * 7; }
      oy += out * -16;
      sc *= (1 - 0.06 * out);
      w.style.transform = 'translate(' + ox.toFixed(1) + 'px,' + oy.toFixed(1) + 'px) scale(' + sc.toFixed(3) + ') rotate(' + rot.toFixed(2) + 'deg)';
      w.style.filter = bl > 0.06 ? 'blur(' + bl.toFixed(1) + 'px)' : 'none';
    });

    // 3. the name comes back, then lands on the hero name
    if (t >= T_FLY - 0.06) {
      if (!nat) measure();
      var land = ei(cl((t - T_FLY) / 0.75, 0, 1));
      var hr = heroName.getBoundingClientRect();
      var sc2 = hr.height / Math.max(1, nat.h);
      var dx = (hr.left + hr.width / 2) - (nat.x + nat.w / 2);
      var dy = (hr.top + hr.height / 2) - (nat.y + nat.h / 2);
      var s2 = 1 + (sc2 - 1) * land;
      var pop = 1 + 0.04 * Math.sin(Math.PI * land);
      nameEl.style.transform = 'translate(' + (dx * land).toFixed(2) + 'px,' + (dy * land).toFixed(2) + 'px) scale(' + (s2 * pop).toFixed(4) + ')';
    } else if (before) {
      nameEl.style.transform = 'none';
    } else {
      nameEl.style.transform = 'scale(' + (1 + 0.06 * brk).toFixed(3) + ')';
    }

    // 4. hand over to the real page
    var fade = cl((t - T_FADE) / 0.35, 0, 1);
    host.style.opacity = String(1 - fade);
    if (fade >= 1) {
      host.style.display = 'none';
      document.documentElement.classList.remove('hk-lock');
      if (!landed) { landed = true; if (window.ScrollTrigger) ScrollTrigger.refresh(); }
    }
  }

  window.__hookSeek = function (t) { manual = true; seek(t); };
  window.__hookDur = DUR;
  seek(0);
  measure();

  var t0 = null;
  function tick(now) {
    if (manual) return;
    if (t0 === null) t0 = now;
    var t = now - t0;
    seek(t);
    if (t < DUR + 500) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // skip: the first tap, click, key or wheel drops you straight into the site
  function skip() {
    if (host.style.display === 'none') return;
    manual = true;
    seek(1e6);
  }
  addEventListener('pointerdown', skip, { passive: true });
  addEventListener('keydown', skip);
  addEventListener('wheel', skip, { passive: true });
  addEventListener('resize', function () { nat = null; measure(); });
  setTimeout(function () {
    if (manual) return; // frame-accurate capture in progress: never auto-close
    if (host.style.display !== 'none') {
      host.style.opacity = '0';
      setTimeout(function () { host.style.display = 'none'; document.documentElement.classList.remove('hk-lock'); }, 400);
    }
  }, DUR + 1500);
})();
