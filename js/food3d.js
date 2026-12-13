/* =========================================================
   Aram Makai – realistic food: shared kit
   Tableware, food textures, garnishes and the buildFood()
   dispatcher. Dishes are in food-western.js / food-local.js.
   Units are metres; every dish sits on y = 0.
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D, R = AM.R;
  const F = (AM.food = {});

  /* ---------- small builders ---------- */
  F.mesh = function (parent, geo, mat, pos, rot, scl) {
    const m = new T.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    if (scl) m.scale.set(scl[0], scl[1], scl[2]);
    parent.add(m); return m;
  };
  F.inst = function (parent, geo, mat, count, fn, colors) {
    const im = new T.InstancedMesh(geo, mat, count), o = new T.Object3D();
    for (let i = 0; i < count; i++) {
      o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1);
      fn(o, i); o.updateMatrix(); im.setMatrixAt(i, o.matrix);
      if (colors) im.setColorAt(i, new T.Color(colors[i % colors.length]));
    }
    parent.add(im); return im;
  };
  F.rnd = (a, b) => a + R.rand() * (b - a);
  F.sphere = (r, ws, hs) => new T.SphereGeometry(r, R.seg(ws || 24), R.seg(hs || 16));
  F.blob = (r, amp, freq, seed, sy) => { const g = R.displace(new T.SphereGeometry(r, R.seg(32), R.seg(20)), amp, freq, seed); if (sy) g.scale(1, sy, 1); return g; };

  /* ---------- textures ---------- */
  const S = (key, o) => R.surface(key, o);
  F.tx = {
    sponge: () => S('sponge', { base: '#f2d69e', dark: 1, darkAmt: 0.12, dots: [['rgba(170,120,60,0.3)', 520, 1.0, 'grain'], ['rgba(255,244,215,0.6)', 300, 0.9]], repeat: [16, 16] }),
    spongeRed: () => S('spongeRed', { base: '#951a2b', dark: 1, darkAmt: 0.15, dots: [['rgba(70,8,15,0.35)', 520, 1.0, 'grain'], ['rgba(255,120,130,0.2)', 250, 0.9]], repeat: [16, 16] }),
    spongeChoc: () => S('spongeChoc', { base: '#3b1f12', dark: 1, darkAmt: 0.4, dots: [['rgba(15,5,2,0.6)', 1000, 1.5, 'grain']], repeat: [10, 10] }),
    cream: () => S('cream', { base: '#fbf3e3', light: 1, lightAmt: 0.15, dark: 1, darkAmt: 0.06, repeat: [6, 6] }),
    chocDust: () => S('chocDust', { base: '#2b150b', dark: 1, darkAmt: 0.5, dots: [['rgba(255,255,255,0.9)', 2200, 0.8]], repeat: [4, 4] }),
    cocoa: () => S('cocoa', { base: '#55301a', dark: 1, darkAmt: 0.7, dots: [['rgba(30,12,4,0.7)', 2500, 0.9]], repeat: [6, 6] }),
    graham: () => S('graham', { base: '#b17b3f', dark: 1, darkAmt: 0.55, dots: [['rgba(80,40,10,0.6)', 1500, 1.4], ['rgba(240,200,140,0.5)', 600, 1]], repeat: [12, 12] }),
    cheese: () => S('cheese', { base: '#f1deb0', dark: 1, darkAmt: 0.1, light: 1, lightAmt: 0.1, dots: [['rgba(200,160,90,0.25)', 300, 1]], repeat: [8, 8] }),
    lady: () => S('lady', { base: '#9a6636', dark: 1, darkAmt: 0.45, dots: [['rgba(60,30,10,0.6)', 900, 1.5, 'grain']], repeat: [10, 10] }),
    sear: () => S('sear', { base: '#4a2614', dark: 1, darkAmt: 0.75, light: 1, lightAmt: 0.12, dots: [['rgba(20,8,3,0.8)', 900, 2], ['rgba(140,80,40,0.5)', 400, 1.6], ['rgba(0,0,0,0.9)', 500, 0.7]], repeat: [6, 6] }),
    batter: () => S('batter', { base: '#c8872f', dark: 1, darkAmt: 0.65, light: 1, lightAmt: 0.3, dots: [['rgba(245,200,110,0.7)', 700, 2.4], ['rgba(110,60,15,0.6)', 600, 1.6]], repeat: [8, 8] }),
    fries: () => S('fries', { base: '#ebbb55', dark: 1, darkAmt: 0.3, light: 1, lightAmt: 0.2, dots: [['rgba(150,90,20,0.35)', 300, 1.3]], repeat: [12, 12] }),
    crust: () => S('crust', { base: '#b5702c', dark: 1, darkAmt: 0.55, light: 1, lightAmt: 0.2, dots: [['rgba(255,225,170,0.35)', 400, 2]], repeat: [8, 8] }),
    toast: () => S('toast', { base: '#e0a85c', dark: 1, darkAmt: 0.4, dots: [['rgba(60,120,30,0.9)', 220, 1.3], ['rgba(140,80,20,0.5)', 600, 1.4, 'grain']], repeat: [10, 10] }),
    vanilla: () => S('vanilla', { base: '#f7eed6', dark: 1, darkAmt: 0.08, dots: [['rgba(20,10,5,0.85)', 260, 0.7]], repeat: [6, 6] }),
    gulaApong: () => S('gulaApong', { base: '#c08a50', dark: 1, darkAmt: 0.35, light: 1, lightAmt: 0.18, repeat: [5, 5] }),
    skin: () => S('skin', { base: '#d39a52', dark: 1, darkAmt: 0.5, light: 1, lightAmt: 0.2, dots: [['rgba(120,60,20,0.5)', 500, 1.6]], repeat: [8, 8] }),
    slate: () => S('slate', { base: '#2c2e31', dark: 1, darkAmt: 0.5, light: 1, lightAmt: 0.12, dots: [['rgba(255,255,255,0.08)', 900, 0.8]], repeat: [3, 3] }),
    rawFish: () => S('rawFish', { base: '#f0cfc2', light: 1, lightAmt: 0.25, dots: [['rgba(255,255,255,0.35)', 300, 1.2, 'grain']], repeat: [8, 8] }),
    omelette: () => S('omelette', { base: '#f3c845', dark: 1, darkAmt: 0.2, dots: [['rgba(170,100,20,0.6)', 300, 2]], repeat: [10, 10] }),
    paper: () => S('paper', { base: '#eee4cb', dark: 1, darkAmt: 0.12, repeat: [2, 2] })
  };

  const tex = (key, w, h, draw, rep) => R.tex(key, w, h, draw, { repeat: rep });
  F.tx.strawberry = () => tex('strawberry', 256, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#9e0d1e'); gr.addColorStop(0.75, '#d51f33'); gr.addColorStop(1, '#f2d45a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    R.rand(4); for (let y = 6; y < h * 0.9; y += 14) for (let x = (y / 14 % 2) * 8; x < w; x += 16) { g.fillStyle = 'rgba(120,0,10,0.6)'; g.beginPath(); g.ellipse(x, y, 3, 4, 0, 0, 7); g.fill(); g.fillStyle = '#f3d36a'; g.beginPath(); g.ellipse(x, y, 1.3, 2, 0, 0, 7); g.fill(); }
  });
  F.tx.broth = (base, oil, key) => tex('broth' + key, 512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    R.noiseOver(g, w, h, 'multiply', 0.25, 2);
    R.rand(8);
    for (let i = 0; i < 160; i++) {
      const x = R.rand() * w, y = R.rand() * h, r = 3 + Math.pow(R.rand(), 3) * 26;
      g.fillStyle = oil; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(x, y, r, r * 0.85, 0, 0, 7); g.fill();
      g.globalAlpha = 0.5; g.strokeStyle = 'rgba(255,230,170,0.7)'; g.lineWidth = 1; g.beginPath(); g.arc(x - r * 0.2, y - r * 0.2, r * 0.6, 3.6, 4.6); g.stroke();
    }
    g.globalAlpha = 1;
  });
  F.tx.citrus = (rind, flesh, key) => tex('citrus' + key, 256, 256, (g, w) => {
    const c = w / 2; g.fillStyle = rind; g.fillRect(0, 0, w, w);
    g.fillStyle = '#f7f3dc'; g.beginPath(); g.arc(c, c, c * 0.92, 0, 7); g.fill();
    for (let i = 0; i < 10; i++) {
      const a0 = i / 10 * Math.PI * 2 + 0.04, a1 = (i + 1) / 10 * Math.PI * 2 - 0.04;
      const gr = g.createRadialGradient(c, c, 4, c, c, c * 0.86); gr.addColorStop(0, '#fffbe0'); gr.addColorStop(1, flesh);
      g.fillStyle = gr; g.beginPath(); g.moveTo(c, c); g.arc(c, c, c * 0.84, a0, a1); g.closePath(); g.fill();
    }
    R.specks(g, w, w, 'rgba(255,255,255,0.5)', 120, 2, 3, 'grain');
  });
  F.tx.leaf = (color, key) => tex('leaf' + key, 128, 256, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    R.noiseOver(g, w, h, 'multiply', 0.2, 0.5);
    g.strokeStyle = 'rgba(230,255,200,0.55)'; g.lineWidth = 4; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(220,255,190,0.35)';
    for (let y = h - 20; y > 10; y -= 18) { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.75, y - 10, w, y - 26); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.25, y - 10, 0, y - 26); g.stroke(); }
  });
  F.tx.ceramicBand = () => tex('ceramicBand', 512, 256, (g, w, h) => {
    g.fillStyle = '#fbf8f1'; g.fillRect(0, 0, w, h);
    const y0 = h * (1 - 0.53), y1 = h * (1 - 0.43); // band on the outer wall just under the rim
    g.fillStyle = '#1f4fa0'; g.fillRect(0, y0, w, 3); g.fillRect(0, y1 - 3, w, 3);
    g.strokeStyle = '#2a5fb8'; g.lineWidth = 2; g.beginPath();
    for (let x = 0; x <= w; x += 4) { const y = (y0 + y1) / 2 + Math.sin(x / w * Math.PI * 24) * (y1 - y0) * 0.25; x ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
  });

  /* ---------- tableware ---------- */
  F.plate = function (parent, r, opts) {
    opts = opts || {};
    const s = r / 0.13;
    const pts = [[0, 0.004], [0.06, 0.004], [0.064, 0], [0.07, 0.002], [0.09, 0.008], [0.117, 0.016], [0.13, 0.021], [0.13, 0.024], [0.117, 0.02], [0.088, 0.012], [0.066, 0.011], [0, 0.011]].map(p => [p[0] * s, p[1]]);
    const geo = R.lathe(pts, 72);
    if (opts.oval) geo.scale(1.3, 1, 0.85);
    const mat = opts.color ? R.mat('plate' + opts.color, () => R.phys({ color: opts.color, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 })) : R.ceramic();
    F.mesh(parent, geo, mat).receiveShadow = true;
    if (!opts.noRim && !opts.color) { const rim = new T.TorusGeometry(0.1285 * s, 0.0011, 6, 80); rim.rotateX(Math.PI / 2); if (opts.oval) rim.scale(1.3, 1, 0.85); F.mesh(parent, rim, R.gold(), [0, 0.0235, 0]); }
    return 0.011; // food sits on this height
  };
  F.slate = function (parent, w, d) {
    const geo = R.jitter(R.roundedBox(w, 0.01, d, 0.02, 0.003), 0.0008, 40, 3);
    F.mesh(parent, geo, R.textured('slate', F.tx.slate(), { roughness: 0.85, bumpScale: 0.8 })).receiveShadow = true;
    return 0.01;
  };
  F.board = function (parent, w, d) {
    const wood = R.woodTex('#9a6233', 'board');
    const m = R.mat('board', () => R.std({ map: wood, bumpMap: wood, bumpScale: 0.02, roughness: 0.55 }));
    F.mesh(parent, R.roundedBox(w, 0.018, d, 0.03, 0.005), m).receiveShadow = true;
    F.mesh(parent, R.roundedBox(0.08, 0.018, 0.045, 0.02, 0.005), m, [w / 2 + 0.03, 0, 0]);
    return 0.018;
  };
  F.bowl = function (parent, r, h, opts) {
    opts = opts || {};
    const pts = [[0, 0], [0.38 * r, 0], [0.4 * r, 0.006], [0.43 * r, 0.008], [0.76 * r, h * 0.35], [0.95 * r, h * 0.8], [r, h], [0.965 * r, h + 0.0012], [0.92 * r, h * 0.8], [0.72 * r, h * 0.37], [0.38 * r, 0.016], [0, 0.014]];
    const geo = R.lathe(pts, 72);
    const mat = opts.pattern ? R.mat('bowlBand', () => R.phys({ map: F.tx.ceramicBand(), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide }))
      : opts.color ? R.mat('bowl' + opts.color, () => R.phys({ color: opts.color, roughness: 0.35, clearcoat: 0.6, side: T.DoubleSide })) : R.mat('bowlW', () => R.phys({ color: '#fbf8f1', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide }));
    F.mesh(parent, geo, mat).receiveShadow = true;
    return 0.014;
  };
  // liquid surface inside a bowl at height y (radius follows the bowl wall)
  F.liquid = function (parent, r, y, mat) { const d = F.mesh(parent, new T.CircleGeometry(r, 64), mat, [0, y, 0], [-Math.PI / 2, 0, 0]); d.receiveShadow = true; return d; };

  /* ---------- garnishes ---------- */
  F.strawberry = function (parent, pos, s, rotY) {
    s = s || 1;
    const g = new T.Group();
    const body = R.lathe([[0, 0], [0.004, 0.0015], [0.009, 0.006], [0.0125, 0.013], [0.0135, 0.019], [0.011, 0.025], [0.006, 0.028], [0, 0.0285]].map(p => [p[0] * s, p[1] * s]), 32);
    R.displace(body, 0.0006 * s, 300 / s, 2);
    F.mesh(g, body, R.mat('strawberry', () => R.phys({ map: F.tx.strawberry(), roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 })));
    const leafM = R.glossy('#3f7f2a', 0.5);
    for (let i = 0; i < 6; i++) { const l = F.mesh(g, F.sphere(0.006 * s, 8, 6), leafM, [Math.cos(i) * 0.006 * s, 0.028 * s, Math.sin(i) * 0.006 * s], [0, -i, 0], [1, 0.18, 0.45]); l.rotation.z = 0.3; }
    F.mesh(g, new T.CylinderGeometry(0.0008 * s, 0.001 * s, 0.008 * s, 5), leafM, [0, 0.032 * s, 0]);
    g.position.set(pos[0], pos[1], pos[2]); g.rotation.y = rotY || 0;
    parent.add(g); return g;
  };
  F.raspberry = function (parent, pos) {
    const g = new T.Group(), list = [], n = 34;
    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 1.2, rr = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996;
      list.push(R.place(F.sphere(0.0028, 8, 6), [Math.cos(a) * rr * 0.008, (y + 0.2) * 0.009 + 0.006, Math.sin(a) * rr * 0.008]));
    }
    F.mesh(g, R.merge(list), R.mat('rasp', () => R.phys({ color: '#b3122b', roughness: 0.35, clearcoat: 0.6, sheen: 0.6, sheenColor: '#ff6070' })));
    g.position.set(pos[0], pos[1], pos[2]); parent.add(g); return g;
  };
  F.blueberry = function (parent, pos, r) {
    r = r || 0.0055;
    const geo = F.blob(r, r * 0.06, 300, 3, 0.85);
    const m = F.mesh(parent, geo, R.mat('blueberry', () => R.phys({ color: '#2b335f', roughness: 0.55, sheen: 1, sheenColor: '#9fb0d8', sheenRoughness: 0.6 })), [pos[0], pos[1] + r * 0.8, pos[2]]);
    F.mesh(m, new T.TorusGeometry(r * 0.25, r * 0.1, 5, 10), R.matte('#1a1a30'), [0, r * 0.83, 0], [Math.PI / 2, 0, 0]);
    return m;
  };
  F.cherry = function (parent, pos, r) {
    r = r || 0.009;
    const m = F.mesh(parent, F.blob(r, r * 0.04, 200, 7, 0.92), R.glossy('#6d0614', 0.15), [pos[0], pos[1] + r * 0.9, pos[2]]);
    const c = new T.QuadraticBezierCurve3(new T.Vector3(0, r * 0.8, 0), new T.Vector3(r * 0.4, r * 2.5, 0), new T.Vector3(r * 1.4, r * 3.4, 0));
    F.mesh(m, new T.TubeGeometry(c, 10, 0.0007, 5), R.matte('#5b4a22', 0.7));
    return m;
  };
  F.mint = function (parent, pos, rotY, s) {
    s = s || 1;
    const g = R.leafGeo(0.026 * s, 0.016 * s, 0.25, 0.0006, 12);
    const m = F.mesh(parent, g, R.mat('mint', () => R.phys({ map: F.tx.leaf('#3f8f38', 'mint'), roughness: 0.4, clearcoat: 0.5, side: T.DoubleSide })), pos, [0.15, rotY || 0, 0]);
    return m;
  };
  // piped cream rosette with twisted star ridges
  F.rosette = function (parent, pos, r, h, mat) {
    const pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([r * Math.pow(1 - t, 0.7) * (1 - 0.15 * Math.sin(t * Math.PI)), t * h]); }
    const geo = R.lathe(pts, 64), p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), t = y / h;
      const k = 1 + 0.16 * Math.cos(8 * (a + t * 2.4)) * (1 - t * 0.6);
      p.setXYZ(i, x * k, y, z * k);
    }
    geo.computeVertexNormals();
    return F.mesh(parent, geo, mat || F.creamMat(), pos);
  };
  F.creamMat = () => R.mat('creamMat', () => R.phys({ map: F.tx.cream(), color: '#fffaf2', roughness: 0.55, sheen: 0.6, sheenColor: '#ffffff', clearcoat: 0.2 }));
  F.sprinkles = function (parent, count, place, colors) {
    const geo = new T.CapsuleGeometry(0.0011, 0.0045, 2, 6);
    return F.inst(parent, geo, R.mat('sprink', () => R.std({ roughness: 0.4 })), count, place, colors || ['#ff4d6d', '#4dc3ff', '#ffe14d', '#6ee07a', '#ffffff', '#b06cff']);
  };
  // glossy blob that pools on a surface (sauce, lava, compote)
  F.pool = function (parent, r, mat, pos, seed, sx, sz) {
    const shape = new T.Shape(), n = 40;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, k = r * (0.75 + 0.45 * R.fbm(Math.cos(a) * 1.5 + 5, Math.sin(a) * 1.5, seed || 1, 3, seed || 1)); const x = Math.cos(a) * k * (sx || 1), y = Math.sin(a) * k * (sz || 1); i ? shape.lineTo(x, y) : shape.moveTo(x, y); }
    const geo = new T.ExtrudeGeometry(shape, { depth: 0.0005, bevelEnabled: true, bevelThickness: 0.0025, bevelSize: 0.003, bevelSegments: 4, curveSegments: 6 });
    geo.rotateX(-Math.PI / 2);
    return F.mesh(parent, geo, mat, pos);
  };

  /* ---------- dispatcher ---------- */
  AM.buildFood = function (item) {
    const fn = (item && F[item.model]) || F.cloche;
    const g = new T.Group();
    R.foodDetail = true;
    try { fn(g, (item && item.opts) || {}); } catch (e) { console.warn('food model failed', item && item.model, e); g.clear(); F.cloche(g); }
    R.foodDetail = false;
    g.add(R.mergeByMaterial(g, { remove: true })); // one draw call per material for the whole dish
    const box = new T.Box3().setFromObject(g), size = box.getSize(new T.Vector3());
    const sh = R.contactShadow(size.x * 1.25 + 0.02, size.z * 1.25 + 0.02, 0.55); sh.position.y = 0.0006; g.add(sh);
    g.traverse(o => { if (o.isMesh && !o.userData.isShadow && !(o.material && o.material.transparent)) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
  };

  F.cloche = function (g) {
    F.plate(g, 0.13);
    const dome = new T.SphereGeometry(0.09, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
    F.mesh(g, dome, R.silver(), [0, 0.011, 0]);
    F.mesh(g, F.sphere(0.009), R.silver(), [0, 0.104, 0]);
  };
})();
