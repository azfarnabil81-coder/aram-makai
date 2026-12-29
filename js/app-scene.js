/* =========================================================
   Aram Makai – 3D view controller
   Scroll-driven camera, table picking, seated look-around
   view and dishes appearing on the table.
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D;
  const V = (window.AMView = {});

  let renderer, scene, camera, clock;
  let world = {};
  let floors = [], tableList = [];   // from the store
  let views = {}, active = null;     // built floors by id; the floor the guest picked
  let shown = null, tables = null;   // the floor on screen and its tables
  let lift = 0;                      // camera height added for upper floors
  let mode = 'story';            // story | picking | moving | seated
  let progress = 0, target = 0;
  let hovered = null, states = {};
  let seated = null;             // { item, seat, eye, yaw0, pitch0 }
  let yaw = 0, pitch = 0, fov = 58;
  let tween = null, recenter = false;
  let dishes = null;
  const mouse = new T.Vector2(), ray = new T.Raycaster();
  const STATE_COL = { free: 0x5fd39a, taken: 0xef5d5d, closed: 0x6a6a6a, small: 0xd2a84a };

  /* camera keyframes: p = scroll progress */
  const KEYS = [
    { p: 0.00, pos: [0, 1.7, 60], look: [0, 3.4, 0] },
    { p: 0.22, pos: [-2.6, 2.3, 38], look: [0, 4.2, -20] },
    { p: 0.45, pos: [2.0, 2.1, 12], look: [0, 5.2, -20] },
    { p: 0.64, pos: [0, 1.9, -11], look: [0, 2.4, -26] },
    { p: 0.78, pos: [0, 1.95, -22.8], look: [0, 1.4, -33] },
    { p: 1.00, pos: [0, 15.5, -25.2], look: [0, 0, -33.4] }
  ];
  const posCurve = new T.CatmullRomCurve3(KEYS.map(k => new T.Vector3(...k.pos)), false, 'catmullrom', 0.3);
  const lookCurve = new T.CatmullRomCurve3(KEYS.map(k => new T.Vector3(...k.look)), false, 'catmullrom', 0.3);

  function curveT(p) {
    p = Math.min(1, Math.max(0, p));
    for (let i = 0; i < KEYS.length - 1; i++) {
      if (p <= KEYS[i + 1].p) {
        const u = (p - KEYS[i].p) / (KEYS[i + 1].p - KEYS[i].p);
        const s = u * u * (3 - 2 * u); // ease inside each leg
        return (i + s) / (KEYS.length - 1);
      }
    }
    return 1;
  }
  function pathAt(p) { const t = curveT(p); return { pos: posCurve.getPoint(t), look: lookCurve.getPoint(t) }; }

  /* ---------- init ---------- */
  V.init = function (canvas, data) {
    Q = AM.R.Q;
    renderer = new T.WebGLRenderer({ canvas, antialias: Q.antialias, powerPreference: 'high-performance' });
    dpr = Math.min(window.devicePixelRatio || 1, Q.maxDpr);
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = Q.shadows;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.physicallyCorrectLights = false;
    AM.R.initEnv(renderer); // reflections for plates, glasses, cutlery and sauces

    scene = new T.Scene();
    scene.fog = new T.FogExp2(0x0a0b14, 0.0105);
    camera = new T.PerspectiveCamera(fov, window.innerWidth / window.innerHeight, 0.02, 900);
    clock = new T.Clock();

    scene.add(new T.AmbientLight(0x6070a0, 0.32));
    const moon = new T.DirectionalLight(0x8ea0ff, 0.35); moon.position.set(-40, 80, -60); scene.add(moon);
    scene.add(new T.HemisphereLight(0x2a3050, 0x140c08, 0.35));

    world.street = AM.buildStreet(scene);
    world.rest = AM.buildRestaurant(scene);
    // merge the static street + restaurant into one mesh per material (hundreds fewer draw calls)
    scene.add(AM.R.mergeByMaterial(scene, { skip: o => o.userData.dynamic || o.isLight, remove: true }));

    // the one real candle light (moves to the selected table)
    world.candleLight = new T.PointLight(0xffa64a, 0, 2.6, 1.8);
    scene.add(world.candleLight);
    // warm pendant spotlight over the chosen table – casts soft food shadows
    world.spot = new T.SpotLight(0xffd7a3, 0, 6, 0.62, 0.75, 1.2);
    world.spot.castShadow = Q.shadows; // smooth mode relies on the soft contact shadows instead
    world.spot.shadow.mapSize.set(1024, 1024);
    world.spot.shadow.camera.near = 1; world.spot.shadow.camera.far = 4;
    world.spot.shadow.bias = -0.0002; world.spot.shadow.normalBias = 0.004;
    world.spot.visible = false;
    scene.add(world.spot, world.spot.target);

    V.setLayout(data);
    fitOverhead();
    const s = pathAt(0); camera.position.copy(s.pos); camera.lookAt(s.look);

    window.addEventListener('resize', onResize);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);
    canvas.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKey);
    renderer.setAnimationLoop(loop);
  };

  /* ---------- floors ---------- */
  function elevation(i) { return floors[i].style === 'rooftop' && i > 0 ? Math.max(i * AM.FLOOR_H, AM.ROOF_Y) : i * AM.FLOOR_H; }

  // floors are built the first time they are looked at
  function viewOf(id) {
    if (views[id]) return views[id];
    const i = floors.findIndex(f => f.id === id), f = floors[i], y = elevation(i);
    const root = new T.Group(); root.position.y = y; root.visible = false;
    const t = AM.buildTables(tableList.filter(x => x.floor === id), { pendants: i === 0 || f.style !== 'rooftop' });
    root.add(t.root);
    const shell = i > 0 ? AM.buildFloorShell(f.style, i < floors.length - 1) : null; // the ground floor room is part of the street scene
    if (shell) root.add(shell);
    scene.add(root); root.updateMatrixWorld(true);
    const v = views[id] = { id, index: i, y, style: i > 0 ? f.style : 'indoor', root, tables: t, shell };
    paintStates(v);
    return v;
  }

  function show(id) {
    if (shown && shown.id === id) return;
    if (shown) shown.root.visible = false;
    shown = viewOf(id); shown.root.visible = true; tables = shown.tables;
    hovered = null; V.onHover && V.onHover(null);
    const roof = shown.style === 'rooftop';
    world.rest.interior.lights.forEach(l => { l.position.y = shown.y + (roof ? 3.4 : 4.4); l.intensity = roof ? 0.95 : 1.7; });
  }

  /* data: { floors, tables } – called at start and whenever the admin changes something */
  V.setLayout = function (data) {
    const sitting = seated && seated.item.id;
    Object.values(views).forEach(v => { scene.remove(v.root); disposeTree(v.root); });
    views = {}; shown = null; tables = null;
    floors = data.floors; tableList = data.tables;
    if (!floors.some(f => f.id === active)) active = floors[0].id;
    show(mode === 'story' ? floors[0].id : active);
    if (sitting) {
      const again = tables.items.find(i => i.id === sitting);
      if (!again) { V.standUp(); return; }
      seated.item = again; dressForSeated(true);
    }
  };

  /* switch the floor being picked from; the camera glides up or down to it */
  V.showFloor = function (id) {
    if (!floors.some(f => f.id === id)) return;
    active = id;
    if (mode === 'picking') show(id);
  };
  V.getFloor = () => active;

  function dressForSeated(on) {
    tables.items.forEach(t => { t.pendant.visible = on; t.ring.visible = !on; t.pool.visible = !on; t.label.visible = !on; if (!on) t.seats.forEach(x => x.setting.visible = true); });
    if (shown.shell) shown.shell.userData.beams.visible = on;
  }

  V.setStates = function (map) {
    states = map || {};
    Object.values(views).forEach(paintStates);
  };
  function paintStates(v) {
    v.tables.items.forEach(it => {
      const st = states[it.id] || 'free';
      const col = STATE_COL[st] || STATE_COL.free;
      it.ring.material.color.setHex(col);
      it.pool.material.color.setHex(col);
      it.ring.material.opacity = st === 'closed' ? 0.4 : 0.85;
      it.state = st;
    });
  }

  V.setScrollProgress = function (p) { target = p; };
  V.getMode = () => mode;

  /* ---------- picking ---------- */
  function setMouse(e) {
    const r = renderer.domElement.getBoundingClientRect();
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
  }
  function pick() {
    if (!tables) return null;
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(tables.items.map(i => i.hit), false);
    return hits.length ? tables.items.find(i => i.hit === hits[0].object) : null;
  }
  V.highlight = function (id) {
    hovered = id ? tables.items.find(i => i.id === id) || null : null;
  };

  let dragging = false, lastX = 0, lastY = 0, downX = 0, downY = 0;
  function onPointerMove(e) {
    setMouse(e);
    if (mode === 'picking') {
      const it = pick();
      if ((it && it.id) !== (hovered && hovered.id)) {
        hovered = it;
        V.onHover && V.onHover(it ? it.id : null, e.clientX, e.clientY);
      } else if (it) V.onHover && V.onHover(it.id, e.clientX, e.clientY);
      renderer.domElement.style.cursor = it ? 'pointer' : 'default';
    }
    if (mode === 'seated' && dragging) {
      recenter = false;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      yaw -= dx * 0.0045; pitch -= dy * 0.0035;
      pitch = Math.max(-1.1, Math.min(0.75, pitch));
      lastX = e.clientX; lastY = e.clientY;
      V.onLook && V.onLook();
    }
  }
  function onPointerDown(e) {
    downX = lastX = e.clientX; downY = lastY = e.clientY;
    if (mode === 'seated') { dragging = true; renderer.domElement.setPointerCapture && renderer.domElement.setPointerCapture(e.pointerId); }
  }
  function onPointerUp(e) {
    dragging = false;
    if (mode === 'picking' && e.target === renderer.domElement && Math.hypot(e.clientX - downX, e.clientY - downY) < 6) {
      setMouse(e);
      const it = pick();
      if (it) V.onTableClick && V.onTableClick(it.id);
    }
  }
  function onWheel(e) {
    if (mode !== 'seated') return;
    e.preventDefault();
    fov = Math.max(30, Math.min(75, fov + e.deltaY * 0.03));
  }
  function onKey(e) {
    if (mode !== 'seated') return;
    if (e.key === 'ArrowLeft') yaw += 0.08;
    if (e.key === 'ArrowRight') yaw -= 0.08;
    if (e.key === 'ArrowUp') pitch = Math.min(0.75, pitch + 0.06);
    if (e.key === 'ArrowDown') pitch = Math.max(-1.1, pitch - 0.06);
  }

  /* ---------- seated view ---------- */
  function lookQuat(from, to) {
    const m = new T.Matrix4().lookAt(from, to, new T.Vector3(0, 1, 0));
    return new T.Quaternion().setFromRotationMatrix(m);
  }

  V.sitAt = function (id) {
    const data = tableList.find(t => t.id === id);
    if (!data) return;
    active = data.floor; show(active);
    const it = tables.items.find(i => i.id === id), base = shown.y;
    const c = it.group.getWorldPosition(new T.Vector3());
    // indoors: back to the wall, looking into the room. Rooftop: facing the street and the lights
    let best = it.seats[0], bestD = -1;
    it.seats.forEach(s => { const d = shown.style === 'rooftop' ? 9 - s.z : Math.hypot(c.x + s.x, c.z + s.z - AM.ROOM_Z); if (d > bestD) { bestD = d; best = s; } });
    const dir = new T.Vector3(-best.x, 0, -best.z).normalize();
    const eye = new T.Vector3(c.x + best.x, base + 1.2, c.z + best.z).addScaledVector(dir, 0.12);
    const look = new T.Vector3(c.x, base + 0.62, c.z).addScaledVector(dir, 0.35);
    const d = look.clone().sub(eye);
    const yaw0 = Math.atan2(-d.x, -d.z), pitch0 = Math.atan2(d.y, Math.hypot(d.x, d.z));
    seated = { item: it, seat: best, eye, yaw0, pitch0, dir };
    yaw = 0; pitch = 0; fov = 58;
    dressForSeated(true);
    const cp = it.candle.getWorldPosition(new T.Vector3());
    world.candleLight.position.copy(cp).add(new T.Vector3(0, 0.38, 0));
    world.spot.position.set(c.x, base + 2.78, c.z);
    world.spot.target.position.set(c.x, base + it.top, c.z);
    world.spot.target.updateMatrixWorld();
    world.spot.visible = true;
    startTween(eye, lookQuat(eye, look), 1.8, () => { mode = 'seated'; V.onSeated && V.onSeated(it.id); });
  };

  V.standUp = function (cb) {
    V.clearDishes();
    const s = pathAt(1);
    lift = shown.y; s.pos.y += lift; s.look.y += lift;
    seated = null;
    world.candleLight.intensity = 0;
    world.spot.visible = false; world.spot.intensity = 0;
    dressForSeated(false);
    startTween(s.pos, lookQuat(s.pos, s.look), 1.5, () => { mode = 'picking'; fov = 58; V.onMode && V.onMode('picking'); cb && cb(); });
  };

  function startTween(pos, quat, dur, done) {
    mode = 'moving';
    tween = { fromP: camera.position.clone(), fromQ: camera.quaternion.clone(), toP: pos.clone(), toQ: quat, t: 0, dur, done, fromFov: camera.fov };
  }

  /* ---------- dishes on the table ---------- */
  V.clearDishes = function () {
    if (dishes) { scene.remove(dishes.group); disposeTree(dishes.group); dishes = null; }
    if (seated) seated.item.seats.forEach(x => x.setting.visible = true);
  };

  V.showDishes = function (items) {
    if (!seated) return;
    V.clearDishes();
    if (!items || !items.length) return;
    const it = seated.item, s = seated.seat;
    const group = new T.Group();
    it.group.getWorldPosition(group.position);
    const dirOut = new T.Vector2(s.x, s.z).normalize(); // centre -> guest
    const inset = Math.min(0.34, (it.data.shape === 'round' ? it.half.r : (Math.abs(s.x) > Math.abs(s.z) ? it.half.x : it.half.z)) - 0.17);
    const y = it.top + 0.0015;
    const list = [];
    it.seats.forEach(x => x.setting.visible = false);
    items.forEach((item, i) => {
      const g = AM.buildFood(item);
      let a = 0, r = inset;
      if (i > 0) {
        const k = i - 1, side = k % 2 ? -1 : 1, step = Math.floor(k / 2);
        a = side * (0.95 + step * 0.75); r = Math.max(0.24, inset * 0.95);
      }
      const ca = Math.cos(a), sa = Math.sin(a);
      const dx = dirOut.x * ca - dirOut.y * sa, dz = dirOut.x * sa + dirOut.y * ca;
      g.position.set(dx * r, y, dz * r);
      g.rotation.y = Math.atan2(dx, dz) + Math.PI;
      const scale = items.length > 1 ? (i === 0 ? 1 : 0.85) : 1.15;
      g.userData = { scale, delay: i * 0.18, t: 0, spin: items.length === 1 };
      g.scale.setScalar(0.0001);
      group.add(g); list.push(g);
    });
    scene.add(group);
    dishes = { group, list };
    // turn the gaze back to your own plate
    recenter = true;
  };

  /* ---------- loop ---------- */
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function backOut(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

  /* adaptive resolution: if the laptop can't keep ~45 fps, render fewer pixels; raise again when smooth */
  let Q = null, dpr = 1, fpsT = 0, fpsN = 0, goodRuns = 0, trial = null, floor = 0;
  function adapt(raw) {
    if (raw > 0.5) { fpsT = 0; fpsN = 0; return; } // tab was hidden – ignore
    fpsT += raw; fpsN++;
    if (fpsT < 1.5) return;
    const fps = fpsN / fpsT, maxDpr = Math.min(window.devicePixelRatio || 1, Q.maxDpr);
    fpsT = 0; fpsN = 0;
    // a lower resolution that did not make frames faster (e.g. battery saver caps at 30) is undone and not tried again
    if (trial) { if (fps < trial.fps * 1.08) { dpr = trial.dpr; renderer.setPixelRatio(dpr); floor = dpr; } trial = null; V.fps = Math.round(fps); return; }
    if (fps < 42 && dpr > Math.max(Q.minDpr, floor) + 0.01) { trial = { dpr, fps }; dpr = Math.max(Q.minDpr, floor, dpr - 0.15); renderer.setPixelRatio(dpr); goodRuns = 0; }
    else if (fps > 57 && dpr < maxDpr - 0.01) { if (++goodRuns >= 3) { dpr = Math.min(maxDpr, dpr + 0.1); renderer.setPixelRatio(dpr); goodRuns = 0; } }
    else goodRuns = 0;
    V.fps = Math.round(fps);
  }
  V.stats = () => ({ tier: Q.tier, dpr: +dpr.toFixed(2), fps: V.fps, cpuMs: +(V.cpuMs || 0).toFixed(1), calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries });
  V.quality = () => Q;

  function loop() {
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05), time = clock.elapsedTime;
    adapt(raw);

    if (mode === 'story' || mode === 'picking') {
      progress += (target - progress) * (1 - Math.exp(-dt * 3.2));
      const s = pathAt(progress);
      lift += ((mode === 'picking' ? shown.y : 0) - lift) * (1 - Math.exp(-dt * 4));
      s.pos.y += lift; s.look.y += lift;
      camera.position.copy(s.pos);
      if (mode === 'picking') camera.position.x += mouse.x * 0.35;
      camera.lookAt(s.look);
      const newMode = progress > 0.985 ? 'picking' : 'story';
      if (newMode !== mode) {
        mode = newMode;
        show(mode === 'picking' ? active : floors[0].id); // the walk in from the street is always at ground level
        V.onMode && V.onMode(mode);
      }
      V.onProgress && V.onProgress(progress);
    } else if (mode === 'moving' && tween) {
      tween.t += dt / tween.dur;
      const k = ease(Math.min(1, tween.t));
      camera.position.lerpVectors(tween.fromP, tween.toP, k);
      // lift a little in the middle so we glide over chairs
      camera.position.y += Math.sin(k * Math.PI) * 0.8;
      camera.quaternion.slerpQuaternions(tween.fromQ, tween.toQ, k);
      if (tween.t >= 1) { const d = tween.done; tween = null; d && d(); }
    } else if (mode === 'seated' && seated) {
      const e = seated.eye;
      if (recenter) { yaw += (0 - yaw) * 0.08; pitch += (0 - pitch) * 0.08; if (Math.abs(yaw) + Math.abs(pitch) < 0.002) recenter = false; }
      camera.position.set(e.x, e.y + Math.sin(time * 0.8) * 0.004, e.z);
      const yy = seated.yaw0 + yaw, pp = seated.pitch0 + pitch;
      const dir = new T.Vector3(-Math.sin(yy) * Math.cos(pp), Math.sin(pp), -Math.cos(yy) * Math.cos(pp));
      camera.lookAt(e.clone().add(dir));
    }
    // on phones the menu covers the lower half: lift the picture so the dish stays in view
    const lifted = seated && window.innerWidth <= 700 ? 0.36 : 0;
    if (Math.abs(viewLift - lifted) > 0.002) { viewLift += (lifted - viewLift) * 0.1; liftView(); }
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov += (fov - camera.fov) * 0.15; camera.updateProjectionMatrix(); }

    animateWorld(dt, time);
    const r0 = performance.now();
    renderer.render(scene, camera);
    V.cpuMs = (V.cpuMs || 0) * 0.95 + (performance.now() - r0) * 0.05; // CPU time spent submitting the frame
  }

  function animateWorld(dt, time) {
    if (world.street) {
      world.street.lamps.forEach(l => { l.glow.material.opacity = 0.85 * (1 + Math.sin(time * 2.1 + l.phase) * 0.03 + Math.sin(time * 13 + l.phase) * 0.015); });
      AM.updateStreetLights(world.street, camera.position, time);
    }
    if (world.rest) world.rest.facade.lanterns.forEach((g, i) => { g.rotation.z = Math.sin(time * 0.9 + i) * 0.05; g.rotation.x = Math.sin(time * 0.7 + i * 2) * 0.03; });
    if (tables) tables.items.forEach((it, i) => {
      const fl = it.candle.userData.flame;
      const n = Math.sin(time * 11 + i * 3) * 0.08 + Math.sin(time * 23 + i) * 0.05;
      fl.scale.set(1 - n * 0.4, 1 + n, 1 - n * 0.4);
      fl.rotation.z = Math.sin(time * 3 + i) * 0.08;
      it.candle.userData.glow.material.opacity = 0.6 + n;
      const hov = hovered && hovered.id === it.id && mode === 'picking';
      const pulse = hov ? 1.12 + Math.sin(time * 6) * 0.04 : 1;
      it.ring.scale.x += ((it.data.shape === 'long' ? it.ring.userData.sx || (it.ring.userData.sx = it.ring.scale.x) : 1) * pulse - it.ring.scale.x) * 0.2;
      it.ring.scale.y += ((it.data.shape === 'long' ? it.ring.userData.sy || (it.ring.userData.sy = it.ring.scale.y) : 1) * pulse - it.ring.scale.y) * 0.2;
      it.pool.material.opacity += ((hov ? 0.55 : 0.12) - it.pool.material.opacity) * 0.15;
      it.label.scale.set(hov ? 1.7 : 1.4, hov ? 0.85 : 0.7, 1);
      // table numbers only while choosing (they draw on top of walls)
      it.label.visible = mode === 'picking' || (mode === 'moving' && !seated);
    });
    if (seated && (mode === 'seated' || mode === 'moving')) {
      const target = 0.75 + Math.sin(time * 9) * 0.08 + Math.sin(time * 17.3) * 0.05;
      world.candleLight.intensity += (target - world.candleLight.intensity) * 0.2;
      world.spot.intensity += (1.8 - world.spot.intensity) * 0.05;
    }
    if (dishes) dishes.list.forEach(g => {
      const u = g.userData;
      if (u.t < 1) { u.t = Math.min(1, u.t + dt * 1.6 * (time > 0 ? 1 : 0)); }
      const k = Math.max(0, Math.min(1, (u.t * 1.6 - u.delay)));
      g.scale.setScalar(Math.max(0.0001, backOut(k) * u.scale));
      if (u.spin) g.rotation.y += dt * 0.35;
    });
  }

  /* narrow / portrait screens: lift the overhead camera so every table fits */
  function fitOverhead() {
    const W = window.innerWidth, mobile = W <= 700, panel = mobile ? 0 : (W <= 1100 ? 330 : 370);
    const t = Math.tan(T.MathUtils.degToRad(58 / 2)), need = 26;
    const fracW = (W - panel) / W, fracH = mobile ? 0.5 : 1;
    const h = Math.max(need / (2 * t * fracH), need / (2 * t * camera.aspect * fracW));
    const visW = 2 * h * t * camera.aspect, visH = 2 * h * t;
    const sx = -(panel / 2 / W) * visW;           // keep the room to the right of the table list
    const sz = mobile ? 0.25 * visH : 0;          // on phones the list sits at the bottom
    posCurve.points[KEYS.length - 1].set(sx, h, AM.ROOM_Z + 4.5 + sz);
    lookCurve.points[KEYS.length - 1].set(sx, 0, AM.ROOM_Z + 0.8 + sz);
  }

  let viewLift = 0;
  function liftView() {
    const w = window.innerWidth, h = window.innerHeight;
    if (viewLift > 0.002) camera.setViewOffset(w, h, 0, h * viewLift, w, h); else camera.clearViewOffset();
  }
  function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix(); liftView();
    renderer.setSize(window.innerWidth, window.innerHeight);
    fitOverhead();
  }

  /* project a table's label to screen (for tooltips) */
  V.screenPos = function (id) {
    const it = tables && tables.items.find(i => i.id === id);
    if (!it) return null;
    const p = it.label.getWorldPosition(new T.Vector3()).project(camera);
    return { x: (p.x + 1) / 2 * window.innerWidth, y: (1 - p.y) / 2 * window.innerHeight };
  };

  function disposeTree(o) {
    o.traverse(n => {
      if (n.geometry && !n.geometry.userData.keep) n.geometry.dispose();
      if (n.material && n.material.map && n.isSprite && n.material.map !== AM.glowTex()) n.material.map.dispose();
    });
  }
})();
