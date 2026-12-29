/* =========================================================
   Aram Makai – realistic Sarawak / Sibu dishes
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D, R = AM.R, F = AM.food;
  const { mesh, inst, rnd } = F;
  const V3 = (x, y, z) => new T.Vector3(x, y, z);

  /* texture whose UVs are in metres (extrude caps) mapped onto an object of size w x d */
  function fitTex(key, base, w, d) {
    return R.mat('fit' + key, () => { const t = base.clone(); t.needsUpdate = true; t.repeat.set(1 / w, 1 / d); t.offset.set(0.5, 0.5); return t; });
  }
  const charSiuTex = () => R.tex('charsiu', 256, 160, (c, w, h) => {
    c.fillStyle = '#7a120a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#b3261a'; c.beginPath(); c.roundRect ? c.roundRect(8, 8, w - 16, h - 16, 26) : c.rect(8, 8, w - 16, h - 16); c.fill();
    const gr = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.45); gr.addColorStop(0, '#f0b8a0'); gr.addColorStop(0.75, '#e39a80'); gr.addColorStop(1, '#c9604a');
    c.fillStyle = gr; c.beginPath(); c.ellipse(w / 2, h / 2, w * 0.42, h * 0.36, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,240,225,0.6)'; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(40 + i * 50, 40); c.quadraticCurveTo(60 + i * 45, 80, 35 + i * 52, 120); c.stroke(); }
    R.noiseOver(c, w, h, 'multiply', 0.2, 0.6);
  });

  function noodleNest(g, y, color, count, rad, height, thick, crinkle, seed) {
    R.rand(seed || 5);
    const list = [];
    for (let k = 0; k < count; k++) {
      const r0 = rnd(0.004, rad * 0.9), a0 = rnd(0, 6.28), pts = [];
      for (let s = 0; s <= 46; s++) {
        const a = a0 + s * 0.17 * (k % 2 ? 1 : -1), r = Math.max(0.003, r0 + 0.01 * Math.sin(s * 0.21 + k));
        const cx = Math.sin(s * 1.9 + k) * crinkle, cy = Math.cos(s * 2.3 + k) * crinkle;
        pts.push(V3(Math.cos(a) * r - Math.sin(a) * cx, y + 0.006 + height * Math.max(0, 1 - Math.pow(r / rad, 2)) + cy + rnd(-0.002, 0.002), Math.sin(a) * r + Math.cos(a) * cx));
      }
      list.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), R.seg(130), thick, 4));
    }
    // low reflections keep the noodle colour rich under the table light
    return mesh(g, R.merge(list), R.mat('noodle' + color, () => R.std({ color, roughness: 0.5, envMapIntensity: 0.35 })));
  }
  function springOnion(g, n, place) { return inst(g, new T.TorusGeometry(0.0022, 0.0007, 5, 10), R.glossy('#5fa83a', 0.4), n, place, ['#5fa83a', '#8fcf5a', '#e8f2c8']); }
  function shallots(g, n, place) { return inst(g, R.jitter(new T.BoxGeometry(0.004, 0.0008, 0.003, 2, 1, 2), 0.0005, 800, 3), R.std({ roughness: 0.7 }), n, place, ['#a3611f', '#c98a3a', '#7a4214']); }
  function limeHalf(g, pos, rot) {
    const l = new T.Group(); l.position.set(...pos); l.rotation.set(...(rot || [0, 0, 0])); g.add(l);
    mesh(l, new T.SphereGeometry(0.014, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), R.glossy('#6fbf2f', 0.35));
    mesh(l, new T.CircleGeometry(0.0138, 32), R.mat('limeF', () => R.phys({ map: F.tx.citrus('#5eaa2a', '#cfe88a', 'lime'), roughness: 0.3, clearcoat: 1 })), [0, 0.0004, 0], [-Math.PI / 2, 0, 0]);
    return l;
  }
  function smallDish(g, pos, r) { const d = new T.Group(); d.position.set(...pos); g.add(d); F.bowl(d, r || 0.032, 0.016); return d; }

  function bananaMat() {
    const bTex = R.tex('banana', 128, 512, (c, w, h) => { c.fillStyle = '#2d6a26'; c.fillRect(0, 0, w, h); R.noiseOver(c, w, h, 'multiply', 0.25, 1); c.fillStyle = 'rgba(200,230,140,0.7)'; c.fillRect(w / 2 - 3, 0, 6, h); for (let yy = 0; yy < h; yy += 5) { c.fillStyle = 'rgba(10,40,10,0.25)'; c.fillRect(0, yy, w, 1); } });
    return R.mat('bananaM', () => R.phys({ map: bTex, roughness: 0.3, clearcoat: 0.8, side: T.DoubleSide }));
  }
  Object.assign(F, { noodleNest, springOnion, shallots, limeHalf, smallDish, prawn, bananaMat }); // also used by the fine dining dishes

  /* ---------- Mee Kolok / Kampua ---------- */
  F.noodles = function (g, o) {
    // Kampua (Sibu): thin noodles tossed in red char siu sauce, served on a plate.
    // Mee Kolok: springy yellow noodles in the blue-rim kopitiam bowl.
    const kampua = o.style === 'kampua' || !!o.dark || /^#d4/i.test(o.noodle || '');
    let y;
    if (kampua) {
      y = F.plate(g, 0.13);
      F.pool(g, 0.068, R.glossy('#5e0f06', 0.12), [0, y, 0], 6, 1.05, 1); // red sauce on the plate
      noodleNest(g, y, '#8f2412', 30, 0.07, 0.036, 0.0011, 0.003, 7);       // sauce-coated strands
      noodleNest(g, y + 0.002, '#a8381a', 16, 0.066, 0.035, 0.0011, 0.003, 11); // lighter red-orange strands
    } else {
      y = F.bowl(g, 0.105, 0.045, { pattern: true });
      F.liquid(g, 0.06, y + 0.004, R.glossy('#b8862e', 0.2));
      noodleNest(g, y, '#b5790f', 44, 0.065, 0.04, 0.0013, 0.0035, 7);
    }
    const sliceG = R.jitter(R.roundedBox(0.045, 0.0045, 0.026, 0.005, 0.0016), 0.0004, 300, 2);
    const caps = R.mat('charsiuCap', () => R.phys({ map: fitTex('cs', charSiuTex(), 0.045, 0.026), roughness: 0.45, clearcoat: 0.5 }));
    const glaze = R.glossy('#8c1a10', 0.25);
    for (let i = 0; i < 5; i++) mesh(g, sliceG, [caps, glaze], [-0.015 + i * 0.008, y + 0.046 - i * 0.001, -0.008 + i * 0.005], [0.18, 0.5 - i * 0.28, 0.1]);
    inst(g, R.jitter(new T.DodecahedronGeometry(0.0026, 0), 0.0006, 900, 4), R.std({ roughness: 0.75 }), 40, (q, i) => { const a = i * 2.4, d = 0.012 + (i % 6) * 0.006; q.position.set(0.02 + Math.cos(a) * d * 0.7, y + 0.044 - d * 0.3, 0.015 + Math.sin(a) * d * 0.7); q.rotation.set(i, i, i); }, ['#7a5236', '#8e6444', '#6a4428']);
    shallots(g, 40, (q, i) => { const a = i * 1.9, d = Math.sqrt(i / 40) * 0.055; q.position.set(Math.cos(a) * d, y + 0.048 - d * 0.4, Math.sin(a) * d); q.rotation.set(rnd(0, 1), i, rnd(0, 1)); });
    springOnion(g, 30, (q, i) => { const a = i * 2.2, d = Math.sqrt(i / 30) * 0.05; q.position.set(Math.cos(a) * d, y + 0.05 - d * 0.4, Math.sin(a) * d); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
    const leaf = R.mat('choysum', () => R.phys({ map: F.tx.leaf('#2f6b22', 'choy'), roughness: 0.3, clearcoat: 0.7, side: T.DoubleSide }));
    for (let i = 0; i < 3; i++) {
      const c = new T.Group(); c.position.set(-0.05 + i * 0.008, y + 0.035, 0.03 + i * 0.006); c.rotation.set(0.2, -0.6 + i * 0.25, 0.25); g.add(c);
      mesh(c, new T.CylinderGeometry(0.0028, 0.004, 0.06, 8), R.glossy('#a9cf72', 0.35), [0, 0, 0], [0, 0, Math.PI / 2]);
      mesh(c, R.leafGeo(0.05, 0.03, 0.4, 0.0008), leaf, [0.028, 0.002, 0], [0, Math.PI / 2, 0]);
    }
    const soup = smallDish(g, [0.115, 0, -0.06], 0.038);
    F.liquid(soup, 0.03, 0.012, R.mat('clearSoup', () => R.phys({ map: F.tx.broth('#d9c28c', 'rgba(240,200,90,0.9)', 'clear'), roughness: 0.1, clearcoat: 1 })));
    springOnion(soup, 10, (q, i) => q.position.set(Math.cos(i) * 0.015, 0.0125, Math.sin(i) * 0.015));
    const chili = smallDish(g, [0.1, 0, 0.065], 0.026);
    F.liquid(chili, 0.02, 0.01, R.glossy('#c9c08a', 0.1));
    inst(chili, new T.TorusGeometry(0.0035, 0.0013, 6, 12), R.glossy('#5f9a2a', 0.3), 10, (q, i) => { q.position.set(Math.cos(i * 2.4) * 0.01, 0.011, Math.sin(i * 2.4) * 0.01); q.rotation.set(rnd(1, 2), i, 0); });
  };

  /* ---------- prawn ---------- */
  function prawn(g, pos, rotY, s) {
    s = s || 1;
    const pts = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 1.35; pts.push(V3(Math.cos(a) * 0.016 * s, Math.sin(i / 16 * Math.PI) * 0.004 * s, Math.sin(a) * 0.016 * s)); }
    const body = R.taperTube(new T.CatmullRomCurve3(pts), 40, 0.0068 * s, 12, t => 1 - 0.62 * t);
    const tex = R.tex('prawn', 256, 64, (c, w, h) => { c.fillStyle = '#f2845a'; c.fillRect(0, 0, w, h); for (let x = 10; x < w; x += 26) { c.fillStyle = 'rgba(255,235,215,0.55)'; c.fillRect(x, 0, 8, h); } c.fillStyle = 'rgba(200,60,30,0.5)'; c.fillRect(0, h * 0.45, w, h * 0.12); });
    const p = new T.Group(); p.position.set(...pos); p.rotation.y = rotY; g.add(p);
    mesh(p, body, R.mat('prawnM', () => R.phys({ map: tex, roughness: 0.3, clearcoat: 0.8 })));
    const end = pts[pts.length - 1];
    for (let k = -1; k <= 1; k++) mesh(p, new T.ConeGeometry(0.0035 * s, 0.012 * s, 6).scale(1, 1, 0.3), R.glossy('#e0502a', 0.3), [end.x + 0.004 * s, end.y, end.z + 0.002 * s], [Math.PI / 2, 0, k * 0.4 - 0.3]);
    return p;
  }

  /* ---------- Sarawak laksa / Dian Bian Hu ---------- */
  F.laksa = function (g, o) {
    const plain = !!o.plain;
    F.plate(g, 0.14, { color: plain ? null : '#2a2523' });
    const y = 0.011;
    const b = new T.Group(); b.position.y = y; g.add(b);
    F.bowl(b, 0.11, 0.06, { pattern: plain });
    const surf = 0.049;
    const broth = plain ? R.mat('brothClear', () => R.phys({ map: F.tx.broth('#e2cfa0', 'rgba(240,195,80,0.8)', 'dbh'), roughness: 0.08, clearcoat: 1 }))
      : R.mat('brothLaksa', () => R.phys({ map: F.tx.broth(o.broth || '#c2561c', 'rgba(215,60,20,0.85)', 'laksa'), roughness: 0.1, clearcoat: 1 }));
    F.liquid(b, 0.1, surf, broth);
    if (plain) {
      for (let i = 0; i < 9; i++) {
        const ribbon = new T.PlaneGeometry(0.05, 0.02, 12, 3), rp = ribbon.attributes.position;
        for (let k = 0; k < rp.count; k++) rp.setZ(k, Math.sin(rp.getX(k) * 160 + i) * 0.004);
        ribbon.computeVertexNormals();
        mesh(b, ribbon, R.mat('riceSheet', () => R.phys({ color: '#f7f3ea', roughness: 0.25, clearcoat: 0.6, transparent: true, opacity: 0.92, side: T.DoubleSide })), [rnd(-0.05, 0.05), surf + 0.003, rnd(-0.05, 0.05)], [-Math.PI / 2 + rnd(-0.3, 0.3), 0, rnd(0, 3)]);
      }
      [[0.03, 0.02], [-0.03, 0.03], [0.0, -0.04], [-0.04, -0.015]].forEach(([x, z], i) => mesh(b, F.blob(0.009, 0.0007, 400, i), R.phys({ color: '#efe9dc', roughness: 0.5, sheen: 0.4 }), [x, surf + 0.003, z]));
      inst(b, new T.TorusGeometry(0.008, 0.0024, 8, 20), R.phys({ color: '#f4ece4', roughness: 0.3, clearcoat: 0.5 }), 4, (q, i) => { q.position.set(Math.cos(i * 1.6 + 1) * 0.05, surf + 0.002, Math.sin(i * 1.6 + 1) * 0.05); q.rotation.set(-Math.PI / 2 + 0.3, 0, i); });
      springOnion(b, 40, (q, i) => { const a = i * 2.3, d = Math.sqrt(i / 40) * 0.08; q.position.set(Math.cos(a) * d, surf + 0.003, Math.sin(a) * d); q.rotation.set(Math.PI / 2 + rnd(-0.4, 0.4), 0, 0); });
      shallots(b, 30, (q, i) => { const a = i * 1.7, d = Math.sqrt(i / 30) * 0.06; q.position.set(Math.cos(a) * d, surf + 0.004, Math.sin(a) * d); q.rotation.y = i; });
      return;
    }
    const vermi = [];
    for (let k = 0; k < 10; k++) { const pts = []; const a0 = rnd(0, 6.28); for (let s = 0; s <= 10; s++) pts.push(V3(Math.cos(a0 + s * 0.3) * (0.03 + s * 0.004), surf + 0.0015 + Math.sin(s) * 0.001, Math.sin(a0 + s * 0.3) * (0.03 + s * 0.004))); vermi.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, 0.0009, 4)); }
    mesh(b, R.merge(vermi), R.glossy('#f6f1e4', 0.3));
    [[0.035, -0.02, 0.3], [-0.01, -0.045, 2.2], [-0.04, 0.0, 4.0]].forEach(([x, z, r]) => prawn(b, [x, surf + 0.004, z], r));
    inst(b, R.jitter(R.roundedBox(0.04, 0.0018, 0.005, 0.002, 0.0006), 0.0005, 200, 3), R.textured('omelette', F.tx.omelette(), { roughness: 0.7 }), 9, (q, i) => { q.position.set(0.01 + rnd(-0.01, 0.01), surf + 0.003 + i * 0.0006, 0.03 + rnd(-0.008, 0.008)); q.rotation.y = 0.5 + rnd(-0.3, 0.3); });
    inst(b, new T.CapsuleGeometry(0.0016, 0.014, 3, 6), R.std({ color: '#efe1c8', roughness: 0.75 }), 18, (q, i) => { q.position.set(-0.03 + rnd(-0.012, 0.012), surf + 0.003, 0.035 + rnd(-0.012, 0.012)); q.rotation.set(Math.PI / 2, 0, rnd(0, 3)); });
    inst(b, new T.CapsuleGeometry(0.0013, 0.02, 3, 6), R.phys({ color: '#f7f4e6', roughness: 0.3, clearcoat: 0.5 }), 16, (q, i) => { q.position.set(0.045 + rnd(-0.012, 0.012), surf + 0.004, 0.02 + rnd(-0.015, 0.015)); q.rotation.set(Math.PI / 2 + rnd(-0.3, 0.3), 0, rnd(0, 3)); });
    const cor = R.leafGeo(0.012, 0.01, 0.2, 0.0004, 6);
    inst(b, cor, R.mat('cor', () => R.phys({ map: F.tx.leaf('#3a8a2c', 'cor'), roughness: 0.4, clearcoat: 0.4, side: T.DoubleSide })), 14, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 14) * 0.03; q.position.set(Math.cos(a) * d, surf + 0.006, Math.sin(a) * d); q.rotation.y = i; });
    limeHalf(g, [0.115, 0.011 + 0.006, 0.05], [-0.4, 0.5, 0]); limeHalf(g, [0.125, 0.011 + 0.006, 0.02], [-0.5, -0.4, 0]);
    const sam = smallDish(g, [0.115, 0.011, -0.055], 0.026);
    mesh(sam, F.blob(0.014, 0.002, 200, 4, 0.5), R.mat('sambal', () => R.phys({ map: R.surface('sambalT', { base: '#8e1a0e', dark: 1, darkAmt: 0.6, dots: [['rgba(240,120,60,0.6)', 300, 1.2]], repeat: [3, 3] }), roughness: 0.25, clearcoat: 0.8 })), [0, 0.014, 0]);
  };

  /* ---------- Kompia ---------- */
  F.kompia = function (g) {
    const tray = R.lathe([[0, 0], [0.13, 0], [0.145, 0.018], [0.14, 0.02], [0.126, 0.006], [0, 0.006]], 64);
    mesh(g, tray, R.mat('basket', () => R.std({ map: R.rattanTex(true), roughness: 0.7 })));
    mesh(g, R.jitter(new T.CircleGeometry(0.11, 24).rotateX(-Math.PI / 2), 0.002, 50, 3), R.mat('paperM', () => R.std({ map: F.tx.paper(), roughness: 0.95, side: T.DoubleSide })), [0, 0.008, 0], [0, 0.4, 0]);
    const ring = R.displace(new T.TorusGeometry(0.024, 0.017, 24, 48).rotateX(Math.PI / 2).scale(1, 0.55, 1), 0.0016, 120, 2);
    const crust = R.textured('crustK', F.tx.crust(), { roughness: 0.85, bumpScale: 1.2 });
    const spots = [[0, 0, 0.016], [0.058, 0.025, 0], [-0.055, 0.03, 0], [0.035, -0.055, 0], [-0.04, -0.05, 0]];
    spots.forEach(([x, z, lift], i) => {
      const k = new T.Group(); k.position.set(x, 0.0175 + lift, z); k.rotation.set(lift ? 0.12 : 0, i * 1.3, 0); g.add(k);
      mesh(k, ring, crust);
      inst(k, new T.SphereGeometry(0.0012, 6, 4).scale(1, 0.45, 1.9), R.std({ color: '#f3e6c4', roughness: 0.5 }), 50, (q, j) => {
        const a = j * 2.39996, phi = 0.35 + (j % 7) / 7 * 2.3, rr = 0.024 + 0.017 * Math.cos(phi);
        q.position.set(Math.cos(a) * rr, Math.sin(phi) * 0.017 * 0.55 + 0.0006, Math.sin(a) * rr); q.rotation.y = rnd(0, 3);
      });
    });
  };

  /* ---------- Manok Pansoh (chicken cooked in bamboo) ---------- */
  F.bamboo = function (g) {
    const y = F.board(g, 0.34, 0.21);
    const bl = R.leafGeo(0.32, 0.17, 0.06, 0.0012, 18); bl.translate(0, 0, -0.16);
    mesh(g, bl, bananaMat(), [0, y + 0.002, 0], [0, Math.PI / 2, 0]);
    const bambooTex = R.tex('bambooT', 512, 256, (c, w, h) => {
      c.fillStyle = '#62802c'; c.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 3) { c.fillStyle = `rgba(${R.rand() > 0.5 ? '240,250,190' : '30,50,10'},${0.05 + R.rand() * 0.12})`; c.fillRect(0, x % h, w, 1); }
      R.noiseOver(c, w, h, 'multiply', 0.35, 1.5);
      R.rand(5); for (let i = 0; i < 9; i++) { const x = R.rand() * w, yy = R.rand() * h, r = 12 + R.rand() * 30; const gr = c.createRadialGradient(x, yy, 0, x, yy, r); gr.addColorStop(0, 'rgba(25,15,5,0.85)'); gr.addColorStop(1, 'rgba(25,15,5,0)'); c.fillStyle = gr; c.fillRect(x - r, yy - r, r * 2, r * 2); }
    });
    const tube = new T.Group(); tube.position.set(-0.01, y + 0.04, -0.045); tube.rotation.set(0, 0.15, Math.PI / 2); g.add(tube);
    const bm = R.mat('bambooM', () => R.phys({ map: bambooTex, roughness: 0.35, clearcoat: 0.5 }));
    mesh(tube, R.displace(new T.CylinderGeometry(0.036, 0.036, 0.27, 40, 8, true), 0.0006, 60, 2), bm);
    mesh(tube, new T.CylinderGeometry(0.0338, 0.0338, 0.27, 40, 1, true), R.mat('bambooIn', () => R.std({ color: '#e9dcb0', roughness: 0.8, side: T.BackSide })));
    [-0.08, 0.07].forEach(p => mesh(tube, new T.TorusGeometry(0.0365, 0.0028, 8, 40), R.glossy('#7a8a3a', 0.4), [0, p, 0], [Math.PI / 2, 0, 0]));
    mesh(tube, new T.CircleGeometry(0.036, 40), R.matte('#a89a5a', 0.8), [0, -0.135, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 9; i++) mesh(tube, F.blob(0.011, 0.003, 150, i), i % 3 ? R.mat('tapioca', () => R.phys({ color: '#24461a', roughness: 0.4, clearcoat: 0.6 })) : R.textured('skin', F.tx.skin(), { roughness: 0.45 }), [rnd(-0.02, 0.02), 0.13 + rnd(0, 0.015), rnd(-0.02, 0.02)]);
    const bw = new T.Group(); bw.position.set(0.085, y, 0.055); g.add(bw);
    F.bowl(bw, 0.055, 0.036, { color: '#7a4224' });
    F.liquid(bw, 0.048, 0.028, R.mat('pansohBroth', () => R.phys({ map: F.tx.broth('#cfae6a', 'rgba(230,170,60,0.8)', 'pansoh'), roughness: 0.12, clearcoat: 1 })));
    for (let i = 0; i < 4; i++) mesh(bw, F.blob(0.011, 0.0025, 150, i + 9, 0.7), R.textured('skin', F.tx.skin(), { roughness: 0.45, bumpScale: 0.8 }), [Math.cos(i * 1.6) * 0.022, 0.031, Math.sin(i * 1.6) * 0.022]);
    inst(bw, R.jitter(new T.PlaneGeometry(0.012, 0.006, 3, 2), 0.0012, 300, 2), R.mat('tapioca2', () => R.phys({ color: '#2a5a1c', roughness: 0.4, clearcoat: 0.6, side: T.DoubleSide })), 12, (q, i) => { q.position.set(rnd(-0.03, 0.03), 0.031, rnd(-0.03, 0.03)); q.rotation.set(-Math.PI / 2 + rnd(-0.4, 0.4), 0, rnd(0, 3)); });
  };

  /* ---------- Midin belacan ---------- */
  F.midin = function (g) {
    const y = F.plate(g, 0.12, { oval: true });
    R.rand(13);
    const list = [];
    for (let i = 0; i < 22; i++) {
      const L = rnd(0.05, 0.085), pts = [];
      for (let s = 0; s <= 36; s++) {
        const t = s / 36;
        if (t < 0.6) pts.push(V3(t / 0.6 * L, Math.sin(t * 3) * 0.004, Math.sin(t * 5 + i) * 0.003));
        else { const a = (t - 0.6) / 0.4 * Math.PI * 2.2, rr = 0.011 * (1 - (t - 0.6) / 0.48); pts.push(V3(L + Math.sin(a) * rr, 0.011 - Math.cos(a) * rr, 0)); }
      }
      const fr = R.taperTube(new T.CatmullRomCurve3(pts), R.seg(70), 0.0024, 5, t => 1 - 0.55 * Math.max(0, (t - 0.55) / 0.45));
      R.place(fr, [rnd(-0.07, 0.03), y + 0.004 + (i % 5) * 0.005, rnd(-0.05, 0.05)], [rnd(-0.4, 0.4), rnd(0, 6.28), rnd(-0.2, 0.2)]);
      list.push(fr);
    }
    mesh(g, R.merge(list), R.mat('midinM', () => R.phys({ color: '#2c5a1a', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.15 })));
    inst(g, new T.CylinderGeometry(0.0045, 0.0045, 0.0012, 14), R.std({ color: '#f3ecd2', roughness: 0.5 }), 14, (q, i) => { q.position.set(rnd(-0.06, 0.05), y + 0.012 + (i % 4) * 0.004, rnd(-0.045, 0.045)); q.rotation.set(rnd(-1, 1), 0, rnd(-1, 1)); });
    inst(g, new T.TorusGeometry(0.004, 0.0016, 6, 14), R.glossy('#d42a16', 0.25), 16, (q, i) => { q.position.set(rnd(-0.06, 0.05), y + 0.014 + (i % 4) * 0.004, rnd(-0.045, 0.045)); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
    inst(g, R.jitter(new T.DodecahedronGeometry(0.0022, 0), 0.0005, 900, 3), R.std({ color: '#7a3a1c', roughness: 0.7 }), 30, (q, i) => q.position.set(rnd(-0.08, 0.06), y + 0.01 + rnd(0, 0.014), rnd(-0.05, 0.05)));
  };

  /* ---------- Umai ---------- */
  F.umai = function (g) {
    const y = F.slate(g, 0.24, 0.16);
    const fish = R.mat('umaiFish', () => R.phys({ map: F.tx.rawFish(), roughness: 0.22, clearcoat: 0.8, sheen: 0.4, sheenColor: '#fff0ea' }));
    for (let i = 0; i < 14; i++) {
      const sg = R.roundedBox(0.036, 0.003, 0.022, 0.008, 0.0012), sp = sg.attributes.position;
      for (let k = 0; k < sp.count; k++) sp.setY(k, sp.getY(k) + Math.pow(sp.getX(k) / 0.018, 2) * 0.004);
      sg.computeVertexNormals();
      const a = i * 2.4, d = Math.sqrt(i / 14) * 0.045;
      mesh(g, sg, fish, [Math.cos(a) * d - 0.01, y + 0.003 + (1 - d / 0.05) * 0.012, Math.sin(a) * d], [rnd(-0.3, 0.3), a, rnd(-0.3, 0.3)]);
    }
    inst(g, new T.TorusGeometry(0.007, 0.0011, 6, 20), R.phys({ roughness: 0.3, clearcoat: 0.6 }), 12, (q, i) => { q.position.set(rnd(-0.05, 0.03), y + 0.02, rnd(-0.04, 0.04)); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); }, ['#b86ab0', '#f1e2ee', '#9a4a96']);
    inst(g, new T.TorusGeometry(0.0038, 0.0014, 6, 12), R.glossy('#d4231a', 0.25), 14, (q, i) => { q.position.set(rnd(-0.05, 0.03), y + 0.022, rnd(-0.04, 0.04)); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
    inst(g, new T.BoxGeometry(0.022, 0.0012, 0.0014), R.std({ color: '#f2d98a', roughness: 0.4 }), 16, (q, i) => { q.position.set(rnd(-0.05, 0.03), y + 0.023, rnd(-0.04, 0.04)); q.rotation.set(rnd(-0.3, 0.3), rnd(0, 3), 0); });
    limeHalf(g, [0.08, y + 0.007, 0.03], [-0.5, 0.3, 0]); limeHalf(g, [0.085, y + 0.007, -0.02], [-0.4, -0.6, 0]);
    F.mint(g, [-0.01, y + 0.028, 0.0], 0.4, 0.7);
  };

  /* ---------- Kek lapis Sarawak ---------- */
  F.keklapis = function (g) {
    const y = F.plate(g, 0.12);
    const lap = R.tex('lapisFine', 256, 256, (c, w, h) => {
      const cols = ['#c8102e', '#f3c623', '#1f8a3a', '#f6e7c0'];
      const b = 12, n = 4, s = (w - b * 2) / n;
      c.fillStyle = '#8a4a1a'; c.fillRect(0, 0, w, h);
      for (let yy = 0; yy < n; yy++) for (let x = 0; x < n; x++) {
        c.fillStyle = cols[(x + yy) % cols.length]; c.fillRect(b + x * s, b + yy * s, s, s);
        for (let l = 0; l < s; l += 5) { c.fillStyle = 'rgba(80,30,10,0.28)'; c.fillRect(b + x * s, b + yy * s + l, s, 1.2); }
      }
      R.noiseOver(c, w, h, 'multiply', 0.15, 0.5);
    });
    const face = R.mat('lapisFace', () => R.phys({ map: lap, roughness: 0.55, clearcoat: 0.2 })), crust = R.glossy('#7a3c12', 0.35);
    const geo = R.jitter(new T.BoxGeometry(0.066, 0.06, 0.02, 3, 3, 1), 0.0004, 300, 2);
    mesh(g, geo, [crust, crust, crust, crust, face, face], [-0.025, y + 0.03, 0.01], [0, 0.35, 0]);
    mesh(g, geo, [crust, crust, crust, crust, face, face], [0.035, y + 0.01, -0.02], [Math.PI / 2, 0, -0.4]); // lying slice shows its pattern on top
  };

  /* ---------- Teh C Peng Special ---------- */
  F.tea3 = function (g) {
    mesh(g, R.roundedBox(0.1, 0.005, 0.1, 0.05, 0.002), R.textured('cork', R.surface('corkT', { base: '#b5844f', dark: 1, darkAmt: 0.6, dots: [['rgba(60,30,10,0.6)', 900, 1.2]], repeat: [3, 3] }), { roughness: 0.95 }));
    const layers = R.tex('tehLayers', 8, 512, (c, w, h) => {
      const gr = c.createLinearGradient(0, h, 0, 0);
      gr.addColorStop(0, '#3a1806'); gr.addColorStop(0.3, '#4f230a'); gr.addColorStop(0.36, '#e9d6b2'); gr.addColorStop(0.6, '#efe0c2'); gr.addColorStop(0.68, '#b0601f'); gr.addColorStop(1, '#a0521b');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
    mesh(g, new T.CylinderGeometry(0.0315, 0.028, 0.125, 40), R.mat('tehM', () => R.phys({ map: layers, roughness: 0.1, clearcoat: 1 })), [0, 0.0055 + 0.0625, 0]);
    const glass = R.lathe([[0, 0], [0.031, 0], [0.032, 0.004], [0.036, 0.16], [0.0345, 0.16], [0.0305, 0.006], [0, 0.006]], 48);
    mesh(g, glass, R.glass(), [0, 0.005, 0]);
    inst(g, R.jitter(R.roundedBox(0.018, 0.018, 0.018, 0.004, 0.003), 0.0006, 200, 2), R.mat('ice', () => R.phys({ color: '#eaf6ff', roughness: 0.04, transparent: true, opacity: 0.55, clearcoat: 1 })), 4, (q, i) => { q.position.set(Math.cos(i * 1.7) * 0.01, 0.12 + (i % 2) * 0.012, Math.sin(i * 1.7) * 0.01); q.rotation.set(i, i * 2, i); });
    mesh(g, new T.CylinderGeometry(0.0032, 0.0032, 0.21, 10), R.glossy('#d93a3a', 0.3), [0.012, 0.11, 0], [0, 0, -0.16]);
    inst(g, F.sphere(0.0013, 6, 4), R.glass(), 90, q => { const a = rnd(0, 6.28), h = rnd(0.02, 0.15), r = 0.032 + h / 0.16 * 0.004 + 0.0008; q.position.set(Math.cos(a) * r, h, Math.sin(a) * r); q.scale.set(1, 1.3, 1).multiplyScalar(rnd(0.5, 1.2)); });
  };

  /* ---------- Nasi goreng dabai ---------- */
  F.friedrice = function (g) {
    const y = F.plate(g, 0.14);
    mesh(g, new T.SphereGeometry(0.066, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.55, 1), R.std({ color: '#b88a44', roughness: 0.8 }), [0, y, 0]);
    R.rand(41);
    inst(g, new T.CapsuleGeometry(0.0012, 0.0042, 2, 6), R.phys({ roughness: 0.4, clearcoat: 0.3 }), Math.round(1500 * R.Q.detail), q => {
      const th = rnd(0, 6.28), ph = Math.acos(rnd(0.05, 1)), r = 0.067;
      q.position.set(Math.sin(ph) * Math.cos(th) * r, y + Math.cos(ph) * r * 0.55, Math.sin(ph) * Math.sin(th) * r);
      q.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3));
    }, ['#e6c27a', '#d8ab5a', '#efd69c', '#c99648', '#f2e1b0', '#e0b866', '#2a1830', '#4a7a2a']);
    const eggTex = R.tex('egg', 256, 256, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 10, w / 2, w / 2, w / 2); gr.addColorStop(0, '#fffdf6'); gr.addColorStop(0.72, '#faf5ea'); gr.addColorStop(0.86, '#d9a25a'); gr.addColorStop(1, '#8a5420'); c.fillStyle = gr; c.fillRect(0, 0, w, w); R.noiseOver(c, w, w, 'multiply', 0.2, 0.4); });
    const es = new T.Shape(); for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, k = 0.04 * (0.85 + 0.25 * R.fbm(Math.cos(a) * 2 + 3, Math.sin(a) * 2, 1, 3, 2)); i ? es.lineTo(Math.cos(a) * k, Math.sin(a) * k) : es.moveTo(Math.cos(a) * k, Math.sin(a) * k); }
    const eg = new T.ExtrudeGeometry(es, { depth: 0.001, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.003, bevelSegments: 3 }); eg.rotateX(-Math.PI / 2);
    const egg = new T.Group(); egg.position.set(0, y + 0.037, 0); egg.rotation.set(-0.12, 0, 0.1); g.add(egg);
    mesh(egg, eg, R.mat('eggW', () => R.phys({ map: fitTex('egg', eggTex, 0.1, 0.1), roughness: 0.3, clearcoat: 0.6 })));
    mesh(egg, F.blob(0.014, 0.0004, 200, 2, 0.6), R.glossy('#f59e12', 0.06), [0.004, 0.004, -0.003]);
    const cuc = R.tex('cucumber', 128, 128, (c, w) => { c.fillStyle = '#2f6a1e'; c.fillRect(0, 0, w, w); c.fillStyle = '#d9ecb0'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.44, 0, 7); c.fill(); c.fillStyle = '#c4e08e'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.25, 0, 7); c.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; c.fillStyle = '#f4f6dc'; c.beginPath(); c.ellipse(w / 2 + Math.cos(a) * w * 0.16, w / 2 + Math.sin(a) * w * 0.16, 4, 2.4, a, 0, 7); c.fill(); } });
    const cm = R.mat('cucF', () => R.phys({ map: cuc, roughness: 0.3, clearcoat: 0.7 })), cs = R.glossy('#2f6a1e', 0.35);
    for (let i = 0; i < 3; i++) mesh(g, new T.CylinderGeometry(0.014, 0.014, 0.004, 32), [cs, cm, cm], [0.095, y + 0.004 + i * 0.002, -0.03 + i * 0.022], [0.15, 0, 0.1]);
    const kp = new T.CircleGeometry(0.03, 40, 0, Math.PI * 2), kpp = kp.attributes.position;
    for (let i = 0; i < kpp.count; i++) kpp.setZ(i, Math.sin(kpp.getX(i) * 120) * 0.002 + Math.cos(kpp.getY(i) * 100) * 0.002);
    kp.computeVertexNormals();
    mesh(g, kp, R.mat('keropok', () => R.std({ map: R.surface('keropokT', { base: '#f4e6dc', dark: 1, darkAmt: 0.15, dots: [['rgba(255,255,255,0.8)', 300, 2.5], ['rgba(230,170,150,0.5)', 200, 1.5]], repeat: [2, 2] }), roughness: 0.6, side: T.DoubleSide })), [-0.085, y + 0.012, 0.05], [-Math.PI / 2 + 0.35, 0, 0.5]);
    springOnion(g, 25, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 25) * 0.055; q.position.set(Math.cos(a) * d, y + 0.037 - d * 0.25, Math.sin(a) * d); q.rotation.set(rnd(0, 3), rnd(0, 3), 0); });
  };

  /* ---------- Gula apong ice cream ---------- */
  F.icecream = function (g) {
    F.plate(g, 0.09, { noRim: false });
    const coupe = R.lathe([[0, 0], [0.032, 0], [0.033, 0.003], [0.006, 0.008], [0.005, 0.04], [0.012, 0.046], [0.05, 0.062], [0.058, 0.075], [0.0565, 0.075], [0.048, 0.064], [0.011, 0.049], [0, 0.048]], 48);
    mesh(g, coupe, R.glass(), [0, 0.011, 0]);
    const sc = R.textured('gulaApongM', F.tx.gulaApong(), { roughness: 0.55, bumpScale: 0.8 });
    [[-0.012, 0, 0], [0.014, 0.004, 0.008]].forEach(([x, dy, z], i) => {
      const geo = F.blob(0.025, 0.0022, 80, i + 5, 0.85);
      mesh(g, geo, sc, [x, 0.011 + 0.068 + dy, z]);
      mesh(g, R.displace(new T.TorusGeometry(0.022, 0.003, 8, 32).rotateX(Math.PI / 2), 0.0012, 200, i), sc, [x, 0.011 + 0.06 + dy, z]);
    });
    const syrup = R.glossy('#3d1a06', 0.06);
    for (let k = 0; k < 4; k++) {
      const a = k * 1.6, pts = []; for (let s = 0; s <= 10; s++) { const t = s / 10, ph = 0.2 + t * 1.3; pts.push(V3(-0.012 + Math.cos(a) * Math.sin(ph) * 0.0255, 0.079 + Math.cos(ph) * 0.0217, Math.sin(a) * Math.sin(ph) * 0.0255)); }
      mesh(g, R.taperTube(new T.CatmullRomCurve3(pts), 24, 0.0022, 6, t => 1 - 0.4 * t), syrup, [0, 0.011, 0]);
    }
    mesh(g, F.blob(0.012, 0.001, 200, 3, 0.4), syrup, [0.001, 0.011 + 0.104, 0.004]);
    mesh(g, new T.CylinderGeometry(0.004, 0.004, 0.07, 14), R.textured('crust', F.tx.crust(), { roughness: 0.8 }), [0.018, 0.011 + 0.1, -0.012], [0.4, 0, -0.5]);
    inst(g, R.jitter(new T.DodecahedronGeometry(0.0022, 0), 0.0005, 900, 4), R.std({ color: '#c9955a', roughness: 0.7 }), 20, (q, i) => { const a = i * 2.4, d = Math.sqrt(i / 20) * 0.016; q.position.set(Math.cos(a) * d, 0.011 + 0.11 - d * 0.6, Math.sin(a) * d); q.rotation.set(i, i, 0); });
    F.mint(g, [-0.015, 0.011 + 0.1, 0.01], 0.5, 0.8);
  };
})();
