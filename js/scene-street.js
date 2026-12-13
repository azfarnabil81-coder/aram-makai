/* =========================================================
   Aram Makai – 3D night street + restaurant facade
   Street runs along Z. Camera starts at z≈58 looking toward
   the restaurant facade at z = -20. Dining room is behind it.
   ========================================================= */
(function () {
  const T = THREE;
  const AM = (window.AM3D = window.AM3D || {});

  /* ---------- small helpers ---------- */
  function rng(seed) { let s = seed || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  // drawn at logical size w x h, stored at most at the quality texture cap (or maxSize)
  function canvasTex(w, h, draw, srgb, maxSize) {
    const Q = AM.R && AM.R.Q;
    const s = Math.min(1, (maxSize || (Q ? Q.texCap : 1024)) / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(w * s)); c.height = Math.max(2, Math.round(h * s));
    const g = c.getContext('2d'); g.scale(c.width / w, c.height / h);
    draw(g, w, h);
    const t = new T.CanvasTexture(c);
    if (srgb !== false) t.encoding = T.sRGBEncoding;
    t.anisotropy = Q ? Q.aniso : 4;
    return t;
  }

  let _glow;
  function glowTex() {
    if (_glow) return _glow;
    _glow = canvasTex(128, 128, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)');
      gr.addColorStop(0.2, 'rgba(255,255,255,0.55)');
      gr.addColorStop(0.5, 'rgba(255,255,255,0.12)');
      gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    });
    return _glow;
  }

  function glowSprite(color, size, opacity) {
    const m = new T.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity: opacity == null ? 0.9 : opacity, depthWrite: false, blending: T.AdditiveBlending });
    const s = new T.Sprite(m);
    s.scale.set(size, size, 1);
    return s;
  }

  function lightPool(color, radius, opacity) {
    const m = new T.MeshBasicMaterial({ map: glowTex(), color, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending });
    const p = new T.Mesh(new T.PlaneGeometry(radius * 2, radius * 2), m);
    p.rotation.x = -Math.PI / 2;
    return p;
  }

  function box(w, h, d, mat) { return new T.Mesh(new T.BoxGeometry(w, h, d), mat); }

  AM.rng = rng; AM.canvasTex = canvasTex; AM.glowTex = glowTex; AM.glowSprite = glowSprite; AM.lightPool = lightPool; AM.box = box;

  /* ---------- sky ---------- */
  function buildSky(scene) {
    const tex = canvasTex(4, 512, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#02030a');
      gr.addColorStop(0.35, '#070b1d');
      gr.addColorStop(0.47, '#1b1430');
      gr.addColorStop(0.5, '#33203a');
      gr.addColorStop(0.53, '#120d18');
      gr.addColorStop(1, '#050508');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const sky = new T.Mesh(new T.SphereGeometry(400, 32, 16), new T.MeshBasicMaterial({ map: tex, side: T.BackSide, fog: false, depthWrite: false }));
    scene.add(sky);

    // stars
    const r = rng(7), pos = [];
    for (let i = 0; i < 1400; i++) {
      const th = r() * Math.PI * 2, ph = Math.acos(0.08 + r() * 0.92);
      pos.push(350 * Math.sin(ph) * Math.cos(th), 350 * Math.cos(ph), 350 * Math.sin(ph) * Math.sin(th));
    }
    const sg = new T.BufferGeometry();
    sg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const stars = new T.Points(sg, new T.PointsMaterial({ color: 0xcfd8ff, size: 1.4, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.85 }));
    scene.add(stars);

    // moon
    const moonTex = canvasTex(256, 256, (g, w) => {
      const gr = g.createRadialGradient(w * 0.45, w * 0.45, 4, w / 2, w / 2, w * 0.3);
      gr.addColorStop(0, '#fffbe9'); gr.addColorStop(1, '#d8d2bd');
      g.fillStyle = gr; g.beginPath(); g.arc(w / 2, w / 2, w * 0.3, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(150,140,120,0.25)';
      [[0.42, 0.4, 0.05], [0.58, 0.55, 0.07], [0.47, 0.62, 0.035]].forEach(c => { g.beginPath(); g.arc(w * c[0], w * c[1], w * c[2], 0, 7); g.fill(); });
    });
    const moon = new T.Sprite(new T.SpriteMaterial({ map: moonTex, fog: false, depthWrite: false }));
    moon.position.set(-70, 95, -260); moon.scale.set(34, 34, 1);
    scene.add(moon);
    const mg = glowSprite(0x8fa6ff, 120, 0.25); mg.material.fog = false; mg.position.copy(moon.position);
    scene.add(mg);
    return { stars };
  }

  /* ---------- ground ---------- */
  function buildGround(scene) {
    const asphalt = canvasTex(512, 512, (g, w, h) => {
      g.fillStyle = '#17181d'; g.fillRect(0, 0, w, h);
      const r = rng(3);
      for (let i = 0; i < 9000; i++) {
        const v = 20 + r() * 30;
        g.fillStyle = `rgba(${v},${v},${v + 4},${0.5 + r() * 0.5})`;
        g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
      }
      // wet patches
      for (let i = 0; i < 14; i++) {
        const x = r() * w, y = r() * h, rad = 20 + r() * 60;
        const gr = g.createRadialGradient(x, y, 0, x, y, rad);
        gr.addColorStop(0, 'rgba(5,6,10,0.7)'); gr.addColorStop(1, 'rgba(5,6,10,0)');
        g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    });
    asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping;
    asphalt.repeat.set(2, 12);
    const road = new T.Mesh(new T.PlaneGeometry(12, 80), new T.MeshStandardMaterial({ map: asphalt, roughness: 0.38, metalness: 0.25 }));
    road.rotation.x = -Math.PI / 2; road.position.set(0, 0, 26);
    scene.add(road);

    // lane dashes
    const dashMat = new T.MeshStandardMaterial({ color: 0xd9d2bd, roughness: 0.6, emissive: 0x222018 });
    for (let z = 62; z > -12; z -= 6) {
      const d = box(0.18, 0.02, 2.6, dashMat); d.position.set(0, 0.01, z); scene.add(d);
    }
    // yellow side lines
    const yl = new T.MeshStandardMaterial({ color: 0xc9a23c, roughness: 0.6, emissive: 0x2a1f05 });
    [-5.6, 5.6].forEach(x => { const l = box(0.14, 0.02, 76, yl); l.position.set(x, 0.01, 24); scene.add(l); });

    // sidewalks with tiles
    const tile = canvasTex(256, 256, (g, w) => {
      g.fillStyle = '#3a3836'; g.fillRect(0, 0, w, w);
      g.strokeStyle = '#26252a'; g.lineWidth = 4;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, w); g.stroke(); g.beginPath(); g.moveTo(0, i * w / 4); g.lineTo(w, i * w / 4); g.stroke(); }
      const r = rng(11);
      for (let i = 0; i < 2500; i++) { const v = 40 + r() * 25; g.fillStyle = `rgba(${v},${v - 2},${v - 4},0.6)`; g.fillRect(r() * w, r() * w, 2, 2); }
    });
    tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.repeat.set(1.5, 40);
    const walkMat = new T.MeshStandardMaterial({ map: tile, roughness: 0.75 });
    const curbMat = new T.MeshStandardMaterial({ color: 0x6d6a66, roughness: 0.8 });
    [-1, 1].forEach(s => {
      const w = box(3, 0.16, 76, walkMat); w.position.set(s * 7.5, 0.08, 24); scene.add(w);
      const c = box(0.2, 0.18, 76, curbMat); c.position.set(s * 6.05, 0.09, 24); scene.add(c);
    });

    // plaza in front of the restaurant
    const plazaTex = tile.clone(); plazaTex.needsUpdate = true; plazaTex.repeat.set(6, 2);
    const plaza = box(24, 0.16, 6, new T.MeshStandardMaterial({ map: plazaTex, roughness: 0.6, color: 0x8a7a68 }));
    plaza.position.set(0, 0.08, -17);
    scene.add(plaza);

    // big dark ground to the horizon
    const far = new T.Mesh(new T.PlaneGeometry(800, 800), new T.MeshStandardMaterial({ color: 0x08080b, roughness: 1 }));
    far.rotation.x = -Math.PI / 2; far.position.y = -0.02;
    scene.add(far);
  }

  /* ---------- street lamps ---------- */
  function buildLamps(scene) {
    const metal = new T.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.45, metalness: 0.8 });
    const bulbMat = new T.MeshBasicMaterial({ color: 0xffe2a8 });
    const lamps = [];
    const spots = [[-1, 52], [1, 41], [-1, 30], [1, 19], [-1, 8], [1, -3], [-1, -13], [1, -13]];
    spots.forEach(([side, z]) => {
      const g = new T.Group();
      const x = side * 7.4;
      const base = new T.Mesh(new T.CylinderGeometry(0.22, 0.3, 0.6, 12), metal); base.position.y = 0.45; g.add(base);
      const pole = new T.Mesh(new T.CylinderGeometry(0.08, 0.12, 6.2, 12), metal); pole.position.y = 3.3; g.add(pole);
      const ring = new T.Mesh(new T.TorusGeometry(0.13, 0.03, 8, 16), metal); ring.rotation.x = Math.PI / 2; ring.position.y = 2.2; g.add(ring);
      // curved arm
      const curve = new T.QuadraticBezierCurve3(new T.Vector3(0, 6.3, 0), new T.Vector3(0, 7.0, 0), new T.Vector3(-side * 1.5, 6.7, 0));
      const arm = new T.Mesh(new T.TubeGeometry(curve, 16, 0.05, 8, false), metal); g.add(arm);
      // lantern head
      const head = new T.Group(); head.position.set(-side * 1.5, 6.45, 0);
      const cap = new T.Mesh(new T.ConeGeometry(0.42, 0.32, 6), metal); cap.position.y = 0.22; head.add(cap);
      const glass = new T.Mesh(new T.CylinderGeometry(0.26, 0.18, 0.42, 6, 1, true), new T.MeshBasicMaterial({ color: 0xffd38a, transparent: true, opacity: 0.85, side: T.DoubleSide }));
      head.add(glass);
      const bulb = new T.Mesh(new T.SphereGeometry(0.12, 12, 8), bulbMat); head.add(bulb);
      const glow = glowSprite(0xffb85c, 3.4, 0.85); head.add(glow);
      const glow2 = glowSprite(0xff9d3c, 8, 0.22); head.add(glow2);
      g.add(head);
      g.position.set(x, 0, z);
      scene.add(g);

      const pool = lightPool(0xffa850, 5.5, 0.32); pool.position.set(x - side * 1.6, 0.17, z); scene.add(pool);
      // real light comes from a small shared pool that follows the camera (see updateStreetLights)
      lamps.push({ glow, glow2, lit: z > -10, pos: new T.Vector3(x - side * 1.5, 6.1, z), phase: Math.random() * 10 });
    });
    return lamps;
  }

  /* ---------- shophouse rows ---------- */
  const WALLS = ['#4b4239', '#3c4149', '#544637', '#3c3a45', '#47413a', '#3f4a46'];
  const SHOP_NAMES = ['KEDAI KOPI', 'HOCK HIN', 'KOMPIA', 'FOOCHOW', 'RAJANG', 'TAILOR', 'BAKERY', 'GOLDSMITH', 'KAMPUA', 'DOBI'];

  function facadeTextures(wu, hu, seed) {
    const S = AM.R && AM.R.Q.low ? 18 : 28, W = Math.round(wu * S), H = Math.round(hu * S); // pixels per metre
    const r = rng(seed);
    const wall = WALLS[Math.floor(r() * WALLS.length)];
    const lit = []; // rectangles that glow
    const shopLit = r() > 0.35;
    const name = SHOP_NAMES[Math.floor(r() * SHOP_NAMES.length)];
    const floors = Math.max(1, Math.floor((hu - 4.2) / 3.2));
    const cols = Math.max(2, Math.round(wu / 3));

    const map = canvasTex(W, H, (g) => {
      g.fillStyle = wall; g.fillRect(0, 0, W, H);
      // grime
      for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${r() * 0.12})`; g.fillRect(r() * W, r() * H, 2 + r() * 8, 2 + r() * 20); }
      // cornices
      g.fillStyle = 'rgba(255,240,220,0.12)';
      g.fillRect(0, 0, W, S * 0.35);
      g.fillRect(0, H - 4.25 * S, W, S * 0.25);
      // upper windows
      for (let f = 0; f < floors; f++) {
        const y0 = H - 4.2 * S - (f + 1) * 3.2 * S + S * 0.7;
        for (let c = 0; c < cols; c++) {
          const cw = W / cols, x0 = c * cw + cw * 0.22, ww = cw * 0.56, wh = 2.0 * S;
          const on = r();
          g.fillStyle = '#2a2622'; g.fillRect(x0 - 5, y0 - 5, ww + 10, wh + 10);
          let col = '#0d1017';
          if (on > 0.55) { col = r() > 0.2 ? '#ffc777' : '#8fb4ff'; lit.push([x0, y0, ww, wh, col]); }
          g.fillStyle = col; g.fillRect(x0, y0, ww, wh);
          g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(x0 + ww / 2 - 2, y0, 4, wh); g.fillRect(x0, y0 + wh * 0.4, ww, 3);
          // shutters
          g.fillStyle = '#3d5a4c'; g.fillRect(x0 - ww * 0.28, y0, ww * 0.24, wh); g.fillRect(x0 + ww * 1.04, y0, ww * 0.24, wh);
        }
      }
      // ground floor shop
      const gy = H - 4.2 * S;
      g.fillStyle = '#1b1a1d'; g.fillRect(W * 0.05, gy + S * 1.25, W * 0.9, H - gy - S * 1.25);
      if (shopLit) {
        const gr = g.createLinearGradient(0, gy + S * 1.3, 0, H);
        gr.addColorStop(0, '#ffd59a'); gr.addColorStop(1, '#c97a3a');
        g.fillStyle = gr; g.fillRect(W * 0.08, gy + S * 1.35, W * 0.84, H - gy - S * 1.35);
        lit.push([W * 0.08, gy + S * 1.35, W * 0.84, H - gy - S * 1.35, 'grad']);
        g.fillStyle = 'rgba(60,30,10,0.55)';
        for (let i = 0; i < 4; i++) g.fillRect(W * 0.12 + i * W * 0.2, H - S * 1.2, W * 0.1, S * 1.2);
      } else {
        g.fillStyle = '#55585e'; g.fillRect(W * 0.08, gy + S * 1.35, W * 0.84, H - gy - S * 1.35);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        for (let y = gy + S * 1.35; y < H; y += 6) g.fillRect(W * 0.08, y, W * 0.84, 2);
      }
      // signboard
      g.fillStyle = '#7a1d18'; g.fillRect(W * 0.08, gy + S * 0.3, W * 0.84, S * 0.85);
      g.fillStyle = '#ffd98a'; g.font = `700 ${Math.round(S * 0.55)}px DM Sans, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(name, W / 2, gy + S * 0.74);
      lit.push([W * 0.08, gy + S * 0.3, W * 0.84, S * 0.85, 'sign', name]);
    });

    const emissive = canvasTex(W, H, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      lit.forEach(([x, y, w, h, c, txt]) => {
        if (c === 'grad') { g.fillStyle = '#c98a4a'; g.fillRect(x, y, w, h); }
        else if (c === 'sign') { g.fillStyle = '#3a0c08'; g.fillRect(x, y, w, h); g.fillStyle = '#ffcf70'; g.font = `700 ${Math.round(S * 0.55)}px DM Sans, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, x + w / 2, y + h * 0.52); }
        else { g.fillStyle = c; g.fillRect(x, y, w, h); }
      });
    });
    return { map, emissive, wall };
  }

  function buildBuildings(scene) {
    const r = rng(42);
    const plain = new T.MeshStandardMaterial({ color: 0x1c1b1f, roughness: 0.95 });
    let seed = 100;
    [-1, 1].forEach(side => {
      let z = 60;
      while (z > -16) {
        const len = Math.min(7 + r() * 4, z + 16);
        const h = 8 + Math.floor(r() * 3) * 3.2 + r() * 0.6;
        const tx = facadeTextures(len, h, seed++);
        const face = new T.MeshStandardMaterial({ map: tx.map, emissiveMap: tx.emissive, emissive: 0xffffff, emissiveIntensity: 0.95, roughness: 0.9 });
        const mats = [plain, plain, plain, plain, plain, plain];
        mats[side < 0 ? 0 : 1] = face;
        const b = new T.Mesh(new T.BoxGeometry(8, h, len), mats);
        b.position.set(side * 13, h / 2, z - len / 2);
        scene.add(b);
        // five-foot-way awning
        const aw = box(1.6, 0.12, len, new T.MeshStandardMaterial({ color: 0x2d2a2a, roughness: 0.8 }));
        aw.position.set(side * 8.3, 4.1, z - len / 2); scene.add(aw);
        // parapet
        const par = box(8.2, 0.5, len + 0.05, new T.MeshStandardMaterial({ color: 0x29272b, roughness: 0.9 }));
        par.position.set(side * 13, h + 0.25, z - len / 2); scene.add(par);
        // vertical neon sign on some
        if (r() > 0.55) scene.add(neonSign(side, z - len * 0.5, h, r));
        z -= len;
      }
    });
  }

  const NEON = [['#ff4d6d', 'KOPI'], ['#4de1ff', 'HOTEL'], ['#ffd34d', 'MEE'], ['#7dff9a', 'UBAT'], ['#ff8a3d', 'SATE']];
  function neonSign(side, z, h, r) {
    const [col, word] = NEON[Math.floor(r() * NEON.length)];
    const tex = canvasTex(96, 64 * word.length + 32, (g, w, hh) => {
      g.fillStyle = '#120f14'; g.fillRect(0, 0, w, hh);
      g.strokeStyle = col; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, hh - 12);
      g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 16;
      g.font = '700 52px DM Sans, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      [...word].forEach((ch, i) => g.fillText(ch, w / 2, 48 + i * 64));
    });
    const hgt = 0.6 * word.length + 0.3;
    const m = new T.Mesh(new T.BoxGeometry(0.12, hgt, 0.9), new T.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveMap: tex, map: tex }));
    m.position.set(side * 8.4, Math.min(h - 1, 5.2 + hgt / 2), z);
    const g = new T.Group(); g.add(m);
    const glow = glowSprite(new T.Color(col), 3.2, 0.35); glow.position.copy(m.position); g.add(glow);
    return g;
  }

  /* ---------- festoon lights across the street ---------- */
  function buildStringLights(scene) {
    const bulbs = [];
    [46, 24, 2].forEach(z => {
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, x = -8.6 + t * 17.2;
        pts.push(new T.Vector3(x, 6.6 - Math.sin(t * Math.PI) * 1.3, z));
      }
      const wire = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x111111 }));
      scene.add(wire);
      pts.forEach((p, i) => { if (i > 0 && i < 24) bulbs.push(p.clone().add(new T.Vector3(0, -0.12, 0))); });
    });
    const geo = new T.SphereGeometry(0.075, 8, 6);
    const mat = new T.MeshBasicMaterial({ color: 0xffffff });
    const inst = new T.InstancedMesh(geo, mat, bulbs.length);
    const m4 = new T.Matrix4(), cols = [new T.Color(0xffd38a), new T.Color(0xff6a4d), new T.Color(0xffe9b8)];
    bulbs.forEach((p, i) => { m4.makeTranslation(p.x, p.y, p.z); inst.setMatrixAt(i, m4); inst.setColorAt(i, cols[i % 3]); });
    scene.add(inst);
    // a few soft glows along the strings
    bulbs.forEach((p, i) => { if (i % 3 === 0) { const s = glowSprite(i % 2 ? 0xff7a4d : 0xffc070, 0.9, 0.5); s.position.copy(p); scene.add(s); } });
  }

  AM.buildStreet = function (scene) {
    const sky = buildSky(scene);
    buildGround(scene);
    const lamps = buildLamps(scene);
    buildBuildings(scene);
    buildStringLights(scene);
    // 3 point lights shared by the lamps nearest the camera (instead of one per lamp)
    const lights = [0, 1, 2].map(() => { const l = new T.PointLight(0xffb565, 0, 17, 1.6); scene.add(l); return l; });
    return { lamps, lights, stars: sky.stars };
  };

  AM.updateStreetLights = function (street, cam, time) {
    const near = street.lamps.filter(l => l.lit).map(l => ({ l, d: l.pos.distanceTo(cam) })).sort((a, b) => a.d - b.d);
    const cut = near[street.lights.length] ? near[street.lights.length].d : Infinity;
    street.lights.forEach((light, k) => {
      const e = near[k];
      if (!e) { light.intensity = 0; return; }
      light.position.copy(e.l.pos);
      const fade = Math.max(0, Math.min(1, (cut - e.d) / 3)); // fades out before a light hops to another lamp
      const flick = 1 + Math.sin(time * 2.1 + e.l.phase) * 0.03 + Math.sin(time * 13 + e.l.phase) * 0.015;
      light.intensity = 2.4 * flick * fade;
    });
  };
})();
