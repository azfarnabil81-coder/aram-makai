/* =========================================================
   Aram Makai – customer UI: table picker, menu, cart, checkout
   ========================================================= */
(function () {
  const S = window.AMStore, V = window.AMView, esc = S.esc;
  const $ = s => document.querySelector(s);
  const COURSES = ['Starter', 'Main', 'Snack', 'Side', 'Dessert', 'Drink'];

  const st = {
    date: S.today(0), time: '19:00', guests: 2,
    tableId: null, tab: 'western', setCuisine: 'western', preview: null,
    cart: []
  };
  let data = S.load();

  /* ---------- helpers ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  function fmtDate(d) { try { return new Date(d + 'T00:00').toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } }

  function tableState(t) {
    if (t.status === 'closed') return 'closed';
    if (S.bookingFor(t.id, st.date, st.time)) return 'taken';
    if (t.seats < st.guests) return 'small';
    return 'free';
  }
  const STATE_TXT = { free: 'Available', taken: 'Booked', closed: 'Closed', small: 'Too small' };

  /* ---------- table picker ---------- */
  function initPicker() {
    const date = $('#fDate'), time = $('#fTime'), guests = $('#fGuests');
    date.min = S.today(0); date.value = st.date;
    renderTimes();
    guests.innerHTML = Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${i + 1} ${i ? 'guests' : 'guest'}</option>`).join('');
    guests.value = st.guests;
    date.addEventListener('change', () => { st.date = date.value || S.today(0); refreshTables(); });
    time.addEventListener('change', () => { st.time = time.value; refreshTables(); });
    guests.addEventListener('change', () => { st.guests = +guests.value; refreshTables(); });
  }
  function renderTimes() {
    const time = $('#fTime');
    const slots = data.settings.timeSlots || [];
    if (!slots.includes(st.time)) st.time = slots[Math.min(4, slots.length - 1)] || '19:00';
    time.innerHTML = slots.map(s => `<option ${s === st.time ? 'selected' : ''}>${s}</option>`).join('');
  }

  function refreshTables() {
    const map = {};
    data.tables.forEach(t => map[t.id] = tableState(t));
    V.setStates(map);
    $('#tableList').innerHTML = data.tables.map(t => {
      const s = map[t.id];
      return `<button class="table-card" data-id="${t.id}" ${s === 'free' ? '' : 'disabled'}>
        <span><b>${esc(t.name)}</b><small>${t.seats} seats · ${esc(t.zone)} · ${esc(t.shape)}</small></span>
        <span class="state"><i class="dot ${s}"></i>${STATE_TXT[s]}</span></button>`;
    }).join('') || '<p class="empty">No tables set up yet.</p>';
    const free = Object.values(map).filter(s => s === 'free').length;
    $('#pickerSub').textContent = `${free} of ${data.tables.length} tables free · ${fmtDate(st.date)}, ${st.time}`;
  }

  function chooseTable(id) {
    const t = S.table(id); if (!t) return;
    const s = tableState(t);
    if (s !== 'free') { toast(`${t.name} is ${STATE_TXT[s].toLowerCase()} for ${st.time}. Try another table or time.`); return; }
    st.tableId = id;
    document.body.classList.add('locked');
    hideTip();
    V.sitAt(id);
    $('#seatName').textContent = t.name;
    $('#seatMeta').textContent = `${t.zone} · ${t.seats} seats · ${fmtDate(st.date)}, ${st.time} · ${st.guests} pax`;
  }

  /* tooltip over the 3D table */
  function showTip(id, x, y) {
    const tip = $('#tip');
    if (!id) return hideTip();
    const t = S.table(id); if (!t) return hideTip();
    const s = tableState(t);
    tip.innerHTML = `<b>${esc(t.name)}</b> · ${t.seats} seats · ${STATE_TXT[s]}`;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
    tip.classList.remove('hidden');
    document.querySelectorAll('.table-card').forEach(c => c.classList.toggle('hover', c.dataset.id === id));
  }
  function hideTip() { $('#tip').classList.add('hidden'); document.querySelectorAll('.table-card.hover').forEach(c => c.classList.remove('hover')); }

  /* ---------- menu ---------- */
  function setTab(tab) {
    st.tab = tab;
    document.querySelectorAll('#menuTabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
    $('#setTabs').classList.toggle('hidden', tab !== 'sets');
    renderMenu();
  }

  function qtyOf(kind, id) { const l = st.cart.find(c => c.kind === kind && c.id === id); return l ? l.qty : 0; }
  function addBtn(kind, id) {
    const q = qtyOf(kind, id);
    if (!q) return `<button class="btn gold add" data-add="${kind}:${id}">+ Add</button>`;
    return `<span class="qty"><button data-dec="${kind}:${id}">−</button><b>${q}</b><button data-add="${kind}:${id}">+</button></span>`;
  }

  function renderMenu() {
    const list = $('#menuList');
    if (st.tab === 'sets') {
      document.querySelectorAll('#setTabs button').forEach(b => b.classList.toggle('on', b.dataset.c === st.setCuisine));
      const sets = data.sets.filter(s => s.cuisine === st.setCuisine).sort((a, b) => a.code.localeCompare(b.code));
      list.innerHTML = sets.map(s => {
        const chips = s.items.map(id => S.item(id)).filter(Boolean).map(i => `<span>${esc(i.name)}</span>`).join('');
        return `<div class="dish ${st.preview === 'set:' + s.id ? 'on' : ''}" data-preview="set:${s.id}">
          <b><span class="set-code">${esc(s.code)}</span>Set ${esc(s.code)} · ${esc(s.name)}</b><span class="price">${S.money(s.price)}</span>
          <p>${esc(s.desc)}</p><div class="set-items">${chips}</div>
          <div class="row"><span class="tag">${s.cuisine === 'western' ? 'Western set' : 'Local set'}</span>${addBtn('set', s.id)}</div></div>`;
      }).join('') || '<p class="empty">No sets yet.</p>';
      return;
    }
    const items = data.menu.filter(m => m.cuisine === st.tab && m.available !== false);
    const order = COURSES.concat([...new Set(items.map(i => i.course))].filter(c => !COURSES.includes(c)));
    list.innerHTML = order.map(course => {
      const its = items.filter(i => i.course === course);
      if (!its.length) return '';
      return `<div class="course-title">${esc(course)}</div>` + its.map(i => `
        <div class="dish ${st.preview === 'item:' + i.id ? 'on' : ''}" data-preview="item:${i.id}">
          <b>${esc(i.name)}</b><span class="price">${S.money(i.price)}</span>
          <p>${esc(i.desc)}</p>
          <div class="row"><span class="tag">Tap to see in 3D</span>${addBtn('item', i.id)}</div></div>`).join('');
    }).join('') || '<p class="empty">Nothing on this menu yet.</p>';
  }

  function preview(key) {
    st.preview = key;
    const [kind, id] = key.split(':');
    const cap = $('#dishCaption');
    if (kind === 'item') {
      const i = S.item(id); if (!i) return;
      V.showDishes([i]);
      cap.innerHTML = `<b>${esc(i.name)}</b><span>${S.money(i.price)} · ${i.cuisine === 'western' ? 'Western' : 'Sarawak local'}</span>`;
    } else {
      const s = S.set(id); if (!s) return;
      V.showDishes(s.items.map(x => S.item(x)).filter(Boolean));
      cap.innerHTML = `<b>Set ${esc(s.code)} · ${esc(s.name)}</b><span>${S.money(s.price)} · ${s.items.length} items</span>`;
    }
    cap.classList.remove('hide');
    renderMenu();
  }

  /* ---------- cart ---------- */
  function priceOf(l) { const o = l.kind === 'set' ? S.set(l.id) : S.item(l.id); return o ? Number(o.price) : 0; }
  function nameOf(l) { if (l.kind === 'set') { const s = S.set(l.id); return s ? `Set ${s.code} – ${s.name} (${s.cuisine === 'western' ? 'Western' : 'Local'})` : 'Set'; } const i = S.item(l.id); return i ? i.name : 'Item'; }
  function subtotal() { return st.cart.reduce((a, l) => a + priceOf(l) * l.qty, 0); }

  function changeQty(kind, id, d) {
    let l = st.cart.find(c => c.kind === kind && c.id === id);
    if (!l && d > 0) { l = { kind, id, qty: 0 }; st.cart.push(l); }
    if (!l) return;
    l.qty += d;
    if (l.qty <= 0) st.cart = st.cart.filter(c => c !== l);
    if (d > 0) toast(`Added ${nameOf(l)}`);
    renderMenu(); renderCart();
  }
  function renderCart() {
    const n = st.cart.reduce((a, l) => a + l.qty, 0);
    $('#cartSum').innerHTML = `<b>${S.money(subtotal())}</b><small>${n ? n + ' item' + (n > 1 ? 's' : '') + ' in your order' : 'No food yet – you can still just reserve the table'}</small>`;
  }

  /* ---------- checkout ---------- */
  function openCheckout() {
    const t = S.table(st.tableId); if (!t) return;
    const sub = subtotal(), tot = S.totals(sub), cfg = data.settings;
    const lines = st.cart.map(l => `<div class="sum-line"><span>${l.qty} × ${esc(nameOf(l))}</span><span>${S.money(priceOf(l) * l.qty)}</span></div>`).join('') || '<p class="empty">Table reservation only (no pre-order).</p>';
    $('#checkoutBody').innerHTML = `
      <h2>Confirm your reservation</h2>
      <p class="sub">Aram Makai · ${esc(cfg.address)} · ${esc(cfg.openHours)}</p>
      <div class="checkout-grid">
        <form class="form" id="coForm" autocomplete="on">
          <div class="section-label">Your details</div>
          <label>Full name *<input name="name" required maxlength="60" autocomplete="name"></label>
          <label>Phone *<input name="phone" required maxlength="20" inputmode="tel" autocomplete="tel" placeholder="01x-xxxxxxx"></label>
          <label class="full">Email<input name="email" type="email" maxlength="80" autocomplete="email"></label>
          <label>Guests<select name="guests">${Array.from({ length: t.seats }, (_, i) => `<option ${i + 1 === Math.min(st.guests, t.seats) ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
          <label>Occasion<select name="occasion"><option>None</option><option>Birthday</option><option>Anniversary</option><option>Business</option><option>Family gathering</option></select></label>
          <label class="full">Special requests<textarea name="notes" maxlength="300" placeholder="Allergies, high chair, cake message…"></textarea></label>
          <div class="section-label">Payment</div>
          <div class="pay-opts">
            <label class="pay-opt"><input type="radio" name="pay" value="Pay at restaurant" checked><span>Pay at the restaurant<small>Settle the bill when you dine.</small></span></label>
            <label class="pay-opt"><input type="radio" name="pay" value="Online banking (demo)"><span>Online banking – FPX (demo)<small>Demo only: no real payment is taken.</small></span></label>
            <label class="pay-opt"><input type="radio" name="pay" value="E-wallet (demo)"><span>E-wallet – Touch 'n Go / DuitNow (demo)<small>Demo only: no real payment is taken.</small></span></label>
          </div>
        </form>
        <div class="summary">
          <h4>Order summary</h4>
          <div class="booking-meta">
            <div><small>Table</small>${esc(t.name)}</div><div><small>Zone</small>${esc(t.zone)}</div>
            <div><small>Date</small>${fmtDate(st.date)}</div><div><small>Time</small>${esc(st.time)}</div>
          </div>
          ${lines}
          <div class="sum-line muted"><span>Subtotal</span><span>${S.money(tot.subtotal)}</span></div>
          <div class="sum-line muted"><span>Service charge (${cfg.serviceCharge}%)</span><span>${S.money(tot.service)}</span></div>
          <div class="sum-line muted"><span>SST (${cfg.sst}%)</span><span>${S.money(tot.tax)}</span></div>
          <div class="sum-line total"><span>Total</span><span>${S.money(tot.total)}</span></div>
          <p class="sub" style="margin-top:10px">Tables are held for 15 minutes after your booking time.</p>
          <div class="err" id="coErr"></div>
          <button class="btn gold" style="width:100%;padding:14px" id="coConfirm">Confirm reservation</button>
        </div>
      </div>`;
    $('#checkout').classList.remove('hidden');
    $('#coConfirm').addEventListener('click', confirmBooking);
  }

  function confirmBooking() {
    const f = $('#coForm'), err = $('#coErr');
    const v = Object.fromEntries(new FormData(f).entries());
    if (!v.name || v.name.trim().length < 2) { err.textContent = 'Please enter your name.'; return; }
    if (!/^[0-9+\-\s]{8,20}$/.test(v.phone || '')) { err.textContent = 'Please enter a valid phone number.'; return; }
    data = S.load();
    if (S.bookingFor(st.tableId, st.date, st.time)) { err.textContent = 'Sorry, this table was just booked. Please choose another.'; return; }
    const sub = subtotal(), tot = S.totals(sub);
    const r = {
      id: S.uid('AM-'), tableId: st.tableId, name: v.name.trim(), phone: v.phone.trim(), email: (v.email || '').trim(),
      guests: +v.guests || st.guests, date: st.date, time: st.time,
      notes: [v.occasion && v.occasion !== 'None' ? v.occasion : '', (v.notes || '').trim()].filter(Boolean).join(' – '),
      lines: st.cart.map(l => ({ kind: l.kind, id: l.id, qty: l.qty, name: nameOf(l), price: priceOf(l) })),
      subtotal: tot.subtotal, total: tot.total, payment: v.pay, status: v.pay === 'Pay at restaurant' ? 'pending' : 'confirmed', createdAt: Date.now()
    };
    data.reservations.push(r);
    S.save(data);
    const t = S.table(st.tableId);
    $('#checkoutBody').innerHTML = `
      <div class="success">
        <div class="tick">✓</div>
        <h2>See you at Aram Makai!</h2>
        <p class="sub">Your booking code</p>
        <div class="code">${esc(r.id)}</div>
        <p class="sub">${esc(t ? t.name : '')} · ${fmtDate(r.date)} at ${esc(r.time)} · ${r.guests} guest${r.guests > 1 ? 's' : ''} · ${S.money(r.total)}<br>${esc(r.payment)}</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:18px">
          <button class="btn" id="doneBack">Choose another table</button>
          <button class="btn gold" id="doneTop">Back to the street</button>
        </div>
      </div>`;
    st.cart = []; renderCart(); renderMenu();
    justBooked = true;
    $('#doneBack').onclick = () => closeCheckout();
    $('#doneTop').onclick = () => { justBooked = false; closeCheckout(); standUp(() => window.scrollTo({ top: 0, behavior: 'smooth' })); };
  }
  let justBooked = false;
  function closeCheckout() {
    $('#checkout').classList.add('hidden');
    if (justBooked) { justBooked = false; standUp(); } // the table is now taken – back to the floor plan
  }

  function standUp(cb) {
    $('#dishCaption').classList.add('hide');
    st.preview = null; st.tableId = null;
    document.body.classList.remove('seated');
    V.standUp(() => { document.body.classList.remove('locked'); refreshTables(); cb && cb(); });
  }

  /* ---------- scroll story ---------- */
  function initStory() {
    const chapters = [...document.querySelectorAll('.chapter')];
    const rail = $('#rail');
    rail.innerHTML = chapters.map(() => '<i></i>').join('');
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      V.setScrollProgress(max > 0 ? window.scrollY / max : 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('in', e.isIntersecting)), { threshold: 0.45 });
    chapters.forEach(c => io.observe(c));
    V.onProgress = p => {
      const idx = Math.min(chapters.length - 1, Math.round(p * (chapters.length - 1)));
      [...rail.children].forEach((d, i) => d.classList.toggle('on', i === idx));
    };
    $('#jumpReserve').addEventListener('click', e => { e.preventDefault(); window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }); });
  }

  /* ---------- wire everything ---------- */
  function bind() {
    $('#tableList').addEventListener('click', e => { const c = e.target.closest('.table-card'); if (c && !c.disabled) chooseTable(c.dataset.id); });
    $('#tableList').addEventListener('mouseover', e => { const c = e.target.closest('.table-card'); V.highlight(c ? c.dataset.id : null); });
    $('#tableList').addEventListener('mouseleave', () => V.highlight(null));
    $('#menuTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); });
    $('#setTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.setCuisine = b.dataset.c; renderMenu(); } });
    $('#menuList').addEventListener('click', e => {
      const add = e.target.closest('[data-add]'), dec = e.target.closest('[data-dec]');
      if (add) { const [k, id] = add.dataset.add.split(':'); changeQty(k, id, 1); if (st.preview !== k + ':' + id) preview(k + ':' + id); return; }
      if (dec) { const [k, id] = dec.dataset.dec.split(':'); changeQty(k, id, -1); return; }
      const card = e.target.closest('[data-preview]'); if (card) preview(card.dataset.preview);
    });
    $('#btnBack').addEventListener('click', () => standUp());
    $('#btnClearDish').addEventListener('click', () => { V.clearDishes(); st.preview = null; $('#dishCaption').classList.add('hide'); renderMenu(); });
    $('#btnCheckout').addEventListener('click', openCheckout);
    $('#checkoutClose').addEventListener('click', closeCheckout);
    $('#checkout').addEventListener('click', e => { if (e.target.id === 'checkout') closeCheckout(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#checkout').classList.contains('hidden')) closeCheckout(); else if (document.body.classList.contains('seated')) standUp(); } });

    V.onTableClick = chooseTable;
    V.onHover = showTip;
    V.onMode = m => { document.body.classList.toggle('picking', m === 'picking'); if (m !== 'picking') hideTip(); };
    V.onSeated = () => {
      document.body.classList.add('seated');
      document.body.classList.remove('picking');
      const hint = $('#lookHint'); hint.classList.remove('fade'); setTimeout(() => hint.classList.add('fade'), 4500);
      setTab(st.tab);
    };

    // admin edits in another tab show up live
    S.onChange((d, src) => {
      if (src !== 'remote') return;
      data = d;
      V.setTables(d.tables);
      renderTimes(); refreshTables(); renderMenu(); renderCart();
      toast('Restaurant info was updated');
    });
  }

  /* Graphics button: Smooth (laptops) <-> HD (strong graphics cards); reloads to apply */
  function initGraphicsButton() {
    const b = $('#gfxBtn'), Q = V.quality && V.quality();
    if (!b || !Q) return;
    b.textContent = Q.low ? 'Graphics: Smooth' : 'Graphics: HD';
    b.title = Q.low ? 'Smooth graphics – best for laptops. Click for HD detail (reloads).' : 'HD graphics. Click for smoother performance on laptops (reloads).';
    b.addEventListener('click', () => { window.AM3D.R.setQuality(Q.low ? 'high' : 'smooth'); location.reload(); });
  }

  V.bootUI = function () {
    data = S.load();
    initGraphicsButton();
    document.querySelectorAll('[data-name]').forEach(el => el.textContent = data.settings.name);
    initPicker(); initStory(); bind();
    refreshTables(); renderMenu(); renderCart();
  };
})();
