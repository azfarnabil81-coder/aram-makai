/* =========================================================
   Aram Makai – drinks
   One builder, F.drink, makes every glass. DRINKS below says
   which glass, colours and garnish each drink has.
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D, R = AM.R, F = AM.food;
  const { mesh, rnd } = F;
  const V3 = (x, y, z) => new T.Vector3(x, y, z);
  // colours are written the way they look on screen; the 3D engine wants them linear
  const C = hex => '#' + new T.Color(hex).convertSRGBToLinear().getHexString();
  const inst = (p, geo, mat, n, fn, colors) => F.inst(p, geo, mat, n, fn, colors && colors.map(C));

  /* glass outlines [radius, height], outside from the foot to the rim. from / to: heights the drink fills */
  const GLASSES = {
    highball: { out: [[0, 0], [0.031, 0], [0.032, 0.004], [0.036, 0.155]], from: 0.007, to: 0.132 },
    tumbler: { out: [[0, 0], [0.037, 0], [0.039, 0.005], [0.043, 0.09]], from: 0.009, to: 0.074 },
    hurricane: { out: [[0, 0], [0.032, 0], [0.033, 0.003], [0.007, 0.012], [0.008, 0.022], [0.026, 0.036], [0.034, 0.065], [0.029, 0.1], [0.031, 0.135], [0.038, 0.17]], from: 0.03, to: 0.15 },
    goblet: { out: [[0, 0], [0.035, 0], [0.036, 0.003], [0.006, 0.009], [0.0045, 0.05], [0.007, 0.062], [0.03, 0.076], [0.042, 0.1], [0.043, 0.122], [0.037, 0.155]], from: 0.068, to: 0.14 },
    margarita: { out: [[0, 0], [0.035, 0], [0.036, 0.003], [0.006, 0.009], [0.0045, 0.06], [0.008, 0.07], [0.024, 0.078], [0.029, 0.098], [0.05, 0.108], [0.06, 0.128]], from: 0.074, to: 0.121 }
  };

  /* colours go from the bottom of the glass to the top */
  const DRINKS = {
    royrogers: { glass: 'highball', colors: ['#7a0c12', '#3d0d0a', '#2a0f08', '#34150a'], ice: 3, scoop: 1, cherry: 1, straw: '#c9302c' },
    sparkling: { glass: 'highball', clear: 1, ice: 6, bubbles: 110, wheel: 'lemon', inside: 'lemon' },
    berrymint: { glass: 'highball', colors: ['#5e0b2c', '#a31d44', '#d65a72', '#eda0a8'], ice: 5, bubbles: 30, berries: 1, mint: 1, wheel: 'lime' },
    margarita: { glass: 'margarita', colors: ['#eda818', '#f6c838', '#fbdf70'], rim: '#ffffff', ice: 4, pineapple: 1 },
    punch: { glass: 'hurricane', colors: ['#f6eaa6', '#f8d27a', '#f0803c', '#cf2032', '#b01228'], ice: 4, wheel: 'orange', cherry: 1, straw: '#f2f2f2' },
    creamsoda: { glass: 'highball', colors: ['#4a1f08', '#8a4a18', '#c98a44', '#dcab68'], bubbles: 40, cream: '#fbf1dc', drizzle: 1, straw: '#6b3a16' },
    kedondong: { glass: 'highball', colors: ['#8fae3a', '#b4cc5c', '#d3e08c'], ice: 5, wheel: 'lime', slices: 1, straw: '#4f8a3a' },
    pineapple: { glass: 'goblet', colors: ['#ee9a12', '#f8bc2c', '#ffdc6a'], ice: 5, bubbles: 60, pineapple: 1, rim: '#c0391f' },
    dabai: { glass: 'tumbler', colors: ['#2e142e', '#4a2446', '#6a3c60'], cream: '#b79aae', fruit: 1 },
    roselle: { glass: 'goblet', colors: ['#5c0414', '#a80c26', '#d8304a', '#ec6a78'], ice: 5, bubbles: 80, roselle: 1, inside: 'lime' },
    pandan: { glass: 'highball', colors: ['#2f7a34', '#5da253', '#b5d3a0', '#f6f7ee', '#fbfbf5'], ice: 4, pandan: 1, coconut: 1 }
  };

  // glass radius at a height
  function radiusAt(out, y) { for (let i = 1; i < out.length; i++) if (y <= out[i][1] && out[i][1] > out[i - 1][1]) { const t = (y - out[i - 1][1]) / (out[i][1] - out[i - 1][1]); return out[i - 1][0] + (out[i][0] - out[i - 1][0]) * t; } return out[out.length - 1][0]; }

  const CITRUS = { lemon: ['#f0cf2a', '#f7e27a'], lime: ['#5eaa2a', '#cfe88a'], orange: ['#ee8a1c', '#f9b65a'] };
  function wheel(g, kind, r, pos, rot) {
    const face = R.mat(kind + 'F', () => R.phys({ map: F.tx.citrus(CITRUS[kind][0], CITRUS[kind][1], kind), roughness: 0.3, clearcoat: 1 }));
    mesh(g, new T.CylinderGeometry(r, r, 0.0045, 36), [R.glossy(C(CITRUS[kind][0]), 0.35), face, face], pos, rot);
  }
  function pineapple(g, pos, rotY) {
    const p = new T.Group(); p.position.set(...pos); p.rotation.set(0, rotY || 0, 0.12); g.add(p);
    const s = new T.Shape(); s.moveTo(0, 0); s.absarc(0, 0, 0.036, 0.62, 1.95, false); s.lineTo(0, 0);
    const tex = R.tex('pineT', 128, 128, (c, w, h) => { c.fillStyle = '#f7cf3e'; c.fillRect(0, 0, w, h); R.rand(4); for (let i = 0; i < 90; i++) { c.strokeStyle = R.rand() > 0.5 ? 'rgba(255,244,180,0.6)' : 'rgba(205,140,20,0.45)'; c.lineWidth = 1 + R.rand() * 2; const x = R.rand() * w, y = R.rand() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 4, y + 16); c.stroke(); } }, { repeat: [28, 28] });
    mesh(p, new T.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.001, bevelSize: 0.001, bevelSegments: 2, curveSegments: 14 }), R.mat('pineM', () => R.phys({ map: tex, roughness: 0.32, clearcoat: 0.7 })), [0, -0.012, -0.004]);
    const rind = []; for (let i = 0; i < 9; i++) { const a = 0.66 + i * 0.156; rind.push(R.place(new T.OctahedronGeometry(0.0045, 0), [Math.cos(a) * 0.0385, Math.sin(a) * 0.0385 - 0.012, 0], [0, 0, a])); }
    mesh(p, R.merge(rind), R.matte(C('#8a6a24'), 0.85));
    const leaf = R.mat('pineLeaf', () => R.phys({ map: F.tx.leaf('#3f7a34', 'pine'), roughness: 0.4, clearcoat: 0.5, side: T.DoubleSide }));
    for (let i = 0; i < 5; i++) mesh(p, R.leafGeo(0.05 - Math.abs(i - 2) * 0.007, 0.009, 0.3, 0.0002, 8), leaf, [(i - 2) * 0.0035, 0.02, 0.001 * (i % 2)], [-1.35, 0, (2 - i) * 0.24]);
  }
  const dabaiFruit = (g, pos, rot) => { const b = F.blob(0.0098, 0.0004, 200, 3); b.scale(0.86, 1.4, 0.86); mesh(g, b, R.mat('dabaiM', () => R.phys({ color: C('#1c0f22'), roughness: 0.34, clearcoat: 0.5, sheen: 0.8, sheenColor: '#8a78b0' })), pos, rot); };

  F.drink = function (g, o) {
    const d = DRINKS[o.kind] || DRINKS.kedondong, G = GLASSES[d.glass], out = G.out, foot = 0.005, rimR = out[out.length - 1][0], rimY = foot + out[out.length - 1][1], top = foot + G.to, topR = radiusAt(out, G.to) - 0.002;
    mesh(g, R.roundedBox(0.1, 0.005, 0.1, 0.05, 0.002), R.textured('cork', R.surface('corkT', { base: '#b5844f', dark: 1, darkAmt: 0.6, dots: [['rgba(60,30,10,0.6)', 900, 1.2]], repeat: [3, 3] }), { roughness: 0.95 }));

    /* the drink itself, coloured by height */
    const steps = 18, wall = []; for (let i = 0; i <= steps; i++) { const y = G.from + (G.to - G.from) * i / steps; wall.push([Math.max(0.001, radiusAt(out, y) - 0.002), y]); }
    const body = R.lathe([[0, G.from]].concat(wall, [[0, G.to]]), 48), p = body.attributes.position, uv = body.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setY(i, 0.01 + 0.98 * (p.getY(i) - G.from) / (G.to - G.from));
    if (d.clear) mesh(g, body, R.mat('waterM', () => R.phys({ color: C('#d8ecf2'), roughness: 0.03, transparent: true, opacity: 0.24, clearcoat: 1, envMapIntensity: 1.4, depthWrite: false })), [0, foot, 0]);
    else {
      const tex = R.tex('drinkT' + o.kind, 16, 256, (c, w, h) => { const gr = c.createLinearGradient(0, h, 0, 0); d.colors.forEach((col, i) => gr.addColorStop(i / (d.colors.length - 1), col)); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
      mesh(g, body, R.mat('drinkM' + o.kind, () => R.phys({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.14, roughness: 0.08, clearcoat: 1 })), [0, foot, 0]);
    }
    // glass: same outline outside, a little thinner inside
    const inside = out.slice(2).reverse().map(q => [Math.max(0, q[0] - 0.0014), q[1]]).filter(q => q[1] >= G.from - 0.004);
    mesh(g, R.lathe(out.concat(inside, [[0, G.from - 0.002]]), 56), R.glass(), [0, foot, 0]);
    mesh(g, new T.TorusGeometry(rimR - 0.0006, 0.0009, 6, 56).rotateX(Math.PI / 2), R.mat('rimGlass', () => R.phys({ color: C('#ffffff'), roughness: 0.05, transparent: true, opacity: 0.45, clearcoat: 1 })), [0, rimY, 0]);

    const ice = R.mat('ice', () => R.phys({ color: C('#eaf6ff'), roughness: 0.04, transparent: true, opacity: 0.55, clearcoat: 1 }));
    if (d.ice) inst(g, R.jitter(R.roundedBox(0.019, 0.019, 0.019, 0.004, 0.003), 0.0007, 200, 2), ice, d.ice, (q, i) => {
      if (d.clear) { q.position.set(Math.cos(i * 2.1) * 0.012, foot + 0.03 + i * 0.019, Math.sin(i * 2.1) * 0.012); } else { const a = i * 2.4, r = Math.max(0, topR - 0.016) * (i ? 0.9 : 0.2); q.position.set(Math.cos(a) * r, top - 0.011 + (i % 3) * 0.003, Math.sin(a) * r); }
      q.rotation.set(i * 1.1, i * 2, i * 0.7);
    });
    if (d.bubbles) { // rising bubbles: inside clear drinks, on the surface and the wall of the others
      inst(g, F.sphere(0.0011, 8, 6), R.mat('bubbleM', () => R.phys({ color: C('#ffffff'), roughness: 0.02, transparent: true, opacity: 0.6, clearcoat: 1 })), d.bubbles, q => {
        const y = G.from + 0.004 + R.rand() * (G.to - G.from - 0.006), a = rnd(0, 6.28), wallR = radiusAt(out, y) - 0.0018; let r = d.clear ? wallR * Math.sqrt(R.rand()) : wallR, yy = y; if (!d.clear && R.rand() < 0.4) { r = topR * Math.sqrt(R.rand()); yy = G.to; }
        q.position.set(Math.cos(a) * r, foot + yy, Math.sin(a) * r); q.scale.setScalar(rnd(0.5, 1.3));
      });
    }
    if (!d.clear || d.ice) inst(g, F.sphere(0.0012, 6, 4), R.glass(), 60, q => { const y = rnd(G.from, G.to), a = rnd(0, 6.28), r = radiusAt(out, y) + 0.0006; q.position.set(Math.cos(a) * r, foot + y, Math.sin(a) * r); q.scale.set(1, 1.3, 1).multiplyScalar(rnd(0.5, 1.2)); }); // condensation

    /* on top */
    if (d.cream) {
      const cm = R.mat('foam' + d.cream, () => R.phys({ color: C(d.cream), roughness: 0.5, sheen: 0.5, sheenColor: '#ffffff' })), h = 0.012;
      mesh(g, R.displace(R.lathe([[0, 0], [topR, 0], [topR + 0.0006, h * 0.6], [topR * 0.85, h], [topR * 0.4, h * 1.35], [0, h * 1.45]], 44), 0.0014, 90, 4), cm, [0, top - 0.001, 0]);
      if (d.drizzle) { const pts = []; for (let i = 0; i <= 50; i++) { const t = i / 50, a = t * 17, r = topR * 0.78 * t; pts.push(V3(Math.cos(a) * r, top + h * (1.42 - 0.5 * t) + 0.0006, Math.sin(a) * r)); } mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts), R.seg(140), 0.0016, 6), R.glossy(C('#4a1f08'), 0.06)); }
      if (d.fruit) inst(g, new T.BoxGeometry(0.0022, 0.0006, 0.0016), R.matte(C('#2a1230'), 0.7), 26, (q, i) => { const a = i * 2.4, r = Math.sqrt(i / 26) * topR * 0.6; q.position.set(Math.cos(a) * r, top + h * 1.38 - r * 0.12, Math.sin(a) * r); q.rotation.y = i; });
    }
    if (d.scoop) {
      const van = R.textured('vanilla', F.tx.vanilla(), { roughness: 0.55, bumpScale: 0.3 }), r = topR * 0.84;
      mesh(g, F.blob(r, 0.0024, 80, 5, 0.86), van, [0, top + r * 0.52, 0]); mesh(g, R.displace(new T.TorusGeometry(r * 0.88, 0.0036, 8, 32).rotateX(Math.PI / 2), 0.0013, 190, 5), van, [0, top + r * 0.18, 0]);
      mesh(g, F.blob(r * 0.5, 0.001, 160, 3, 0.35), R.glossy(C('#8c0d1c'), 0.1), [0, top + r * 1.24, 0]); F.cherry(g, [0, top + r * 1.27, 0], 0.0085);
    } else if (d.cherry) F.cherry(g, [-topR * 0.45, top + 0.004, topR * 0.35], 0.0085);
    if (d.rim) { // salt or chilli salt on the rim
      const big = d.rim === '#ffffff'; inst(g, new T.BoxGeometry(0.0021, 0.0019, 0.0021), R.mat('rimSalt' + d.rim, () => R.std({ roughness: 0.4 })), 190, (q, i) => { const a = i * 2.39996; q.position.set(Math.cos(a) * (rimR + rnd(-0.0012, 0.0012)), rimY - rnd(-0.0014, 0.0032), Math.sin(a) * (rimR + rnd(-0.0012, 0.0012))); q.rotation.set(i, i * 2, i * 3); }, big ? ['#ffffff', '#f2f0ea'] : [d.rim, '#e8a48a', '#f7ece4', '#8f2412']);
    }
    if (d.wheel) wheel(g, d.wheel, 0.021, [rimR - 0.002, rimY + 0.004, 0], [Math.PI / 2, 0, 0.25]);
    if (d.inside) { if (d.clear) { wheel(g, d.inside, 0.021, [0.004, foot + 0.062, 0.012], [1.25, 0.1, 0.2]); wheel(g, d.inside, 0.02, [-0.005, foot + 0.104, -0.008], [1.0, 0.3, -0.3]); } else wheel(g, d.inside, 0.0175, [topR * 0.3, top + 0.003, topR * 0.3], [0.25, 0, 0.2]); }
    if (d.pineapple) pineapple(g, [-(rimR - 0.006), rimY + 0.004, 0.004], 0.35);
    if (d.berries) { F.raspberry(g, [0.01, top, 0.012]); F.raspberry(g, [-0.012, top + 0.002, 0.008]); F.blueberry(g, [0.0, top + 0.004, 0.02]); F.blueberry(g, [0.016, top + 0.004, -0.004]); F.blueberry(g, [-0.016, top + 0.004, -0.008]); F.strawberry(g, [-rimR + 0.004, rimY - 0.012, -0.006], 0.9, 0.4); }
    if (d.mint) { const s = new T.Group(); s.position.set(-0.004, top + 0.004, -0.014); g.add(s); mesh(s, new T.CylinderGeometry(0.0009, 0.0012, 0.04, 6), R.glossy(C('#4f8a3a'), 0.4), [0, 0.014, 0], [-0.12, 0, 0.1]); for (let i = 0; i < 9; i++) { const l = F.mint(s, [0, 0.012 + Math.floor(i / 3) * 0.011, 0], i * 2.1, 1 - Math.floor(i / 3) * 0.16); l.rotation.x = -0.35 - Math.floor(i / 3) * 0.2; } }
    if (d.slices) { const sl = R.mat('kedonM', () => R.phys({ map: R.tex('kedonT', 128, 128, (c, w) => { c.fillStyle = '#5f9a2c'; c.fillRect(0, 0, w, w); c.fillStyle = '#e4eeb0'; c.beginPath(); c.arc(w / 2, w / 2, w * 0.45, 0, 7); c.fill(); c.strokeStyle = '#b9b96a'; c.lineWidth = 4; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; c.beginPath(); c.moveTo(w / 2, w / 2); c.lineTo(w / 2 + Math.cos(a) * w * 0.24, w / 2 + Math.sin(a) * w * 0.24); c.stroke(); } }), roughness: 0.3, clearcoat: 0.7 })); [[0.055, 0.02, 0.0], [0.062, 0.03, 0.4]].forEach(([x, z, r], i) => mesh(g, new T.CylinderGeometry(0.014, 0.014, 0.0045, 28), [R.glossy(C('#5f9a2c'), 0.35), sl, sl], [x, 0.003 + i * 0.004, z], [0, r, i * 0.2])); mesh(g, F.blob(0.0065, 0.0009, 300, 2, 0.8), R.matte(C('#8a3a22'), 0.6), [0.01, top + 0.002, 0.014]); }
    if (d.fruit) { dabaiFruit(g, [0.062, 0.0095, 0.018], [0, 0.4, 1.45]); dabaiFruit(g, [0.066, 0.0095, -0.008], [0, -0.5, 1.5]); dabaiFruit(g, [0.05, 0.0095, 0.045], [0, 1.2, 1.5]); }
    if (d.roselle) { const c = new T.Group(); c.position.set(-0.012, top + 0.002, -0.008); c.rotation.set(0.25, 0, 0.35); g.add(c); const m = R.mat('rosM', () => R.phys({ color: C('#7c0a1e'), roughness: 0.35, clearcoat: 0.6, side: T.DoubleSide })); mesh(c, F.blob(0.0085, 0.0006, 200, 3, 1.05), R.glossy(C('#5a0616'), 0.35), [0, 0.008, 0]); for (let i = 0; i < 6; i++) mesh(c, R.leafGeo(0.028, 0.0125, 0.5, 0.0004, 8), m, [0, 0.004, 0], [-1.1, i * Math.PI / 3, 0]); }
    if (d.pandan) { const m = R.mat('pandanM', () => R.phys({ map: F.tx.leaf('#3c8a34', 'pandan'), roughness: 0.32, clearcoat: 0.6, side: T.DoubleSide })); [[0.1, 0.35, 0.15], [0.085, 1.3, -0.12], [0.075, -0.6, 0.05]].forEach(([len, a, t]) => mesh(g, R.leafGeo(len, 0.011, 0.5, 0.0002, 12), m, [-0.01, top - 0.005, 0], [-1.3, a, t])); }
    if (d.coconut) inst(g, R.jitter(new T.BoxGeometry(0.014, 0.0007, 0.0045, 4, 1, 1), 0.002, 150, 2), R.std({ color: C('#fffaf0'), roughness: 0.6 }), 12, (q, i) => { const a = i * 2.4, r = Math.sqrt(i / 12) * topR * 0.75; q.position.set(Math.cos(a) * r, top + 0.003 + rnd(0, 0.004), Math.sin(a) * r); q.rotation.set(rnd(-0.6, 0.6), rnd(0, 3), rnd(-0.6, 0.6)); });
    if (d.straw) mesh(g, new T.CylinderGeometry(0.003, 0.003, rimY + 0.05, 10), R.glossy(C(d.straw), 0.3), [topR * 0.42, (rimY + 0.05) / 2 + 0.012, -topR * 0.3], [0.06, 0, -0.13]);
  };
})();
