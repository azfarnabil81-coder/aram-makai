/* =========================================================
   Aram Makai – realistic Western dishes & cakes
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D, R = AM.R, F = AM.food;
  const { mesh, inst, rnd } = F;

  function wedge(r, h, a) {
    const s = new T.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, -a / 2, a / 2, false); s.lineTo(0, 0);
    const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 24 });
    g.rotateX(-Math.PI / 2); g.translate(-r * 0.55, 0, 0);
    return g;
  }
  function arcWall(r, h, a) { // frosting on the round back of a slice
    const g = new T.CylinderGeometry(r, r, h, 24, 1, true, Math.PI / 2 - a / 2, a);
    g.translate(-r * 0.55 + 0.0004, h / 2, 0); return g;
  }
  const sponge = red => R.textured(red ? 'spongeR' : 'spongeV', red ? F.tx.spongeRed() : F.tx.sponge(), { roughness: 0.9, bumpScale: 0.3 });

  /* ---------- chocolate lava cake ---------- */
  F.lavacake = function (g) {
    const y = F.plate(g, 0.13);
    const cake = R.lathe([[0, 0], [0.042, 0], [0.044, 0.004], [0.041, 0.05], [0.037, 0.057], [0.02, 0.061], [0, 0.062]], 56);
    R.displace(cake, 0.0016, 90, 4);
    mesh(g, cake, R.textured('chocDust', F.tx.chocDust(), { roughness: 0.8, bumpScale: 0.6 }), [-0.02, y, -0.006]);
    const lava = R.glossy('#2b0f05', 0.1);
    F.pool(g, 0.036, lava, [0.02, y, 0.014], 3, 1.25, 0.9);
    mesh(g, F.blob(0.017, 0.003, 120, 2, 0.75), lava, [0.016, y + 0.012, 0.006]);
    const q = F.blob(0.018, 0.0016, 130, 6); q.scale(1.5, 0.72, 1);
    F.pool(g, 0.018, R.glossy('#f4e8cc', 0.3), [0.062, y, -0.042], 9);
    mesh(g, q, R.textured('vanilla', F.tx.vanilla(), { roughness: 0.55, bumpScale: 0.3 }), [0.062, y + 0.012, -0.042], [0, 0.6, 0]);
    F.raspberry(g, [0.05, y, 0.055]); F.raspberry(g, [-0.075, y, 0.04]);
    F.blueberry(g, [0.074, y, 0.03]); F.blueberry(g, [-0.062, y, 0.062]); F.blueberry(g, [0.03, y, 0.07]);
    F.mint(g, [-0.022, y + 0.062, -0.006], 0.6);
  };

  /* ---------- cake slice (strawberry shortcake / red velvet) ---------- */
  F.slice = function (g, o) {
    const red = o.kind === 'red' || /^#9/i.test(o.sponge || '');
    const y = F.plate(g, 0.115);
    const s = new T.Group(); s.position.y = y; s.rotation.y = -0.5; g.add(s);
    const r = 0.1, a = Math.PI / 4.6, cream = F.creamMat(), sp = sponge(red);
    let h = 0;
    [[sp, 0.022], [cream, 0.007], [sp, 0.022], [cream, 0.007], [sp, 0.02]].forEach(([m, t]) => { mesh(s, wedge(r, t, a), m, [0, h, 0]); h += t; });
    mesh(s, wedge(r + 0.002, 0.006, a), cream, [0, h, 0]); h += 0.006;
    mesh(s, arcWall(r + 0.0025, h, a), cream);
    if (!red) {
      F.rosette(s, [0.022, h, 0], 0.011, 0.016);
      F.strawberry(s, [0.022, h + 0.012, 0], 1, 0.5);
      F.rosette(s, [-0.012, h, 0], 0.008, 0.012);
      F.pool(g, 0.022, R.glossy('#a3101f', 0.15), [0.06, y, 0.045], 4);
      F.strawberry(g, [0.07, y, -0.04], 0.9, 1.2);
    } else {
      inst(s, R.jitter(new T.BoxGeometry(0.004, 0.003, 0.004, 2, 2, 2), 0.0008, 600, 2), R.textured('spongeR2', F.tx.spongeRed(), { roughness: 0.95 }), 40,
        (q, i) => { q.position.set(rnd(-0.03, 0.04), h + 0.0015, rnd(-0.012, 0.012) * (1 - i / 60)); q.rotation.set(i, i * 2, 0); });
      F.rosette(s, [0.018, h, 0], 0.012, 0.018);
      F.pool(g, 0.02, R.glossy('#fbf2e2', 0.35), [0.065, y, 0.04], 6);
    }
  };

  /* ---------- blueberry cheesecake ---------- */
  F.cheesecake = function (g) {
    const y = F.plate(g, 0.115);
    const s = new T.Group(); s.position.y = y; s.rotation.y = 0.5; g.add(s);
    const r = 0.1, a = Math.PI / 4.2;
    mesh(s, R.jitter(wedge(r, 0.012, a), 0.0006, 300, 3), R.textured('graham', F.tx.graham(), { roughness: 0.95, bumpScale: 1.2 }));
    mesh(s, wedge(r, 0.042, a), R.mat('cheeseM', () => R.phys({ map: F.tx.cheese(), roughness: 0.5, sheen: 0.4, sheenColor: '#fff6dc' })), [0, 0.012, 0]);
    const compote = R.glossy('#3a0d44', 0.12);
    const top = R.jitter(wedge(r - 0.002, 0.006, a * 0.97), 0.0014, 160, 5);
    mesh(s, top, compote, [0, 0.054, 0]);
    for (let i = 0; i < 7; i++) F.blueberry(s, [-0.03 + i * 0.011, 0.058, (i % 2 - 0.5) * 0.012], 0.005);
    [[-0.05, 0.004], [-0.035, -0.006]].forEach(([x, z], i) => mesh(s, new T.CapsuleGeometry(0.0025, 0.012 + i * 0.008, 4, 8), compote, [x, 0.048 - i * 0.004, z]));
    F.pool(g, 0.024, compote, [0.06, y, -0.05], 7);
    F.mint(s, [0.01, 0.064, 0], 1.2, 0.9);
  };

  /* ---------- tiramisu ---------- */
  F.tiramisu = function (g) {
    const y = F.plate(g, 0.12);
    const t = new T.Group(); t.position.y = y; t.rotation.y = 0.55; g.add(t);
    const lady = R.textured('lady', F.tx.lady(), { roughness: 0.9, bumpScale: 1 }), masc = R.mat('masc', () => R.phys({ color: '#f6eedb', map: F.tx.cream(), roughness: 0.6, sheen: 0.5, sheenColor: '#fff' }));
    let h = 0;
    [[lady, 0.017], [masc, 0.015], [lady, 0.016], [masc, 0.017]].forEach(([m, th], i) => { mesh(t, R.jitter(R.roundedBox(0.078, th, 0.078, 0.008, 0.003), 0.0006, 200, i), m, [0, h, 0]); h += th; });
    mesh(t, R.jitter(R.roundedBox(0.079, 0.003, 0.079, 0.008, 0.0012), 0.0006, 300, 9), R.textured('cocoa', F.tx.cocoa(), { roughness: 1, bumpScale: 1.5 }), [0, h, 0]);
    const bean = F.blob(0.0055, 0.0003, 400, 2); bean.scale(1.35, 0.62, 1);
    [[0.012, 0.01], [-0.01, -0.008]].forEach(([x, z], i) => { const b = mesh(t, bean, R.glossy('#2b160b', 0.35), [x, h + 0.006, z], [0, i, 0]); mesh(b, new T.BoxGeometry(0.008, 0.0012, 0.0012), R.matte('#120804'), [0, 0.0034, 0]); });
    mesh(g, new T.CylinderGeometry(0.0035, 0.0035, 0.09, 10), R.glossy('#2a1408', 0.3), [0.07, y + 0.004, 0.03], [Math.PI / 2, 0, 0.9]);
    F.mint(g, [-0.07, y + 0.002, 0.05], 2.1);
  };

  /* ---------- whole Black Forest cake ---------- */
  let curlGeo;
  function chocCurl() {
    if (curlGeo) return curlGeo;
    const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20, a = t * Math.PI * 3; pts.push(new T.Vector3(Math.cos(a) * 0.003, Math.sin(a) * 0.003, t * 0.02 - 0.01)); }
    curlGeo = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, 0.0013, 5); curlGeo.scale(1, 1, 1);
    return curlGeo;
  }
  F.cake = function (g, o) {
    const stand = R.lathe([[0, 0], [0.065, 0], [0.067, 0.006], [0.02, 0.022], [0.016, 0.07], [0.032, 0.078], [0.155, 0.082], [0.157, 0.088], [0, 0.088]], 64);
    mesh(g, stand, R.ceramic());
    const base = 0.088, body = R.lathe([[0, 0], [0.115, 0], [0.116, 0.084], [0, 0.084]], 72);
    mesh(g, body, R.textured('cocoaSide', F.tx.cocoa(), { roughness: 0.95, bumpScale: 2 }), [0, base, 0]);
    const cap = R.lathe([[0, 0.096], [0.1, 0.095], [0.113, 0.092], [0.1175, 0.084], [0.1175, 0.078], [0, 0.078]], 72);
    R.displace(cap, 0.0008, 60, 3);
    mesh(g, cap, F.creamMat(), [0, base, 0]);
    const dark = R.glossy('#24110a', 0.45);
    inst(g, chocCurl(), dark, 140, (q, i) => { const a = i / 140 * Math.PI * 2 + rnd(-0.02, 0.02); q.position.set(Math.cos(a) * 0.118, base + 0.008 + (i % 5) * 0.012 + rnd(0, 0.006), Math.sin(a) * 0.118); q.rotation.set(rnd(0, 3), -a, rnd(0, 3)); });
    inst(g, chocCurl(), dark, 45, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 45) * 0.055; q.position.set(Math.cos(a) * d, base + 0.099 + rnd(0, 0.004), Math.sin(a) * d); q.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); });
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2, x = Math.cos(a) * 0.092, z = Math.sin(a) * 0.092;
      F.rosette(g, [x, base + 0.094, z], 0.013, 0.02);
      F.cherry(g, [x, base + 0.108, z], 0.0085);
    }
  };

  /* ---------- French macarons ---------- */
  F.macaron = function (g) {
    const y = F.slate(g, 0.24, 0.14);
    const shellG = R.lathe([[0, 0], [0.02, 0], [0.0205, 0.0012], [0.0196, 0.0045], [0.016, 0.0082], [0.009, 0.0106], [0, 0.0112]], 48);
    const feetG = R.jitter(new T.TorusGeometry(0.0183, 0.0021, 8, 48).rotateX(Math.PI / 2), 0.0006, 900, 4);
    const fillG = R.lathe([[0, 0], [0.0172, 0], [0.018, 0.003], [0.0172, 0.006], [0, 0.006]], 40);
    const cols = [['#b9d98a', '#f3f0d0'], ['#f08aa0', '#fff3f3'], ['#f5e6c4', '#5a3a22'], ['#f5e36a', '#fffbe0'], ['#6b3f2a', '#3a2010'], ['#c4a8e0', '#f6efff']];
    cols.forEach(([c, f], i) => {
      const m = new T.Group();
      const shell = R.mat('mac' + c, () => R.std({ color: c, roughness: 0.6, bumpMap: R.surface('macN', { base: '#888', dark: 1, darkAmt: 0.6, repeat: [20, 20] }), bumpScale: 0.25 }));
      const feet = R.mat('macF' + c, () => R.std({ color: new T.Color(c).multiplyScalar(0.92), roughness: 0.9 }));
      const b = mesh(m, shellG, shell, [0, 0.0112, 0], null, [1, -1, 1]); b.rotation.y = i;
      mesh(m, feetG, feet, [0, 0.0128, 0]);
      mesh(m, fillG, R.glossy(f, 0.4), [0, 0.0136, 0]);
      mesh(m, feetG, feet, [0, 0.0208, 0]);
      mesh(m, shellG, shell, [0, 0.0222, 0]);
      const row = Math.floor(i / 3), col = i % 3;
      m.position.set((col - 1) * 0.05 + row * 0.012, y, (row - 0.5) * 0.05);
      m.rotation.set(0, i * 0.7, row ? 0.08 : -0.05);
      g.add(m);
    });
    F.raspberry(g, [-0.095, y, 0.045]); F.mint(g, [0.095, y + 0.002, -0.045], 1.4);
  };

  /* ---------- cupcakes ---------- */
  F.cupcake = function (g) {
    const y = F.plate(g, 0.13);
    const liners = ['#e2788f', '#6aa9d8', '#e9b949'], frost = ['#ffd3dd', '#fff6ee', '#fff0c4'];
    [[-0.048, -0.022], [0.048, -0.022], [0, 0.05]].forEach(([x, z], i) => {
      const c = new T.Group(); c.position.set(x, y, z); c.rotation.y = i * 2; g.add(c);
      const liner = R.lathe([[0, 0], [0.021, 0], [0.0285, 0.034], [0.0285, 0.0345]], 96), lp = liner.attributes.position;
      for (let k = 0; k < lp.count; k++) { const lx = lp.getX(k), lz = lp.getZ(k), a = Math.atan2(lz, lx), len = Math.hypot(lx, lz); if (len > 0.001) { const s = (len + Math.cos(a * 36) * 0.0011) / len; lp.setXYZ(k, lx * s, lp.getY(k), lz * s); } }
      liner.computeVertexNormals();
      mesh(c, liner, R.mat('liner' + i, () => R.std({ color: liners[i], roughness: 0.75, side: T.DoubleSide })));
      mesh(c, F.blob(0.0295, 0.0018, 110, i + 2, 0.5), R.textured('spongeV', F.tx.sponge(), { roughness: 0.9, bumpScale: 0.9 }), [0, 0.034, 0]);
      const pts = []; for (let k = 0; k <= 60; k++) { const t = k / 60, a = t * Math.PI * 2 * 3.1; const rr = 0.022 * (1 - t) + 0.002; pts.push(new T.Vector3(Math.cos(a) * rr, 0.044 + t * 0.036, Math.sin(a) * rr)); }
      const swirl = R.taperTube(new T.CatmullRomCurve3(pts), R.seg(160), 0.0095, R.seg(14), t => 1 - 0.55 * t);
      mesh(c, swirl, R.mat('frost' + i, () => R.phys({ color: frost[i], roughness: 0.55, sheen: 0.7, sheenColor: '#ffffff', clearcoat: 0.15 })));
      F.sprinkles(c, 45, (q, k) => { const t = R.rand(), a = t * Math.PI * 2 * 3.1 + rnd(-0.3, 0.3), rr = 0.022 * (1 - t) + 0.002 + 0.008 * (1 - 0.55 * t); q.position.set(Math.cos(a) * rr, 0.046 + t * 0.036 + 0.004, Math.sin(a) * rr); q.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); });
      if (i === 1) F.strawberry(c, [0, 0.083, 0], 0.75); else F.cherry(c, [0, 0.082, 0], 0.0075);
    });
  };

  /* ---------- grilled ribeye ---------- */
  let insideTex;
  function steakInside() {
    if (insideTex) return insideTex;
    insideTex = R.tex('steakIn', 256, 128, (c, w, h) => {
      c.fillStyle = '#3d2012'; c.fillRect(0, 0, w, h);
      const gr = c.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.48);
      gr.addColorStop(0, '#d9666a'); gr.addColorStop(0.6, '#c9575c'); gr.addColorStop(0.85, '#8c4a3e'); gr.addColorStop(1, '#5a3020');
      c.fillStyle = gr; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.46, h * 0.38, 0, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,235,220,0.5)'; c.lineWidth = 2;
      for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(30 + i * 35, 30); c.bezierCurveTo(50 + i * 30, 60, 20 + i * 38, 80, 45 + i * 33, 100); c.stroke(); }
      R.noiseOver(c, w, h, 'multiply', 0.25, 0.6);
    });
    return insideTex;
  }
  F.steak = function (g) {
    const y = F.plate(g, 0.14, { color: '#1d1a19' });
    const sear = R.textured('sear', F.tx.sear(), { roughness: 0.6, bumpScale: 1.4 });
    const sauce = R.glossy('#4f2c14', 0.18);
    F.pool(g, 0.05, sauce, [-0.035, y, 0.035], 5, 1.2, 0.8);
    inst(g, F.sphere(0.0012, 6, 4), R.matte('#0d0a08', 0.8), 30, (q, i) => q.position.set(-0.035 + rnd(-0.045, 0.045), y + 0.003, 0.035 + rnd(-0.03, 0.03)));
    // uncut end piece
    const s = new T.Shape();
    s.moveTo(-0.04, -0.03); s.bezierCurveTo(-0.01, -0.045, 0.03, -0.04, 0.035, -0.01); s.lineTo(0.035, 0.03); s.bezierCurveTo(0, 0.045, -0.045, 0.03, -0.05, 0.0); s.bezierCurveTo(-0.055, -0.02, -0.048, -0.028, -0.04, -0.03);
    const pg = new T.ExtrudeGeometry(s, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 4 });
    pg.rotateX(-Math.PI / 2); R.jitter(pg, 0.0012, 120, 3);
    mesh(g, pg, sear, [-0.035, y + 0.006, -0.01]);
    // fanned slices showing the pink medium inside
    const inside = R.mat('steakInM', () => R.phys({ map: steakInside(), roughness: 0.45, clearcoat: 0.4 }));
    const sg = R.jitter(new T.BoxGeometry(0.058, 0.024, 0.011, 4, 2, 2), 0.0007, 160, 8);
    for (let i = 0; i < 4; i++) mesh(g, sg, [sear, sear, sear, sear, inside, inside], [0.03, y + 0.013, -0.025 + i * 0.013], [-0.45, 0.15, 0]);
    inst(g, new T.BoxGeometry(0.0016, 0.0016, 0.0016), R.std({ color: '#ffffff', roughness: 0.2 }), 18, q => { q.position.set(-0.035 + rnd(-0.03, 0.03), y + 0.031, -0.01 + rnd(-0.025, 0.025)); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
    // chunky fries
    const fry = R.jitter(R.roundedBox(0.011, 0.011, 0.072, 0.003, 0.003), 0.0008, 90, 1);
    inst(g, fry, R.textured('fries', F.tx.fries(), { roughness: 0.6, bumpScale: 0.5 }), 12, (q, i) => { const layer = Math.floor(i / 4); q.position.set(0.07 + (i % 4 - 1.5) * 0.012 * (layer % 2 ? 0 : 1), y + layer * 0.011, 0.04 + (i % 4 - 1.5) * 0.012 * (layer % 2 ? 1 : 0)); q.rotation.y = layer % 2 ? Math.PI / 2 + 0.1 : 0.1; });
    // broccoli
    [[-0.075, -0.06], [-0.055, -0.078]].forEach(([x, z], k) => {
      const parts = [R.place(new T.CylinderGeometry(0.004, 0.006, 0.022, 8), [0, 0.011, 0])];
      for (let i = 0; i < 12; i++) { const a = i * 2.4, d = Math.sqrt(i / 12) * 0.012; parts.push(R.place(F.blob(0.0065, 0.0012, 600, i + k), [Math.cos(a) * d, 0.025 - d * 0.5, Math.sin(a) * d])); }
      mesh(g, R.merge(parts), R.mat('broc', () => R.std({ color: '#2f6a26', roughness: 0.85, bumpMap: R.surface('brocN', { base: '#888', dark: 1, darkAmt: 0.8, repeat: [30, 30] }), bumpScale: 1 })), [x, y, z], [0.9, k, 0]);
    });
    [[0.035, 0.075], [0.052, 0.068]].forEach(([x, z]) => { const t = mesh(g, F.sphere(0.011, 24, 16), R.glossy('#d3261a', 0.18), [x, y + 0.011, z]); mesh(t, new T.ConeGeometry(0.005, 0.003, 5), R.matte('#3d6a2a'), [0, 0.011, 0]); });
  };

  /* ---------- spaghetti carbonara ---------- */
  F.pasta = function (g) {
    const y = F.bowl(g, 0.13, 0.038);
    F.liquid(g, 0.07, y + 0.004, R.glossy('#f0d898', 0.35));
    R.rand(21);
    const strands = [];
    for (let k = 0; k < 34; k++) {
      const r0 = rnd(0.01, 0.06), a0 = rnd(0, 6.28), dir = k % 3 ? 1 : -1, pts = [];
      for (let s = 0; s <= 38; s++) {
        const a = a0 + dir * s * 0.24, r = Math.max(0.004, r0 + 0.012 * Math.sin(s * 0.27 + k));
        pts.push(new T.Vector3(Math.cos(a) * r, y + 0.005 + 0.042 * (1 - Math.pow(r / 0.068, 2)) + rnd(-0.003, 0.003), Math.sin(a) * r));
      }
      strands.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), R.seg(80), 0.0017, 4));
    }
    mesh(g, R.merge(strands), R.mat('spag', () => R.phys({ color: '#f0d48e', roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 })));
    mesh(g, F.blob(0.011, 0.0004, 200, 3, 0.75), R.glossy('#f29b0f', 0.08), [0, y + 0.05, 0]);
    inst(g, R.jitter(new T.BoxGeometry(0.009, 0.004, 0.006, 2, 1, 2), 0.0008, 300, 2), R.std({ color: '#ffffff', roughness: 0.5 }), 20, (q, i) => { const a = i * 2.4, d = 0.015 + (i % 5) * 0.009; q.position.set(Math.cos(a) * d, y + 0.044 - d * 0.25, Math.sin(a) * d); q.rotation.set(i, i * 3, 0); }, ['#a44a3a', '#b8604a', '#e8c0a8']);
    inst(g, new T.BoxGeometry(0.012, 0.0008, 0.006), R.std({ color: '#f5ecd0', roughness: 0.5 }), 14, (q, i) => { const a = i * 2.1, d = Math.sqrt(i / 14) * 0.05; q.position.set(Math.cos(a) * d, y + 0.05 - d * 0.35, Math.sin(a) * d); q.rotation.set(rnd(-0.5, 0.5), i, rnd(-0.5, 0.5)); });
    inst(g, new T.BoxGeometry(0.0013, 0.0013, 0.0013), R.matte('#151210'), 60, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 60) * 0.06; q.position.set(Math.cos(a) * d, y + 0.051 - d * 0.4, Math.sin(a) * d); });
    inst(g, new T.BoxGeometry(0.003, 0.0006, 0.002), R.matte('#3c8a2c', 0.6), 40, (q, i) => { const a = i * 1.7, d = Math.sqrt(i / 40) * 0.06; q.position.set(Math.cos(a) * d, y + 0.052 - d * 0.4, Math.sin(a) * d); q.rotation.y = i; });
  };

  /* ---------- fish & chips ---------- */
  F.fishchips = function (g) {
    const y = F.board(g, 0.3, 0.2);
    const paper = R.jitter(new T.PlaneGeometry(0.2, 0.18, 14, 14).rotateX(-Math.PI / 2), 0.003, 40, 2);
    mesh(g, paper, R.mat('paperM', () => R.std({ map: F.tx.paper(), roughness: 0.95, side: T.DoubleSide })), [0.01, y + 0.003, 0], [0, 0.3, 0]);
    const batter = R.textured('batter', F.tx.batter(), { roughness: 0.75, bumpScale: 2.2 });
    [[-0.02, -0.025, 0.2], [-0.01, 0.03, -0.25]].forEach(([x, z, r], i) => {
      const f = F.sphere(0.022, 40, 24); f.scale(2.7, 0.78, 1.05); R.displace(f, 0.0035, 140, i + 3);
      mesh(g, f, batter, [x, y + 0.02 + i * 0.012, z], [0, r, i * 0.15]);
    });
    const chip = R.jitter(R.roundedBox(0.014, 0.014, 0.075, 0.004, 0.004), 0.0012, 70, 3);
    inst(g, chip, R.textured('fries', F.tx.fries(), { roughness: 0.6, bumpScale: 0.5 }), 14, (q, i) => { q.position.set(0.075 + rnd(-0.02, 0.02), y + 0.01 + Math.floor(i / 5) * 0.012, rnd(-0.04, 0.04)); q.rotation.set(rnd(-0.15, 0.15), rnd(0, 3.14), rnd(-0.15, 0.15)); });
    const lemon = new T.Group(); lemon.position.set(-0.075, y + 0.012, 0.06); lemon.rotation.set(-0.5, 0.4, 0); g.add(lemon);
    mesh(lemon, new T.SphereGeometry(0.02, 32, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 1.25, 1), R.glossy('#f0cf2a', 0.4));
    mesh(lemon, new T.CircleGeometry(0.0195, 40), R.mat('lemonF', () => R.phys({ map: F.tx.citrus('#f0cf2a', '#f7e27a', 'lemon'), roughness: 0.3, clearcoat: 1 })), [0, 0.0005, 0], [-Math.PI / 2, 0, 0]);
    const ram = R.lathe([[0, 0], [0.024, 0], [0.026, 0.024], [0.0245, 0.025], [0.022, 0.004], [0, 0.004]], 64), rp = ram.attributes.position;
    for (let k = 0; k < rp.count; k++) { const rx = rp.getX(k), rz = rp.getZ(k), a = Math.atan2(rz, rx), l = Math.hypot(rx, rz); if (l > 0.0235 && rp.getY(k) < 0.0246) { const s = 1 + Math.cos(a * 22) * 0.04; rp.setXYZ(k, rx * s, rp.getY(k), rz * s); } }
    ram.computeVertexNormals();
    mesh(g, ram, R.ceramic(), [0.06, y, 0.065]);
    mesh(g, F.blob(0.021, 0.002, 160, 8, 0.45), R.mat('tartare', () => R.phys({ map: R.surface('tartareT', { base: '#f6f1dc', dots: [['rgba(70,130,50,0.9)', 400, 1.6], ['rgba(170,170,90,0.6)', 200, 1.2]], repeat: [4, 4] }), roughness: 0.4, clearcoat: 0.4 })), [0.06, y + 0.02, 0.065]);
  };

  /* ---------- cream of mushroom soup ---------- */
  F.soup = function (g, o) {
    const y = F.plate(g, 0.125);
    const b = new T.Group(); b.position.y = y; g.add(b);
    const by = F.bowl(b, 0.075, 0.05);
    const soupTex = R.tex('soupTex', 256, 256, (c, w) => {
      c.fillStyle = o.broth || '#c9ad80'; c.fillRect(0, 0, w, w); R.noiseOver(c, w, w, 'multiply', 0.25, 1);
      c.strokeStyle = 'rgba(255,252,240,0.85)'; c.lineWidth = 5; c.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.05) { const r = 8 + a * 9; const x = w / 2 + Math.cos(a) * r, yy = w / 2 + Math.sin(a) * r; a ? c.lineTo(x, yy) : c.moveTo(x, yy); } c.stroke();
      R.specks(c, w, w, 'rgba(50,110,40,0.9)', 90, 1.6, 5); R.specks(c, w, w, 'rgba(20,15,10,0.8)', 60, 1, 6);
    });
    F.liquid(b, 0.066, 0.042, R.mat('soupM', () => R.phys({ map: soupTex, roughness: 0.3, clearcoat: 0.6, bumpMap: soupTex, bumpScale: 0.3 })));
    inst(b, R.jitter(R.roundedBox(0.011, 0.01, 0.011, 0.002, 0.002), 0.0008, 200, 4), R.textured('toast', F.tx.toast(), { roughness: 0.8 }), 5, (q, i) => { q.position.set(Math.cos(i * 1.3) * 0.03, 0.04, Math.sin(i * 1.3) * 0.03); q.rotation.set(i, i * 2, i); });
    const crust = R.textured('crust', F.tx.crust(), { roughness: 0.85, bumpScale: 1 }), toast = R.textured('toastTop', F.tx.toast(), { roughness: 0.8, bumpScale: 1.2 });
    const slice = R.jitter(new T.BoxGeometry(0.065, 0.015, 0.042, 4, 1, 3), 0.0012, 90, 5);
    [[0.09, 0.0, 0.5], [0.085, 0.05, 1.2]].forEach(([x, z, r], i) => mesh(g, slice, [crust, crust, toast, crust, crust, crust], [x, y + 0.008 + i * 0.012, z], [i * 0.15, r, 0]));
  };

  /* ---------- Caesar salad ---------- */
  F.salad = function (g) {
    const y = F.bowl(g, 0.12, 0.05);
    const leafM = R.mat('romaine', () => R.phys({ map: F.tx.leaf('#78ad45', 'romaine'), roughness: 0.4, clearcoat: 0.4, side: T.DoubleSide, sheen: 0.3, sheenColor: '#e8ffd0' }));
    R.rand(31);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, d = 0.01 + (i % 4) * 0.008, lg = R.leafGeo(rnd(0.08, 0.11), rnd(0.03, 0.042), 0.5, 0.0018, 16);
      mesh(g, lg, leafM, [Math.cos(a) * d, y + 0.004 + (i % 3) * 0.004, Math.sin(a) * d], [-0.85 + rnd(-0.2, 0.2), Math.PI / 2 - a, rnd(-0.3, 0.3)]);
    }
    inst(g, R.jitter(R.roundedBox(0.012, 0.011, 0.012, 0.002, 0.002), 0.0009, 200, 7), R.textured('toast', F.tx.toast(), { roughness: 0.8 }), 9, (q, i) => { const a = i * 2.3, d = 0.02 + (i % 3) * 0.012; q.position.set(Math.cos(a) * d, y + 0.045, Math.sin(a) * d); q.rotation.set(i, i * 2, i); });
    inst(g, R.jitter(new T.BoxGeometry(0.024, 0.0012, 0.014, 4, 1, 2), 0.001, 150, 8), R.std({ color: '#f4eccd', roughness: 0.6 }), 10, (q, i) => { const a = i * 1.9, d = 0.01 + (i % 4) * 0.012; q.position.set(Math.cos(a) * d, y + 0.055, Math.sin(a) * d); q.rotation.set(rnd(-0.5, 0.5), i, rnd(-0.5, 0.5)); });
    for (let k = 0; k < 3; k++) {
      const pts = []; for (let s = 0; s <= 12; s++) pts.push(new T.Vector3(-0.045 + s * 0.0075, y + 0.058 + Math.sin(s + k) * 0.004, (k - 1) * 0.02 + Math.sin(s * 0.9 + k) * 0.01));
      mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, 0.0017, 6), R.glossy('#f6efd8', 0.25));
    }
  };

  /* ---------- café latte ---------- */
  F.coffee = function (g) {
    F.plate(g, 0.075);
    const cup = R.lathe([[0, 0], [0.022, 0], [0.024, 0.003], [0.03, 0.01], [0.04, 0.045], [0.043, 0.063], [0.0412, 0.0635], [0.0382, 0.045], [0.028, 0.012], [0, 0.01]], 64);
    mesh(g, cup, R.mat('cupM', () => R.phys({ color: '#fbf8f1', roughness: 0.2, clearcoat: 1, side: T.DoubleSide })), [0, 0.011, 0]);
    const handle = new T.TorusGeometry(0.014, 0.0038, 12, 24, Math.PI * 1.25);
    mesh(g, handle, R.ceramic(), [0.044, 0.048, 0], [0, 0, -Math.PI * 0.62]);
    const art = R.tex('latteArt', 256, 256, (c, w) => {
      const gr = c.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2); gr.addColorStop(0, '#b27a4a'); gr.addColorStop(0.85, '#8a5530'); gr.addColorStop(1, '#5e3519');
      c.fillStyle = gr; c.fillRect(0, 0, w, w);
      c.fillStyle = '#f7ecdb';
      for (let i = 0; i < 7; i++) { const yy = 60 + i * 20, ww = 70 - i * 7; c.beginPath(); c.ellipse(w / 2, yy, ww, 12, 0, Math.PI, 0); c.ellipse(w / 2, yy + 4, ww * 0.9, 9, 0, 0, Math.PI); c.fill(); }
      c.beginPath(); c.ellipse(w / 2, 52, 22, 18, 0, 0, 7); c.fill();
      c.fillRect(w / 2 - 2, 50, 4, 150);
      R.noiseOver(c, w, w, 'multiply', 0.12, 0.5);
    });
    mesh(g, new T.CircleGeometry(0.0395, 48), R.mat('latteM', () => R.phys({ map: art, roughness: 0.45, clearcoat: 0.3, bumpMap: art, bumpScale: 0.2 })), [0, 0.068, 0], [-Math.PI / 2, 0, 0]);
    const spoon = new T.Group(); spoon.position.set(-0.03, 0.0115, 0.045); spoon.rotation.y = 0.9; g.add(spoon);
    mesh(spoon, new T.SphereGeometry(0.009, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(0.75, 0.3, 1.2), R.silver(), [0, 0.003, 0]);
    mesh(spoon, R.roundedBox(0.005, 0.0018, 0.06, 0.002, 0.0006), R.silver(), [0, 0.001, -0.04]);
    mesh(g, R.jitter(R.roundedBox(0.035, 0.006, 0.025, 0.006, 0.002), 0.0005, 200, 3), R.textured('crust', F.tx.crust(), { roughness: 0.85, bumpScale: 1 }), [0.04, 0.0115, 0.045], [0, -0.4, 0]);
  };
})();
