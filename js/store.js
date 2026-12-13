/* =========================================================
   Aram Makai – shared data store
   All data lives in the browser's localStorage so the customer
   page and the admin page stay in sync without a server.
   ========================================================= */
(function () {
  const KEY = 'aramMakai.data.v1';
  const DEFAULT_ADMIN_HASH = '0519ce27e47fd13fad1e1e15e17352143bec1875cf47e6d6477a1f0210f16f04';

  function today(offsetDays) {
    const d = new Date();
    d.setDate(d.getDate() + (offsetDays || 0));
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  /* ---------- default data ---------- */
  function defaults() {
    return {
      settings: {
        name: 'Aram Makai',
        tagline: 'Sarawak flavours under the Sibu night lights',
        address: 'Sibu, Sarawak, Malaysia',
        phone: '+60 84-xxx xxx',
        openHours: '5:00 PM – 11:30 PM, daily',
        timeSlots: ['17:00', '17:30', '18:00', '18:30', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'],
        deposit: 20,
        serviceCharge: 10,
        sst: 6,
        adminHash: DEFAULT_ADMIN_HASH // the password itself is never stored, only its salted SHA-256
      },

      /* x / z are metres from the centre of the dining room
         (x: -11..11 left/right, z: -11..11 back/front, front = entrance) */
      tables: [
        { id: 't1', name: 'Table 1', seats: 2, shape: 'round', zone: 'Window', x: -8, z: 6.5, status: 'available' },
        { id: 't2', name: 'Table 2', seats: 4, shape: 'square', zone: 'Window', x: -8, z: 1, status: 'available' },
        { id: 't3', name: 'Table 3', seats: 4, shape: 'square', zone: 'Window', x: -8, z: -4.5, status: 'available' },
        { id: 't4', name: 'Table 4', seats: 2, shape: 'round', zone: 'Main Hall', x: -3.6, z: 4, status: 'available' },
        { id: 't5', name: 'Table 5', seats: 4, shape: 'round', zone: 'Main Hall', x: -3.6, z: -1.5, status: 'available' },
        { id: 't6', name: 'Table 6', seats: 2, shape: 'round', zone: 'Main Hall', x: 3.6, z: 4, status: 'available' },
        { id: 't7', name: 'Table 7', seats: 4, shape: 'round', zone: 'Main Hall', x: 3.6, z: -1.5, status: 'available' },
        { id: 't8', name: 'Table 8', seats: 2, shape: 'round', zone: 'Window', x: 8, z: 6.5, status: 'available' },
        { id: 't9', name: 'Table 9', seats: 4, shape: 'square', zone: 'Window', x: 8, z: 1, status: 'available' },
        { id: 't10', name: 'Table 10', seats: 4, shape: 'square', zone: 'Window', x: 8, z: -4.5, status: 'closed' },
        { id: 't11', name: 'Longhouse Table', seats: 8, shape: 'long', zone: 'VIP', x: 0, z: -8, status: 'available' }
      ],

      /* model = which 3D model to build (see food3d.js) */
      menu: [
        // ---- Western ----
        { id: 'w1', cuisine: 'western', course: 'Dessert', name: 'Chocolate Lava Cake', price: 18, model: 'lavacake', desc: 'Warm molten centre, vanilla ice cream, berries.', available: true },
        { id: 'w2', cuisine: 'western', course: 'Dessert', name: 'Strawberry Shortcake', price: 16, model: 'slice', opts: { sponge: '#f3d9a4', cream: '#fff6ea', top: '#e2304a' }, desc: 'Light sponge, fresh cream and strawberries.', available: true },
        { id: 'w3', cuisine: 'western', course: 'Dessert', name: 'Red Velvet Cake', price: 17, model: 'slice', opts: { sponge: '#9e1328', cream: '#fbf2e4', top: '#fbf2e4' }, desc: 'Cocoa red velvet layered with cream cheese frosting.', available: true },
        { id: 'w4', cuisine: 'western', course: 'Dessert', name: 'Blueberry Cheesecake', price: 19, model: 'cheesecake', desc: 'Baked New York cheesecake with blueberry compote.', available: true },
        { id: 'w5', cuisine: 'western', course: 'Dessert', name: 'Tiramisu', price: 18, model: 'tiramisu', desc: 'Espresso-soaked ladyfingers, mascarpone, cocoa.', available: true },
        { id: 'w6', cuisine: 'western', course: 'Dessert', name: 'Black Forest Cake (Whole)', price: 88, model: 'cake', opts: { body: '#3b1f17', cream: '#fff4ea', cherry: '#b0102a' }, desc: 'Whole celebration cake, serves 6–8. Order a day ahead.', available: true },
        { id: 'w7', cuisine: 'western', course: 'Dessert', name: 'French Macarons (6 pcs)', price: 22, model: 'macaron', desc: 'Pistachio, raspberry, vanilla, lemon, chocolate, lavender.', available: true },
        { id: 'w8', cuisine: 'western', course: 'Dessert', name: 'Vanilla Cupcakes (3 pcs)', price: 15, model: 'cupcake', desc: 'Buttercream swirls with sprinkles.', available: true },
        { id: 'w9', cuisine: 'western', course: 'Main', name: 'Grilled Ribeye Steak', price: 68, model: 'steak', desc: '250g ribeye, black pepper sauce, fries, greens.', available: true },
        { id: 'w10', cuisine: 'western', course: 'Main', name: 'Spaghetti Carbonara', price: 32, model: 'pasta', desc: 'Creamy egg yolk sauce, beef bacon, parmesan.', available: true },
        { id: 'w11', cuisine: 'western', course: 'Main', name: 'Fish & Chips', price: 30, model: 'fishchips', desc: 'Beer-battered dory, chunky fries, tartare.', available: true },
        { id: 'w12', cuisine: 'western', course: 'Starter', name: 'Cream of Mushroom Soup', price: 14, model: 'soup', opts: { broth: '#cdb38a' }, desc: 'Wild mushroom, truffle oil, garlic bread.', available: true },
        { id: 'w13', cuisine: 'western', course: 'Starter', name: 'Caesar Salad', price: 20, model: 'salad', desc: 'Romaine, croutons, parmesan, Caesar dressing.', available: true },
        { id: 'w14', cuisine: 'western', course: 'Drink', name: 'Café Latte', price: 12, model: 'coffee', desc: 'Double shot espresso with steamed milk.', available: true },

        // ---- Local (Sarawak / Sibu) ----
        { id: 'l1', cuisine: 'local', course: 'Main', name: 'Mee Kolok', price: 9, model: 'noodles', opts: { noodle: '#e8bf55' }, desc: 'Springy dry noodles, char siu, minced meat, sawi.', available: true },
        { id: 'l2', cuisine: 'local', course: 'Main', name: 'Kampua Mee (Sibu)', price: 8, model: 'noodles', opts: { style: 'kampua' }, desc: 'Sibu Foochow noodles tossed in shallot oil and red char siu sauce.', available: true },
        { id: 'l3', cuisine: 'local', course: 'Main', name: 'Sarawak Laksa', price: 14, model: 'laksa', opts: { broth: '#c9662c' }, desc: 'Rich sambal laksa paste, prawns, omelette strips, lime.', available: true },
        { id: 'l4', cuisine: 'local', course: 'Snack', name: 'Kompia (5 pcs)', price: 6, model: 'kompia', desc: 'Sibu’s Foochow sesame bread, baked in a clay oven.', available: true },
        { id: 'l5', cuisine: 'local', course: 'Main', name: 'Dian Bian Hu', price: 10, model: 'laksa', opts: { broth: '#e8dcbf', plain: true }, desc: 'Foochow rice-flour “pot-side” noodles in seafood broth.', available: true },
        { id: 'l6', cuisine: 'local', course: 'Main', name: 'Manok Pansoh', price: 28, model: 'bamboo', desc: 'Iban chicken cooked in bamboo with tapioca leaves.', available: true },
        { id: 'l7', cuisine: 'local', course: 'Side', name: 'Midin Belacan', price: 15, model: 'midin', desc: 'Stir-fried Sarawak jungle fern with shrimp paste.', available: true },
        { id: 'l8', cuisine: 'local', course: 'Starter', name: 'Umai Ikan', price: 18, model: 'umai', desc: 'Melanau raw fish salad with lime, chilli and shallots.', available: true },
        { id: 'l9', cuisine: 'local', course: 'Dessert', name: 'Kek Lapis Sarawak', price: 12, model: 'keklapis', desc: 'Famous colourful layered cake, two slices.', available: true },
        { id: 'l10', cuisine: 'local', course: 'Drink', name: 'Teh C Peng Special', price: 7, model: 'tea3', desc: 'Three-layer iced tea: gula apong, evaporated milk, tea.', available: true },
        { id: 'l11', cuisine: 'local', course: 'Main', name: 'Nasi Goreng Dabai', price: 16, model: 'friedrice', desc: 'Fried rice with Sibu’s famous dabai fruit.', available: true },
        { id: 'l12', cuisine: 'local', course: 'Dessert', name: 'Gula Apong Ice Cream', price: 8, model: 'icecream', desc: 'Nipah palm sugar ice cream, two scoops.', available: true }
      ],

      sets: [
        { id: 'WA', code: 'A', cuisine: 'western', name: 'Sweet Tooth', price: 45, items: ['w2', 'w7', 'w14'], desc: 'Strawberry shortcake, macarons and a latte.' },
        { id: 'WB', code: 'B', cuisine: 'western', name: 'Steakhouse Night', price: 85, items: ['w12', 'w9', 'w1', 'w14'], desc: 'Soup, ribeye steak, lava cake and a latte.' },
        { id: 'WC', code: 'C', cuisine: 'western', name: 'Pasta & Tiramisu', price: 52, items: ['w13', 'w10', 'w5', 'w14'], desc: 'Caesar salad, carbonara, tiramisu and a latte.' },
        { id: 'WD', code: 'D', cuisine: 'western', name: 'Cake Lovers (for 2)', price: 99, items: ['w6', 'w4', 'w8', 'w14'], desc: 'Whole Black Forest, cheesecake, cupcakes and latte.' },
        { id: 'LA', code: 'A', cuisine: 'local', name: 'Sibu Morning', price: 18, items: ['l2', 'l4', 'l10'], desc: 'Kampua mee, kompia and Teh C Peng Special.' },
        { id: 'LB', code: 'B', cuisine: 'local', name: 'Kolok Classic', price: 22, items: ['l1', 'l9', 'l10'], desc: 'Mee kolok, kek lapis and Teh C Peng Special.' },
        { id: 'LC', code: 'C', cuisine: 'local', name: 'Taste of Sarawak', price: 48, items: ['l3', 'l7', 'l8', 'l10'], desc: 'Sarawak laksa, midin, umai and Teh C Peng.' },
        { id: 'LD', code: 'D', cuisine: 'local', name: 'Longhouse Feast (for 2)', price: 88, items: ['l6', 'l11', 'l7', 'l9', 'l10'], desc: 'Manok pansoh, nasi goreng dabai, midin, kek lapis, tea.' }
      ],

      reservations: [
        {
          id: 'AM-7K2QD', tableId: 't2', name: 'Demo Guest', phone: '012-0000000', email: '', guests: 3,
          date: today(0), time: '19:30', notes: 'Birthday – please prepare a candle.',
          lines: [{ kind: 'set', id: 'LC', qty: 1 }, { kind: 'item', id: 'w6', qty: 1 }],
          subtotal: 136, total: 157.08, payment: 'Pay at restaurant', status: 'confirmed', createdAt: Date.now() - 86400000
        },
        {
          id: 'AM-P3XW9', tableId: 't7', name: 'Sample Booking', phone: '013-0000000', email: '', guests: 4,
          date: today(1), time: '20:00', notes: '',
          lines: [{ kind: 'set', id: 'WB', qty: 2 }],
          subtotal: 170, total: 196.35, payment: 'Online (demo)', status: 'pending', createdAt: Date.now() - 3600000
        }
      ]
    };
  }

  /* ---------- load / save ---------- */
  let cache = null;

  function load() {
    if (cache) return cache;
    try {
      const raw = localStorage.getItem(KEY);
      cache = raw ? JSON.parse(raw) : null;
    } catch (e) { cache = null; }
    if (!cache || !cache.tables || !cache.menu) {
      cache = defaults();
      persist();
    }
    // browsers that still have the old demo PIN get the new admin password
    const st = cache.settings || (cache.settings = {});
    if (!st.adminHash && (st.adminPin == null || String(st.adminPin) === '1234')) {
      st.adminHash = DEFAULT_ADMIN_HASH; delete st.adminPin;
      try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* ignore */ }
    }
    // older saved menus: Kampua gets its red char siu sauce description
    const kp = (cache.menu || []).find(m => m.id === 'l2');
    if (kp && kp.desc === 'Sibu Foochow signature noodles tossed in shallot oil.') {
      kp.desc = 'Sibu Foochow noodles tossed in shallot oil and red char siu sauce.'; kp.opts = { style: 'kampua' };
      try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { /* ignore */ }
    }
    return cache;
  }

  /* ---------- admin password (salted SHA-256) ---------- */
  function sha256(text) { // small pure-JS version, used when crypto.subtle is unavailable (e.g. opened as a file)
    const rr = (v, n) => (v >>> n) | (v << (32 - n)), K = [], H = [];
    for (let c = 2, p = 0; p < 64; c++) {
      let prime = true; for (let d = 2; d * d <= c; d++) if (c % d === 0) { prime = false; break; }
      if (prime) { if (p < 8) H[p] = (Math.pow(c, 1 / 2) * 4294967296) | 0; K[p++] = (Math.pow(c, 1 / 3) * 4294967296) | 0; }
    }
    const bytes = unescape(encodeURIComponent(text)), n = bytes.length;
    const words = new Array(((n + 8) >> 6 << 4) + 16).fill(0);
    for (let i = 0; i < n; i++) words[i >> 2] |= bytes.charCodeAt(i) << ((3 - i % 4) * 8);
    words[n >> 2] |= 0x80 << ((3 - n % 4) * 8);
    words[words.length - 1] = n * 8;
    for (let j = 0; j < words.length; j += 16) {
      const w = words.slice(j, j + 16), old = H.slice(0);
      for (let i = 0; i < 64; i++) {
        if (i >= 16) { const a15 = w[i - 15], a2 = w[i - 2]; w[i] = (w[i - 16] + (rr(a15, 7) ^ rr(a15, 18) ^ (a15 >>> 3)) + w[i - 7] + (rr(a2, 17) ^ rr(a2, 19) ^ (a2 >>> 10))) | 0; }
        const a = H[0], e = H[4];
        const t1 = H[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & H[5]) ^ (~e & H[6])) + K[i] + w[i];
        const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & H[1]) ^ (a & H[2]) ^ (H[1] & H[2]));
        H.unshift((t1 + t2) | 0); H[4] = (H[4] + t1) | 0; H.pop();
      }
      for (let i = 0; i < 8; i++) H[i] = (H[i] + old[i]) | 0;
    }
    return H.map(h => ('00000000' + (h >>> 0).toString(16)).slice(-8)).join('');
  }
  async function hashPassword(pw) {
    const text = 'aram-makai:' + pw;
    try {
      if (window.crypto && crypto.subtle) {
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
        return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
      }
    } catch (e) { /* fall back below */ }
    return sha256(text);
  }

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) { console.warn('Could not save', e); }
    listeners.forEach(fn => { try { fn(cache, 'local'); } catch (e) { console.error(e); } });
  }

  function save(data) { cache = data || cache; persist(); }

  function reset() { cache = defaults(); persist(); return cache; }

  const listeners = [];
  function onChange(fn) { listeners.push(fn); }

  // other tab (e.g. admin) changed the data -> reload
  window.addEventListener('storage', e => {
    if (e.key !== KEY) return;
    cache = null;
    const d = load();
    listeners.forEach(fn => { try { fn(d, 'remote'); } catch (err) { console.error(err); } });
  });

  /* ---------- helpers ---------- */
  function toMin(t) { const p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }

  /* a table is taken if another active booking on that date is within 2 hours */
  function bookingFor(tableId, date, time, ignoreId) {
    const d = load();
    return d.reservations.find(r =>
      r.tableId === tableId && r.date === date && r.id !== ignoreId &&
      r.status !== 'cancelled' && r.status !== 'completed' &&
      Math.abs(toMin(r.time) - toMin(time)) < 120
    ) || null;
  }

  function item(id) { return load().menu.find(m => m.id === id) || null; }
  function set(id) { return load().sets.find(s => s.id === id) || null; }
  function table(id) { return load().tables.find(t => t.id === id) || null; }

  function money(n) { return 'RM ' + (Number(n) || 0).toFixed(2); }

  function uid(prefix) {
    const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let s = '';
    for (let i = 0; i < 5; i++) s += c[Math.floor(Math.random() * c.length)];
    return (prefix || '') + s;
  }

  function totals(subtotal) {
    const s = load().settings;
    const service = subtotal * (Number(s.serviceCharge) || 0) / 100;
    const tax = (subtotal + service) * (Number(s.sst) || 0) / 100;
    return { subtotal, service, tax, total: Math.round((subtotal + service + tax) * 100) / 100 };
  }

  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  window.AMStore = { load, save, reset, onChange, bookingFor, item, set, table, money, uid, totals, today, esc, toMin, hashPassword, _sha256: sha256 };
})();
