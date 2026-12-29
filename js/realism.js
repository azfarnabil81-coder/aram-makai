/* =========================================================
   Aram Makai – realism toolkit
   Noise, procedural textures, geometry helpers, reflection
   (environment) map and physically based materials.
   ========================================================= */
(function () {
  const T = THREE;
  const AM = (window.AM3D = window.AM3D || {});
  const R = (AM.R = {});

  /* ---------------- graphics quality ----------------
     'smooth' for laptops with built-in graphics and phones, 'high' for strong GPUs.
     Visitors can switch with the Graphics button (saved in localStorage). */
  function weakDevice() {
    let gpu = '';
    try {
      const c = document.createElement('canvas'), gl = c.getContext('webgl');
      const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
      gpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : '';
      const lose = gl && gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
    } catch (e) { /* ignore */ }
    return /intel|uhd|iris|hd graphics|mali|adreno|powervr|apple gpu|swiftshader|llvmpipe|basic render|radeon.{0,6}graphics/i.test(gpu) ||
      (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 || /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent);
  }
  R.Q = (function () {
    let pref = 'auto';
    try { pref = localStorage.getItem('aramMakai.gfx') || 'auto'; } catch (e) { /* ignore */ }
    const tier = pref === 'high' || pref === 'smooth' ? pref : (weakDevice() ? 'smooth' : 'high');
    const low = tier === 'smooth';
    return {
      pref, tier, low, texCap: low ? 256 : 512, aniso: low ? 2 : 4, maxDpr: low ? 1 : 1.5, minDpr: low ? 0.6 : 0.75,
      antialias: !low, shadows: !low, bump: !low, physical: !low, detail: low ? 0.5 : 1
    };
  })();
  R.setQuality = function (tier) { try { localStorage.setItem('aramMakai.gfx', tier); } catch (e) { /* ignore */ } };
  // number of segments for round shapes at the current quality
  R.seg = n => Math.max(6, Math.round(n * (R.Q.low ? 0.5 : 0.8)));

  /* merge every plain mesh inside `src` into one mesh per material, in src's own space.
     opts.skip(obj) -> true keeps that object (and its children) out; opts.remove detaches the originals. */
  R.mergeByMaterial = function (src, opts) {
    opts = opts || {};
    src.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(src.matrixWorld).invert(), rel = new T.Matrix4();
    const buckets = new Map(), used = [];
    (function walk(o) {
      if (o !== src && opts.skip && opts.skip(o)) return;
      if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && !o.userData.noMerge && o.visible) {
        let b = buckets.get(o.material);
        if (!b) buckets.set(o.material, (b = { geos: [], cast: false, recv: false, order: 0 }));
        b.geos.push(o.geometry.clone().applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld)));
        b.cast = b.cast || o.castShadow; b.recv = b.recv || o.receiveShadow; b.order = Math.max(b.order, o.renderOrder);
        used.push(o);
      }
      o.children.slice().forEach(walk);
    })(src);
    const out = new T.Group();
    buckets.forEach((b, mat) => {
      const mesh = new T.Mesh(R.merge(b.geos), mat);
      mesh.castShadow = b.cast; mesh.receiveShadow = b.recv; mesh.renderOrder = b.order || (mat.transparent ? 1 : 0);
      out.add(mesh);
      b.geos.forEach(g => g.dispose());
    });
    if (opts.remove) used.forEach(o => { if (o.parent) o.parent.remove(o); if (!o.geometry.userData.keep) o.geometry.dispose(); });
    return out;
  };

  /* ---------------- value noise ---------------- */
  function hash(x, y, z, s) {
    let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1440662683) ^ Math.imul(s + 1, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function noise3(x, y, z, s) {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    const c = (i, j, k) => hash(xi + i, yi + j, zi + k, s || 0);
    const L = (a, b, t) => a + (b - a) * t;
    return L(L(L(c(0, 0, 0), c(1, 0, 0), u), L(c(0, 1, 0), c(1, 1, 0), u), v),
      L(L(c(0, 0, 1), c(1, 0, 1), u), L(c(0, 1, 1), c(1, 1, 1), u), v), w);
  }
  function fbm(x, y, z, oct, s) {
    let a = 0.5, f = 1, sum = 0, n = 0;
    for (let i = 0; i < (oct || 4); i++) { sum += a * noise3(x * f, y * f, z * f, (s || 0) + i * 31); n += a; a *= 0.5; f *= 2.03; }
    return sum / n;
  }
  let seedState = 12345;
  R.rand = (s) => { if (s != null) seedState = s; seedState = (seedState * 16807) % 2147483647; return seedState / 2147483647; };
  R.noise3 = noise3; R.fbm = fbm;

  /* ---------------- geometry ---------------- */
  // push vertices along their normals with smooth noise (organic, bumpy shapes)
  R.displace = function (geo, amp, freq, seed, weight) {
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      let d = (fbm(x * freq + 7.1, y * freq, z * freq, 3, seed || 0) - 0.5) * 2 * amp;
      if (weight) d *= weight(x, y, z);
      p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
    }
    geo.computeVertexNormals();
    return geo;
  };
  // move vertices by a noise vector based on position (never opens seams, works on boxes)
  R.jitter = function (geo, amp, freq, seed) {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = freq;
      p.setXYZ(i,
        x + (noise3(x * f, y * f, z * f, (seed || 0) + 1) - 0.5) * 2 * amp,
        y + (noise3(x * f, y * f, z * f, (seed || 0) + 2) - 0.5) * 2 * amp,
        z + (noise3(x * f, y * f, z * f, (seed || 0) + 3) - 0.5) * 2 * amp);
    }
    geo.computeVertexNormals();
    return geo;
  };
  R.place = function (geo, pos, rot, scl) {
    const m = new T.Matrix4().compose(
      new T.Vector3(...(pos || [0, 0, 0])),
      new T.Quaternion().setFromEuler(new T.Euler(...(rot || [0, 0, 0]))),
      new T.Vector3(...(scl || [1, 1, 1])));
    return geo.applyMatrix4(m);
  };
  // merge many geometries (same material) into one for fewer draw calls
  R.merge = function (list) {
    const pos = [], nor = [], uv = [];
    list.forEach(g => {
      const ng = g.index ? g.toNonIndexed() : g;
      if (!ng.attributes.normal) ng.computeVertexNormals();
      pos.push(ng.attributes.position.array); nor.push(ng.attributes.normal.array);
      uv.push(ng.attributes.uv ? ng.attributes.uv.array : new Float32Array(ng.attributes.position.count * 2));
    });
    const cat = arrs => { const out = new Float32Array(arrs.reduce((a, b) => a + b.length, 0)); let o = 0; arrs.forEach(a => { out.set(a, o); o += a.length; }); return out; };
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(cat(pos), 3));
    g.setAttribute('normal', new T.BufferAttribute(cat(nor), 3));
    g.setAttribute('uv', new T.BufferAttribute(cat(uv), 2));
    return g;
  };
  R.roundedRect = function (w, h, r) {
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    r = Math.max(0.0002, Math.min(r, w / 2, h / 2));
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  // box with rounded corners and bevelled edges; bottom at y = 0
  R.roundedBox = function (w, h, d, r, bevel) {
    const b = Math.max(0, Math.min(bevel == null ? r : bevel, h / 2 - 0.0002, w / 2 - 0.0005, d / 2 - 0.0005));
    const g = new T.ExtrudeGeometry(R.roundedRect(w - 2 * b, d - 2 * b, Math.max(0.0003, r - b)),
      { depth: Math.max(0.0001, h - 2 * b), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: R.Q.low ? 1 : 2, curveSegments: R.Q.low ? 3 : 4 });
    g.rotateX(-Math.PI / 2); g.translate(0, b, 0);
    return g;
  };
  // while a dish is being built (R.foodDetail) round shapes use the quality-scaled segment count
  R.lathe = (pts, seg) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), R.foodDetail ? R.seg(seg || 48) : (seg || 48));
  // tube that tapers along its length: taper(t) gives radius scale 0..1
  R.taperTube = function (curve, segs, radius, radial, taper) {
    const g = new T.TubeGeometry(curve, segs, radius, radial, false);
    const p = g.attributes.position;
    for (let i = 0; i <= segs; i++) {
      const c = curve.getPointAt(i / segs), k = taper(i / segs);
      for (let j = 0; j <= radial; j++) {
        const idx = i * (radial + 1) + j;
        p.setXYZ(idx, c.x + (p.getX(idx) - c.x) * k, c.y + (p.getY(idx) - c.y) * k, c.z + (p.getZ(idx) - c.z) * k);
      }
    }
    g.computeVertexNormals();
    return g;
  };
  // flat leaf (lies in XZ, tip toward +z) with curl and wavy edge
  R.leafGeo = function (len, wid, curl, wave, segs) {
    segs = segs || 14;
    const g = new T.PlaneGeometry(1, 1, 6, segs);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), v = p.getY(i) + 0.5; // u -0.5..0.5, v 0..1
      const width = Math.sin(Math.PI * Math.pow(v, 0.8)) * wid * (1 - v * 0.15);
      const x = u * width, z = v * len;
      const y = (u * u) * curl * wid * 4 + Math.sin(v * Math.PI) * len * 0.12 + Math.sin(v * 40 + u * 6) * wave * Math.abs(u) * 2;
      p.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    return g;
  };

  /* ---------------- canvas textures ---------------- */
  const cache = {};
  function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
  R.canvas = canvas;
  // canvas drawn at logical size w x h, but stored no bigger than the quality cap
  R.scaledCanvas = function (w, h, draw, max) {
    const s = Math.min(1, (max || R.Q.texCap) / Math.max(w, h));
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(w * s)); c.height = Math.max(2, Math.round(h * s));
    const g = c.getContext('2d'); g.scale(c.width / w, c.height / h);
    draw(g, w, h);
    return c;
  };
  R.tex = function (key, w, h, draw, opts) {
    if (cache[key]) return cache[key];
    opts = opts || {};
    const t = new T.CanvasTexture(R.scaledCanvas(w, h, draw, opts.max));
    if (opts.srgb !== false) t.encoding = T.sRGBEncoding;
    t.wrapS = t.wrapT = T.RepeatWrapping;
    if (opts.repeat) t.repeat.set(opts.repeat[0], opts.repeat[1]);
    t.anisotropy = R.Q.aniso;
    return (cache[key] = t);
  };
  let noiseC;
  R.noiseCanvas = function () {
    if (noiseC) return noiseC;
    noiseC = canvas(256, 256, (g, w, h) => {
      const img = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const v = fbm(x / 22, y / 22, 0.5, 5, 3) * 255, i = (y * w + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
    return noiseC;
  };
  // overlay soft noise on a canvas (mode: multiply / screen / overlay)
  R.noiseOver = function (g, w, h, mode, alpha, scale) {
    g.save(); g.globalCompositeOperation = mode; g.globalAlpha = alpha;
    const n = R.noiseCanvas(), s = scale || 1;
    for (let y = 0; y < h; y += 256 * s) for (let x = 0; x < w; x += 256 * s) g.drawImage(n, x, y, 256 * s, 256 * s);
    g.restore();
  };
  R.specks = function (g, w, h, color, count, size, seed, shape) {
    R.rand(seed || 9);
    g.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const x = R.rand() * w, y = R.rand() * h, s = size * (0.5 + R.rand());
      g.beginPath();
      if (shape === 'grain') g.ellipse(x, y, s * 1.8, s * 0.7, R.rand() * Math.PI, 0, 7); else g.arc(x, y, s, 0, 7);
      g.fill();
    }
  };
  /* generic organic surface: base colour + noise + pores/specks */
  R.surface = function (key, o) {
    return R.tex(key, o.size || 256, o.size || 256, (g, w, h) => {
      g.fillStyle = o.base; g.fillRect(0, 0, w, h);
      if (o.dark) R.noiseOver(g, w, h, 'multiply', o.darkAmt || 0.5, o.scale);
      if (o.tint) { g.save(); g.globalCompositeOperation = 'color'; g.fillStyle = o.tint; g.globalAlpha = 0.5; g.fillRect(0, 0, w, h); g.restore(); }
      if (o.light) R.noiseOver(g, w, h, 'screen', o.lightAmt || 0.25, o.scale);
      (o.dots || []).forEach((d, i) => R.specks(g, w, h, d[0], d[1], d[2], 31 + i * 7, d[3]));
    }, { repeat: o.repeat });
  };

  R.woodTex = function (base, key) {
    return R.tex('wood' + (key || base), 512, 512, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      R.rand(77);
      for (let i = 0; i < 220; i++) {
        const y0 = R.rand() * h, amp = 2 + R.rand() * 6, f = 0.004 + R.rand() * 0.01, ph = R.rand() * 6;
        g.strokeStyle = R.rand() > 0.5 ? `rgba(30,14,5,${0.08 + R.rand() * 0.22})` : `rgba(255,220,170,${0.04 + R.rand() * 0.08})`;
        g.lineWidth = 0.6 + R.rand() * 2.2;
        g.beginPath();
        for (let x = 0; x <= w; x += 8) { const y = y0 + Math.sin(x * f + ph) * amp + Math.sin(x * 0.05 + ph) * 0.8; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
      for (let k = 0; k < 2; k++) { const x = R.rand() * w, y = R.rand() * h; for (let r = 3; r < 18; r += 3) { g.strokeStyle = 'rgba(40,18,6,0.25)'; g.beginPath(); g.ellipse(x, y, r * 2.4, r, 0, 0, 7); g.stroke(); } }
      R.noiseOver(g, w, h, 'multiply', 0.25, 2);
    });
  };
  R.fabricTex = function (base, key) {
    return R.tex('fabric' + (key || base), 256, 256, (g, w, h) => {
      g.fillStyle = base; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${y % 4 ? 0.05 : 0.1})`; g.fillRect(0, y, w, 1); }
      for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${x % 4 ? 0.04 : 0.08})`; g.fillRect(x, 0, 1, h); }
      R.noiseOver(g, w, h, 'multiply', 0.12, 0.5);
    });
  };
  // open hexagonal cane weave (alpha holes) – Sarawak rattan
  R.rattanTex = function (solid) {
    return R.tex('rattan' + (solid ? 's' : 'a'), 512, 512, (g, w, h) => {
      if (solid) { g.fillStyle = '#6b4520'; g.fillRect(0, 0, w, h); }
      const sp = 32;
      [0, Math.PI / 3, -Math.PI / 3].forEach((a, k) => {
        g.save(); g.translate(w / 2, h / 2); g.rotate(a);
        for (let i = -24; i <= 24; i++) {
          g.strokeStyle = '#7a4f22'; g.lineWidth = 11; g.beginPath(); g.moveTo(-w, i * sp); g.lineTo(w, i * sp); g.stroke();
          g.strokeStyle = k === 1 ? '#d8ad6c' : '#c99a58'; g.lineWidth = 7; g.beginPath(); g.moveTo(-w, i * sp); g.lineTo(w, i * sp); g.stroke();
          g.strokeStyle = 'rgba(255,240,200,0.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-w, i * sp - 1.5); g.lineTo(w, i * sp - 1.5); g.stroke();
        }
        g.restore();
      });
    }, { repeat: [3, 3] });
  };

  /* ---------------- reflections (environment map) ---------------- */
  R.env = null;
  R.initEnv = function (renderer) {
    if (R.env) return R.env;
    const s = new T.Scene();
    const room = new T.Mesh(new T.BoxGeometry(16, 6, 16), new T.MeshBasicMaterial({ color: new T.Color(0.07, 0.045, 0.03), side: T.BackSide }));
    room.position.y = 3; s.add(room);
    const panel = (w, h, col, x, y, z, rx, ry) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: col, side: T.DoubleSide })); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, 0); s.add(m); };
    [[-3, -3], [3, -3], [-3, 3], [3, 3], [0, 0]].forEach(([x, z]) => panel(1.1, 1.1, new T.Color(7, 4.8, 2.8), x, 5.8, z, Math.PI / 2));
    panel(12, 2.6, new T.Color(0.7, 0.42, 0.22), 0, 2.4, -7.9);
    panel(6, 2.4, new T.Color(0.18, 0.22, 0.38), 7.9, 2.2, 0, 0, -Math.PI / 2);
    panel(16, 16, new T.Color(0.2, 0.1, 0.05), 0, 0.02, 0, -Math.PI / 2);
    const pm = new T.PMREMGenerator(renderer);
    R.env = pm.fromScene(s, 0.035).texture;
    pm.dispose();
    return R.env;
  };

  /* ---------------- materials ---------------- */
  const PHYS_ONLY = ['clearcoat', 'clearcoatRoughness', 'sheen', 'sheenColor', 'sheenRoughness', 'transmission', 'thickness', 'ior'];
  // bumpScale is written in millimetres here; three.js wants metres
  function lighten(s) {
    if (!R.Q.bump) { delete s.bumpMap; delete s.bumpScale; } else if (s.bumpMap) s.bumpScale = (s.bumpScale == null ? 1 : s.bumpScale) * 0.001;
    return s;
  }
  R.std = o => new T.MeshStandardMaterial(lighten(Object.assign({ envMap: R.env, envMapIntensity: 0.9 }, o)));
  // clearcoat / sheen only on strong GPUs; smooth mode keeps the glossy look with a cheaper material
  R.phys = o => {
    const s = lighten(Object.assign({ envMap: R.env, envMapIntensity: 1 }, o));
    if (R.Q.physical) return new T.MeshPhysicalMaterial(s);
    if (s.clearcoat) s.roughness = Math.max(0.1, (s.roughness == null ? 0.5 : s.roughness) * 0.6);
    PHYS_ONLY.forEach(k => delete s[k]);
    return new T.MeshStandardMaterial(s);
  };
  const mc = {};
  R.mat = function (key, make) { return mc[key] || (mc[key] = make()); };
  R.ceramic = () => R.mat('ceramic', () => R.phys({ color: '#fbf8f1', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06 }));
  R.gold = () => R.mat('gold', () => R.std({ color: '#d9a94e', metalness: 1, roughness: 0.22, envMapIntensity: 1.3 }));
  R.silver = () => R.mat('silver', () => R.std({ color: '#e6e6e6', metalness: 1, roughness: 0.14, envMapIntensity: 1.4 }));
  R.glass = () => R.mat('glass', () => R.phys({ color: '#ffffff', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.12, clearcoat: 1, envMapIntensity: 1.1, depthWrite: false, side: T.DoubleSide }));
  R.glossy = (color, rough) => R.mat('glossy' + color + rough, () => R.phys({ color, roughness: rough == null ? 0.3 : rough, clearcoat: 1, clearcoatRoughness: 0.12 }));
  R.matte = (color, rough) => R.mat('matte' + color + rough, () => R.std({ color, roughness: rough == null ? 0.75 : rough }));
  R.textured = (key, tex, o) => R.mat('tx' + key, () => R.std(Object.assign({ map: tex, bumpMap: tex, bumpScale: 0.6, roughness: 0.7 }, o || {})));

  /* soft blob shadow decal */
  let shadowTex;
  R.contactShadow = function (w, d, opacity) {
    if (!shadowTex) {
      shadowTex = new T.CanvasTexture(canvas(128, 128, (g, s) => {
        const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
        gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(0.45, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = gr; g.fillRect(0, 0, s, s);
      }));
    }
    const op = opacity == null ? 0.5 : opacity; // shared material per opacity so shadows can be merged
    const mat = R.mat('shadow' + op, () => new T.MeshBasicMaterial({ map: shadowTex, color: 0x000000, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    const m = new T.Mesh(new T.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.userData.isShadow = true;
    return m;
  };
})();
