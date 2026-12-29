/* =========================================================
   Aram Makai – realistic fine dining dishes
   Western first, then Sarawak. Drinks are in drinks.js.
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D, R = AM.R, F = AM.food;
  const { mesh, rnd, limeHalf, prawn, noodleNest, springOnion, shallots, smallDish, bananaMat } = F;
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  // colours are written the way they look on screen; the 3D engine wants them linear
  const C = hex => '#' + new T.Color(hex).convertSRGBToLinear().getHexString();
  const inst = (p, geo, mat, n, fn, colors) => F.inst(p, geo, mat, n, fn, colors && colors.map(C));

  /* ---------- helpers ---------- */
  // surface from a function of u, v (0..1); use with double-sided materials
  function grid(nu, nv, fn, uvFn) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = fn(u, v), q = uvFn ? uvFn(p, u, v) : [u, v]; pos.push(p[0], p[1], p[2]); uv.push(q[0], q[1]); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // texture for the cut face of a slice w x h that stands on y = 0
  function faceTex(key, w, h, draw) {
    const base = R.tex(key, 256, 128, draw), t = base.clone(); t.needsUpdate = true; t.repeat.set(1 / w, 1 / h); t.offset.set(0.5, 0); return t;
  }
  // upright slice: dome = 0 flat top .. 1 round top
  function sliceGeo(w, h, depth, dome) {
    const s = new T.Shape(), x = w / 2, e = h * 0.3;
    s.moveTo(-x + e, 0); s.lineTo(x - e, 0); s.quadraticCurveTo(x, 0, x, e);
    s.bezierCurveTo(x, h * (1 - 0.45 * dome), x * (1 - 0.5 * dome), h, x * (1 - dome) * 0.8, h); s.lineTo(-x * (1 - dome) * 0.8, h);
    s.bezierCurveTo(-x * (1 - 0.5 * dome), h, -x, h * (1 - 0.45 * dome), -x, e); s.quadraticCurveTo(-x, 0, -x + e, 0);
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -depth / 2); return g;
  }
  const dots = (g, n, r, y, geo, mat, colors, c) => inst(g, geo, mat, n, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / n) * r; q.position.set((c ? c[0] : 0) + Math.cos(a) * d, y + rnd(0, 0.002), (c ? c[1] : 0) + Math.sin(a) * d); q.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); }, colors);
  const salt = (g, n, r, y, c) => dots(g, n, r, y, new T.BoxGeometry(0.0016, 0.0013, 0.0016), R.mat('saltM', () => R.std({ color: C('#ffffff'), roughness: 0.25 })), null, c);
  const chop = (g, n, r, y, c) => dots(g, n, r, y, new T.BoxGeometry(0.0034, 0.0005, 0.0022), R.matte(C('#3c7a2c'), 0.6), null, c);
  const herb = () => R.mat('herbM', () => R.phys({ map: F.tx.leaf('#4d9a3a', 'herb'), roughness: 0.4, clearcoat: 0.4, side: T.DoubleSide }));
  function herbs(g, n, r, pos, s) { // small pile of leaves
    inst(g, R.leafGeo(0.016 * (s || 1), 0.011 * (s || 1), 0.3, 0.0006, 6), herb(), n, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / n) * r; q.position.set(pos[0] + Math.cos(a) * d, pos[1] + (1 - d / r) * 0.012 + rnd(0, 0.003), pos[2] + Math.sin(a) * d); q.rotation.set(rnd(-0.7, 0.3), a, rnd(-0.5, 0.5)); });
  }
  function lemonHalf(g, pos, rot, s) {
    const l = new T.Group(); l.position.set(...pos); l.rotation.set(...(rot || [0, 0, 0])); l.scale.setScalar(s || 1); g.add(l);
    mesh(l, new T.SphereGeometry(0.02, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).scale(1, 1.2, 1), R.glossy(C('#f0cf2a'), 0.4));
    mesh(l, new T.CircleGeometry(0.0196, 36), R.mat('lemonF', () => R.phys({ map: F.tx.citrus('#f0cf2a', '#f7e27a', 'lemon'), roughness: 0.3, clearcoat: 1 })), [0, 0.0005, 0], [-Math.PI / 2, 0, 0]);
  }
  function ramekin(g, pos, fill, r) {
    r = r || 0.024; const d = new T.Group(); d.position.set(...pos); g.add(d);
    mesh(d, R.lathe([[0, 0], [r * 0.92, 0], [r, 0.02], [r * 0.93, 0.0205], [r * 0.85, 0.004], [0, 0.004]], 40), R.ceramic());
    mesh(d, F.blob(r * 0.86, 0.0012, 160, 8, 0.3), fill, [0, 0.0165, 0]);
  }
  const crustM = () => R.textured('crust', F.tx.crust(), { roughness: 0.85, bumpScale: 1 }), toastM = () => R.textured('toastTop', F.tx.toast(), { roughness: 0.8, bumpScale: 1.2 });
  function toastSlice(g, pos, rot) { mesh(g, R.jitter(new T.BoxGeometry(0.06, 0.012, 0.036, 4, 1, 3), 0.0012, 90, 5), [crustM(), crustM(), toastM(), crustM(), crustM(), crustM()], pos, rot); }
  const vanilla = () => R.textured('vanilla', F.tx.vanilla(), { roughness: 0.55, bumpScale: 0.3 });
  const syrupM = () => R.glossy(C('#4a1f08'), 0.06), sambalM = () => R.mat('sambal', () => R.phys({ map: R.surface('sambalT', { base: '#8e1a0e', dark: 1, darkAmt: 0.6, dots: [['rgba(240,120,60,0.6)', 300, 1.2]], repeat: [3, 3] }), roughness: 0.25, clearcoat: 0.8 }));
  const chilliRings = (g, n, r, y, c) => dots(g, n, r, y, new T.TorusGeometry(0.0036, 0.0013, 6, 12), R.glossy(C('#d4231a'), 0.25), null, c);
  // tiny dried anchovies
  function anchovies(g, n, r, y, c) {
    const pts = []; for (let i = 0; i <= 8; i++) pts.push(V3(i * 0.0024 - 0.01, 0, Math.sin(i * 0.5) * 0.002));
    dots(g, n, r, y, R.taperTube(new T.CatmullRomCurve3(pts), 10, 0.0017, 5, t => 1 - 0.75 * t), R.mat('bilis', () => R.phys({ color: C('#b98a55'), roughness: 0.35, clearcoat: 0.5 })), null, c);
  }

  /* ================= WESTERN ================= */

  /* ---------- croissant with Nyonya butter ---------- */
  function croissantGeo() {
    const wraps = 4.5;
    return grid(R.seg(140), R.seg(32), (t, v) => {
      const ang = (t - 0.5) * 2.7, a = v * Math.PI * 2, env = Math.pow(Math.sin(Math.PI * Math.min(0.995, Math.max(0.005, t))), 0.8);
      const s = Math.abs(t - 0.5) * 2 * wraps, step = s - Math.floor(s);
      const r = 0.0285 * env * (1.04 - 0.2 * step) + 0.0016;
      const cx = Math.sin(ang) * 0.062, cz = (Math.cos(ang) - 1) * 0.05, nx = Math.sin(ang), nz = Math.cos(ang);
      const k = r * (1 + (R.fbm(t * 26, Math.cos(a) * 1.4, Math.sin(a) * 1.4, 3, 4) - 0.5) * 0.14);
      return [cx + nx * Math.cos(a) * k, Math.max(0.0008, 0.021 + Math.sin(a) * k * 0.86), cz + nz * Math.cos(a) * k];
    });
  }
  F.croissant = function (g) {
    const y = F.plate(g, 0.135);
    const tex = R.tex('croissantT', 512, 128, (c, w, h) => {
      c.fillStyle = '#c17a2c'; c.fillRect(0, 0, w, h);
      for (let side = -1; side <= 1; side += 2) for (let k = 0; k < 5; k++) { // every wrap: dark baked edge fading to gold
        const x0 = w / 2 + side * k / 4.5 * w / 2, x1 = w / 2 + side * (k + 1) / 4.5 * w / 2, gr = c.createLinearGradient(x0, 0, x1, 0);
        gr.addColorStop(0, '#7a3c0e'); gr.addColorStop(0.18, '#a8601c'); gr.addColorStop(0.6, '#d8973f'); gr.addColorStop(1, '#e9b866'); c.fillStyle = gr; c.fillRect(Math.min(x0, x1), 0, Math.abs(x1 - x0) + 1, h);
      }
      R.rand(12); for (let i = 0; i < 260; i++) { c.strokeStyle = R.rand() > 0.5 ? 'rgba(90,40,8,0.22)' : 'rgba(255,220,150,0.25)'; c.lineWidth = 1; const x = R.rand() * w, yy = R.rand() * h; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 4, yy + 10 + R.rand() * 26); c.stroke(); }
      R.noiseOver(c, w, h, 'multiply', 0.3, 0.6);
    });
    const m = R.mat('croissantM', () => R.phys({ map: tex, bumpMap: tex, bumpScale: 0.6, roughness: 0.42, clearcoat: 0.45, clearcoatRoughness: 0.35, side: T.DoubleSide }));
    mesh(g, croissantGeo(), m, [-0.018, y, -0.004], [0, 0.35, 0]);
    // butter dish and knife
    const d = smallDish(g, [0.062, y, 0.056], 0.032);
    const b = F.blob(0.0125, 0.0007, 160, 3); b.scale(1.7, 0.75, 0.95);
    mesh(d, b, R.mat('nyonyaButter', () => R.phys({ map: R.surface('nbT', { base: '#f2cf72', light: 1, lightAmt: 0.15, dots: [['rgba(90,140,60,0.75)', 70, 1.8, 'grain'], ['rgba(200,120,50,0.6)', 60, 1.4]], repeat: [2, 2] }), roughness: 0.38, clearcoat: 0.5 })), [0, 0.018, 0], [0, 0.6, 0]);
    const kn = new T.Group(); kn.position.set(0.108, y + 0.011, -0.012); kn.rotation.y = 0.35; g.add(kn);
    mesh(kn, R.roundedBox(0.011, 0.0016, 0.058, 0.005, 0.0006), R.silver(), [0, 0, 0.026]); mesh(kn, R.roundedBox(0.008, 0.005, 0.06, 0.003, 0.0015), R.glossy(C('#4a2614'), 0.35), [0, -0.0015, -0.033]);
    dots(g, 22, 0.075, y + 0.001, R.jitter(new T.BoxGeometry(0.004, 0.0007, 0.003, 2, 1, 2), 0.0007, 700, 3), R.std({ color: C('#d39a48'), roughness: 0.6 }), null, [0.01, 0.03]);
  };

  /* ---------- crispy buttermilk chicken wings ---------- */
  F.wings = function (g) {
    mesh(g, R.lathe([[0, 0], [0.115, 0], [0.135, 0.024], [0.13, 0.026], [0.111, 0.006], [0, 0.006]], 64), R.mat('basket', () => R.std({ map: R.rattanTex(true), roughness: 0.7 })));
    mesh(g, R.jitter(new T.CircleGeometry(0.116, 24).rotateX(-Math.PI / 2), 0.004, 45, 3), R.mat('paperM', () => R.std({ map: F.tx.paper(), roughness: 0.95, side: T.DoubleSide })), [0, 0.0105, 0], [0, 0.4, 0]);
    const batter = R.textured('wingBatter', R.surface('wingT', { base: '#c47a28', dark: 1, darkAmt: 0.7, light: 1, lightAmt: 0.28, dots: [['rgba(245,195,100,0.7)', 600, 2.6], ['rgba(105,50,12,0.6)', 600, 1.8]], repeat: [4, 4] }), { roughness: 0.62, bumpScale: 2.4 });
    const drum = R.lathe([[0, -0.001], [0.0075, 0], [0.0095, 0.01], [0.0165, 0.026], [0.0205, 0.041], [0.017, 0.056], [0.008, 0.063], [0, 0.064]], 44); drum.translate(0, -0.032, 0); R.displace(drum, 0.0038, 120, 3);
    const flat = F.sphere(0.02, 44, 28); flat.scale(1.65, 0.62, 0.85); R.displace(flat, 0.0042, 130, 6);
    const bone = new T.CylinderGeometry(0.0036, 0.0042, 0.016, 10);
    [[-0.052, 0, 0.018, 0.3, 1], [0.004, 0, -0.052, 1.9, 1], [0.052, 0, 0.0, 2.9, 1], [0.0, 0, 0.05, 5.0, 0], [-0.034, 0, -0.038, 0.9, 0], [0.01, 0.026, 0.004, 0.7, 1], [-0.012, 0.03, 0.022, 2.2, 0]].forEach(([x, dy, z, r, d], i) => {
      const w = new T.Group(); w.position.set(x, 0.03 + dy, z); w.rotation.set(0, r, (i % 2 ? 0.14 : -0.1)); g.add(w);
      if (d) { mesh(w, drum, batter, null, [0, 0, Math.PI / 2]); mesh(w, bone, R.matte(C('#efe2c6'), 0.5), [0.037, 0, 0], [0, 0, Math.PI / 2]); } else mesh(w, flat, batter);
    });
    chop(g, 40, 0.07, 0.056);
    ramekin(g, [0.088, 0.012, 0.062], R.mat('wingDip', () => R.phys({ color: C('#f0a04a'), roughness: 0.3, clearcoat: 0.6 })), 0.025);
    lemonHalf(g, [-0.075, 0.026, 0.066], [-0.5, 0.4, 0], 0.85);
  };

  /* ---------- truffle fries ---------- */
  const truffleM = () => R.textured('truffleM', R.tex('truffleT', 128, 128, (c, w, h) => { c.fillStyle = '#2b2019'; c.fillRect(0, 0, w, h); R.rand(6); c.strokeStyle = 'rgba(214,190,160,0.75)'; for (let i = 0; i < 26; i++) { c.lineWidth = 0.6 + R.rand() * 1.6; let x = R.rand() * w, y = R.rand() * h; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) { x += (R.rand() - 0.5) * 40; y += (R.rand() - 0.5) * 40; c.lineTo(x, y); } c.stroke(); } }), { roughness: 0.6 });
  F.trufflefries = function (g) {
    const y = F.slate(g, 0.25, 0.17);
    const cup = new T.Group(); cup.position.set(-0.025, y, -0.005); g.add(cup);
    mesh(cup, R.lathe([[0, 0], [0.036, 0], [0.037, 0.003], [0.049, 0.074], [0.0505, 0.075], [0.048, 0.076], [0.0355, 0.005], [0, 0.005]], 56), R.mat('hammered', () => R.std({ color: C('#d2905c'), metalness: 0.5, roughness: 0.3, envMapIntensity: 1.5, side: T.DoubleSide })));
    mesh(cup, new T.CircleGeometry(0.044, 32), R.matte(C('#a8742a'), 0.8), [0, 0.056, 0], [-Math.PI / 2, 0, 0]);
    const fries = R.textured('fries', F.tx.fries(), { roughness: 0.6, bumpScale: 0.5 }), fry = R.jitter(new T.BoxGeometry(0.0088, 0.08, 0.0088, 1, 6, 1), 0.0011, 70, 1);
    inst(cup, fry, fries, 46, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 46) * 0.037; q.position.set(Math.cos(a) * d * 1.12, 0.07 + rnd(0, 0.026) - d * 0.25, Math.sin(a) * d * 1.12); q.rotation.set(Math.sin(a) * d * 11 + rnd(-0.12, 0.12), rnd(0, 3), -Math.cos(a) * d * 11 + rnd(-0.12, 0.12)); });
    inst(g, fry, fries, 7, (q, i) => { q.position.set(0.055 + (i % 3) * 0.012, y + 0.005 + Math.floor(i / 3) * 0.008, -0.045 + (i % 4) * 0.012); q.rotation.set(Math.PI / 2, 0, 0.5 + i * 0.7); });
    inst(cup, new T.CylinderGeometry(0.0085, 0.0085, 0.0009, 18), truffleM(), 17, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 17) * 0.04; q.position.set(Math.cos(a) * d, 0.133 - d * 0.6 + rnd(0, 0.006), Math.sin(a) * d); q.rotation.set(rnd(-0.6, 0.6), rnd(0, 3), rnd(-0.6, 0.6)); });
    inst(cup, R.jitter(new T.BoxGeometry(0.016, 0.0007, 0.007, 4, 1, 2), 0.0012, 200, 4), R.std({ color: C('#f7ecc8'), roughness: 0.55 }), 16, (q, i) => { const a = i * 2.1 + 1, d = Math.sqrt(i / 16) * 0.042; q.position.set(Math.cos(a) * d, 0.136 - d * 0.6 + rnd(0, 0.006), Math.sin(a) * d); q.rotation.set(rnd(-0.7, 0.7), rnd(0, 3), rnd(-0.7, 0.7)); });
    ramekin(g, [0.072, y, 0.045], R.mat('aioli', () => R.phys({ color: C('#f5e6b0'), roughness: 0.35, clearcoat: 0.6 })), 0.025);
    mesh(g, F.blob(0.014, 0.0022, 260, 5, 0.85), R.textured('truffleSkin', R.surface('truffleS', { base: '#1c1410', dark: 1, darkAmt: 0.7, dots: [['rgba(70,50,36,0.9)', 500, 1.6]], repeat: [3, 3] }), { roughness: 0.95, bumpScale: 2 }), [0.098, y + 0.011, -0.012]);
    herbs(g, 6, 0.008, [0.1, y + 0.002, -0.055], 0.8);
  };

  /* ---------- beef bone marrow ---------- */
  F.bonemarrow = function (g) {
    const y = F.board(g, 0.29, 0.19), L = 0.145, H = 0.026;
    const rad = t => 0.0185 + 0.0085 * Math.pow(Math.abs(2 * t - 1), 3), inner = t => rad(t) * 0.7;
    const bone = R.mat('boneM', () => R.std({ map: R.surface('boneT', { base: '#f0e3c6', dark: 1, darkAmt: 0.3, dots: [['rgba(150,100,50,0.4)', 220, 1.8, 'grain']], repeat: [2, 1] }), roughness: 0.6, emissive: C('#5a4a34'), emissiveIntensity: 0.6, side: T.DoubleSide }));
    const marrow = R.mat('marrowM', () => R.phys({ map: R.surface('marrowT', { base: '#e6b878', dark: 1, darkAmt: 0.45, light: 1, lightAmt: 0.25, dots: [['rgba(110,55,15,0.65)', 260, 3], ['rgba(255,235,190,0.6)', 200, 2]], repeat: [2, 1] }), roughness: 0.16, clearcoat: 1, side: T.DoubleSide }));
    const outer = grid(40, 24, (t, v) => { const a = v * Math.PI; return [(t - 0.5) * L, H - Math.sin(a) * rad(t) * 0.95, Math.cos(a) * rad(t)]; });
    const rim = R.merge([1, -1].map(s => grid(40, 2, (t, v) => [(t - 0.5) * L, H + Math.sin(v * Math.PI) * 0.0012, s * (inner(t) + (rad(t) - inner(t)) * v)])).concat([0, 1].map(e => grid(2, 24, (u, v) => { const a = v * Math.PI, k = u * rad(e); return [(e - 0.5) * L, H - Math.sin(a) * k * 0.95, Math.cos(a) * k]; }))));
    const fill = grid(48, 16, (t, v) => { const z = (v * 2 - 1) * inner(t); return [(t - 0.5) * L * 0.985, H - 0.0014 + (1 - Math.pow(v * 2 - 1, 4)) * (R.fbm(t * 16, v * 5, 1, 3, 4)) * 0.006, z]; });
    [[-0.022, -0.04, 0.08], [-0.03, 0.026, -0.1]].forEach(([x, z, r], i) => {
      const b = new T.Group(); b.position.set(x, y, z); b.rotation.y = r; g.add(b);
      mesh(b, outer, bone); mesh(b, rim, bone); mesh(b, fill, marrow);
      inst(b, new T.BoxGeometry(0.0034, 0.0006, 0.0022), R.matte(C('#3c7a2c'), 0.6), 34, (q, k) => { q.position.set(rnd(-0.06, 0.06), H + 0.0035, rnd(-0.01, 0.01)); q.rotation.set(rnd(-0.4, 0.4), k, 0); });
      inst(b, new T.BoxGeometry(0.002, 0.0015, 0.002), R.mat('saltM', () => R.std({ color: C('#ffffff'), roughness: 0.25 })), 26, (q, k) => { q.position.set(rnd(-0.06, 0.06), H + 0.004, rnd(-0.011, 0.011)); q.rotation.set(k, k * 2, 0); });
    });
    toastSlice(g, [0.092, y + 0.007, -0.052], [0, 0.4, 0]); toastSlice(g, [0.094, y + 0.02, -0.044], [0.12, 0.9, 0.05]);
    herbs(g, 20, 0.022, [0.092, y + 0.002, 0.02]);
    inst(g, new T.TorusGeometry(0.0075, 0.0011, 6, 20), R.phys({ color: C('#b25aa0'), roughness: 0.3, clearcoat: 0.6 }), 7, (q, i) => { q.position.set(0.092 + rnd(-0.014, 0.014), y + 0.017, 0.02 + rnd(-0.014, 0.014)); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
    lemonHalf(g, [0.092, y + 0.018, 0.068], [-0.4, 0.3, 0], 0.8);
  };

  /* ---------- Siberian caviar ---------- */
  const iceM = () => R.mat('ice', () => R.phys({ color: C('#eaf6ff'), roughness: 0.04, transparent: true, opacity: 0.55, clearcoat: 1 }));
  const roeM = () => R.mat('roeM', () => R.phys({ roughness: 0.12, clearcoat: 1, envMapIntensity: 1.5 }));
  F.caviar = function (g) {
    const y = F.bowl(g, 0.098, 0.044, { color: C('#20262c') });
    mesh(g, new T.CircleGeometry(0.084, 40), R.glossy(C('#b8cbd6'), 0.15), [0, y + 0.018, 0], [-Math.PI / 2, 0, 0]);
    inst(g, R.jitter(R.roundedBox(0.017, 0.017, 0.017, 0.004, 0.003), 0.0012, 180, 2), iceM(), 34, (q, i) => { const a = i * 2.4, d = 0.03 + Math.sqrt(i / 34) * 0.044; q.position.set(Math.cos(a) * d, y + 0.013 + Math.max(0, d - 0.05) * 0.62 + rnd(0, 0.006), Math.sin(a) * d); q.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); });
    const tin = new T.Group(); tin.position.set(0, y + 0.02, 0); tin.rotation.set(0.05, 0, -0.04); g.add(tin);
    mesh(tin, R.lathe([[0, 0], [0.04, 0], [0.0415, 0.002], [0.0415, 0.02], [0.0395, 0.0205], [0.0395, 0.006], [0, 0.006]], 56), R.glossy(C('#1f4f86'), 0.2)); mesh(tin, new T.TorusGeometry(0.0408, 0.0011, 6, 56).rotateX(Math.PI / 2), R.gold(), [0, 0.0205, 0]);
    mesh(tin, F.blob(0.0385, 0.0006, 200, 2, 0.2), R.glossy(C('#101312'), 0.25), [0, 0.0125, 0]);
    const n = Math.round(620 * (R.Q.low ? 0.7 : 1));
    inst(tin, F.sphere(0.0018, 10, 8), roeM(), n, (q, i) => { const a = i * 2.39996, d = Math.sqrt(i / n) * 0.038; q.position.set(Math.cos(a) * d + rnd(-0.0006, 0.0006), 0.0128 + Math.sqrt(Math.max(0, 1 - Math.pow(d / 0.0395, 2))) * 0.0078, Math.sin(a) * d + rnd(-0.0006, 0.0006)); }, ['#15191a', '#1f2623', '#2a322b', '#0f1213', '#38402f']);
    // blinis with sour cream
    const pan = R.lathe([[0, 0], [0.018, 0], [0.0205, 0.0028], [0.0185, 0.0058], [0, 0.0062]], 36), pm = R.mat('bliniM', () => R.std({ map: R.surface('bliniT', { base: '#d69a4a', dark: 1, darkAmt: 0.45, light: 1, lightAmt: 0.2, dots: [['rgba(255,226,160,0.5)', 120, 3]], repeat: [2, 1] }), roughness: 0.75 }));
    [[0.118, 0.045], [0.124, -0.002], [0.107, 0.088]].forEach(([x, z], i) => {
      const b = new T.Group(); b.position.set(x, 0, z); g.add(b); mesh(b, R.jitter(pan.clone(), 0.0006, 150, i), pm);
      F.rosette(b, [0, 0.0058, 0], 0.0105, 0.009);
      inst(b, F.sphere(0.0017, 8, 6), roeM(), 22, (q, k) => { const a = k * 2.4, d = Math.sqrt(k / 22) * 0.007; q.position.set(Math.cos(a) * d, 0.0152 - d * 0.55, Math.sin(a) * d); }, ['#15191a', '#2a322b']);
    });
    const sp = new T.Group(); sp.position.set(-0.03, y + 0.045, 0.02); sp.rotation.set(-0.12, 2.6, 0.12); g.add(sp); // mother-of-pearl spoon
    const pearl = R.mat('pearlM', () => R.phys({ color: C('#f3ece6'), roughness: 0.18, clearcoat: 1, sheen: 1, sheenColor: '#cfe0ff' }));
    mesh(sp, F.sphere(0.012, 24, 14).scale(0.8, 0.22, 1.25), pearl); mesh(sp, R.roundedBox(0.005, 0.0022, 0.075, 0.002, 0.0007), pearl, [0, 0, -0.05]);
  };

  /* ---------- A5 Miyazaki wagyu ---------- */
  F.wagyu = function (g) {
    const y = F.plate(g, 0.14, { color: C('#1d1a19') }), W = 0.062, H = 0.024;
    const face = faceTex('wagyuT', W, H, (c, w, h) => {
      c.fillStyle = '#3a1c10'; c.fillRect(0, 0, w, h);
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5b2c1c'); gr.addColorStop(0.12, '#b8605a'); gr.addColorStop(0.3, '#d9777a'); gr.addColorStop(0.7, '#d9777a'); gr.addColorStop(0.88, '#b8605a'); gr.addColorStop(1, '#5b2c1c');
      c.fillStyle = gr; c.fillRect(7, 5, w - 14, h - 10); R.rand(19);
      for (let i = 0; i < 150; i++) { // fine marbling
        c.strokeStyle = `rgba(255,236,226,${0.45 + R.rand() * 0.5})`; c.lineWidth = 0.6 + R.rand() * 2.4; let x = 10 + R.rand() * (w - 20), yy = 14 + R.rand() * (h - 28); c.beginPath(); c.moveTo(x, yy);
        for (let k = 0; k < 4; k++) { x += (R.rand() - 0.5) * 26; yy += (R.rand() - 0.5) * 14; c.lineTo(x, Math.max(12, Math.min(h - 12, yy))); } c.stroke();
      }
    });
    const cut = R.mat('wagyuM', () => R.phys({ map: face, roughness: 0.3, clearcoat: 0.7 })), sear = R.textured('sear', F.tx.sear(), { roughness: 0.6, bumpScale: 1.4 });
    F.pool(g, 0.034, R.glossy(C('#2a1208'), 0.1), [0.052, y, 0.05], 5, 1.3, 0.8);
    inst(g, sliceGeo(W, H, 0.0105, 0.12), [cut, sear], 7, (q, i) => { q.position.set(-0.03 + i * 0.004, y + 0.001, -0.052 + i * 0.0165); q.rotation.set(-0.62, 0.22 - i * 0.03, 0); });
    salt(g, 40, 0.045, y + 0.021, [-0.018, 0.0]);
    // salt mound, wasabi, roasted garlic, charred leek
    mesh(g, F.blob(0.012, 0.0012, 300, 2, 0.55), R.mat('saltHeap', () => R.std({ map: R.surface('saltT', { base: '#f3f1ec', dark: 1, darkAmt: 0.25, dots: [['rgba(255,255,255,1)', 700, 1.4], ['rgba(150,145,140,0.4)', 200, 1]], repeat: [2, 2] }), roughness: 0.5 })), [0.072, y + 0.003, -0.05]);
    mesh(g, F.blob(0.0095, 0.0013, 260, 5, 0.75), R.mat('wasabiM', () => R.std({ color: C('#9dbf5c'), roughness: 0.65 })), [0.088, y + 0.005, -0.02]);
    const clove = F.blob(0.0085, 0.0007, 160, 7); clove.scale(0.8, 0.75, 1.35);
    [[0.05, 0.012, 0.3], [0.064, 0.02, 1.2], [0.052, 0.03, 2.4]].forEach(([x, z, r]) => mesh(g, clove, R.mat('garlicM', () => R.phys({ map: R.surface('garlicT', { base: '#e0b46a', dark: 1, darkAmt: 0.55, dots: [['rgba(120,60,15,0.5)', 120, 3]], repeat: [1, 1] }), roughness: 0.4, clearcoat: 0.4 })), [x, y + 0.006, z], [0, r, 0]));
    [[-0.078, 0.02, 0.15], [-0.086, 0.0, 0.05]].forEach(([x, z, r]) => mesh(g, R.displace(new T.CylinderGeometry(0.0058, 0.0062, 0.085, 14, 4), 0.0008, 90, 2), R.mat('leekM', () => R.phys({ map: R.surface('leekT', { base: '#c8cf86', dark: 1, darkAmt: 0.5, dots: [['rgba(25,18,8,0.75)', 130, 5]], repeat: [1, 1] }), roughness: 0.4, clearcoat: 0.5 })), [x, y + 0.006, z], [Math.PI / 2, 0, r]));
  };

  /* ---------- firewood duck breast ---------- */
  F.duck = function (g) {
    const y = F.plate(g, 0.145), W = 0.056, H = 0.026;
    const face = faceTex('duckT', W, H, (c, w, h) => {
      const gr = c.createRadialGradient(w / 2, h * 0.62, 8, w / 2, h * 0.6, w * 0.52); gr.addColorStop(0, '#d2545a'); gr.addColorStop(0.55, '#c04a4e'); gr.addColorStop(0.85, '#94493c'); gr.addColorStop(1, '#6e3a26');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
      c.lineWidth = 15; c.strokeStyle = '#f0d9ae'; c.beginPath(); c.moveTo(0, h * 0.5); c.bezierCurveTo(w * 0.1, 8, w * 0.35, 8, w / 2, 8); c.bezierCurveTo(w * 0.65, 8, w * 0.9, 8, w, h * 0.5); c.stroke(); // fat under the skin
      c.strokeStyle = 'rgba(255,215,205,0.35)'; c.lineWidth = 1.4; R.rand(5); for (let i = 0; i < 30; i++) { const x = R.rand() * w, yy = h * 0.35 + R.rand() * h * 0.6; c.beginPath(); c.moveTo(x, yy); c.lineTo(x + 14, yy + 3); c.stroke(); }
      R.noiseOver(c, w, h, 'multiply', 0.25, 0.6);
    });
    const skin = R.textured('duckSkin', R.surface('duckSkinT', { base: '#9a4c16', dark: 1, darkAmt: 0.6, light: 1, lightAmt: 0.25, dots: [['rgba(60,22,4,0.6)', 400, 2]], repeat: [14, 14] }), { roughness: 0.28, bumpScale: 1 });
    // carrot purée swoosh
    const puree = R.glossy(C('#ea7a1c'), 0.35);
    mesh(g, grid(40, 8, (t, v) => { const a = -0.5 + t * 2.3, w = 0.02 * Math.pow(1 - t, 0.8) + 0.002, r = 0.085 + (v - 0.5) * 2 * w; return [Math.cos(a) * r - 0.022, y + 0.001 + Math.sin(v * Math.PI) * 0.0045 * (1 - t * 0.6), -Math.sin(a) * r * 0.85 + 0.02]; }), R.mat('pureeM', () => R.phys({ color: C('#ea7a1c'), roughness: 0.32, clearcoat: 0.6, side: T.DoubleSide })));
    mesh(g, F.blob(0.0165, 0.0012, 120, 3, 0.45), puree, [0.053, y + 0.004, 0.062]);
    F.pool(g, 0.03, R.glossy(C('#4a0a12'), 0.08), [-0.035, y, 0.062], 8, 1.35, 0.75);
    inst(g, sliceGeo(W, H, 0.0095, 0.85), [R.mat('duckM', () => R.phys({ map: face, roughness: 0.34, clearcoat: 0.6 })), skin], 8, (q, i) => { const t = i / 7; q.position.set(-0.036 + t * 0.062, y + 0.001, -0.032 + t * 0.052 + Math.sin(t * 3) * 0.006); q.rotation.set(-0.55, 0.85 - t * 0.35, 0); });
    // baby carrots and cherries
    const car = R.taperTube(new T.CatmullRomCurve3([V3(0, 0, 0), V3(0.02, 0.001, 0.002), V3(0.045, 0, 0), V3(0.07, 0.001, -0.002)]), 24, 0.0062, 12, t => 1 - 0.82 * t);
    [[-0.062, -0.07, -0.15], [-0.055, -0.083, 0.05]].forEach(([x, z, r]) => { const c = new T.Group(); c.position.set(x, y + 0.006, z); c.rotation.y = r; g.add(c); mesh(c, car, R.glossy(C('#e8711a'), 0.35)); for (let k = -1; k <= 1; k++) mesh(c, new T.CylinderGeometry(0.0009, 0.0012, 0.022, 5), R.glossy(C('#5f9a38'), 0.4), [-0.01, 0.002, k * 0.0025], [0, k * 0.2, Math.PI / 2 + 0.15]); });
    F.cherry(g, [-0.075, y + 0.001, 0.045], 0.0085); F.cherry(g, [-0.012, y + 0.001, 0.083], 0.0085);
    herbs(g, 9, 0.012, [0.03, y + 0.022, 0.002], 0.75); salt(g, 18, 0.03, y + 0.027, [-0.005, -0.008]);
  };

  /* ---------- chocolate mousse ---------- */
  const mousseM = () => R.mat('mousseM', () => R.phys({ map: R.surface('mousseT', { base: '#4c2716', dark: 1, darkAmt: 0.25, light: 1, lightAmt: 0.1, dots: [['rgba(20,8,3,0.35)', 260, 0.9]], repeat: [5, 5] }), roughness: 0.55, sheen: 0.5, sheenColor: '#b88a6a' }));
  const caramelM = () => R.glossy(C('#c4701a'), 0.06);
  function curl(len, r) { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * 11; pts.push(V3(Math.cos(a) * r, t * len, Math.sin(a) * r)); } return new T.TubeGeometry(new T.CatmullRomCurve3(pts), 40, r * 0.42, 5); }
  F.mousse = function (g) {
    const y = F.plate(g, 0.1);
    const cup = R.lathe([[0, 0], [0.034, 0], [0.035, 0.003], [0.007, 0.009], [0.006, 0.03], [0.014, 0.036], [0.05, 0.052], [0.06, 0.074], [0.0585, 0.0745], [0.048, 0.054], [0.012, 0.039], [0, 0.038]], 56);
    mesh(g, cup, R.glass(), [0, y, 0]);
    const topY = d => y + 0.071 + (1 - Math.pow(d / 0.0565, 2)) * 0.011;
    mesh(g, R.displace(R.lathe([[0, 0.039], [0.012, 0.04], [0.047, 0.055], [0.0565, 0.071], [0.048, 0.0741], [0.036, 0.0775], [0.02, 0.0806], [0, 0.082]], 56), 0.0012, 60, 4), mousseM(), [0, y, 0]);
    const zig = []; for (let i = 0; i <= 90; i++) { const t = i / 90, u = t * 2 - 1, w = Math.sqrt(Math.max(0.02, 1 - u * u)) * 0.05, x = u * 0.047, z = Math.sin(t * 40) * w; zig.push(V3(x, topY(Math.hypot(x, z)) + 0.0009, z)); }
    mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(zig), R.seg(360), 0.0013, 7), caramelM());
    F.rosette(g, [0.004, topY(0) - 0.001, 0], 0.02, 0.024); mesh(g, F.blob(0.0062, 0.0006, 200, 3, 0.55), caramelM(), [0.004, topY(0) + 0.0225, 0]);
    inst(g, curl(0.016, 0.003), R.glossy(C('#4a2413'), 0.4), 11, (q, i) => { const a = i * 2.4 + 0.5, d = 0.026 + (i % 4) * 0.006; q.position.set(Math.cos(a) * d, topY(d) + 0.003, Math.sin(a) * d); q.rotation.set(rnd(1, 2), a, rnd(-0.6, 0.6)); });
    F.mint(g, [0.02, topY(0.02) + 0.004, 0.012], 0.6, 0.9); F.raspberry(g, [0.03, topY(0.032), 0.004]);
    for (let i = 0; i < 6; i++) mesh(g, F.sphere(0.0035 - i * 0.0003, 14, 8).scale(1, 0.4, 1), caramelM(), [Math.cos(0.4 + i * 0.3) * 0.075, y + 0.002, Math.sin(0.4 + i * 0.3) * 0.075]);
    inst(g, curl(0.02, 0.003), R.glossy(C('#4a2413'), 0.4), 4, (q, i) => { q.position.set(-0.07 + i * 0.006, y + 0.003, -0.035 + i * 0.012); q.rotation.set(Math.PI / 2, 0, i); });
  };

  /* ---------- ice cream with homemade cookies ---------- */
  function cookie(g, pos, rot, seed) {
    const c = new T.Group(); c.position.set(...pos); c.rotation.set(...(rot || [0, 0, 0])); g.add(c);
    const geo = R.lathe([[0, 0], [0.03, 0], [0.0355, 0.003], [0.034, 0.0075], [0.026, 0.0105], [0, 0.0112]], 48); R.displace(geo, 0.0022, 80, seed);
    mesh(c, geo, R.textured('cookieM', R.surface('cookieT', { base: '#c88a45', dark: 1, darkAmt: 0.55, light: 1, lightAmt: 0.22, dots: [['rgba(120,65,20,0.5)', 500, 1.8], ['rgba(245,205,140,0.5)', 300, 1.6]], repeat: [6, 2] }), { roughness: 0.85, bumpScale: 1.6 }));
    inst(c, F.blob(0.0042, 0.0007, 300, 4, 0.7), R.glossy(C('#2a1409'), 0.35), 13, (q, i) => { const a = i * 2.4 + seed, d = Math.sqrt((i + 0.4) / 13) * 0.0285; q.position.set(Math.cos(a) * d, 0.0112 - Math.pow(d / 0.03, 4) * 0.003, Math.sin(a) * d); q.rotation.y = i; q.scale.setScalar(0.75 + (i % 4) * 0.13); });
  }
  F.cookieice = function (g) {
    const y = F.plate(g, 0.14);
    const b = new T.Group(); b.position.set(-0.03, y, -0.012); g.add(b); F.bowl(b, 0.058, 0.036);
    [[-0.014, 0, 0.006, 5], [0.019, 0.002, -0.002, 6], [0.0, 0.024, 0.003, 7]].forEach(([x, dy, z, s]) => { mesh(b, F.blob(0.0245, 0.002, 85, s, 0.88), vanilla(), [x, 0.035 + dy, z]); mesh(b, R.displace(new T.TorusGeometry(0.0215, 0.003, 8, 32).rotateX(Math.PI / 2), 0.0013, 200, s), vanilla(), [x, 0.027 + dy, z]); });
    for (let k = 0; k < 5; k++) { const a = k * 1.25, pts = []; for (let s = 0; s <= 10; s++) { const ph = 0.1 + s / 10 * (0.9 + (k % 3) * 0.2); pts.push(V3(Math.cos(a) * Math.sin(ph) * 0.0255, 0.059 + Math.cos(ph) * 0.0222, 0.003 + Math.sin(a) * Math.sin(ph) * 0.0255)); } mesh(b, R.taperTube(new T.CatmullRomCurve3(pts), 20, 0.0024, 6, t => 0.8 + 0.4 * t), R.glossy(C('#2b0f05'), 0.1)); }
    mesh(b, F.blob(0.0115, 0.0009, 200, 3, 0.4), R.glossy(C('#2b0f05'), 0.1), [0, 0.0815, 0.003]);
    cookie(b, [0.026, 0.05, -0.024], [1.15, 0.5, 0.35], 3);
    cookie(g, [0.072, y, 0.03], [0, 0.3, 0], 1); cookie(g, [0.068, y + 0.0108, 0.024], [0.03, 1.4, 0.03], 2); cookie(g, [0.04, y + 0.008, 0.072], [-0.32, 0.4, 0.25], 5);
    dots(g, 22, 0.055, y + 0.001, R.jitter(new T.DodecahedronGeometry(0.0022, 0), 0.0006, 900, 4), R.std({ color: C('#c08a48'), roughness: 0.85 }), null, [0.05, 0.04]);
    F.mint(b, [-0.012, 0.079, 0.012], 0.4, 0.9);
  };

  /* ================= SARAWAK ================= */

  /* ---------- fish ---------- */
  // whole fish lying on its side, head toward -x. style: 'empurau' (big silver-gold scales) or 'smoked'
  const fishTex = style => R.tex('fish' + style, 512, 256, (c, w, h) => {
    const sm = style === 'smoked', gr = c.createLinearGradient(0, 0, 0, h);
    (sm ? ['#4a2a12', '#8a5524', '#b87c3a', '#8a5524'] : ['#4d3a22', '#a8752f', '#dcb06a', '#e8cf9a']).forEach((col, i) => gr.addColorStop(i / 3, col)); c.fillStyle = gr; c.fillRect(0, 0, w, h);
    const sz = sm ? 9 : 17; for (let y = 0, k = 0; y < h + sz; y += sz * 0.62, k++) for (let x = w * 0.2 + (k % 2) * sz / 2; x < w * 0.95; x += sz) { // scales
      c.strokeStyle = 'rgba(50,26,8,0.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(x, y, sz * 0.56, -1.35, 1.35); c.stroke(); c.strokeStyle = 'rgba(255,238,195,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(x - 1.8, y, sz * 0.5, -1, 1); c.stroke(); }
    c.fillStyle = sm ? 'rgba(70,38,14,0.75)' : 'rgba(120,80,34,0.7)'; c.beginPath(); c.ellipse(w * 0.09, h / 2, w * 0.125, h * 0.42, 0, 0, 7); c.fill(); // head
    c.strokeStyle = 'rgba(40,18,4,0.85)'; c.lineWidth = 5; c.beginPath(); c.ellipse(w * 0.13, h / 2, w * 0.085, h * 0.34, 0, -1.25, 1.25); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(0, h * 0.56); c.lineTo(w * 0.045, h * 0.6); c.stroke();
    c.fillStyle = '#f3ead2'; c.beginPath(); c.arc(w * 0.075, h * 0.42, 9, 0, 7); c.fill(); c.fillStyle = '#1a1208'; c.beginPath(); c.arc(w * 0.075, h * 0.42, 5, 0, 7); c.fill();
    R.rand(3); // charcoal marks
    for (let i = 0; i < (sm ? 6 : 8); i++) { const x = w * (0.24 + i * 0.09); c.strokeStyle = 'rgba(22,9,2,0.62)'; c.lineWidth = 8 + R.rand() * 4; c.beginPath(); c.moveTo(x + 26, h * 0.06); c.lineTo(x - 22, h * 0.94); c.stroke(); }
    if (!sm) [0.34, 0.49, 0.64].forEach(u => { c.fillStyle = '#5a2c0c'; c.beginPath(); c.ellipse(w * u, h * 0.5, 13, h * 0.3, 0.38, 0, 7); c.fill(); c.fillStyle = '#f7ead0'; c.beginPath(); c.ellipse(w * u, h * 0.5, 8, h * 0.26, 0.38, 0, 7); c.fill(); }); // scored cuts
    for (let i = 0; i < 26; i++) { const x = R.rand() * w, y = R.rand() * h, r = 8 + R.rand() * 26, q = c.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(40,16,3,0.55)'); q.addColorStop(1, 'rgba(40,16,3,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
  }, { max: 512 });
  function fish(g, L, style, pos, rotY) {
    const H = L * 0.3, W = L * 0.15, f = new T.Group(); f.position.set(...pos); f.rotation.y = rotY || 0; g.add(f);
    const half = t => H / 2 * Math.max(0.23 * Math.min(1, t * 14), Math.pow(Math.sin(Math.PI * Math.min(1, Math.pow(Math.max(0.0001, t) / 1.02, 0.68))), 0.72));
    const uv = p => [p[0] / L + 0.5, 0.5 - p[2] / H];
    const m = R.mat('fishM' + style, () => R.phys({ map: fishTex(style), bumpMap: fishTex(style), bumpScale: 0.5, roughness: 0.34, clearcoat: 0.7, side: T.DoubleSide }));
    mesh(f, grid(R.seg(72), R.seg(28), (t, v) => { const a = v * Math.PI * 2, k = half(t); return [(t - 0.5) * L * 0.86 - L * 0.07, W / 2 * (0.45 + 0.55 * k / (H / 2)) * Math.sin(a) + W * 0.45, Math.cos(a) * k]; }, uv), m);
    const fin = R.mat('finM' + style, () => R.phys({ map: R.tex('finT' + style, 128, 128, (c, w, h) => { c.fillStyle = style === 'smoked' ? '#5a3214' : '#8f5a26'; c.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { c.strokeStyle = i % 2 ? 'rgba(30,12,3,0.6)' : 'rgba(245,205,140,0.4)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, h / 2 + (i - 13) * 2); c.lineTo(w, i * 5); c.stroke(); } }), roughness: 0.5, side: T.DoubleSide }));
    mesh(f, grid(8, 14, (u, v) => { const s = v * 2 - 1; return [L * (0.34 + u * (0.1 + 0.075 * Math.abs(s))), W * 0.42 + Math.sin(u * 3 + v * 5) * L * 0.006, s * H * (0.09 + u * 0.36)]; }), fin); // tail
    mesh(f, grid(12, 4, (u, v) => [L * (-0.12 + u * 0.27 + v * 0.03), W * 0.45, -(half(0.34 + u * 0.3) * 0.93 + v * H * 0.2 * Math.sin(0.5 + u * 2.3))]), fin); // back fin
    mesh(f, grid(6, 4, (u, v) => [L * (0.1 + u * 0.1 + v * 0.03), W * 0.45, half(0.62 + u * 0.12) * 0.9 + v * H * 0.17 * (1 - u * 0.5)]), fin);
    mesh(f, grid(6, 4, (u, v) => [L * (-0.24 + v * 0.1), W * (0.9 + 0.03 * v), H * (0.06 + (u - 0.5) * 0.17 * (0.4 + v))]), fin); // side fin
    return f;
  }
  function leafUnder(g, L, W, pos, rotY) { const l = R.leafGeo(L, W, 0.05, 0.0012, 18); l.scale(1, 0.12, 1); l.translate(0, 0, -L / 2); mesh(g, l, bananaMat(), pos, [0, rotY || 0, 0]); }

  /* ---------- pais ikan: fish grilled in banana leaf ---------- */
  F.pais = function (g) {
    const y = F.board(g, 0.29, 0.19);
    const charT = R.tex('paisLeaf', 256, 128, (c, w, h) => { c.fillStyle = '#5c6a24'; c.fillRect(0, 0, w, h); R.noiseOver(c, w, h, 'multiply', 0.5, 0.7); for (let x = 0; x < w; x += 4) { c.fillStyle = x % 8 ? 'rgba(20,30,6,0.25)' : 'rgba(210,215,130,0.16)'; c.fillRect(x, 0, 1.4, h); } R.rand(8); for (let i = 0; i < 16; i++) { const x = R.rand() * w, yy = R.rand() * h, r = 14 + R.rand() * 34, q = c.createRadialGradient(x, yy, 0, x, yy, r); q.addColorStop(0, 'rgba(18,9,3,0.92)'); q.addColorStop(0.6, 'rgba(60,34,10,0.6)'); q.addColorStop(1, 'rgba(60,34,10,0)'); c.fillStyle = q; c.fillRect(x - r, yy - r, r * 2, r * 2); } });
    const leaf = R.mat('paisLeafM', () => R.phys({ map: charT, roughness: 0.45, clearcoat: 0.35, side: T.DoubleSide }));
    // closed parcel
    const p = new T.Group(); p.position.set(-0.03, y, -0.05); p.rotation.y = 0.12; g.add(p);
    mesh(p, grid(40, 24, (t, v) => { const a = v * Math.PI * 2, e = Math.pow(Math.sin(Math.PI * (0.06 + t * 0.88)), 0.35), n = 1 + (R.fbm(t * 9, Math.cos(a) * 1.5, Math.sin(a) * 1.5, 3, 5) - 0.5) * 0.22; return [(t - 0.5) * 0.17, Math.max(0.0006, 0.0125 + Math.sin(a) * 0.0135 * e * n), Math.cos(a) * 0.031 * (0.72 + 0.28 * e) * n]; }), leaf);
    [-0.066, 0.066].forEach(x => mesh(p, new T.CylinderGeometry(0.0011, 0.0007, 0.046, 6), R.matte(C('#d9b678'), 0.7), [x, 0.021, 0], [1.25, 0, 0]));
    // opened parcel with the fish inside
    const o = new T.Group(); o.position.set(-0.018, y, 0.042); o.rotation.y = -0.1; g.add(o);
    mesh(o, grid(30, 16, (t, v) => { const s = v * 2 - 1; return [(t - 0.5) * 0.2 + Math.sin(s * 9) * 0.002, 0.0014 + Math.pow(Math.abs(s), 2.6) * 0.024 + (R.fbm(t * 8, v * 6, 2, 3, 3) - 0.5) * 0.004 + Math.pow(Math.abs(t * 2 - 1), 4) * 0.008, s * 0.048]; }), leaf);
    const fil = F.sphere(0.02, 44, 26); fil.scale(3.3, 0.62, 1.25); R.displace(fil, 0.0028, 110, 6);
    mesh(o, fil, R.mat('spicedFish', () => R.phys({ map: R.surface('spicedT', { base: '#c8621a', dark: 1, darkAmt: 0.55, light: 1, lightAmt: 0.2, dots: [['rgba(120,30,8,0.6)', 260, 2.4], ['rgba(250,200,90,0.55)', 240, 1.8], ['rgba(40,14,4,0.6)', 90, 3]], repeat: [2, 2] }), roughness: 0.32, clearcoat: 0.7 })), [0, 0.0145, 0]);
    inst(o, new T.BoxGeometry(0.02, 0.0006, 0.0011), R.matte(C('#2f6a22'), 0.5), 20, (q, i) => { q.position.set(rnd(-0.05, 0.05), 0.0275 + rnd(0, 0.002), rnd(-0.012, 0.012)); q.rotation.set(0, rnd(0, 3), rnd(-0.2, 0.2)); });
    inst(o, new T.TorusGeometry(0.0042, 0.0014, 6, 14), R.glossy(C('#d4231a'), 0.25), 11, (q, i) => { q.position.set(-0.05 + i * 0.01, 0.0275, rnd(-0.011, 0.011)); q.rotation.set(Math.PI / 2 + rnd(-0.4, 0.4), rnd(-0.4, 0.4), 0); });
    limeHalf(g, [0.105, y + 0.008, 0.055], [-0.45, 0.5, 0]); limeHalf(g, [0.114, y + 0.008, 0.026], [-0.5, -0.4, 0]);
    const s = smallDish(g, [0.103, y, -0.035], 0.028); mesh(s, F.blob(0.017, 0.002, 200, 4, 0.45), sambalM(), [0, 0.0135, 0]);
  };

  /* ---------- kasam ensabi: pickled mustard greens ---------- */
  F.kasam = function (g) {
    const base = F.plate(g, 0.115, { color: C('#2b2622') }), b = new T.Group(); b.position.y = base; g.add(b);
    F.bowl(b, 0.082, 0.046, { color: C('#7d5232') });
    mesh(b, F.blob(0.066, 0.006, 40, 3, 0.36), R.matte(C('#6a6f28'), 0.6), [0, 0.028, 0]);
    const at = (q, i, n, lift) => { const a = i * 2.4, d = Math.sqrt(i / n) * 0.064; q.position.set(Math.cos(a) * d, 0.0285 + Math.sqrt(Math.max(0.02, 1 - Math.pow(d / 0.069, 2))) * 0.024 + rnd(0, lift || 0.004), Math.sin(a) * d); };
    const wet = o => R.mat('kasam' + (o ? 'S' : 'L'), () => R.phys({ roughness: 0.24, clearcoat: 1, side: T.DoubleSide }));
    inst(b, R.jitter(new T.PlaneGeometry(0.018, 0.0095, 5, 3), 0.0036, 170, 4), wet(0), 150, (q, i) => { at(q, i, 150); q.rotation.set(-Math.PI / 2 + rnd(-0.7, 0.7), rnd(-0.5, 0.5), rnd(0, 6)); }, ['#4c4f16', '#5f5f20', '#6d6826', '#3c4012', '#7d7230']);
    inst(b, R.jitter(R.roundedBox(0.017, 0.0042, 0.0055, 0.0018, 0.0012), 0.0006, 200, 2), wet(1), 42, (q, i) => { at(q, i, 42, 0.007); q.rotation.set(rnd(-0.6, 0.6), rnd(0, 6), rnd(-0.6, 0.6)); }, ['#8f8640', '#7d7834', '#a39850', '#6f7030']);
    chilliRings(b, 15, 0.052, 0.0535); anchovies(b, 13, 0.045, 0.0555); shallots(b, 26, (q, i) => { at(q, i, 26, 0.004); q.position.y += 0.004; q.rotation.set(rnd(0, 1), i, 0); });
    limeHalf(g, [0.085, base + 0.007, 0.052], [-0.45, 0.6, 0]);
  };

  /* ---------- linut: sago with sambal ---------- */
  F.linut = function (g) {
    const y = F.board(g, 0.3, 0.2), b = new T.Group(); b.position.set(-0.045, y, 0.0); g.add(b);
    F.bowl(b, 0.085, 0.05, { color: C('#3b2c22') });
    const goo = R.mat('linutM', () => R.phys({ color: C('#ddd3bd'), roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.93, envMapIntensity: 1.5, side: T.DoubleSide }));
    mesh(b, grid(R.seg(40), R.seg(72), (r, v) => { const a = v * Math.PI * 2, d = r * 0.077; return [Math.cos(a) * d, 0.04 + Math.sin(d * 170 - a * 1) * 0.0022 * r * (1.15 - r) * 2.4 + (1 - r * r) * 0.006, Math.sin(a) * d]; }), goo);
    // sago twirled around a bamboo fork (candas) resting on the rim
    const from = V3(-0.004, 0.056, 0.004), to = V3(0.07, 0.125, 0.052), dir = to.clone().sub(from), wood = R.mat('candas', () => R.std({ map: R.woodTex('#c79a55', 'candas'), roughness: 0.6 }));
    const fork = new T.Group(); fork.position.copy(from); fork.quaternion.setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize()); b.add(fork);
    [-0.0035, 0.0035].forEach(x => mesh(fork, new T.CylinderGeometry(0.0022, 0.0013, 0.13, 8), wood, [x, 0.052, 0], [0, 0, x * 12])); mesh(fork, new T.CylinderGeometry(0.0062, 0.0055, 0.012, 12), wood, [0, 0.112, 0]);
    const pts = []; for (let i = 0; i <= 70; i++) { const t = i / 70, a = t * 26, r = 0.0125 * Math.sin(Math.PI * (0.12 + t * 0.8)); pts.push(V3(Math.cos(a) * r, -0.01 + t * 0.036, Math.sin(a) * r)); }
    mesh(fork, new T.TubeGeometry(new T.CatmullRomCurve3(pts), R.seg(220), 0.0058, R.seg(12)), goo);
    mesh(b, R.taperTube(new T.CatmullRomCurve3([V3(-0.004, 0.056, 0.006), V3(-0.012, 0.05, 0.012), V3(-0.022, 0.044, 0.016)]), 16, 0.0075, 10, t => 1 + 0.6 * t), goo);
    // sambal, smoked fish and jungle greens on the side
    const s = smallDish(g, [0.085, y, -0.052], 0.036); F.liquid(s, 0.029, 0.0105, R.glossy(C('#7a1408'), 0.12)); mesh(s, F.blob(0.019, 0.003, 180, 4, 0.4), sambalM(), [0, 0.0125, 0]); chilliRings(s, 6, 0.014, 0.0205);
    const s2 = smallDish(g, [0.087, y, 0.03], 0.034); anchovies(s2, 30, 0.02, 0.0155); shallots(s2, 14, (q, i) => { q.position.set(rnd(-0.018, 0.018), 0.018, rnd(-0.018, 0.018)); q.rotation.set(rnd(0, 1), i, 0); });
    herbs(g, 12, 0.016, [0.035, y + 0.002, 0.082]); limeHalf(g, [0.045, y + 0.008, -0.083], [-0.45, 0.6, 0]);
  };

  /* ---------- sambal tahai: small smoked fish ---------- */
  F.tahai = function (g) {
    const y = F.board(g, 0.28, 0.19); leafUnder(g, 0.25, 0.13, [0, y + 0.001, 0], Math.PI / 2 + 0.1);
    const m = new T.Group(); m.position.set(-0.045, y + 0.002, -0.008); g.add(m);
    const stone = R.textured('mortar', R.surface('mortarT', { base: '#5c5b5a', dark: 1, darkAmt: 0.45, dots: [['rgba(20,20,20,0.7)', 700, 1.6], ['rgba(210,205,200,0.5)', 420, 1.3]], repeat: [6, 3] }), { roughness: 0.95, bumpScale: 1.6, side: T.DoubleSide });
    mesh(m, R.lathe([[0, 0], [0.042, 0], [0.045, 0.006], [0.04, 0.013], [0.064, 0.034], [0.07, 0.054], [0.066, 0.058], [0.059, 0.053], [0.045, 0.026], [0, 0.02]], 64), stone);
    mesh(m, F.blob(0.054, 0.007, 55, 5, 0.42), sambalM(), [0, 0.041, 0]);
    inst(m, R.jitter(new T.BoxGeometry(0.011, 0.004, 0.006, 2, 1, 2), 0.0016, 300, 3), R.phys({ roughness: 0.45, clearcoat: 0.4 }), 38, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 38) * 0.045; q.position.set(Math.cos(a) * d, 0.0635 - d * d * 7 + rnd(-0.001, 0.002), Math.sin(a) * d); q.rotation.set(rnd(-0.5, 0.5), rnd(0, 6), rnd(-0.5, 0.5)); }, ['#6a3c18', '#8a5524', '#a31c0e', '#c23a18', '#532c10']);
    chilliRings(m, 12, 0.036, 0.0635); fish(m, 0.075, 'smoked', [0.0, 0.06, -0.004], 0.5).rotation.z = 0.12;
    [[0.082, -0.045, 0.25], [0.088, -0.014, 0.05], [0.08, 0.02, -0.2]].forEach(([x, z, r]) => fish(g, 0.088, 'smoked', [x, y + 0.003, z], r));
    limeHalf(g, [0.05, y + 0.009, 0.062], [-0.45, 0.4, 0]); limeHalf(g, [0.084, y + 0.009, 0.066], [-0.5, -0.5, 0]);
    inst(g, new T.TorusGeometry(0.008, 0.0012, 6, 20), R.phys({ roughness: 0.3, clearcoat: 0.6 }), 8, (q, i) => { q.position.set(0.02 + rnd(-0.014, 0.014), y + 0.006, 0.07 + rnd(-0.01, 0.01)); q.rotation.set(Math.PI / 2 + rnd(-0.4, 0.4), rnd(-0.4, 0.4), 0); }, ['#b86ab0', '#f1e2ee']);
  };

  /* ---------- ikan empurau panggang ---------- */
  F.empurau = function (g) {
    const y = F.plate(g, 0.142, { oval: true, color: C('#26221f') }); leafUnder(g, 0.31, 0.15, [0, y + 0.002, 0], Math.PI / 2 - 0.08);
    // lemongrass bed
    [[-0.05, -0.03, 0.5], [0.02, -0.02, -0.4], [0.07, 0.02, 0.7]].forEach(([x, z, r]) => mesh(g, R.taperTube(new T.CatmullRomCurve3([V3(-0.045, 0, 0), V3(0, 0.001, 0.001), V3(0.05, 0, 0)]), 14, 0.0048, 8, t => 1 - 0.55 * t), R.glossy(C('#cfd89a'), 0.4), [x, y + 0.012, z], [0, r, 0]));
    fish(g, 0.292, 'empurau', [0.004, y + 0.014, -0.006], 0.05);
    inst(g, new T.TorusGeometry(0.0046, 0.0015, 6, 14), R.glossy(C('#d4231a'), 0.25), 14, (q, i) => { q.position.set(-0.05 + rnd(-0.03, 0.1), y + 0.0585, rnd(-0.026, 0.014)); q.rotation.set(Math.PI / 2 + rnd(-0.4, 0.4), rnd(-0.4, 0.4), 0); });
    inst(g, new T.BoxGeometry(0.022, 0.0012, 0.0014), R.std({ color: C('#f2d98a'), roughness: 0.4 }), 20, (q, i) => { q.position.set(-0.03 + rnd(-0.03, 0.08), y + 0.0595, rnd(-0.024, 0.012)); q.rotation.set(rnd(-0.2, 0.2), rnd(0, 3), rnd(-0.2, 0.2)); });
    herbs(g, 12, 0.02, [-0.012, y + 0.057, -0.006], 0.95);
    limeHalf(g, [-0.045, y + 0.01, 0.075], [-0.45, 0.4, 0]); limeHalf(g, [-0.008, y + 0.01, 0.082], [-0.5, -0.4, 0]);
    mesh(g, F.blob(0.015, 0.002, 200, 4, 0.55), sambalM(), [0.045, y + 0.006, 0.076]);
  };

  /* ---------- Labo Belatuh inspired smoked beef ---------- */
  F.smokedbeef = function (g) {
    const y = F.plate(g, 0.142, { color: C('#38302a') }), W = 0.066, H = 0.03;
    const face = faceTex('briskT', W, H, (c, w, h) => {
      c.fillStyle = '#1a0d07'; c.fillRect(0, 0, w, h); c.fillStyle = '#b5444a'; c.fillRect(10, 11, w - 20, h - 21); // smoke ring under the bark
      const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8d4a3a'); gr.addColorStop(0.5, '#a3614a'); gr.addColorStop(1, '#7f4231'); c.fillStyle = gr; c.fillRect(22, 24, w - 44, h - 44);
      R.rand(9); for (let i = 0; i < 90; i++) { c.strokeStyle = R.rand() > 0.6 ? 'rgba(250,220,185,0.6)' : 'rgba(80,30,18,0.4)'; c.lineWidth = 0.8 + R.rand() * 2.2; const x = 16 + R.rand() * (w - 50), yy = 18 + R.rand() * (h - 34); c.beginPath(); c.moveTo(x, yy); c.quadraticCurveTo(x + 12, yy + (R.rand() - 0.5) * 12, x + 20 + R.rand() * 22, yy + (R.rand() - 0.5) * 8); c.stroke(); }
      c.strokeStyle = 'rgba(246,226,190,0.9)'; c.lineWidth = 6; c.beginPath(); c.moveTo(20, h * 0.66); c.bezierCurveTo(w * 0.3, h * 0.5, w * 0.6, h * 0.8, w - 20, h * 0.6); c.stroke();
    });
    const bark = R.textured('barkM', R.surface('barkT', { base: '#26130a', dark: 1, darkAmt: 0.7, light: 1, lightAmt: 0.12, dots: [['rgba(0,0,0,0.8)', 700, 1.6], ['rgba(150,90,45,0.55)', 300, 1.5]], repeat: [16, 16] }), { roughness: 0.5, bumpScale: 1.8 });
    F.pool(g, 0.044, R.glossy(C('#3a1406'), 0.08), [-0.008, y, 0.012], 7, 1.5, 0.95);
    inst(g, R.jitter(sliceGeo(W, H, 0.0115, 0.18), 0.0009, 120, 3), [R.mat('briskM', () => R.phys({ map: face, roughness: 0.36, clearcoat: 0.6 })), bark], 6, (q, i) => { q.position.set(-0.045 + i * 0.013, y + 0.002, -0.028 + i * 0.013); q.rotation.set(-0.62, 0.42, 0); });
    // shredded beef fried with lemongrass, as in the original dish
    inst(g, R.jitter(new T.BoxGeometry(0.02, 0.0022, 0.0026, 5, 1, 1), 0.0016, 160, 3), R.phys({ roughness: 0.5, clearcoat: 0.25 }), 90, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 90) * 0.027; q.position.set(0.068 + Math.cos(a) * d, y + 0.003 + (1 - d / 0.03) * 0.017 + rnd(0, 0.003), -0.045 + Math.sin(a) * d); q.rotation.set(rnd(-0.5, 0.5), rnd(0, 6), rnd(-0.5, 0.5)); }, ['#6e3a22', '#8a4c2c', '#54290f', '#a3663c', '#c9b46a']);
    [[-0.075, 0.03, 1.2], [-0.066, 0.045, 1.05]].forEach(([x, z, r]) => mesh(g, R.taperTube(new T.CatmullRomCurve3([V3(-0.045, 0, 0), V3(0, 0.001, 0.001), V3(0.05, 0.002, 0)]), 16, 0.0056, 10, t => 1 - 0.6 * t), R.mat('serai', () => R.phys({ map: R.tex('seraiT', 128, 32, (c, w, h) => { const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#efe6cc'); q.addColorStop(0.45, '#d9dfa2'); q.addColorStop(1, '#7fa04a'); c.fillStyle = q; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(60,30,8,0.35)'; for (let i = 0; i < 6; i++) c.fillRect(20 + i * 17, 0, 5, h); }), roughness: 0.4, clearcoat: 0.5 })), [x, y + 0.007, z], [0, r, 0]));
    inst(g, new T.TorusGeometry(0.0085, 0.0013, 6, 22), R.phys({ roughness: 0.25, clearcoat: 0.8 }), 12, (q, i) => { q.position.set(0.035 + rnd(-0.017, 0.017), y + 0.006 + (i % 3) * 0.003, 0.068 + rnd(-0.012, 0.012)); q.rotation.set(Math.PI / 2 + rnd(-0.6, 0.6), rnd(-0.6, 0.6), 0); }, ['#d8508a', '#ec86ae', '#c23a74']);
    herbs(g, 10, 0.013, [-0.005, y + 0.03, -0.004], 0.85); salt(g, 16, 0.03, y + 0.033, [-0.012, -0.004]);
  };

  /* ---------- nasi aruk with grilled fish ---------- */
  F.nasiaruk = function (g) {
    const y = F.plate(g, 0.145); leafUnder(g, 0.23, 0.15, [0, y + 0.002, 0], 0.5);
    const c = [-0.042, -0.022], RR = 0.05;
    mesh(g, new T.SphereGeometry(RR - 0.001, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.62, 1), R.std({ color: C('#94683a'), roughness: 0.85 }), [c[0], y + 0.008, c[1]]);
    R.rand(23);
    inst(g, new T.CapsuleGeometry(0.0012, 0.0042, 2, 6), R.phys({ roughness: 0.5, clearcoat: 0.15 }), Math.round(1300 * R.Q.detail), q => { const th = rnd(0, 6.28), ph = Math.acos(rnd(0.03, 1)); q.position.set(c[0] + Math.sin(ph) * Math.cos(th) * RR, y + 0.008 + Math.cos(ph) * RR * 0.62, c[1] + Math.sin(ph) * Math.sin(th) * RR); q.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3)); }, ['#d9b377', '#c4975a', '#e6cb98', '#a8773c', '#cfa566', '#8a5a2a']);
    anchovies(g, 15, 0.03, y + 0.0395, c); shallots(g, 26, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 26) * 0.036; q.position.set(c[0] + Math.cos(a) * d, y + 0.041 - d * d * 12, c[1] + Math.sin(a) * d); q.rotation.set(rnd(0, 1), i, 0); });
    springOnion(g, 16, (q, i) => { const a = i * 2.2, d = Math.sqrt(i / 16) * 0.034; q.position.set(c[0] + Math.cos(a) * d, y + 0.042 - d * d * 12, c[1] + Math.sin(a) * d); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
    fish(g, 0.17, 'empurau', [0.045, y + 0.006, 0.034], 0.75);
    const cs = R.glossy(C('#2f6a1e'), 0.35), cm = R.matte(C('#d2e6a4'), 0.4);
    for (let i = 0; i < 4; i++) mesh(g, new T.CylinderGeometry(0.0135, 0.0135, 0.0035, 28), [cs, cm, cm], [0.045 + i * 0.013, y + 0.006 + i * 0.0022, -0.072 + i * 0.011], [0.12, 0, 0.18]);
    const s = smallDish(g, [-0.058, y + 0.003, 0.068], 0.027); mesh(s, F.blob(0.0165, 0.002, 200, 4, 0.5), sambalM(), [0, 0.0135, 0]);
    limeHalf(g, [0.09, y + 0.009, -0.022], [-0.45, 0.4, 0]);
  };

  /* ---------- deconstructed laksa Sarawak ---------- */
  F.deconlaksa = function (g) {
    const y = F.slate(g, 0.31, 0.17);
    // little jug of broth to pour
    const j = new T.Group(); j.position.set(-0.105, y, -0.03); g.add(j);
    mesh(j, R.lathe([[0, 0], [0.024, 0], [0.027, 0.004], [0.032, 0.024], [0.027, 0.05], [0.03, 0.063], [0.0285, 0.0635], [0.0255, 0.05], [0.03, 0.024], [0, 0.005]], 56), R.mat('bowlW', () => R.phys({ color: C('#fbf8f1'), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide })));
    mesh(j, new T.TorusGeometry(0.016, 0.0036, 10, 24, Math.PI * 1.15), R.ceramic(), [0, 0.032, -0.03], [0, -Math.PI / 2, 0]).rotation.set(0, Math.PI / 2, 0.3); F.liquid(j, 0.0262, 0.053, R.mat('brothLaksa', () => R.phys({ map: F.tx.broth('#c9662c', 'rgba(215,60,20,0.85)', 'laksa'), roughness: 0.1, clearcoat: 1 })));
    // rice noodles in a neat twist
    const n = new T.Group(); n.position.set(-0.022, y, -0.004); g.add(n); F.pool(n, 0.036, R.glossy(C('#b9501c'), 0.12), [0, 0, 0], 4, 1.15, 1); noodleNest(n, 0.003, '#ece2c8', 30, 0.034, 0.03, 0.0011, 0.0016, 9);
    [[0.004, 0.037, -0.004, 0.4], [-0.012, 0.031, 0.012, 2.5]].forEach(([x, dy, z, r]) => prawn(n, [x, dy, z], r, 0.95));
    herbs(n, 7, 0.009, [0.006, 0.034, 0.012], 0.7);
    [[0.052, -0.05, 0.2], [0.076, -0.044, 0.5], [0.1, -0.05, 0.8]].forEach(([x, z, r]) => prawn(g, [x, y + 0.007, z], r, 1.1));
    // rolled omelette
    const om = R.textured('omelette', F.tx.omelette(), { roughness: 0.7 }), spiral = R.tex('omRoll', 128, 128, (c, w) => { c.fillStyle = '#f0bf3a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#b5761a'; c.lineWidth = 4; c.beginPath(); for (let a = 0; a < 20; a += 0.1) { const r = a * 3.1; c.lineTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); } c.stroke(); });
    const rm = R.mat('omRollM', () => R.std({ map: spiral, roughness: 0.6 })); [[0.055, 0.004], [0.078, 0.01], [0.1, 0.002]].forEach(([x, z], i) => mesh(g, new T.CylinderGeometry(0.0105, 0.0105, 0.014, 28), [om, rm, rm], [x, y + 0.007, z], [0, i, 0]));
    const q = F.blob(0.011, 0.0012, 200, 4); q.scale(1.6, 0.7, 0.9); mesh(g, q, sambalM(), [0.053, y + 0.006, 0.048], [0, 0.5, 0]);
    inst(g, new T.CapsuleGeometry(0.0014, 0.022, 3, 6), R.phys({ color: C('#f7f4e6'), roughness: 0.3, clearcoat: 0.5 }), 18, (o, i) => { o.position.set(0.09 + rnd(-0.01, 0.01), y + 0.003 + (i % 4) * 0.0022, 0.045 + rnd(-0.012, 0.012)); o.rotation.set(Math.PI / 2, 0, 0.6 + rnd(-0.4, 0.4)); });
    for (let i = 0; i < 7; i++) mesh(g, F.sphere(0.0042 - i * 0.0004, 14, 8).scale(1, 0.4, 1), R.glossy(C('#b9501c'), 0.12), [-0.07 + i * 0.013, y + 0.001, 0.058 + Math.sin(i) * 0.004]);
    limeHalf(g, [-0.112, y + 0.007, 0.045], [-0.45, 0.4, 0]); limeHalf(g, [-0.085, y + 0.007, 0.05], [-0.5, -0.4, 0]);
  };

  /* ---------- gula apong panna cotta ---------- */
  F.pannacotta = function (g) {
    const y = F.plate(g, 0.13), c = [-0.01, -0.004];
    F.pool(g, 0.05, syrupM(), [c[0], y, c[1]], 6, 1.15, 1);
    const prof = t => 0.0385 - 0.0085 * t; // side wall radius by height
    mesh(g, R.lathe([[0, 0], [0.037, 0], [0.0385, 0.003], [prof(0.5), 0.02], [prof(1), 0.037], [0.0275, 0.0415], [0.022, 0.0428], [0, 0.0432]], 56), R.mat('pannaM', () => R.phys({ color: C('#f4e4c8'), roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.1, sheen: 0.4, sheenColor: '#fff4dc' })), [c[0], y + 0.002, c[1]]);
    mesh(g, F.blob(0.027, 0.0012, 90, 4, 0.13), syrupM(), [c[0], y + 0.0452, c[1]]);
    [0.3, 1.2, 1.9, 3.0, 3.9, 4.8, 5.6].forEach((a, i) => { const end = [0.75, 0.35, 0.6, 0.3, 0.85, 0.5, 0.4][i], pts = [V3(Math.cos(a) * 0.022, 0.0445, Math.sin(a) * 0.022), V3(Math.cos(a) * 0.0285, 0.042, Math.sin(a) * 0.0285)]; for (let s = 1; s <= 5; s++) { const t = 1 - s / 5 * end; pts.push(V3(Math.cos(a) * (prof(t) + 0.0004), t * 0.037 + 0.001, Math.sin(a) * (prof(t) + 0.0004))); } mesh(g, R.taperTube(new T.CatmullRomCurve3(pts), 24, 0.0027, 8, t => 0.85 + 0.45 * t), syrupM(), [c[0], y + 0.002, c[1]]); });
    // coconut crumble, toasted flakes, an edible flower
    inst(g, R.jitter(new T.DodecahedronGeometry(0.0034, 0), 0.0011, 500, 4), R.std({ roughness: 0.85 }), 42, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 42) * 0.02; q.position.set(0.062 + Math.cos(a) * d, y + 0.003 + (1 - d / 0.02) * 0.006, 0.045 + Math.sin(a) * d); q.rotation.set(i, i * 2, 0); }, ['#c08a4c', '#a8713a', '#dcb27a', '#8f5a2a']);
    inst(g, R.jitter(new T.BoxGeometry(0.017, 0.0007, 0.0055, 5, 1, 1), 0.0022, 150, 2), R.std({ color: C('#fdf3e0'), roughness: 0.6 }), 9, (q, i) => { q.position.set(0.062 + rnd(-0.016, 0.016), y + 0.012, 0.045 + rnd(-0.016, 0.016)); q.rotation.set(rnd(-0.8, 0.8), rnd(0, 3), rnd(-0.8, 0.8)); });
    const fl = new T.Group(); fl.position.set(c[0] + 0.004, y + 0.0495, c[1]); fl.rotation.set(0.2, 0, 0.15); g.add(fl);
    const petal = R.mat('petalM', () => R.phys({ map: R.tex('petalT', 64, 128, (k, w, h) => { const q = k.createLinearGradient(0, h, 0, 0); q.addColorStop(0, '#fff2a8'); q.addColorStop(0.3, '#c9a0e8'); q.addColorStop(1, '#7a3fb8'); k.fillStyle = q; k.fillRect(0, 0, w, h); }), roughness: 0.55, side: T.DoubleSide }));
    for (let i = 0; i < 5; i++) mesh(fl, R.leafGeo(0.0135, 0.0125, 0.35, 0.0004, 8), petal, null, [-0.3, i * Math.PI * 2 / 5, 0]); mesh(fl, F.sphere(0.0022, 12, 8), R.matte(C('#f2c531'), 0.6), [0, 0.002, 0]);
    F.mint(g, [c[0] - 0.014, y + 0.046, c[1] + 0.006], 3.6, 0.7);
  };

  /* ---------- modern kek lapis ---------- */
  F.lapismodern = function (g) {
    const y = F.slate(g, 0.25, 0.15);
    const pat = kind => R.tex('lapisM' + kind, 256, 256, (c, w, h) => {
      const pal = [['#5c1020', '#f1dcb0', '#c9962e', '#1f5a44'], ['#1f5a44', '#f1dcb0', '#5c1020', '#e3b84e']][kind % 2], lines = () => { for (let yy = 0; yy < h; yy += 6) { c.fillStyle = 'rgba(70,28,8,0.22)'; c.fillRect(0, yy, w, 1.4); } };
      c.fillStyle = pal[1]; c.fillRect(0, 0, w, h);
      for (let k = 0; k < 7; k++) { const s = w * (0.72 - k * 0.1); if (s <= 0) break; c.save(); c.translate(w / 2, h / 2); c.rotate(Math.PI / 4); c.fillStyle = pal[k % 4]; c.fillRect(-s / 2, -s / 2, s, s); c.restore(); } // diamond
      [[0, 0], [w, 0], [0, h], [w, h]].forEach(([x, yy]) => { for (let k = 0; k < 4; k++) { const s = w * (0.44 - k * 0.11); c.save(); c.translate(x, yy); c.rotate(Math.PI / 4); c.fillStyle = pal[(k + 2) % 4]; c.fillRect(-s / 2, -s / 2, s, s); c.restore(); } });
      lines(); c.strokeStyle = '#7a4416'; c.lineWidth = 9; c.strokeRect(0, 0, w, h); R.noiseOver(c, w, h, 'multiply', 0.14, 0.5);
    });
    const side = R.mat('lapisSide', () => R.std({ map: R.tex('lapisSideT', 128, 256, (c, w, h) => { const cols = ['#f1dcb0', '#5c1020', '#e8c98a', '#1f5a44', '#f1dcb0', '#c9962e']; for (let i = 0; i < 40; i++) { c.fillStyle = cols[i % cols.length]; c.fillRect(0, i * h / 40, w, h / 40 + 1); c.fillStyle = 'rgba(80,34,10,0.35)'; c.fillRect(0, i * h / 40, w, 1.5); } R.noiseOver(c, w, h, 'multiply', 0.18, 0.6); }), roughness: 0.6 }));
    const f = k => R.mat('lapisMod' + k, () => R.phys({ map: pat(k), roughness: 0.5, clearcoat: 0.2 })), box = (w, h, d, s) => R.jitter(new T.BoxGeometry(w, h, d, 3, 3, 3), 0.00035, 300, s);
    mesh(g, box(0.05, 0.05, 0.026, 2), [side, side, side, side, f(0), f(0)], [-0.062, y + 0.025, -0.012], [0, 0.45, 0]);
    mesh(g, box(0.05, 0.05, 0.026, 3), [side, side, side, side, f(1), f(1)], [0.0, y + 0.025, -0.022], [0, -0.1, 0]);
    mesh(g, box(0.05, 0.05, 0.022, 4), [side, side, side, side, f(0), f(0)], [0.062, y + 0.011, 0.012], [-Math.PI / 2, 0, 0.35]);
    [[-0.03, 0.045, 0.009], [-0.006, 0.05, 0.0075], [0.014, 0.046, 0.006], [0.028, 0.05, 0.0045]].forEach(([x, z, r]) => F.rosette(g, [x, y, z], r, r * 1.35));
    const leafGold = R.gold(), foil = R.jitter(new T.PlaneGeometry(0.01, 0.008, 4, 4).rotateX(-Math.PI / 2), 0.0018, 300, 4);
    [[0.062, 0.0235, 0.012], [0.0, 0.0508, -0.022], [-0.062, 0.0508, -0.012]].forEach(([x, dy, z], i) => mesh(g, foil, R.mat('foilM', () => { const m = leafGold.clone(); m.side = T.DoubleSide; return m; }), [x, y + dy, z], [0, i, 0]));
    dots(g, 26, 0.035, y + 0.001, R.jitter(new T.DodecahedronGeometry(0.002, 0), 0.0006, 900, 4), R.std({ roughness: 0.85 }), ['#5c1020', '#e8c98a', '#1f5a44', '#c9962e'], [0.03, 0.03]);
    F.raspberry(g, [-0.055, y, 0.043]); F.mint(g, [-0.07, y + 0.002, 0.042], 3.9, 0.7);
  };

  /* ---------- tebaloi sago dessert ---------- */
  F.tebaloi = function (g) {
    const base = F.plate(g, 0.142), b = new T.Group(); b.position.set(-0.026, base, -0.006); g.add(b);
    F.bowl(b, 0.078, 0.042, { color: C('#263a3a') });
    F.liquid(b, 0.0695, 0.0335, R.mat('santanM', () => R.phys({ map: R.tex('santanT', 256, 256, (c, w) => { c.fillStyle = '#fbf6ea'; c.fillRect(0, 0, w, w); c.strokeStyle = '#5a270a'; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { c.lineWidth = 16 - k * 4; c.beginPath(); for (let a = 0; a < 4.4; a += 0.06) { const r = 26 + a * 17 + k * 7; c.lineTo(w / 2 + Math.cos(a + k * 2.1) * r, w / 2 + Math.sin(a + k * 2.1) * r); } c.stroke(); } R.noiseOver(c, w, w, 'multiply', 0.08, 0.6); }), roughness: 0.14, clearcoat: 1 })));
    inst(b, F.sphere(0.0036, 14, 10), R.mat('pearlSago', () => R.phys({ color: C('#f1e8d8'), roughness: 0.06, clearcoat: 1, transparent: true, opacity: 0.82 })), 120, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 120) * 0.047; q.position.set(-0.008 + Math.cos(a) * d, 0.034 + Math.max(0, 1 - d / 0.045) * 0.009 + rnd(0, 0.0012), 0.008 + Math.sin(a) * d); });
    // tebaloi: thin crisp sago crackers
    const tm = R.mat('tebaloiM', () => R.std({ map: R.tex('tebaloiT', 256, 256, (c, w, h) => { c.fillStyle = '#e0a045'; c.fillRect(0, 0, w, h); R.noiseOver(c, w, h, 'multiply', 0.45, 0.6); R.specks(c, w, h, 'rgba(255,236,190,0.8)', 420, 2, 5, 'grain'); R.specks(c, w, h, 'rgba(120,58,14,0.55)', 260, 2, 9); const q = c.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.72); q.addColorStop(0, 'rgba(120,55,10,0)'); q.addColorStop(1, 'rgba(110,50,8,0.75)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }), roughness: 0.65, side: T.DoubleSide }));
    const crisp = (s, w, d) => R.jitter(R.jitter(new T.BoxGeometry(w, 0.0024, d, 9, 1, 7), 0.0035, 28, s), 0.0007, 300, s + 3);
    mesh(b, crisp(1, 0.058, 0.044), tm, [0.03, 0.062, -0.03], [1.15, 0.5, 0.25]); mesh(b, crisp(2, 0.05, 0.04), tm, [-0.006, 0.06, -0.043], [1.3, -0.15, -0.2]);
    [[0.08, 0.004, 0.05, 0.3], [0.077, 0.008, 0.046, 0.9], [0.082, 0.012, 0.05, 0.1], [0.078, 0.016, 0.047, 0.6]].forEach(([x, dy, z, r], i) => mesh(g, crisp(i + 4, 0.052, 0.04), tm, [x, base + dy, z], [0, r, 0.02]));
    inst(b, R.jitter(new T.BoxGeometry(0.014, 0.0007, 0.0048, 4, 1, 1), 0.002, 150, 2), R.std({ color: C('#fdf3e0'), roughness: 0.6 }), 10, (q, i) => { q.position.set(-0.01 + rnd(-0.018, 0.018), 0.046, 0.01 + rnd(-0.018, 0.018)); q.rotation.set(rnd(-0.6, 0.6), rnd(0, 3), rnd(-0.6, 0.6)); });
    F.mint(b, [-0.018, 0.045, 0.016], 0.4, 0.9);
  };
})();
