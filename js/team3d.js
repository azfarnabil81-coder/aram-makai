/* =========================================================
   Aram Makai – the team portraits as real 3D picture frames
   Each frame is built from a moulding (the curved wood), a row
   of gold beads, a cream mat board, the photo and a sheet of
   glass, and hangs from a nail on two wires.
   It only draws while something moves, so it stays light.
   Without WebGL the plain CSS frames are used and still tilt.
   ========================================================= */
(function () {
  const list = document.querySelector('.frames'); if (!list) return;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(hover: none)').matches;
  const cards = [...list.querySelectorAll('li')].map((li, i) => ({
    li, box: li.querySelector('.frame'), img: li.querySelector('img'), kind: li.className || 'plain',
    // position (p), speed (v) and goal (g) of: turn up/down, turn left/right, distance from the wall
    p: calm ? [0, 0, 0] : [0.1, (i % 2 ? -1 : 1) * 0.42, 0.4], v: [0, 0, 0], g: [0, 0, 0], wait: i * 0.12
  }));
  let view = null, visible = false, running = false, last = 0;

  /* ---------- the big sticker for the staff of the month, drawn once and used by both versions ---------- */
  function drawSticker() {
    const c = document.createElement('canvas'), g = c.getContext('2d'), S = c.width = c.height = 512; c.className = 'sticker'; c.setAttribute('aria-hidden', 'true');
    g.translate(S / 2, S / 2); g.textAlign = 'center'; g.textBaseline = 'middle';
    const seal = (r, dip, fill) => { g.beginPath(); for (let i = 0; i < 720; i++) { const a = i / 360 * Math.PI, q = r - dip * (1 - Math.abs(Math.sin(a * 9))); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = fill; g.fill(); };
    const star = (x, y, r) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
    const word = (t, y, wide) => { g.font = '700 100px "DM Sans", sans-serif'; g.font = `700 ${100 * wide / g.measureText(t).width}px "DM Sans", sans-serif`; g.fillText(t, 0, y); };
    seal(254, 20, '#fffdf6'); // the white edge of a cut-out sticker
    seal(232, 19, '#086236');
    g.beginPath(); g.arc(0, 0, 196, 0, 7); g.lineWidth = 5; g.strokeStyle = '#ffc93f'; g.stroke();
    g.fillStyle = '#ffc93f'; star(0, -138, 34); star(-66, -122, 21); star(66, -122, 21);
    g.fillStyle = '#fffdf6'; word('STAFF', -42, 318); word('MONTH', 92, 318);
    g.fillStyle = '#ffc93f'; g.font = 'italic 600 66px "Cormorant Garamond", serif'; g.fillText('of the', 0, 24);
    return c;
  }
  const best = cards.find(c => c.kind === 'star');
  const stickerReady = !best ? null : Promise.all(['700 100px "DM Sans"', 'italic 600 66px "Cormorant Garamond"'].map(x => document.fonts.load(x))).catch(() => {}).then(() => { best.sticker = drawSticker(); best.box.append(best.sticker); });

  /* ---------- movement: every frame is on three small springs ---------- */
  function step(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0.016); last = now;
    let moving = false;
    cards.forEach(c => {
      if (c.wait > 0) { c.wait -= dt; moving = true; return; }
      for (let k = 0; k < 3; k++) {
        c.v[k] += ((c.g[k] - c.p[k]) * 90 - c.v[k] * 11) * dt; c.p[k] += c.v[k] * dt;
        if (Math.abs(c.v[k]) > 0.002 || Math.abs(c.g[k] - c.p[k]) > 0.001) moving = true; else { c.p[k] = c.g[k]; c.v[k] = 0; }
      }
    });
    if (view) view.draw();
    else cards.forEach(c => { c.box.style.transform = `perspective(900px) translateZ(${c.p[2] * 40}px) rotateX(${c.p[0]}rad) rotateY(${c.p[1]}rad)`; });
    running = moving && visible;
    if (running) requestAnimationFrame(step);
  }
  function wake() { if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(step); } }

  const strength = calm ? 0.45 : 1;
  cards.forEach(c => {
    c.box.addEventListener('pointermove', e => { // the frame turns towards the pointer
      const r = c.box.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1;
      c.g = [y * 0.3 * strength, x * 0.42 * strength, 1]; wake();
    });
    ['pointerleave', 'pointercancel'].forEach(n => c.box.addEventListener(n, () => { c.g = [0, 0, 0]; wake(); }));
  });
  if (touch && !calm) addEventListener('scroll', () => { // no hover on phones: the frames follow the scrolling instead
    if (!visible) return;
    cards.forEach((c, i) => { const r = c.box.getBoundingClientRect(), y = (r.top + r.height / 2) / innerHeight * 2 - 1; c.g = [Math.max(-1, Math.min(1, y)) * 0.16, (i % 2 ? -1 : 1) * Math.max(-1, Math.min(1, y)) * 0.2, 0.3]; });
    wake();
  }, { passive: true });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(list);

  /* ---------- the 3D view, loaded when the section gets close ---------- */
  const near = new IntersectionObserver(async es => {
    if (!es[0].isIntersecting) return;
    near.disconnect();
    if (location.protocol === 'file:') return; // browsers do not let 3D read photos from a double-clicked file
    try {
      if (!window.THREE) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
      await Promise.all(cards.map(c => { c.img.loading = 'eager'; return c.img.decode(); }));
      await stickerReady;
      cards.forEach(c => { c.box.style.transform = ''; }); // measure the frames hanging straight
      view = build(window.THREE);
      list.classList.add('is-3d'); view.draw(); wake();
    } catch (e) { view = null; console.warn('Showing the simple picture frames:', e && e.message || e); }
  }, { rootMargin: '900px' });
  near.observe(list);

  function build(T) {
    const canvas = document.createElement('canvas'); canvas.className = 'frames-3d'; canvas.setAttribute('aria-hidden', 'true');
    const gl = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
    gl.outputEncoding = T.sRGBEncoding; gl.toneMapping = T.ACESFilmicToneMapping; gl.toneMappingExposure = 1.1;
    gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap;
    const C = h => new T.Color(h).convertSRGBToLinear();
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(20, 1, 100, 6000), DIST = 1700;

    /* what the gold and glass reflect: a dim red room with warm lamps and two windows */
    const room = new T.Scene(), glow = (w, h, x, y, z, col, power) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: C(col).multiplyScalar(power), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    room.add(new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.MeshBasicMaterial({ color: C('#2b1210'), side: T.BackSide })));
    glow(9, 3, 0, 12, 7, '#ffd9a0', 9); glow(3, 9, -11, 3, 9, '#ffe8c8', 6); glow(2.2, 8, 9, 4, 11, '#ffd8a8', 5); glow(14, 2, 0, -9, 9, '#a8481f', 1.6); glow(1.2, 6, 14, 0, 2, '#bcd2ff', 3);
    const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, 0.02).texture; pm.dispose();

    const sun = new T.DirectionalLight(0xffdfb4, 2.1); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 6; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.6;
    scene.add(sun, sun.target, new T.AmbientLight(0xffe2c4, 0.25));
    const wall = new T.Mesh(new T.PlaneGeometry(1, 1), new T.ShadowMaterial({ opacity: 0.55 })); wall.receiveShadow = true; scene.add(wall);

    /* ---------- materials ---------- */
    const tex = (w, h, paint, srgb) => { const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.encoding = T.sRGBEncoding; return t; };
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const grain = (dark, light) => (g, w, h) => { // long wood fibres, the same at both ends so it repeats
      g.fillStyle = dark; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 420; i++) { const y = rnd() * h, a = rnd() * 5, f = 1 + Math.floor(rnd() * 2), q = rnd() * 6.28; g.beginPath(); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x / w * 6.283 * f + q) * a); g.strokeStyle = rnd() < 0.55 ? light : '#000'; g.globalAlpha = 0.04 + rnd() * 0.13; g.lineWidth = 0.6 + rnd() * 2.2; g.stroke(); }
    };
    const leaf = (g, w, h) => { // carved leaves for the gold frame; light is high, dark is low
      g.fillStyle = '#555'; g.fillRect(0, 0, w, h);
      const petal = (x, y, r, len, wd) => { g.save(); g.translate(x, y); g.rotate(r); const k = g.createRadialGradient(0, -len * 0.5, 1, 0, -len * 0.5, len * 0.62); k.addColorStop(0, '#fff'); k.addColorStop(0.7, '#aaa'); k.addColorStop(1, '#3a3a3a'); g.fillStyle = k; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(wd, -len * 0.3, wd * 0.8, -len * 0.85, 0, -len); g.bezierCurveTo(-wd * 0.8, -len * 0.85, -wd, -len * 0.3, 0, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, -len * 0.82); g.stroke(); g.restore(); };
      for (const x of [0, w / 2, w]) { petal(x - 5, h * 0.96, -0.95, h * 0.6, 13); petal(x + 5, h * 0.96, 0.95, h * 0.6, 13); petal(x - 3, h * 0.98, -0.48, h * 0.8, 15); petal(x + 3, h * 0.98, 0.48, h * 0.8, 15); petal(x, h, 0, h * 0.94, 17); }
    };
    const walnut = new T.MeshPhysicalMaterial({ map: tex(512, 128, grain('#4a2513', '#a5683a'), true), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.24, envMapIntensity: 0.85 });
    const gold = new T.MeshStandardMaterial({ color: C('#e2ad4c'), metalness: 1, roughness: 0.3, envMapIntensity: 1.25 });
    const carved = new T.MeshStandardMaterial({ color: C('#dfa645'), metalness: 1, roughness: 0.36, envMapIntensity: 1.3, bumpMap: tex(256, 128, leaf), bumpScale: 3.2 });
    const mat = new T.MeshStandardMaterial({ color: C('#f3ead6'), roughness: 0.95, envMapIntensity: 0.35 }), core = new T.MeshStandardMaterial({ color: C('#ffffff'), roughness: 0.9 });
    const wire = new T.MeshStandardMaterial({ color: C('#b8925a'), metalness: 0.8, roughness: 0.4 });
    // glass: clear when the frame hangs straight; a window reflection slides across it as the frame turns
    const glass = new T.ShaderMaterial({ transparent: true, blending: T.AdditiveBlending, depthWrite: false,
      vertexShader: 'varying vec2 p; varying vec3 n; void main() { p = uv; n = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec2 p; varying vec3 n; void main() { float t = p.x * 0.9 + p.y * 0.55 - 0.72 + n.x * 2.6 - n.y * 2.0; float b = smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(0.2, 0.34, t)) + 0.6 * smoothstep(0.4, 0.44, t) * (1.0 - smoothstep(0.48, 0.53, t)); gl_FragColor = vec4(vec3(1.0, 0.95, 0.87) * b * min(length(n.xy) * 0.75, 0.24), 1.0); }' });

    /* Runs a cross-section around the frame. points: [distance from the outer edge, height]; tile: size of one texture repeat */
    function moulding(w, h, points, tile) {
      const pos = [], nor = [], uv = [], idx = [], n = points.length, corner = [[-1, 1], [1, 1], [1, -1], [-1, -1]], inward = [[0, -1], [-1, 0], [0, 1], [1, 0]];
      const along = [0]; for (let i = 1; i < n; i++) along[i] = along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
      for (let s = 0; s < 4; s++) {
        const a = corner[s], b = corner[(s + 1) % 4], inn = inward[s], start = pos.length / 3, len = s % 2 ? h : w, turns = tile[2] ? Math.max(1, Math.round(len / tile[0])) / len : 1 / tile[0];
        for (let i = 0; i < n; i++) {
          const [u, z] = points[i], p = points[Math.max(0, i - 1)], q = points[Math.min(n - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nu = -(q[1] - p[1]) / l, nz = (q[0] - p[0]) / l;
          for (const c of [a, b]) {
            const x = c[0] * (w / 2 - u), y = c[1] * (h / 2 - u); pos.push(x, y, z); nor.push(inn[0] * nu, inn[1] * nu, nz);
            const t = s === 0 ? x : s === 1 ? -y : s === 2 ? -x : y; uv.push(t * turns, along[i] / tile[1]);
          }
          if (i) { const k = start + i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
        }
      }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
    }
    const curve = (pts, n) => new T.SplineCurve(pts.map(p => new T.Vector2(p[0], p[1]))).getPoints(n || 16).map(p => [p.x, p.y]);
    const add = (g, geo, m, shadow) => { const o = new T.Mesh(geo, m); o.castShadow = shadow !== false; o.receiveShadow = true; g.add(o); return o; };

    let stickerMat = null; const stickerMap = c => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
    function makeFrame(c, w, h) {
      const g = new T.Group(), star = c.kind === 'star', M = w * (star ? 0.155 : 0.135), D = M * 0.95;
      const face = star ? carved : walnut, tile = star ? [M * 1.5, M * 0.74, true] : [w * 1.1, M * 1.6];
      add(g, moulding(w, h, [[0, 0], [0, D * 0.5]], [w, M]), star ? gold : walnut);                                                     // outer side
      add(g, moulding(w, h, curve([[0, D * 0.5], [M * 0.03, D * 0.6], [M * 0.1, D * 0.66], [M * 0.16, D * 0.6]], 10), [w, M]), gold);  // thin outer rim
      add(g, moulding(w, h, curve([[M * 0.16, D * 0.6], [M * 0.24, D * 0.9], [M * 0.36, D], [M * 0.52, D * 0.86], [M * 0.68, D * 0.56], [M * 0.78, D * 0.46]], 26), tile), face); // the big curve
      add(g, moulding(w, h, [[M * 0.78, D * 0.46], [M * 0.98, D * 0.4]], [w, M]), gold);
      add(g, moulding(w, h, [[M * 0.98, D * 0.4], [M * 0.98, D * 0.16]], [w, M]), gold);                                              // inner edge
      const r = M * 0.07, u = M * 0.87, bead = new T.SphereGeometry(r, 12, 8), spots = [];
      for (const [len, side] of [[w - 2 * u, 0], [h - 2 * u, 1]]) { const n = Math.round(len / (r * 2.15)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const t = -len / 2 + len * i / n * 1 + (e > 0 ? 0 : len / n); spots.push(side ? [e * (w / 2 - u), -t] : [t, e * (h / 2 - u)]); } }
      const beads = new T.InstancedMesh(bead, gold, spots.length), m4 = new T.Matrix4(); spots.forEach((p, i) => beads.setMatrixAt(i, m4.makeTranslation(p[0], p[1], D * 0.47))); beads.castShadow = beads.receiveShadow = true; g.add(beads);
      if (star) { // carved shells on the corners
        const petal = new T.SphereGeometry(1, 14, 10), n = 7, shells = new T.InstancedMesh(petal, gold, 4 * (n + 1)), o = new T.Object3D(), size = M * 0.36; let k = 0;
        for (const [sx, sy] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
          const cx = sx * (w / 2 - M * 0.5), cy = sy * (h / 2 - M * 0.5), base = Math.atan2(sy, sx);
          for (let i = 0; i < n; i++) { const a = base + (i / (n - 1) - 0.5) * 2.5, l = size * (1 - Math.abs(i / (n - 1) - 0.5) * 0.45); o.position.set(cx + Math.cos(a) * l * 0.8, cy + Math.sin(a) * l * 0.8, D * 0.9); o.rotation.set(0, 0, a); o.scale.set(l, size * 0.2, size * 0.34); o.updateMatrix(); shells.setMatrixAt(k++, o.matrix); }
          o.position.set(cx - Math.cos(base) * size * 0.1, cy - Math.sin(base) * size * 0.1, D * 0.98); o.scale.setScalar(size * 0.3); o.rotation.set(0, 0, 0); o.updateMatrix(); shells.setMatrixAt(k++, o.matrix);
        }
        shells.castShadow = shells.receiveShadow = true; g.add(shells);
      }
      const z = D * 0.2, border = w * 0.062, inner = M * 0.96 + border, cut = Math.max(1.6, w * 0.009);
      add(g, moulding(w, h, [[M * 0.9, z], [inner, z]], [w, w]), mat, false);
      add(g, moulding(w, h, [[inner, z], [inner + cut, z - cut]], [w, w]), core, false); // the white slanted edge of the mat
      const pw = w - 2 * (inner + cut), ph = h - 2 * (inner + cut), photo = new T.CanvasTexture(c.full); photo.encoding = T.sRGBEncoding; photo.anisotropy = 8;
      const ir = c.img.naturalWidth / c.img.naturalHeight, pr = pw / ph; // fill the opening without stretching the face
      if (ir > pr) { photo.repeat.set(pr / ir, 1); photo.offset.set((1 - pr / ir) / 2, 0); } else { photo.repeat.set(1, ir / pr); photo.offset.set(0, (1 - ir / pr) * 0.7); }
      const pic = new T.Mesh(new T.PlaneGeometry(pw + 1, ph + 1), new T.MeshBasicMaterial({ map: photo, toneMapped: false })); pic.position.z = z - cut; g.add(pic);
      const shade = new T.Mesh(pic.geometry, new T.ShadowMaterial({ opacity: 0.3 })); shade.position.z = z - cut + 0.4; shade.receiveShadow = true; g.add(shade);
      const pane = new T.Mesh(new T.PlaneGeometry(w - M * 1.9, h - M * 1.9), glass); pane.position.z = D * 0.3; pane.renderOrder = 2; g.add(pane);
      if (c.sticker) { // stuck over the bottom corner, away from the face, with one edge peeling up a little
        const size = w * 0.56, geo = new T.PlaneGeometry(size, size, 24, 24), at = geo.attributes.position;
        for (let i = 0; i < at.count; i++) { const lift = Math.max(0, (at.getX(i) * 0.75 - at.getY(i) * 0.66) / size * 2 - 0.3); at.setZ(i, lift * lift * size * 0.3); }
        geo.computeVertexNormals();
        const o = add(g, geo, stickerMat || (stickerMat = new T.MeshLambertMaterial({ map: stickerMap(c.sticker), alphaTest: 0.5, transparent: true })));
        o.position.set(w * 0.27, -h * 0.345, D * 1.3); o.rotation.z = 0.2; o.renderOrder = 3;
      }
      return g;
    }

    const nailGeo = new T.SphereGeometry(5, 16, 12), wireGeo = new T.CylinderGeometry(0.9, 0.9, 1, 6), up = new T.Vector3(0, 1, 0), A = new T.Vector3(), B = new T.Vector3();
    cards.forEach(c => { c.hang = new T.Group(); c.nail = new T.Mesh(nailGeo, gold); c.nail.castShadow = true; c.wires = [-1, 1].map(() => { const m = new T.Mesh(wireGeo, wire); m.castShadow = true; return m; }); c.hang.add(c.nail, ...c.wires); scene.add(c.hang); });

    // a full-size copy: an <img> reports the size it has on the page, not its real size
    cards.forEach(c => { c.full = document.createElement('canvas'); c.full.width = c.img.naturalWidth; c.full.height = c.img.naturalHeight; c.full.getContext('2d').drawImage(c.img, 0, 0); });
    const PAD = 70; let W = 0, H = 0;
    function layout() {
      const L = list.getBoundingClientRect(), w = Math.round(Math.min(L.width + PAD * 2, document.documentElement.clientWidth)), h = Math.round(L.height + PAD);
      if (!w || (w === W && h === H)) return; W = w; H = h;
      canvas.style.width = W + 'px'; canvas.style.height = H + 'px'; canvas.style.left = (L.width - W) / 2 + 'px'; canvas.style.top = -PAD / 2 + 'px';
      gl.setPixelRatio(Math.min(devicePixelRatio || 1, 2, 2600 / W)); gl.setSize(W, H, false);
      cam.aspect = W / H; cam.fov = Math.atan(H / 2 / DIST) * 360 / Math.PI; cam.position.set(0, 0, DIST); cam.updateProjectionMatrix();
      wall.scale.set(W * 1.4, H * 1.4, 1);
      const far = Math.max(W, H); sun.position.set(-far * 0.28, far * 0.62, far * 0.8); Object.assign(sun.shadow.camera, { left: -W * 0.62, right: W * 0.62, top: H * 0.75, bottom: -H * 0.75, near: 10, far: far * 3 }); sun.shadow.camera.updateProjectionMatrix();
      cards.forEach(c => {
        const r = c.box.getBoundingClientRect(); c.w = r.width; c.h = r.height; c.x = r.left - L.left + r.width / 2 - L.width / 2; c.y = H / 2 - PAD / 2 - (r.top - L.top + r.height / 2);
        if (c.frame) { scene.remove(c.frame); c.frame.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map && o.material.map.image === c.full) { o.material.map.dispose(); o.material.dispose(); } if (o.isInstancedMesh) o.dispose(); }); }
        c.frame = makeFrame(c, c.w, c.h); scene.add(c.frame);
        c.nail.position.set(c.x, c.y + c.h / 2 + 30, 5);
      });
    }
    function draw() {
      cards.forEach(c => {
        const f = c.frame; f.rotation.set(c.p[0], c.p[1], 0); f.position.set(c.x, c.y, 3 + c.p[2] * c.w * 0.2); f.updateMatrixWorld();
        c.wires.forEach((m, i) => { A.set((i ? 1 : -1) * c.w * 0.26, c.h / 2 - 3, 2).applyMatrix4(f.matrixWorld); B.copy(c.nail.position); m.position.copy(A).add(B).multiplyScalar(0.5); m.scale.set(1, A.distanceTo(B), 1); m.quaternion.setFromUnitVectors(up, B.sub(A).normalize()); });
      });
      gl.render(scene, cam);
    }
    list.prepend(canvas); layout();
    let t; new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { layout(); draw(); }, 120); }).observe(list);
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); list.classList.remove('is-3d'); });
    canvas.addEventListener('webglcontextrestored', () => { list.classList.add('is-3d'); draw(); });
    return { draw, info: () => ({ calls: gl.info.render.calls, tris: gl.info.render.triangles, W, H, ratio: gl.getPixelRatio() }), pose: (i, p) => { cards[i].p = p; cards[i].g = p.slice(); draw(); } };
  }
  window.AMTeam = { get view() { return view; }, wake };
})();
