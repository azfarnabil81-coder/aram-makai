/* =========================================================
   Aram Makai – realistic furniture
   Draped tablecloths, solid wood tables, rattan bistro chairs,
   place settings (rattan charger, gold-rim plate, cutlery,
   crystal glass, linen napkin), hurricane candle and pendant.
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D, R = AM.R;
  const H = 0.76; // table height
  let M = null, G = null;
  const keep = geo => { geo.userData.keep = true; return geo; }; // shared: never disposed

  // merge every plain mesh inside `src` into one mesh per material, in src's own space
  // (a table with 4 chairs and 4 place settings goes from ~50 draw calls to ~15)
  const mergeByMaterial = src => R.mergeByMaterial(src);
  // merge meshes but keep glow sprites (moved into the merged group at their world position)
  function mergeKeepSprites(src) {
    const out = R.mergeByMaterial(src), sprites = [];
    src.updateMatrixWorld(true);
    src.traverse(o => { if (o.isSprite) sprites.push(o); });
    sprites.forEach(sp => { const p = sp.getWorldPosition(new T.Vector3()); out.add(sp); sp.position.copy(p); });
    return out;
  }

  function mats() {
    if (M) return M;
    const wood = R.woodTex('#7a4a28', 'table'), dark = R.woodTex('#4a2a16', 'dark');
    const white = R.fabricTex('#ffffff', 'white');
    white.repeat.set(10, 10);
    const runnerTex = new T.CanvasTexture(R.scaledCanvas(128, 1024, (g, w, h) => AM.puaKumbu(g, w, h), R.Q.low ? 256 : 512));
    runnerTex.encoding = T.sRGBEncoding; runnerTex.anisotropy = R.Q.aniso;
    // large surfaces use the cheaper standard material (fabric weave texture keeps them realistic)
    M = {
      wood: R.std({ map: wood, bumpMap: wood, bumpScale: 15, roughness: 0.38, envMapIntensity: 0.6 }),
      darkWood: R.std({ map: dark, roughness: 0.45, envMapIntensity: 0.6 }),
      cloth: R.std({ color: '#f3ecdf', map: white, roughness: 0.9, side: T.DoubleSide, envMapIntensity: 0.35 }),
      cushion: R.std({ color: '#8f2419', map: white, roughness: 0.88, envMapIntensity: 0.3 }),
      napkin: R.std({ color: '#7a1c15', map: white, roughness: 0.88, envMapIntensity: 0.3 }),
      rattan: R.std({ map: R.rattanTex(), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.55, envMapIntensity: 0.5 }),
      rattanSolid: R.std({ map: R.rattanTex(true), roughness: 0.6, envMapIntensity: 0.4 }),
      runner: R.std({ map: runnerTex, roughness: 0.95, side: T.DoubleSide, envMapIntensity: 0.2 }),
      ceramic: R.ceramic(), gold: R.gold(), silver: R.silver(), glass: R.glass(),
      brass: R.std({ color: '#b98a3c', metalness: 1, roughness: 0.28, envMapIntensity: 1.2 }),
      wax: R.std({ color: '#efe2c8', roughness: 0.55, emissive: '#3a1a06', emissiveIntensity: 0.3, envMapIntensity: 0.3 }),
      wick: R.matte('#1a1410', 0.9),
      metal: R.std({ color: '#222222', metalness: 0.8, roughness: 0.4 })
    };
    return M;
  }

  /* ---------------- shared geometry ---------------- */
  function geos() {
    if (G) return G;
    G = {};
    // ---- rattan bistro chair (faces -z, back at +z) ----
    const sh = 0.45, wood = [];
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => wood.push(R.place(new T.CylinderGeometry(0.017, 0.012, sh, R.seg(12)), [sx * 0.185, sh / 2, sz * 0.175], [-sz * 0.05, 0, sx * 0.05])));
    wood.push(R.place(R.roundedBox(0.44, 0.03, 0.42, 0.07, 0.009), [0, sh - 0.012, 0]));
    [-1, 1].forEach(s => wood.push(R.place(new T.CylinderGeometry(0.008, 0.008, 0.36, 8), [s * 0.193, 0.16, 0], [Math.PI / 2, 0, 0])));
    [-1, 1].forEach(s => wood.push(R.place(new T.CylinderGeometry(0.008, 0.008, 0.38, 8), [0, 0.2, s * 0.18], [0, 0, Math.PI / 2])));
    [-1, 1].forEach(sx => {
      const c = new T.QuadraticBezierCurve3(new T.Vector3(sx * 0.185, sh - 0.01, 0.175), new T.Vector3(sx * 0.19, 0.7, 0.19), new T.Vector3(sx * 0.18, 0.93, 0.245));
      wood.push(new T.TubeGeometry(c, R.seg(14), 0.015, R.seg(10), false));
    });
    wood.push(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-0.2, 0.91, 0.24), new T.Vector3(0, 0.945, 0.272), new T.Vector3(0.2, 0.91, 0.24)]), R.seg(24), 0.02, R.seg(10), false));
    wood.push(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-0.19, 0.6, 0.2), new T.Vector3(0, 0.62, 0.226), new T.Vector3(0.19, 0.6, 0.2)]), R.seg(20), 0.011, R.seg(8), false));
    G.chairWood = R.merge(wood);
    const cush = R.roundedBox(0.4, 0.055, 0.38, 0.05, 0.024);
    R.displace(cush, 0.003, 25, 4, (x, y) => (y > 0.03 ? 1 : 0.2));
    G.cushion = R.place(cush, [0, sh + 0.004, 0]);
    const panel = new T.PlaneGeometry(0.36, 0.29, R.seg(18), 4), pp = panel.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i), Y = 0.61 + pp.getY(i) + 0.145;
      pp.setXYZ(i, x, Y, 0.203 + (Y - 0.61) * 0.14 + 0.026 * (1 - (x / 0.19) * (x / 0.19)));
    }
    panel.computeVertexNormals();
    G.chairPanel = panel;

    // ---- place setting ----
    G.charger = R.lathe([[0, 0], [0.152, 0], [0.16, 0.004], [0.163, 0.009], [0.156, 0.011], [0.14, 0.008], [0, 0.008]], R.seg(64));
    G.plate = R.lathe([[0, 0.004], [0.06, 0.004], [0.064, 0], [0.07, 0.002], [0.09, 0.008], [0.118, 0.016], [0.134, 0.021], [0.134, 0.024], [0.118, 0.02], [0.088, 0.012], [0.066, 0.011], [0, 0.011]], R.seg(64));
    G.rim = new T.TorusGeometry(0.1325, 0.0011, 4, R.seg(72)); G.rim.rotateX(Math.PI / 2);
    const fork = new T.Shape();
    [[-0.0065, 0], [0.0065, 0], [0.0045, 0.12], [0.003, 0.135], [0.011, 0.152], [0.011, 0.205], [0.0067, 0.205], [0.0067, 0.17], [0.0051, 0.17], [0.0051, 0.205], [0.0008, 0.205], [0.0008, 0.17], [-0.0008, 0.17], [-0.0008, 0.205], [-0.0051, 0.205], [-0.0051, 0.17], [-0.0067, 0.17], [-0.0067, 0.205], [-0.011, 0.205], [-0.011, 0.152], [-0.003, 0.135], [-0.0045, 0.12]]
      .forEach((p, i) => i ? fork.lineTo(p[0], p[1]) : fork.moveTo(p[0], p[1]));
    G.fork = new T.ExtrudeGeometry(fork, { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2 });
    G.fork.rotateX(-Math.PI / 2); G.fork.translate(0, 0.0012, 0.1);
    const knife = new T.Shape();
    knife.moveTo(-0.0065, 0); knife.lineTo(0.0065, 0); knife.lineTo(0.006, 0.1); knife.lineTo(0.0075, 0.2);
    knife.quadraticCurveTo(0.007, 0.222, 0.001, 0.226); knife.quadraticCurveTo(-0.008, 0.2, -0.008, 0.16); knife.lineTo(-0.006, 0.1);
    G.knife = new T.ExtrudeGeometry(knife, { depth: 0.0016, bevelEnabled: true, bevelThickness: 0.0005, bevelSize: 0.0005, bevelSegments: 2 });
    G.knife.rotateX(-Math.PI / 2); G.knife.translate(0, 0.0012, 0.11);
    G.glass = R.lathe([[0, 0], [0.034, 0], [0.035, 0.002], [0.006, 0.006], [0.0038, 0.012], [0.0038, 0.072], [0.01, 0.082], [0.031, 0.1], [0.037, 0.13], [0.033, 0.172], [0.0315, 0.172], [0.0355, 0.13], [0.0295, 0.1], [0.009, 0.084], [0, 0.083]], R.seg(40));
    const nap = R.roundedBox(0.1, 0.013, 0.19, 0.012, 0.006);
    G.napkin = R.jitter(nap, 0.0012, 60, 2);

    // ---- hurricane candle ----
    G.candleBase = R.lathe([[0, 0], [0.068, 0], [0.074, 0.005], [0.07, 0.012], [0.064, 0.009], [0, 0.009]], R.seg(48));
    G.hurricane = R.lathe([[0.048, 0.01], [0.054, 0.04], [0.058, 0.1], [0.052, 0.175], [0.0505, 0.175], [0.0565, 0.1], [0.0525, 0.04], [0.0465, 0.012]], R.seg(48));
    G.pillar = R.lathe([[0, 0.009], [0.032, 0.009], [0.0325, 0.06], [0.032, 0.083], [0.029, 0.088], [0.025, 0.085], [0.012, 0.081], [0, 0.08]], R.seg(40));
    G.drips = R.merge([0.6, 2.4, 4.4].map((a, i) => R.place(new T.CapsuleGeometry(0.0035, 0.012 + i * 0.006, 3, 8), [Math.cos(a) * 0.032, 0.075 - i * 0.004, Math.sin(a) * 0.032])));
    G.flame = R.lathe([[0, 0], [0.0045, 0.004], [0.0062, 0.011], [0.0055, 0.02], [0.003, 0.03], [0, 0.04]], 20);
    G.flameCore = R.lathe([[0, 0], [0.0022, 0.003], [0.0026, 0.008], [0.0015, 0.014], [0, 0.019]], 14);

    // ---- rattan pendant shade ----
    G.shade = R.lathe([[0.025, 0], [0.09, -0.02], [0.18, -0.08], [0.24, -0.18], [0.26, -0.25], [0.262, -0.27]], R.seg(48));
    Object.values(G).forEach(keep);
    return G;
  }

  let flameTex;
  function flameMat() {
    if (!flameTex) {
      flameTex = new T.CanvasTexture(R.canvas(8, 128, (g, w, h) => {
        const gr = g.createLinearGradient(0, h, 0, 0); // bottom (v=0) -> top
        gr.addColorStop(0, 'rgba(70,110,235,0.7)'); gr.addColorStop(0.14, 'rgba(255,138,28,0.95)');
        gr.addColorStop(0.45, 'rgba(255,190,66,1)'); gr.addColorStop(0.8, 'rgba(255,132,22,0.95)'); gr.addColorStop(1, 'rgba(236,74,10,0.15)');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
      }));
      flameTex.encoding = T.sRGBEncoding;
    }
    // normal blending: an additive flame cannot be seen against a white tablecloth
    return new T.MeshBasicMaterial({ map: flameTex, transparent: true, depthWrite: false, toneMapped: false });
  }

  function candle() {
    const m = mats(), g = geos();
    const c = new T.Group(), st = new T.Group(); // st = static parts, merged below
    const add = (geo, mat, cast) => { const o = new T.Mesh(geo, mat); o.castShadow = !!cast; st.add(o); return o; };
    add(g.candleBase, m.brass, true);
    add(g.pillar, m.wax, true); add(g.drips, m.wax);
    const wick = add(new T.CylinderGeometry(0.0011, 0.0011, 0.014, 6), m.wick); wick.position.y = 0.088; wick.rotation.z = 0.12;
    add(g.hurricane, m.glass);
    const flame = new T.Group(); flame.position.y = 0.09;
    const fo = new T.Mesh(g.flame, flameMat()); flame.add(fo);
    const fc = new T.Mesh(g.flameCore, new T.MeshBasicMaterial({ color: 0xfff3b8, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false })); fc.position.y = 0.004; flame.add(fc);
    const glow = AM.glowSprite(0xffa040, 0.26, 0.6); glow.position.y = 0.014; flame.add(glow);
    c.add(flame);
    const sh = R.contactShadow(0.2, 0.2, 0.35); sh.position.y = 0.001; st.add(sh);
    const body = mergeByMaterial(st); c.add(body); c.userData.body = body;
    c.userData.flame = flame; c.userData.glow = glow;
    return c;
  }
  AM.candle = candle;

  function placeSetting() {
    const m = mats(), g = geos(), s = new T.Group();
    const add = (geo, mat, x, y, z, ry) => { const o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.y = ry || 0; o.castShadow = true; o.receiveShadow = true; s.add(o); return o; };
    const sh = R.contactShadow(0.42, 0.42, 0.28); sh.position.y = 0.0008; s.add(sh);
    add(g.charger, m.rattanSolid, 0, 0, 0);
    add(g.plate, m.ceramic, 0, 0.008, 0);
    add(g.rim, m.gold, 0, 0.0315, 0);
    add(g.napkin, m.napkin, -0.215, 0, 0.0);
    add(g.fork, m.silver, -0.215, 0.013, 0, 0);
    add(g.knife, m.silver, 0.2, 0, 0);
    add(g.glass, m.glass, 0.16, 0, -0.19);
    return s;
  }

  function chair() {
    const m = mats(), g = geos(), c = new T.Group();
    c.add(new T.Mesh(g.chairWood, m.darkWood), new T.Mesh(g.cushion, m.cushion), new T.Mesh(g.chairPanel, m.rattan));
    const sh = R.contactShadow(0.62, 0.6, 0.45); sh.position.y = 0.003; c.add(sh);
    return c;
  }

  function pendant() {
    const m = mats(), g = geos(), p = new T.Group();
    const cord = new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 1.9, 6), m.metal); cord.position.y = 3.95; p.add(cord);
    const cap = new T.Mesh(new T.CylinderGeometry(0.03, 0.04, 0.05, 16), m.brass); cap.position.y = 3.0; p.add(cap);
    const shade = new T.Mesh(g.shade, R.std({ map: R.rattanTex(), alphaTest: 0.5, side: T.DoubleSide, roughness: 0.6, emissive: '#8a4a14', emissiveIntensity: 0.55 }));
    shade.position.y = 3.0; p.add(shade);
    const bulb = new T.Mesh(new T.SphereGeometry(0.05, 16, 12), new T.MeshBasicMaterial({ color: 0xffe6b0 })); bulb.position.y = 2.86; p.add(bulb);
    const gl = AM.glowSprite(0xffb060, 1.3, 0.5); gl.position.y = 2.84; p.add(gl);
    return p;
  }

  /* ---------------- tables ---------------- */
  const tableCache = {};
  function roundTableGeo(r) {
    const key = 'r' + r;
    if (tableCache[key]) return tableCache[key];
    const ped = R.lathe([[0, 0], [0.25, 0], [0.262, 0.014], [0.24, 0.034], [0.08, 0.058], [0.052, 0.1], [0.042, 0.55], [0.05, 0.6], [0.058, 0.66], [0.17, 0.7], [0.17, H - 0.045], [0, H - 0.045]], R.seg(40));
    const top = R.place(new T.CylinderGeometry(r, r, 0.045, R.seg(48)), [0, H - 0.0225, 0]);
    const clothTop = R.place(new T.CircleGeometry(r + 0.02, R.seg(96)), [0, H + 0.003, 0], [-Math.PI / 2, 0, 0]);
    const drop = 0.34, pts = [[r + 0.02, H + 0.003], [r + 0.03, H - 0.002], [r + 0.036, H - 0.014]];
    for (let k = 1; k <= 12; k++) { const t = k / 12; pts.push([r + 0.036 + t * t * 0.05, H - 0.014 - t * drop]); }
    const skirt = R.lathe(pts.reverse(), R.seg(120)), sp = skirt.attributes.position;
    const folds = Math.max(9, Math.round(Math.PI * 2 * r / 0.13));
    for (let i = 0; i < sp.count; i++) {
      const x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i);
      const t = Math.max(0, (H - 0.014 - y) / drop), a = Math.atan2(z, x), len = Math.hypot(x, z);
      const off = Math.sin(a * folds + 1.6 * Math.sin(a * 2.3)) * 0.022 * Math.pow(t, 1.5) + (R.fbm(Math.cos(a) * 3, Math.sin(a) * 3, t * 2, 2, 5) - 0.5) * 0.012 * t;
      const yy = y + Math.sin(a * folds * 0.5 + 0.7) * 0.008 * t * t * t;
      sp.setXYZ(i, x * (len + off) / len, yy, z * (len + off) / len);
    }
    skirt.computeVertexNormals();
    return (tableCache[key] = { wood: keep(R.merge([ped, top])), cloth: keep(R.merge([clothTop, skirt])), surface: H + 0.004 });
  }

  function rectTableGeo(hx, hz) {
    const key = 'b' + hx + '_' + hz;
    if (tableCache[key]) return tableCache[key];
    const parts = [R.place(R.roundedBox(hx * 2, 0.045, hz * 2, 0.035, 0.01), [0, H - 0.045, 0])];
    const ai = 0.07;
    parts.push(R.place(new T.BoxGeometry(hx * 2 - 0.16, 0.08, 0.022), [0, H - 0.085, hz - ai]), R.place(new T.BoxGeometry(hx * 2 - 0.16, 0.08, 0.022), [0, H - 0.085, -hz + ai]));
    parts.push(R.place(new T.BoxGeometry(0.022, 0.08, hz * 2 - 0.16), [hx - ai, H - 0.085, 0]), R.place(new T.BoxGeometry(0.022, 0.08, hz * 2 - 0.16), [-hx + ai, H - 0.085, 0]));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => parts.push(R.place(new T.CylinderGeometry(0.032, 0.021, H - 0.045, 4), [sx * (hx - 0.07), (H - 0.045) / 2, sz * (hz - 0.07)], [0, Math.PI / 4, 0])));
    // pua kumbu runner along the long side, draping over both ends
    const along = hx > hz ? 'x' : 'z', L = (along === 'x' ? hx : hz) * 2, wR = 0.36;
    const flat = R.place(new T.PlaneGeometry(wR, L + 0.02), [0, H + 0.002, 0], [-Math.PI / 2, 0, 0]);
    const f1 = R.place(new T.PlaneGeometry(wR, 0.13), [0, H - 0.063, L / 2 + 0.012]);
    const f2 = R.place(new T.PlaneGeometry(wR, 0.13), [0, H - 0.063, -L / 2 - 0.012]);
    let runner = R.merge([flat, f1, f2]);
    if (along === 'x') runner.rotateY(Math.PI / 2);
    return (tableCache[key] = { wood: keep(R.merge(parts)), runner: keep(runner), surface: H + 0.001 });
  }

  function labelSprite(text) {
    const tex = AM.canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = 'rgba(12,10,14,0.85)'; g.beginPath(); g.roundRect ? g.roundRect(8, 8, w - 16, h - 16, 40) : g.rect(8, 8, w - 16, h - 16); g.fill();
      g.strokeStyle = '#f2b45c'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#ffe1a8'; g.font = '700 54px "DM Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let px = 54; px > 24 && g.measureText(text).width > w - 48; px -= 2) g.font = `700 ${px}px "DM Sans", sans-serif`; // long names shrink to fit
      g.fillText(text, w / 2, h / 2 + 2);
    });
    const s = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
    s.scale.set(1.4, 0.7, 1); s.renderOrder = 10;
    return s;
  }

  function chairSpots(t, half) {
    const out = [], n = t.seats;
    if (t.shape === 'round') {
      const off = n === 2 ? Math.PI / 2 : Math.PI / 4;
      for (let i = 0; i < n; i++) { const a = off + i / n * Math.PI * 2, r = half.r + 0.3; out.push({ x: Math.cos(a) * r, z: Math.sin(a) * r }); }
    } else if (t.shape === 'square') {
      const d = half.r + 0.28;
      (n <= 2 ? [[0, d], [0, -d]] : [[0, d], [0, -d], [d, 0], [-d, 0]]).slice(0, n).forEach(([x, z]) => out.push({ x, z }));
    } else {
      const ends = n >= 6 ? 2 : 0, perSide = Math.ceil((n - ends) / 2), L = half.x * 2;
      for (let i = 0; i < perSide; i++) { const x = -L / 2 + (i + 0.5) * (L / perSide); out.push({ x, z: half.z + 0.28 }); if (out.length < n - ends) out.push({ x, z: -half.z - 0.28 }); }
      if (ends) { out.push({ x: half.x + 0.28, z: 0 }); out.push({ x: -half.x - 0.28, z: 0 }); }
    }
    return out.slice(0, n);
  }

  /* opts.pendants = false leaves out the hanging lamps (open-air floors) */
  AM.buildTables = function (list, opts) {
    const hang = !(opts && opts.pendants === false);
    const m = mats();
    const root = new T.Group(), items = [], furnSrc = new T.Group(), pendSrc = new T.Group();
    list.forEach(t => {
      const g = new T.Group();
      g.position.set(t.x, 0.02, AM.ROOM_Z + t.z);
      let half, surface;
      if (t.shape === 'round') {
        const r = t.seats <= 2 ? 0.5 : t.seats <= 4 ? 0.72 : 0.95;
        half = { r, x: r, z: r };
        const tg = roundTableGeo(r);
        g.add(new T.Mesh(tg.wood, m.darkWood));
        const cloth = new T.Mesh(tg.cloth, m.cloth); cloth.receiveShadow = true; g.add(cloth);
        surface = tg.surface;
      } else {
        const hx = t.shape === 'long' ? Math.max(1.3, Math.ceil(t.seats / 2) * 0.42) : 0.65, hz = t.shape === 'long' ? 0.6 : 0.65;
        half = { r: Math.max(hx, hz), x: hx, z: hz };
        const tg = rectTableGeo(hx, hz);
        const top = new T.Mesh(tg.wood, m.wood); top.receiveShadow = true; g.add(top);
        const run = new T.Mesh(tg.runner, m.runner); run.receiveShadow = true; g.add(run);
        surface = tg.surface;
      }
      const fs = R.contactShadow(half.x * 2 + 0.9, half.z * 2 + 0.9, 0.5); fs.position.y = 0.002; g.add(fs);

      // chairs + table are merged into one mesh per material, place settings into another group
      const seatSpots = [], settingsSrc = new T.Group();
      chairSpots(t, half).forEach(s => {
        const c = chair(); c.position.set(s.x, 0, s.z); c.rotation.y = Math.atan2(s.x, s.z); g.add(c);
        const dir = new T.Vector2(s.x, s.z).normalize();
        const inset = (t.shape === 'round' ? half.r : (Math.abs(s.x) > Math.abs(s.z) ? half.x : half.z)) - 0.21;
        const ps = placeSetting(); ps.position.set(dir.x * inset, surface, dir.y * inset); ps.rotation.y = Math.atan2(s.x, s.z); settingsSrc.add(ps);
        seatSpots.push({ x: s.x, z: s.z, plate: new T.Vector3(dir.x * inset, surface, dir.y * inset) });
      });
      const fg = new T.Group(); fg.position.copy(g.position); // table, cloth, chairs -> shared merge
      g.children.slice().forEach(ch => fg.add(ch)); furnSrc.add(fg);
      const settings = mergeByMaterial(settingsSrc); g.add(settings);
      const seats = seatSpots.map(s => Object.assign(s, { setting: settings }));

      const cdl = candle(); cdl.position.y = surface; g.add(cdl);
      const cb = new T.Group(); cb.position.set(g.position.x, g.position.y + surface, g.position.z);
      cb.add(cdl.userData.body); furnSrc.add(cb);

      const ringR = half.r + 0.75;
      const ring = new T.Mesh(new T.RingGeometry(ringR - 0.08, ringR, 48), new T.MeshBasicMaterial({ color: 0x5fd39a, transparent: true, opacity: 0.85, depthWrite: false, side: T.DoubleSide }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
      if (t.shape === 'long') ring.scale.set((half.x + 0.75) / ringR, (half.z + 0.75) / ringR, 1);
      g.add(ring);
      const pool = AM.lightPool(0x5fd39a, ringR * 1.1, 0.0); pool.position.y = 0.025; if (t.shape === 'long') pool.scale.x = (half.x + 0.75) / ringR; g.add(pool);
      const label = labelSprite(t.name.replace('Table ', 'T').replace('Longhouse Table', 'VIP')); label.position.y = 2.2; g.add(label);
      const hit = new T.Mesh(new T.CylinderGeometry(ringR, ringR, 1.4, 16), new T.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.7; if (t.shape === 'long') hit.scale.x = (half.x + 0.75) / ringR;
      hit.userData.tableId = t.id; g.add(hit);
      const pw = new T.Group(); pw.position.copy(g.position); if (hang) pw.add(pendant()); pendSrc.add(pw);

      root.add(g);
      items.push({ id: t.id, data: t, group: g, ring, pool, label, hit, candle: cdl, seats, half, top: surface });
    });
    root.add(mergeByMaterial(furnSrc));
    const pendants = mergeKeepSprites(pendSrc); pendants.visible = false; root.add(pendants);
    items.forEach(it => { it.pendant = pendants; });
    return { root, items };
  };
})();
