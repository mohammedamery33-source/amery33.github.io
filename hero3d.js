/* The hero keychain: his own work hanging on real chains.
   three.js for the picture, Rapier for the physics. The charms are his four live
   sites (real screenshots, straight from assets/) plus his own logo plate.
   Nothing moves until the pointer comes near; at rest the whole bunch is asleep. */
(function () {
  var hero = document.querySelector('.hero');
  var canvas = document.getElementById('hc');
  if (!hero || !canvas) return;
  if (location.search.indexOf('no3d') > -1) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { canvas.style.display = 'none'; return; }
  if (!canvas.getContext) { canvas.style.display = 'none'; return; }

  var isPhone = matchMedia('(max-width: 620px)').matches;
  /* no hover, no fine pointer: a phone or a tablet. There is no pointer to chase
     the charms, so the bunch gets its own weather instead of falling asleep. */
  var touchOnly = isPhone || matchMedia('(hover: none)').matches || matchMedia('(pointer: coarse)').matches;
  var CHARMS = [
    { img: 'assets/miyar.jpg',   th: -54, z: -0.5, n: 3 },
    { img: 'assets/alatool.jpg', th: -27, z: -0.25, n: 4 },
    { logo: true,                th: 0,   z: 0.0,  n: 4 },
    { img: 'assets/awraq.jpg',   th: 27,  z: 0.25, n: 4 },
    { img: 'assets/aiprice.jpg', th: 54,  z: 0.5,  n: 3 }
  ];
  var RING_Y = isPhone ? 2.7 : 3.01, RING_R = isPhone ? 0.14 : 0.24, TOP = isPhone ? 3.74 : 3.78;
  var VH = isPhone ? 5.6 : 5.2;
  var DPR = Math.min(devicePixelRatio || 1, isPhone ? 1.5 : 2);
  var LINK_L = 0.09;

  var THREE, RAPIER, RBG, world, renderer, scene, camera, pmrem;
  var bodies = [], charms = [], chains = [], time = 0, last = 0, acc = 0;
  var running = false, visible = true, startedAt = 0, entranceDone = false;
  var pointer = { x: 0, y: 0, inside: false, nx: 0, ny: 0 };
  var ambT = 0, scrollPush = 0, touchTimer = 0, swayX = 0;
  var anchors = [], ringGroup = null;
  var raycaster, plane = null, v2 = null;

  var TEX = {};
  function loadTex(THREE, url) {
    if (TEX[url]) return TEX[url];
    var t = new THREE.TextureLoader().load(url);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    TEX[url] = t;
    return t;
  }

  function init() {
    Promise.all([
      import('./vendor3/three.module.min.js'),
      import('./vendor3/rapier.es.js'),
      import('./vendor3/RoundedBoxGeometry.js'),
      import('./vendor3/RoomEnvironment.js')
    ]).then(function (mods) {
      THREE = mods[0];
      RAPIER = mods[1];
      RBG = mods[2].RoundedBoxGeometry;
      var RoomEnvironment = mods[3].RoomEnvironment;
      return RAPIER.init().then(function () { build(RoomEnvironment); });
    }).catch(function (e) {
      canvas.style.display = 'none';
      if (window.console) console.warn('hero3d: off', e && (e.stack||e.message));
    });
  }

  function build(RoomEnvironment) {
    var w = hero.clientWidth, h = hero.clientHeight;
    if (!w || !h) return;

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(DPR);
    renderer.setSize(w, h, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setClearColor(0x0a0a0b, 0);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 100);
    var dist = (VH / 2) / Math.tan((35 / 2) * Math.PI / 180);
    camera.position.set(isPhone ? 0.6 : -3.3, TOP - VH / 2, dist);
    camera.position.y -= 1.4; /* entrance: rises into place */

    pmrem = new THREE.PMREMGenerator(renderer);
    var env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    scene.environmentIntensity = 1.0;

    var rim = new THREE.DirectionalLight(0xffffff, 1.9);
    rim.position.set(-6, 4.5, -8);
    rim.target.position.set(0, 2, 0);
    scene.add(rim, rim.target);
    var key = new THREE.DirectionalLight(0xfff4e8, 1.15);
    key.position.set(4, 7, 8);
    scene.add(key);
    var red = new THREE.PointLight(0xe23a2e, 6, 12, 2);
    red.position.set(-2.5, -0.6, 2.5);
    scene.add(red);

    world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    world.timestep = 1 / 60;

    buildRing();
    for (var i = 0; i < CHARMS.length; i++) buildCharm(CHARMS[i], i);

    raycaster = new THREE.Raycaster();
    plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    v2 = new THREE.Vector2();

    startedAt = performance.now();
    bindEvents();
    stepAndRender(true);
    running = true;
    requestAnimationFrame(loop);
  }

  var steel, dark, creamMat, linkMat;

  function mats() {
    if (steel) return;
    steel = new THREE.MeshStandardMaterial({ color: 0xc7ccd6, metalness: 1, roughness: 0.24 });
    linkMat = new THREE.MeshStandardMaterial({ color: 0x5c6068, metalness: 0.6, roughness: 0.62 });
    dark = new THREE.MeshStandardMaterial({ color: 0x15161a, metalness: 0.7, roughness: 0.34 });
    creamMat = new THREE.MeshStandardMaterial({ color: 0xf2ede4, metalness: 0.1, roughness: 0.42 });
  }

  function buildRing() {
    mats();
    ringGroup = new THREE.Group();
    var ring = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.035, 16, 64), steel);
    ring.position.set(0, RING_Y, 0);
    ringGroup.add(ring);
    /* the ring's own hanger: a short bar that leaves the top of the frame */
    var bar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.6, 10), steel);
    bar.position.set(0, RING_Y + 0.3, 0);
    ringGroup.add(bar);
    scene.add(ringGroup);
  }

  function attachPoint(th) {
    var a = (th - 90) * Math.PI / 180;
    return { x: Math.cos(a) * RING_R, y: RING_Y + Math.sin(a) * RING_R };
  }
  window.__hc = function () {
    return {
      bodies: bodies.length, charms: charms.length,
      pos: charms.map(function (c) { var t = c.body.translation(); return [+t.x.toFixed(4), +t.y.toFixed(4), +t.z.toFixed(4)]; }),
      awake: bodies.filter(function (b) { return !b.isSleeping(); }).length
    };
  };

  var G_TAGS = (1 << 16) | 1, G_CHAIN = (2 << 16) | 0, G_RING = (2 << 16) | 3;

  function dynBody(x, y, z) {
    var d = RAPIER.RigidBodyDesc.dynamic().setTranslation(x, y, z)
      .setLinearDamping(2.3).setAngularDamping(2.9).setCanSleep(true);
    return world.createRigidBody(d);
  }

  function buildCharm(c, i) {
    mats();
    var base = attachPoint(c.th);
    var hw = isPhone ? (c.logo ? 0.07 : 0.105) : (c.logo ? 0.15 : 0.2), hh = isPhone ? (c.logo ? 0.07 : 0.08) : (c.logo ? 0.15 : 0.15);

    var anchor = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(base.x, base.y, 0));
    anchors.push({ body: anchor, x: base.x, y: base.y });

    /* start ring */
    var startB = dynBody(base.x, base.y, 0);
    world.createCollider(RAPIER.ColliderDesc.ball(0.055).setDensity(5).setCollisionGroups(G_RING), startB);
    var startMesh = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.012, 8, 24), steel);
    startMesh.rotation.y = Math.PI / 2;
    scene.add(startMesh);
    world.createImpulseJoint(RAPIER.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), anchor, startB, true);

    /* links */
    var links = [];
    var prev = startB, prevAnchor = { x: 0, y: -0.09, z: 0 };
    var NL = isPhone ? Math.max(6, Math.round((c.n || 8) * 0.85)) : (c.n || 8);
    for (var k = 0; k < NL; k++) {
      var b = dynBody(base.x + 0.5, base.y, 0);
      world.createCollider(RAPIER.ColliderDesc.ball(0.05).setDensity(1).setCollisionGroups(G_CHAIN), b);
      world.createImpulseJoint(RAPIER.JointData.spherical(prevAnchor, { x: 0, y: 0, z: 0 }), prev, b, true);
      links.push(b);
      prev = b; prevAnchor = { x: 0, y: 0, z: 0 };
    }
    /* rope joints between links */
    for (var k2 = 1; k2 < links.length; k2++) {
      world.createImpulseJoint(RAPIER.JointData.rope(LINK_L, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }), links[k2 - 1], links[k2], true);
    }

    /* end ring + charm */
    var endB = dynBody(base.x, base.y, c.z);
    world.createCollider(RAPIER.ColliderDesc.ball(0.045).setDensity(4).setCollisionGroups(G_RING), endB);
    var endMesh = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.011, 8, 24), steel);
    endMesh.rotation.y = Math.PI / 2;
    scene.add(endMesh);
    world.createImpulseJoint(RAPIER.JointData.spherical({ x: 0, y: -0.07, z: 0 }, { x: 0, y: 0, z: 0 }), links[links.length - 1], endB, true);

    var body = dynBody(base.x, base.y, c.z);
    world.createCollider(RAPIER.ColliderDesc.cuboid(hw, hh, 0.045).setDensity(2.1).setCollisionGroups(G_TAGS), body);
    var off = hh + 0.09;
    world.createImpulseJoint(RAPIER.JointData.fixed(
      { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 },
      { x: 0, y: off, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }), endB, body, true);

    /* the picture: his real screenshot, or his own logo */
    var g = new THREE.Group();
    var frame = new THREE.Mesh(new RBG(hw * 2, hh * 2, 0.09, 3, 0.03), c.logo ? creamMat : dark);
    g.add(frame);
    var tex = loadTex(THREE, c.logo ? 'brand/apple-touch-icon.png' : c.img);
    var screenMat = new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.42, metalness: 0.04,
      emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: c.logo ? 0.1 : 0.16
    });
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(hw * 2 - (c.logo ? 0.12 : 0.055), hh * 2 - (c.logo ? 0.12 : 0.055)), screenMat);
    screen.position.z = 0.046;
    g.add(screen);
    var loop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 20), steel);
    loop.position.set(0, hh + 0.02, 0);
    loop.rotation.y = Math.PI / 2;
    g.add(loop);
    scene.add(g);

    /* the fan: a small constant outward force, like a real bunch of keys */
    var a = (c.th - 90) * Math.PI / 180;
    body.userData = { fx: Math.cos(a) * 0.9, fy: Math.sin(a) * 0.9 };

    /* one instanced mesh per chain */
    var linkGeo = new THREE.TorusGeometry(0.052, 0.0115, 6, 18);
    linkGeo.rotateX(Math.PI / 2);
    linkGeo.scale(1, 1.4, 1);
    var inst = new THREE.InstancedMesh(linkGeo, linkMat, NL);
    inst.frustumCulled = false;
    scene.add(inst);

    charms.push({ body: body, group: g, hw: hw, hh: hh });
    chains.push({ links: links, mesh: inst, start: startB, end: endB, startMesh: startMesh, endMesh: endMesh, dirs: [] });
    bodies.push(startB, endB, body);
    for (var m = 0; m < links.length; m++) bodies.push(links[m]);
  }

  var tmpA = null, tmpB = null, tmpQ = null, tmpM = null, UP = null, smooth = [];
  function ensureTemps() {
    if (tmpA) return;
    tmpA = new THREE.Vector3(); tmpB = new THREE.Vector3();
    tmpQ = new THREE.Quaternion(); tmpM = new THREE.Matrix4(); UP = new THREE.Vector3(0, 1, 0);
  }

  function syncMeshes(dt) {
    ensureTemps();
    var i, j, ch, b, p;
    for (i = 0; i < charms.length; i++) {
      b = charms[i].body;
      p = b.translation();
      charms[i].group.position.set(p.x, p.y, p.z);
      var q = b.rotation();
      charms[i].group.quaternion.set(q.x, q.y, q.z, q.w);
    }
    for (i = 0; i < chains.length; i++) {
      ch = chains[i];
      ch.startMesh.position.copy(ch.start.translation());
      ch.endMesh.position.copy(ch.end.translation());
      for (j = 0; j < ch.links.length; j++) {
        var t = ch.links[j].translation();
        tmpA.set(t.x, t.y, t.z);
        var nb = j < ch.links.length - 1 ? ch.links[j + 1].translation() : (j > 0 ? ch.links[j - 1].translation() : ch.start.translation());
        tmpB.set(nb.x, nb.y, nb.z);
        var d = j < ch.links.length - 1 ? tmpB.sub(tmpA) : tmpA.clone().sub(tmpB);
        if (d.lengthSq() < 1e-8) d.set(0, -1, 0);
        d.normalize();
        if (!smooth[i]) smooth[i] = [];
        if (!smooth[i][j]) smooth[i][j] = d.clone();
        else smooth[i][j].lerp(d, Math.min(1, 10 * dt)).normalize();
        tmpQ.setFromUnitVectors(UP, smooth[i][j]);
        var twist = new THREE.Quaternion().setFromAxisAngle(UP, (j * 16 + (j % 2 ? 90 : 0)) * Math.PI / 180);
        tmpQ.multiply(twist);
        tmpM.compose(tmpA, tmpQ, { x: 1, y: 1, z: 1 });
        ch.mesh.setMatrixAt(j, tmpM);
      }
      ch.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  var IDENT = null;
  function keepUpright(dt) {
    ensureTemps();
    if (!IDENT) IDENT = new THREE.Quaternion();
    var lim = 15 * Math.PI / 180;
    for (var i = 0; i < charms.length; i++) {
      var b = charms[i].body;
      if (b.isSleeping()) continue;
      var q = b.rotation(), tq = new THREE.Quaternion(q.x, q.y, q.z, q.w);
      tmpB.set(0, 0, 1).applyQuaternion(tq);
      var yaw = Math.atan2(tmpB.x, tmpB.z);
      if (yaw > lim) yaw = lim; else if (yaw < -lim) yaw = -lim;
      var target = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
      tq.slerp(target, 0.12);
      b.setRotation({ x: tq.x, y: tq.y, z: tq.z, w: tq.w }, false);
      var av = b.angvel();
      b.setAngvel({ x: av.x * 0.6, y: av.y * 0.6, z: av.z * 0.6 }, false);
    }
  }

  var P = null;
  function pushPointer(dt) {
    if (!pointer.inside) return;
    if (!P) P = new THREE.Vector3();
    v2.set(pointer.nx, pointer.ny);
    raycaster.setFromCamera(v2, camera);
    if (!raycaster.ray.intersectPlane(plane, P)) return;
    var R = 1.7;
    for (var i = 0; i < charms.length; i++) {
      var b = charms[i].body;
      var t = b.translation();
      var dx = t.x - P.x, dy = t.y - P.y, dz = t.z - P.z;
      var d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d <= 0.001 || d > R) continue;
      var k = 5.2 * (1 - d / R) * (1 - d / R) * dt / d;
      b.applyImpulse({ x: dx * k, y: dy * k, z: dz * k }, true);
    }
  }

  function stepAndRender(force) {
    if (!world) return;
    var now = performance.now();
    var dt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60;
    last = now;
    if (!startedAt) startedAt = now;
    var el = (now - startedAt) / 1000;

    /* entrance: the camera rises while the charms float, then they drop */
    var baseY = TOP - VH / 2;
    if (el < 1.9) {
      var p = Math.max(0, Math.min(1, (el - 0.15) / 1.5));
      var e = p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI / 3)) + 1;
      camera.position.y = baseY - 1.4 + 1.4 * e;
      setGravity(p >= 1 ? 1 : -0.25);
      if (p >= 1) entranceDone = true;
    } else if (!entranceDone) {
      camera.position.y = baseY; setGravity(1); entranceDone = true;
    }

    if (touchOnly && el > 3.2) idleSway(el);

    acc += dt;
    var steps = 0;
    while (acc >= 1 / 60 && steps < 4) {
      pushPointer(1 / 60);
      for (var i = 0; i < charms.length; i++) {
        var b = charms[i].body;
        if (!b.isSleeping() && el < 3.2) {
          b.resetForces(false);
          b.addForce({ x: b.userData.fx, y: b.userData.fy, z: 0 }, false);
        }
      }
      world.step();
      acc -= 1 / 60; steps++;
    }
    if (acc > 0.25) acc = 0;
    keepUpright(dt);
    syncMeshes(dt);
    renderer.render(scene, camera);
  }

  /* A phone has no pointer to push the charms, so on touch screens the whole bunch
     sways from the ring: the ring and every hanger move together, which keeps the
     exact fan he sees at rest and reads as a real keychain in a light draught.
     Scrolling pushes the swing further and it eases back. */
  function idleSway(el) {
    var target = Math.sin(el * 0.82) * 0.13 + Math.sin(el * 1.57 + 1.1) * 0.035 + scrollPush;
    scrollPush *= 0.92;
    if (Math.abs(scrollPush) < 0.002) scrollPush = 0;
    swayX += (target - swayX) * 0.06;
    if (ringGroup) ringGroup.position.x = swayX;
    for (var i = 0; i < anchors.length; i++) {
      anchors[i].body.setTranslation({ x: anchors[i].x + swayX, y: anchors[i].y, z: 0 }, true);
    }
    for (var j = 0; j < charms.length; j++) charms[j].body.wakeUp();
  }

  function setGravity(s) {
    for (var i = 0; i < bodies.length; i++) bodies[i].setGravityScale(s, true);
  }

  function loop() {
    if (running && visible && !document.hidden) stepAndRender(false);
    requestAnimationFrame(loop);
  }

  function bindEvents() {
    addEventListener('pointermove', function (e) {
      var r = canvas.getBoundingClientRect();
      if (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right) { pointer.inside = false; return; }
      pointer.inside = true;
      pointer.nx = ((e.clientX - r.left) / r.width) * 2 - 1;
      pointer.ny = -((e.clientY - r.top) / r.height) * 2 + 1;
    }, { passive: true });

    /* a finger on the charms pushes them exactly like the pointer does */
    function touchAt(t) {
      if (!t) return;
      var r = canvas.getBoundingClientRect();
      if (t.clientY < r.top - 20 || t.clientY > r.bottom + 20) return;
      pointer.inside = true;
      pointer.nx = ((t.clientX - r.left) / r.width) * 2 - 1;
      pointer.ny = -((t.clientY - r.top) / r.height) * 2 + 1;
      clearTimeout(touchTimer);
      touchTimer = setTimeout(function () { pointer.inside = false; }, 700);
    }
    addEventListener('touchstart', function (e) { touchAt(e.touches[0]); }, { passive: true });
    addEventListener('touchmove', function (e) { touchAt(e.touches[0]); }, { passive: true });

    addEventListener('scroll', function () {
      if (!touchOnly) return;
      scrollPush = Math.max(-0.3, Math.min(0.3, scrollPush + (lastY2 - (window.scrollY || 0)) * 0.0015));
      lastY2 = window.scrollY || 0;
    }, { passive: true });
    lastY2 = window.scrollY || 0;

    addEventListener('resize', resize);
    if (window.ResizeObserver) new ResizeObserver(resize).observe(hero);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0 }).observe(hero);
    }
  }

  var lastY2 = 0;
  var rt = 0;
  function resize() {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (!renderer) return;
      var w = hero.clientWidth, h = hero.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      camera.position.z = (VH / 2) / Math.tan((35 / 2) * Math.PI / 180);
      camera.position.y = TOP - VH / 2;
      entranceDone = true;
    }, 120);
  }

  function start() { if (!renderer && !world) init(); }
  if (document.readyState === 'complete') setTimeout(start, 900);
  else addEventListener('load', function () { setTimeout(start, 900); });
})();
