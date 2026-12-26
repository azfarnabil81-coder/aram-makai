/* =========================================================
   Aram Makai – upper floors
   buildFloorShell(style, hasAbove) builds one storey around
   y = 0 in the same 24 x 24 m footprint as the ground floor:
     indoor  = a room with arched windows
     rooftop = an open deck over the street, under the stars
   The ground floor itself is in scene-restaurant.js.
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D, R = AM.R;
  const { canvasTex, glowSprite, box, rng, motif, puaKumbu } = AM;
  const Z = AM.ROOM_Z, FRONT = Z + 12, BACK = Z - 12;
  AM.FLOOR_H = 5.3;     // storey height
  AM.ROOF_Y = 10.75;    // lowest a rooftop deck can sit: level with the top of the facade

  const M = {}; // materials are shared between floors and kept when a floor is rebuilt
  const mat = (key, make) => M[key] || (M[key] = make());
  const std = o => new T.MeshStandardMaterial(o);

  const wood = () => mat('wood', () => std({ color: 0x5a3320, roughness: 0.5 }));
  const darkWood = () => mat('darkWood', () => std({ color: 0x2b170c, roughness: 0.5 }));
  const metal = () => mat('metal', () => std({ color: 0x15171a, roughness: 0.5, metalness: 0.7 }));
  const leafMat = () => mat('leaf', () => std({ color: 0x2d5a34, roughness: 0.7 }));
  const potMat = () => mat('pot', () => std({ color: 0x3b2a20, roughness: 0.8 }));

  function plankMat(key, base, spread) {
    return mat(key, () => {
      const t = canvasTex(512, 512, (g, w, h) => {
        const r = rng(key.length * 13), ph = 32;
        for (let y = 0; y < h; y += ph) {
          let x = -r() * 200;
          while (x < w) {
            const len = 140 + r() * 180, v = r() * spread;
            g.fillStyle = `rgb(${base[0] + v},${base[1] + v * 0.75},${base[2] + v * 0.55})`; g.fillRect(x, y, len, ph);
            for (let k = 0; k < 5; k++) { g.fillStyle = `rgba(20,12,6,${0.08 + r() * 0.12})`; g.fillRect(x, y + r() * ph, len, 1); }
            g.fillStyle = 'rgba(15,9,5,0.8)'; g.fillRect(x, y, 2, ph);
            x += len;
          }
          g.fillStyle = 'rgba(15,9,5,0.9)'; g.fillRect(0, y, w, 2);
        }
      });
      t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5);
      return std({ map: t, roughness: 0.6, metalness: 0.04 });
    });
  }

  function deck(g, material) {
    const f = new T.Mesh(new T.PlaneGeometry(24, 24), material);
    f.rotation.x = -Math.PI / 2; f.position.set(0, 0.02, Z); g.add(f);
    const slab = box(24, 0.28, 24, darkWood()); slab.position.set(0, -0.15, Z); g.add(slab);
  }

  function plant(g, x, z, s) {
    const p = new T.Mesh(new T.CylinderGeometry(0.45 * s, 0.35 * s, 0.8 * s, 14), potMat()); p.position.set(x, 0.4 * s, z); g.add(p);
    for (let i = 0; i < 10; i++) {
      const l = new T.Mesh(new T.SphereGeometry(0.35 * s, 8, 6), leafMat()), a = i / 10 * Math.PI * 2;
      l.scale.set(0.5, 1.4, 0.2);
      l.position.set(x + Math.cos(a) * 0.3 * s, (1.3 + (i % 3) * 0.25) * s, z + Math.sin(a) * 0.3 * s);
      l.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6); g.add(l);
    }
  }

  /* ---------- stairs in the back left corner, the same spot on every floor ---------- */
  const STAIR = { x0: -11.8, x1: -6.4, z0: BACK + 0.15, z1: BACK + 1.35 };
  AM.buildStairsUp = function (g) {
    const n = 16, run = (STAIR.x1 - STAIR.x0) / n, rise = AM.FLOOR_H / n, zc = (STAIR.z0 + STAIR.z1) / 2, wd = STAIR.z1 - STAIR.z0;
    for (let i = 0; i < n; i++) {
      const s = box(run + 0.03, 0.07, wd, wood()); s.position.set(STAIR.x1 - (i + 0.5) * run, (i + 1) * rise - 0.035, zc); g.add(s);
      const k = box(0.03, rise, wd, darkWood()); k.position.set(STAIR.x1 - i * run, (i + 0.5) * rise, zc); g.add(k);
      if (i % 2 === 0) { const b = box(0.035, 0.95, 0.035, metal()); b.position.set(STAIR.x1 - (i + 0.5) * run, (i + 1) * rise + 0.47, STAIR.z1 - 0.05); g.add(b); }
    }
    const len = Math.hypot(STAIR.x1 - STAIR.x0, AM.FLOOR_H), ang = -Math.atan2(AM.FLOOR_H, STAIR.x1 - STAIR.x0);
    const mid = [(STAIR.x0 + STAIR.x1) / 2, AM.FLOOR_H / 2, STAIR.z1 - 0.05];
    const rail = box(len, 0.06, 0.07, wood()); rail.position.set(mid[0], mid[1] + 1.02, mid[2]); rail.rotation.z = ang; g.add(rail);
    const side = box(len, 0.3, 0.05, darkWood()); side.position.set(mid[0], mid[1] - 0.05, STAIR.z1); side.rotation.z = ang; g.add(side);
  };
  /* the opening where the stairs from below arrive, with a railing round it */
  function stairWell(g) {
    const w = STAIR.x1 - STAIR.x0, d = STAIR.z1 - STAIR.z0, cx = (STAIR.x0 + STAIR.x1) / 2, cz = (STAIR.z0 + STAIR.z1) / 2;
    const hole = new T.Mesh(new T.PlaneGeometry(w, d), mat('hole', () => new T.MeshBasicMaterial({ color: 0x070504 })));
    hole.rotation.x = -Math.PI / 2; hole.position.set(cx, 0.035, cz); g.add(hole);
    const top = box(w, 0.06, 0.07, wood()); top.position.set(cx, 1.0, STAIR.z1 + 0.05); g.add(top);
    const end = box(0.07, 0.06, d, wood()); end.position.set(STAIR.x1, 1.0, cz); g.add(end);
    for (let i = 0; i <= 14; i++) { const b = box(0.03, 1.0, 0.03, metal()); b.position.set(STAIR.x0 + w * i / 14, 0.5, STAIR.z1 + 0.05); g.add(b); }
  }

  /* ---------- indoor floor ---------- */
  const wallMat = () => mat('wall', () => {
    const t = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#dccdb0'; g.fillRect(0, 0, w, h);
      const r = rng(33); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,70,40,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 10, 10); }
      g.fillStyle = '#2c4a3f'; g.fillRect(0, h * 0.6, w, h * 0.4);
      g.fillStyle = '#223a31'; for (let x = 0; x < w; x += 128) { g.fillRect(x, h * 0.6, 4, h * 0.4); g.strokeStyle = '#3b5f52'; g.lineWidth = 3; g.strokeRect(x + 18, h * 0.67, 92, h * 0.24); }
      g.fillStyle = '#c9a25a'; g.fillRect(0, h * 0.585, w, 5);
      g.fillStyle = '#2c4a3f'; g.fillRect(0, h * 0.07, w, 30);
      for (let x = 32; x < w; x += 64) motif(g, x, h * 0.07 + 15, 26, '#e8c27a');
    });
    t.wrapS = T.RepeatWrapping; t.repeat.set(3, 1);
    return std({ map: t, roughness: 0.9 });
  });
  /* night view of the street painted behind the arched window frames */
  const windowMat = () => mat('window', () => {
    const t = canvasTex(256, 384, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#060a1c'); sky.addColorStop(0.6, '#1b1733'); sky.addColorStop(1, '#37233c');
      g.fillStyle = sky; g.fillRect(0, 0, w, h);
      const r = rng(8); for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; g.fillRect(r() * w, r() * h * 0.45, 1.6, 1.6); }
      [[0, 190, 80], [70, 150, 70], [135, 210, 60], [190, 165, 70]].forEach(([x, y, bw], b) => {
        g.fillStyle = b % 2 ? '#15131c' : '#1c1920'; g.fillRect(x, y, bw, h - y);
        for (let wy = y + 14; wy < h - 60; wy += 30) for (let wx = x + 10; wx < x + bw - 14; wx += 22) if (r() > 0.45) { g.fillStyle = '#e9ad5c'; g.fillRect(wx, wy, 11, 16); }
      });
      const gl = g.createLinearGradient(0, h - 80, 0, h); gl.addColorStop(0, 'rgba(255,170,80,0)'); gl.addColorStop(1, 'rgba(255,170,80,0.55)'); g.fillStyle = gl; g.fillRect(0, h - 80, w, 80);
      g.fillStyle = '#2b170c'; g.fillRect(w / 2 - 5, 0, 10, h); g.fillRect(0, h * 0.36, w, 9); g.fillRect(0, h * 0.7, w, 7);
    });
    return new T.MeshBasicMaterial({ map: t });
  });
  function archWindow(g, x, z, rotY) {
    const w = 1.9, h = 2.7, s = new T.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h - w / 2); s.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); s.lineTo(-w / 2, 0);
    const pane = new T.ShapeGeometry(s, 14), uv = pane.attributes.uv, p = pane.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h);
    const frame = new T.ShapeGeometry(s, 14); frame.scale(1.13, 1.07, 1); frame.translate(0, -0.09, 0);
    const o = new T.Group(); o.position.set(x, 1.15, z); o.rotation.y = rotY;
    const fm = new T.Mesh(frame, darkWood()); fm.position.z = 0.03; o.add(fm);
    const pm = new T.Mesh(pane, windowMat()); pm.position.z = 0.05; o.add(pm);
    const sill = box(w * 1.2, 0.09, 0.28, wood()); sill.position.set(0, -0.12, 0.12); o.add(sill);
    g.add(o);
  }

  function indoor(g, hasAbove) {
    deck(g, plankMat('planksWarm', [118, 82, 52], 44));
    const wall = (x, z, ry) => { const w = new T.Mesh(new T.PlaneGeometry(24, 5), wallMat()); w.position.set(x, 2.5, z); w.rotation.y = ry; g.add(w); };
    wall(0, BACK, 0); wall(-12, Z, Math.PI / 2); wall(12, Z, -Math.PI / 2); wall(0, FRONT - 0.22, Math.PI);
    const ceil = new T.Mesh(new T.PlaneGeometry(24, 24), mat('ceil', () => std({ color: 0x3a2a1d, roughness: 1 })));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 5, Z); g.add(ceil);
    for (let i = -2; i <= 2; i++) { const b = box(0.22, 0.24, 24, darkWood()); b.position.set(i * 4.8, 4.86, Z); b.userData.beam = true; g.add(b); }

    // windows line up with the painted ones on the outside of the building
    [-8.2, -2.7, 2.7, 8.2].forEach(x => archWindow(g, x, FRONT - 0.23, Math.PI));
    [-26, -38].forEach(z => { archWindow(g, -11.99, z, Math.PI / 2); archWindow(g, 11.99, z, -Math.PI / 2); });

    // woven art and a long sideboard with lamps on the back wall
    const art = mat('art', () => std({ map: canvasTex(1024, 420, puaKumbu), roughness: 0.9 }));
    const f = box(5.2, 2.2, 0.08, darkWood()); f.position.set(4, 3, BACK + 0.06); g.add(f);
    const a = new T.Mesh(new T.PlaneGeometry(5, 2), art); a.position.set(4, 3, BACK + 0.12); g.add(a);
    const sb = box(5.6, 0.95, 0.6, wood()); sb.position.set(4, 0.48, BACK + 0.4); g.add(sb);
    const st = box(5.8, 0.06, 0.7, darkWood()); st.position.set(4, 0.98, BACK + 0.42); g.add(st);
    const shade = mat('lampShade', () => new T.MeshBasicMaterial({ color: 0xffcf8c }));
    [1.8, 6.2].forEach(x => {
      const l = new T.Mesh(new T.CylinderGeometry(0.13, 0.2, 0.28, 16), shade); l.position.set(x, 1.45, BACK + 0.42); g.add(l);
      const b = new T.Mesh(new T.CylinderGeometry(0.03, 0.08, 0.3, 10), metal()); b.position.set(x, 1.16, BACK + 0.42); g.add(b);
      const gl = glowSprite(0xffb060, 1.8, 0.5); gl.position.set(x, 1.45, BACK + 0.5); g.add(gl);
    });
    [[-11.85, -32], [11.85, -32]].forEach(([x, z]) => {
      const s = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), shade); s.position.set(x, 3, z); g.add(s);
      const gl = glowSprite(0xffb060, 1.8, 0.6); gl.position.copy(s.position); g.add(gl);
    });
    plant(g, 11, BACK + 1, 1); plant(g, 11, FRONT - 1.2, 1); plant(g, -11, FRONT - 1.2, 1);
    stairWell(g);
    if (hasAbove) AM.buildStairsUp(g);
  }

  /* ---------- rooftop ---------- */
  function rooftop(g) {
    deck(g, plankMat('planksDeck', [92, 80, 68], 34));
    // parapet: low towards the street so the view stays open
    const plaster = mat('parapet', () => std({ color: 0xb9a582, roughness: 0.9 }));
    const wallBox = (w, h, d, x, z) => {
      const b = box(w, h, d, plaster); b.position.set(x, h / 2, z); g.add(b);
      const c = box(w + 0.12, 0.08, d + 0.12, darkWood()); c.position.set(x, h + 0.04, z); g.add(c);
    };
    wallBox(24, 0.62, 0.25, 0, FRONT - 0.15);
    wallBox(24, 1.05, 0.25, 0, BACK + 0.13); wallBox(0.25, 1.05, 24, -11.87, Z); wallBox(0.25, 1.05, 24, 11.87, Z);
    const rail = box(23.6, 0.05, 0.05, metal()); rail.position.set(0, 1.02, FRONT - 0.15); g.add(rail);
    for (let i = 0; i <= 12; i++) { const p = box(0.04, 0.4, 0.04, metal()); p.position.set(-11.7 + i * 1.95, 0.84, FRONT - 0.15); g.add(p); }

    // planters along the sides
    const soil = potMat();
    [[-11.3, -27], [-11.3, -35], [11.3, -27], [11.3, -35]].forEach(([x, z]) => {
      const b = box(0.7, 0.55, 4.6, soil); b.position.set(x, 0.28, z); g.add(b);
      for (let i = 0; i < 9; i++) { const s = new T.Mesh(new T.SphereGeometry(0.34, 8, 6), leafMat()); s.scale.set(0.8, 1.1 + (i % 3) * 0.25, 0.9); s.position.set(x + ((i % 2) - 0.5) * 0.18, 0.78, z - 2.05 + i * 0.51); g.add(s); }
    });
    plant(g, 10.9, BACK + 1.1, 1.05);

    // posts and string lights criss-crossing the deck
    const posts = [[-11.5, FRONT - 0.5], [11.5, FRONT - 0.5], [-11.5, Z], [11.5, Z], [-5.6, BACK + 0.5], [11.5, BACK + 0.5]], H = 3.5;
    posts.forEach(([x, z]) => { const p = new T.Mesh(new T.CylinderGeometry(0.045, 0.06, H, 8), metal()); p.position.set(x, H / 2, z); g.add(p); });
    const bulbs = [], wireMat = mat('wire', () => new T.LineBasicMaterial({ color: 0x0c0c0e }));
    [[0, 1], [0, 3], [1, 2], [2, 3], [2, 5], [3, 4], [4, 5]].forEach(([a, b]) => {
      const A = posts[a], B = posts[b], n = Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.95), pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new T.Vector3(A[0] + (B[0] - A[0]) * t, H - 0.05 - Math.sin(t * Math.PI) * 0.75, A[1] + (B[1] - A[1]) * t)); }
      g.add(new T.Line(new T.BufferGeometry().setFromPoints(pts), wireMat));
      pts.slice(1, -1).forEach(p => bulbs.push(p.setY(p.y - 0.09)));
    });
    const inst = new T.InstancedMesh(new T.SphereGeometry(0.06, 8, 6), mat('bulb', () => new T.MeshBasicMaterial({ color: 0xffdfa0 })), bulbs.length), m4 = new T.Matrix4();
    bulbs.forEach((p, i) => inst.setMatrixAt(i, m4.makeTranslation(p.x, p.y, p.z)));
    inst.frustumCulled = false; g.add(inst);
    bulbs.forEach((p, i) => { if (i % 5 === 0) { const s = glowSprite(0xffb869, 1.1, 0.42); s.position.copy(p); g.add(s); } });

    // town skyline behind and beside the restaurant
    const sky = mat('skyline', () => {
      const lit = canvasTex(128, 256, (c, w, h) => {
        c.fillStyle = '#0b0b12'; c.fillRect(0, 0, w, h);
        const r = rng(77); for (let y = 10; y < h - 8; y += 20) for (let x = 8; x < w - 8; x += 18) if (r() > 0.62) { c.fillStyle = r() > 0.25 ? '#c98f47' : '#6d86b8'; c.fillRect(x, y, 9, 11); }
      });
      return new T.MeshBasicMaterial({ map: lit, fog: true });
    });
    const r = rng(19), spots = [];
    for (let i = 0; i < 34; i++) {
      const a = Math.PI * (0.02 + 0.96 * i / 33), d = 34 + r() * 38, h = 7 + r() * 13;
      spots.push([Math.cos(a) * d * 1.25, h, Z - 8 - Math.sin(a) * d, 6 + r() * 6]);
    }
    const town = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), sky, spots.length), q = new T.Quaternion();
    spots.forEach(([x, h, z, w], i) => town.setMatrixAt(i, m4.compose(new T.Vector3(x, h / 2 - AM.ROOF_Y, z), q, new T.Vector3(w, h, w * 0.8))));
    town.frustumCulled = false; g.add(town);
    stairWell(g);
  }

  /* one storey as a ready-merged group (few draw calls) */
  AM.buildFloorShell = function (style, hasAbove) {
    const src = new T.Group();
    if (style === 'rooftop') rooftop(src); else indoor(src, hasAbove);
    src.updateMatrixWorld(true);
    // ceiling beams would hide the tables in the view from above, so they are only shown when seated
    const beams = new T.Group();
    src.children.filter(o => o.userData.beam).forEach(o => beams.add(o));
    const out = R.mergeByMaterial(src, { remove: true });
    out.add(src); // sprites, wires and instanced meshes that were not merged
    out.add(beams);
    out.userData.beams = beams; beams.visible = false;
    return out;
  };
})();
