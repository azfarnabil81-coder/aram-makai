/* =========================================================
   Aram Makai – restaurant facade, dining room and tables
   Facade front face at z = -19.8. Dining room: x -12..12,
   z -20..-44, ceiling 5 m. Room centre = (0, 0, -32).
   ========================================================= */
(function () {
  const T = THREE;
  const AM = window.AM3D;
  const ROOM_Z = -32;
  AM.ROOM_Z = ROOM_Z;
  const { canvasTex, glowSprite, lightPool, box, rng } = AM;

  /* Orang Ulu style curling motif, drawn procedurally */
  function motif(g, x, y, s, col) {
    g.save(); g.translate(x, y); g.strokeStyle = col; g.lineWidth = Math.max(2, s * 0.08); g.lineCap = 'round';
    for (let k = 0; k < 4; k++) {
      g.save(); g.scale(k % 2 ? -1 : 1, k > 1 ? -1 : 1);
      g.beginPath();
      for (let a = 0; a < Math.PI * 3.2; a += 0.15) { const rr = s * 0.08 + a * s * 0.045; const px = s * 0.12 + Math.cos(a) * rr, py = s * 0.12 + Math.sin(a) * rr; a === 0 ? g.moveTo(px, py) : g.lineTo(px, py); }
      g.stroke(); g.restore();
    }
    g.beginPath(); g.arc(0, 0, s * 0.07, 0, 7); g.fillStyle = col; g.fill();
    g.restore();
  }
  AM.motif = motif;

  /* Pua kumbu (Iban woven textile) inspired diamond pattern */
  function puaKumbu(g, w, h) {
    g.fillStyle = '#2a0d0a'; g.fillRect(0, 0, w, h);
    const s = h / 6;
    for (let y = -1; y < 8; y++) for (let x = -1; x < w / s + 1; x++) {
      const cx = x * s + (y % 2 ? s / 2 : 0), cy = y * s * 0.9;
      g.fillStyle = (x + y) % 3 === 0 ? '#b8452e' : '#6e1d14';
      g.beginPath(); g.moveTo(cx, cy - s * 0.45); g.lineTo(cx + s * 0.45, cy); g.lineTo(cx, cy + s * 0.45); g.lineTo(cx - s * 0.45, cy); g.closePath(); g.fill();
      g.strokeStyle = '#e9d6b0'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#e9d6b0'; g.fillRect(cx - 3, cy - 3, 6, 6);
    }
    g.strokeStyle = '#e9d6b0'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
  }
  AM.puaKumbu = puaKumbu;

  /* ---------------- facade ---------------- */
  function buildFacade(scene) {
    const plaster = new T.MeshStandardMaterial({ color: 0xcfb995, roughness: 0.85 });
    const wood = new T.MeshStandardMaterial({ color: 0x4a2a17, roughness: 0.6 });
    const dark = new T.MeshStandardMaterial({ color: 0x1a1817, roughness: 0.95 });
    const zc = -20, d = 0.4;
    const part = (x0, x1, y0, y1, mat) => { const m = box(x1 - x0, y1 - y0, d, mat || plaster); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, zc); scene.add(m); return m; };

    // ground floor
    part(-12, -8.5, 0, 3.4); part(8.5, 12, 0, 3.4);
    part(-8.5, -3, 0, 0.7); part(3, 8.5, 0, 0.7);
    part(-3, -1.6, 0, 3.4); part(1.6, 3, 0, 3.4);
    part(-12, 12, 3.4, 4.4, wood);

    // upper floor with arched windows (canvas)
    let lit = [];
    const upMap = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#8f7a5c'; g.fillRect(0, 0, w, h);
      const r = rng(5);
      for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(40,25,10,${r() * 0.08})`; g.fillRect(r() * w, r() * h, 3 + r() * 10, 3 + r() * 30); }
      g.fillStyle = '#6f5a40'; g.fillRect(0, 0, w, 14); g.fillRect(0, h - 22, w, 22);
      [0.16, 0.39, 0.61, 0.84].forEach(fx => {
        const cx = fx * w, ww = 82, top = 70, bot = 214;
        g.fillStyle = '#3a2416'; g.beginPath(); g.moveTo(cx - ww / 2 - 8, bot + 6); g.lineTo(cx - ww / 2 - 8, top); g.arc(cx, top, ww / 2 + 8, Math.PI, 0); g.lineTo(cx + ww / 2 + 8, bot + 6); g.fill();
        const gr = g.createLinearGradient(0, top - ww / 2, 0, bot); gr.addColorStop(0, '#ffe2a3'); gr.addColorStop(1, '#e8893f');
        g.fillStyle = gr; g.beginPath(); g.moveTo(cx - ww / 2, bot); g.lineTo(cx - ww / 2, top); g.arc(cx, top, ww / 2, Math.PI, 0); g.lineTo(cx + ww / 2, bot); g.fill();
        lit.push([cx, top, ww, bot]);
        g.fillStyle = '#3a2416'; g.fillRect(cx - 3, top - ww / 2, 6, bot - top + ww / 2); g.fillRect(cx - ww / 2, 130, ww, 5);
        g.fillStyle = '#2f5546'; g.fillRect(cx - ww / 2 - 40, top - 10, 30, bot - top + 10); g.fillRect(cx + ww / 2 + 10, top - 10, 30, bot - top + 10);
      });
      for (let x = 40; x < w; x += 64) motif(g, x, 30, 34, '#d9b46a');
    });
    const upEm = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      lit.forEach(([cx, top, ww, bot]) => {
        const gr = g.createLinearGradient(0, top - ww / 2, 0, bot); gr.addColorStop(0, '#d9b070'); gr.addColorStop(1, '#a85a20');
        g.fillStyle = gr; g.beginPath(); g.moveTo(cx - ww / 2, bot); g.lineTo(cx - ww / 2, top); g.arc(cx, top, ww / 2, Math.PI, 0); g.lineTo(cx + ww / 2, bot); g.fill();
      });
      g.fillStyle = '#4a3410'; for (let x = 40; x < w; x += 64) { g.fillRect(x - 2, 28, 4, 4); }
    });
    const upMat = new T.MeshStandardMaterial({ map: upMap, emissiveMap: upEm, emissive: 0xffffff, roughness: 0.85 });
    const upper = new T.Mesh(new T.BoxGeometry(24, 6.2, d), [plaster, plaster, plaster, plaster, upMat, plaster]);
    upper.position.set(0, 4.4 + 3.1, zc); scene.add(upper);
    const cornice = box(24.8, 0.5, 1.0, wood); cornice.position.set(0, 10.85, zc + 0.1); scene.add(cornice);

    // neighbour walls closing the street
    [-1, 1].forEach(s => { const n = box(5.5, 12, 1, dark); n.position.set(s * 14.75, 6, zc - 0.2); scene.add(n); });

    // glass windows + mullions
    const glass = new T.MeshStandardMaterial({ color: 0xffd9a0, transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.3, depthWrite: false });
    [-1, 1].forEach(s => {
      const g = new T.Mesh(new T.PlaneGeometry(5.5, 2.7), glass); g.position.set(s * 5.75, 2.05, zc); scene.add(g);
      [-2.75, -0.9, 0.9, 2.75].forEach(dx => { const m = box(0.09, 2.7, 0.12, wood); m.position.set(s * 5.75 + dx, 2.05, zc); scene.add(m); });
      const sill = box(5.8, 0.12, 0.5, wood); sill.position.set(s * 5.75, 0.7, zc + 0.1); scene.add(sill);
    });

    // door frame and open doors
    const fr = [[-1.7, 1.7, 0.2, 3.5], [1.7, 1.7, 0.2, 3.5]];
    fr.forEach(([x], i) => { const m = box(0.2, 3.5, 0.6, wood); m.position.set(i ? 1.7 : -1.7, 1.75, zc); scene.add(m); });
    const top = box(3.6, 0.25, 0.6, wood); top.position.set(0, 3.45, zc); scene.add(top);
    const leafMat = new T.MeshStandardMaterial({ color: 0x5c3420, roughness: 0.55 });
    [-1, 1].forEach(s => {
      const pivot = new T.Group(); pivot.position.set(s * 1.6, 0, zc - 0.2);
      const leaf = box(1.55, 3.2, 0.08, leafMat); leaf.position.set(-s * 0.78, 1.62, 0);
      for (let k = 0; k < 3; k++) { const p = box(1.1, 0.7, 0.03, wood); p.position.set(-s * 0.78, 0.6 + k * 1.0, -0.05); pivot.add(p); }
      pivot.add(leaf);
      pivot.rotation.y = s * Math.PI * 0.46;
      scene.add(pivot);
    });

    // tiled awning
    const tiles = canvasTex(512, 128, (g, w, h) => {
      for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#5b2516'); gr.addColorStop(0.5, '#a5492b'); gr.addColorStop(1, '#4a1c10'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); }
      g.fillStyle = 'rgba(0,0,0,0.25)'; for (let y = 0; y < h; y += 22) g.fillRect(0, y, w, 3);
    });
    tiles.wrapS = T.RepeatWrapping; tiles.repeat.set(4, 1);
    const awning = new T.Mesh(new T.PlaneGeometry(24.4, 2.6), new T.MeshStandardMaterial({ map: tiles, roughness: 0.7, side: T.DoubleSide }));
    awning.position.set(0, 4.15, -18.6); awning.rotation.x = -Math.PI / 2 + 0.32; scene.add(awning);

    // sign board
    // lit logo badge (bowl, spoon and leaf emblem cut from assets/logo.webp); falls back to a Sarawak motif
    const badge = (g, x, y, r) => {
      const img = AM.logoImg;
      if (!img) { motif(g, x, y, r * 1.5, '#e8b45d'); return; }
      const k = (img.naturalWidth || 1024) / 1024;
      g.save(); g.shadowColor = 'rgba(255,170,80,0.7)'; g.shadowBlur = 14;
      g.fillStyle = '#f4f4ec'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore();
      g.strokeStyle = '#e8b45d'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke();
      g.save(); g.beginPath(); g.arc(x, y, r - 3, 0, 7); g.clip();
      g.drawImage(img, 367 * k, 285 * k, 300 * k, 300 * k, x - (r - 6), y - (r - 6), (r - 6) * 2, (r - 6) * 2);
      g.restore();
    };
    const signTex = canvasTex(1024, 220, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2b170c'); gr.addColorStop(1, '#170b05');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#e8b45d'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
      g.lineWidth = 2; g.strokeRect(22, 22, w - 44, h - 44);
      // small badges near the ends; the title is sized to fit the space between them
      const r = 52, bx = 90;
      badge(g, bx, h / 2, r); badge(g, w - bx, h / 2, r);
      const gap = 34, maxW = w - 2 * (bx + r + gap);
      let size = 100;
      g.font = `700 ${size}px "Cormorant Garamond", Georgia, serif`;
      while (g.measureText('ARAM MAKAI').width > maxW && size > 48) { size -= 2; g.font = `700 ${size}px "Cormorant Garamond", Georgia, serif`; }
      g.fillStyle = '#ffd88f'; g.shadowColor = '#ff9a3c'; g.shadowBlur = 28;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('ARAM MAKAI', w / 2, h / 2 - 14);
      g.shadowBlur = 8; g.font = '600 26px "DM Sans", sans-serif'; g.fillStyle = '#e8c58a';
      g.fillText('S I B U   ·   S A R A W A K', w / 2, h / 2 + 62);
    }, true, AM.R && AM.R.Q.low ? 640 : 1024);
    const sign = new T.Mesh(new T.BoxGeometry(12, 2.6, 0.25), [wood, wood, wood, wood, new T.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.5 }), wood]);
    sign.position.set(0, 6.3, -19.55); scene.add(sign);
    const signGlow = glowSprite(0xffa040, 16, 0.18); signGlow.position.set(0, 6.3, -19.2); scene.add(signGlow);
    const signLight = new T.PointLight(0xffb060, 1.8, 20, 1.3); signLight.position.set(0, 5.2, -15.5); scene.add(signLight);

    // red lanterns
    const lanterns = [];
    const redMat = new T.MeshStandardMaterial({ color: 0xc81e1e, emissive: 0xff2a10, emissiveIntensity: 0.9, roughness: 0.5 });
    const goldMat = new T.MeshStandardMaterial({ color: 0xd4a24c, metalness: 0.7, roughness: 0.35 });
    [-6.8, -3.9, 3.9, 6.8].forEach(x => {
      const g = new T.Group(); g.position.set(x, 3.05, -17.7);
      const body = new T.Mesh(new T.SphereGeometry(0.34, 16, 12), redMat); body.scale.set(1, 1.15, 1); g.add(body);
      const c1 = new T.Mesh(new T.CylinderGeometry(0.16, 0.16, 0.08, 12), goldMat); c1.position.y = 0.4; g.add(c1);
      const c2 = c1.clone(); c2.position.y = -0.4; g.add(c2);
      const tas = new T.Mesh(new T.CylinderGeometry(0.02, 0.05, 0.35, 6), new T.MeshBasicMaterial({ color: 0xffc04d })); tas.position.y = -0.62; g.add(tas);
      const cord = box(0.015, 0.6, 0.015, goldMat); cord.position.y = 0.72; g.add(cord);
      const gl = glowSprite(0xff3b1e, 2.4, 0.55); g.add(gl);
      g.userData.dynamic = true; // swings – keep out of the static merge
      scene.add(g); lanterns.push(g);
    });
    // (lantern glow comes from sprites only – one less real light to compute)

    // plants by the door
    const pot = new T.MeshStandardMaterial({ color: 0x8c4a2a, roughness: 0.8 });
    const leaf = new T.MeshStandardMaterial({ color: 0x1f4a2a, roughness: 0.7 });
    [-2.5, 2.5].forEach(x => {
      const g = new T.Group(); g.position.set(x, 0.16, -19.2);
      const p = new T.Mesh(new T.CylinderGeometry(0.38, 0.28, 0.7, 14), pot); p.position.y = 0.35; g.add(p);
      for (let i = 0; i < 7; i++) { const l = new T.Mesh(new T.ConeGeometry(0.16, 1.2, 6), leaf); const a = i / 7 * Math.PI * 2; l.position.set(Math.cos(a) * 0.15, 1.1, Math.sin(a) * 0.15); l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); g.add(l); }
      scene.add(g);
    });

    // chalkboard
    const chalk = canvasTex(256, 360, (g, w, h) => {
      g.fillStyle = '#1d2420'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#7a5532'; g.lineWidth = 14; g.strokeRect(0, 0, w, h);
      g.fillStyle = '#f3e7cf'; g.textAlign = 'center';
      g.font = 'italic 600 34px "Cormorant Garamond", serif'; g.fillText('Tonight', w / 2, 62);
      g.font = '500 20px "DM Sans", sans-serif';
      ['Mee Kolok', 'Sarawak Laksa', 'Kompia', '— & —', 'Fresh Cakes', 'Ribeye Steak'].forEach((t, i) => g.fillText(t, w / 2, 112 + i * 38));
      g.fillStyle = '#f2b45c'; g.fillText('Reserve inside', w / 2, 336);
    });
    const board = new T.Mesh(new T.PlaneGeometry(0.9, 1.26), new T.MeshStandardMaterial({ map: chalk, roughness: 0.9, emissive: 0x222222, emissiveMap: chalk }));
    board.position.set(4.6, 0.95, -17.4); board.rotation.set(-0.18, -0.25, 0); scene.add(board);
    const leg = box(0.05, 1.4, 0.05, wood); leg.position.set(4.7, 0.72, -17.75); leg.rotation.x = 0.35; scene.add(leg);

    const doorPool = lightPool(0xffb060, 3.2, 0.35); doorPool.position.set(0, 0.18, -18.2); scene.add(doorPool);
    return { lanterns, signLight };
  }

  /* ---------------- dining room ---------------- */
  function buildInterior(scene) {
    const floorTex = canvasTex(512, 512, (g, w, h) => {
      const r = rng(9); const ph = 32;
      for (let y = 0; y < h; y += ph) {
        let x = -r() * 200;
        while (x < w) {
          const len = 120 + r() * 160, v = r();
          g.fillStyle = `rgb(${92 + v * 40},${54 + v * 24},${30 + v * 14})`; g.fillRect(x, y, len, ph);
          for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(40,20,8,${0.1 + r() * 0.15})`; g.fillRect(x, y + r() * ph, len, 1); }
          g.fillStyle = 'rgba(20,10,4,0.8)'; g.fillRect(x, y, 2, ph);
          x += len;
        }
        g.fillStyle = 'rgba(20,10,4,0.9)'; g.fillRect(0, y, w, 2);
      }
    });
    floorTex.wrapS = floorTex.wrapT = T.RepeatWrapping; floorTex.repeat.set(5, 5);
    const floor = new T.Mesh(new T.PlaneGeometry(24, 24), new T.MeshStandardMaterial({ map: floorTex, roughness: 0.5, metalness: 0.05 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.02, ROOM_Z); scene.add(floor);

    const wallTex = canvasTex(1024, 256, (g, w, h) => {
      g.fillStyle = '#d8c3a0'; g.fillRect(0, 0, w, h);
      const r = rng(21); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(90,60,30,${r() * 0.05})`; g.fillRect(r() * w, r() * h, 10, 10); }
      g.fillStyle = '#4a2a17'; g.fillRect(0, h * 0.62, w, h * 0.38);
      g.fillStyle = '#2f1a0e'; for (let x = 0; x < w; x += 64) g.fillRect(x, h * 0.62, 3, h * 0.38);
      g.fillStyle = '#6b1f16'; g.fillRect(0, h * 0.18, w, 34);
      for (let x = 32; x < w; x += 64) motif(g, x, h * 0.18 + 17, 30, '#e8c27a');
    });
    wallTex.wrapS = T.RepeatWrapping; wallTex.repeat.set(3, 1);
    const wallMat = new T.MeshStandardMaterial({ map: wallTex, roughness: 0.9 });
    const back = new T.Mesh(new T.PlaneGeometry(24, 5), wallMat); back.position.set(0, 2.5, -44); scene.add(back);
    const lw = new T.Mesh(new T.PlaneGeometry(24, 5), wallMat); lw.rotation.y = Math.PI / 2; lw.position.set(-12, 2.5, ROOM_Z); scene.add(lw);
    const rw = new T.Mesh(new T.PlaneGeometry(24, 5), wallMat); rw.rotation.y = -Math.PI / 2; rw.position.set(12, 2.5, ROOM_Z); scene.add(rw);
    const ceil = new T.Mesh(new T.PlaneGeometry(24, 24), new T.MeshStandardMaterial({ color: 0x2a1a10, roughness: 1 }));
    ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 5, ROOM_Z); scene.add(ceil);
    // inner face of the facade wall
    const fin = new T.Mesh(new T.PlaneGeometry(24, 5), wallMat); fin.rotation.y = Math.PI; fin.position.set(0, 2.5, -20.21); fin.visible = false; scene.add(fin);

    // pua kumbu panel on the back wall + side panels
    const pua = canvasTex(1024, 420, puaKumbu);
    const frameMat = new T.MeshStandardMaterial({ color: 0x2b170c, roughness: 0.5 });
    const addArt = (w, h, pos, rotY) => {
      const g = new T.Group();
      const f = box(w + 0.2, h + 0.2, 0.08, frameMat); g.add(f);
      const p = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: pua, roughness: 0.9 })); p.position.z = 0.05; g.add(p);
      g.position.copy(pos); g.rotation.y = rotY; scene.add(g);
    };
    addArt(6, 2.4, new T.Vector3(-0.6, 2.9, -43.9), 0);
    addArt(3.4, 1.5, new T.Vector3(-11.9, 2.9, -27), Math.PI / 2);
    addArt(3.4, 1.5, new T.Vector3(-11.9, 2.9, -37), Math.PI / 2);
    addArt(3.4, 1.5, new T.Vector3(11.9, 2.9, -27), -Math.PI / 2);
    addArt(3.4, 1.5, new T.Vector3(11.9, 2.9, -37), -Math.PI / 2);

    // wall sconces
    const sconce = new T.MeshBasicMaterial({ color: 0xffd08a });
    [[-11.85, -22.5, Math.PI / 2], [-11.85, -32, Math.PI / 2], [-11.85, -41.5, Math.PI / 2], [11.85, -22.5, -Math.PI / 2], [11.85, -32, -Math.PI / 2], [11.85, -41.5, -Math.PI / 2]].forEach(([x, z]) => {
      const s = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), sconce); s.position.set(x, 3.0, z); scene.add(s);
      const gl = glowSprite(0xffb060, 1.8, 0.6); gl.position.copy(s.position); scene.add(gl);
    });

    // counter + shelf with bottles (back right)
    const wood = new T.MeshStandardMaterial({ color: 0x5a3320, roughness: 0.5 });
    const top = new T.MeshStandardMaterial({ color: 0x1e1410, roughness: 0.25, metalness: 0.2 });
    const counter = box(6.5, 1.1, 1.0, wood); counter.position.set(7.9, 0.55, -42.2); scene.add(counter);
    const ctop = box(6.7, 0.08, 1.15, top); ctop.position.set(7.9, 1.14, -42.2); scene.add(ctop);
    const bottleMats = {}; // shared so the bottles merge into a few meshes
    for (let s = 0; s < 3; s++) {
      const sh = box(6, 0.06, 0.4, wood); sh.position.set(7.9, 1.9 + s * 0.7, -43.75); scene.add(sh);
      for (let b = 0; b < 14; b++) {
        const col = [0x2f6b3a, 0x7a2a1a, 0xc79a3a, 0x3a4f7a, 0x6b3a6b][(b + s) % 5];
        bottleMats[col] = bottleMats[col] || new T.MeshStandardMaterial({ color: col, roughness: 0.15, metalness: 0.3, emissive: col, emissiveIntensity: 0.15 });
        const bot = new T.Mesh(new T.CylinderGeometry(0.06, 0.07, 0.34, 8), bottleMats[col]);
        bot.position.set(5.2 + b * 0.4, 2.1 + s * 0.7, -43.75); scene.add(bot);
      }
    }
    const bl = glowSprite(0xffb060, 6, 0.25); bl.position.set(7.9, 2.5, -43.4); scene.add(bl);

    // corner plants
    const pot = new T.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.8 });
    const leaf = new T.MeshStandardMaterial({ color: 0x2d5a34, roughness: 0.7 });
    [[-11, -21], [11, -21]].forEach(([x, z]) => {
      const g = new T.Group(); g.position.set(x, 0, z);
      const p = new T.Mesh(new T.CylinderGeometry(0.45, 0.35, 0.8, 14), pot); p.position.y = 0.4; g.add(p);
      for (let i = 0; i < 10; i++) { const l = new T.Mesh(new T.SphereGeometry(0.35, 8, 6), leaf); l.scale.set(0.5, 1.4, 0.2); const a = i / 10 * Math.PI * 2; l.position.set(Math.cos(a) * 0.3, 1.3 + (i % 3) * 0.25, Math.sin(a) * 0.3); l.rotation.set(Math.sin(a) * 0.6, a, -Math.cos(a) * 0.6); g.add(l); }
      scene.add(g);
    });

    AM.buildStairsUp(scene); // to the first floor

    // ambient room lights
    const lights = [];
    [[0, -26.5], [0, -37.5]].forEach(([x, z]) => {
      const l = new T.PointLight(0xffb46b, 1.7, 22, 1.2); l.position.set(x, 4.4, z); scene.add(l); lights.push(l);
    });
    return { lights };
  }

  /* tables, chairs and candles live in furniture.js */

  AM.buildRestaurant = function (scene) {
    const facade = buildFacade(scene);
    const interior = buildInterior(scene);
    return { facade, interior };
  };
})();
