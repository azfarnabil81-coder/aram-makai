/* =========================================================
   Aram Makai – customer UI: table picker, menu, cart, checkout
   ========================================================= */
(function () {
  const S = window.AMStore, V = window.AMView, esc = S.esc;
  const $ = s => document.querySelector(s);
  const COURSES = S.COURSES, MEAL = COURSES.slice(0, 3); // appetizer, main dish, dessert

  const st = {
    date: S.today(0), time: '19:00', guests: 2,
    tableId: null, tab: 'western', setCuisine: 'western', preview: null,
    floor: null, allergies: [], cart: []
  };
  let data = S.load();

  /* ---------- helpers ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
  }
  const fmtDate = S.fmtDate;
  const PHOTOS = window.AMPhotos || {}; // real dish photos, listed in js/photos.js

  /* closed days, and today's times that have already gone by, cannot be booked */
  function slotOpen(date, time) { return S.slotsOn(date).includes(time) && S.diningTime({ date, time }) > Date.now(); }
  function fixDate() {
    const first = S.slotsOn(S.today(0)).some(s => slotOpen(S.today(0), s)) ? S.today(0) : S.nextOpenDay(S.today(1));
    if (!st.date || st.date < first) st.date = first;
    if (!S.isOpenOn(st.date)) {
      const closed = S.DAYS[new Date(st.date + 'T00:00').getDay()]; st.date = S.nextOpenDay(st.date);
      toast(`We are closed on ${closed}s. Showing ${fmtDate(st.date)} instead.`);
    }
    $('#fDate').min = first; $('#fDate').value = st.date;
  }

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
    fixDate(); renderTimes();
    guests.innerHTML = Array.from({ length: 10 }, (_, i) => `<option value="${i + 1}">${i + 1} ${i ? 'guests' : 'guest'}</option>`).join('');
    guests.value = st.guests;
    date.addEventListener('change', () => { st.date = date.value; fixDate(); renderTimes(); refreshTables(); });
    time.addEventListener('change', () => { st.time = time.value; refreshTables(); });
    guests.addEventListener('change', () => { st.guests = +guests.value; refreshTables(); });
  }
  function renderTimes() {
    const time = $('#fTime');
    const slots = S.slotsOn(st.date); // Friday has morning times too
    const open = slots.filter(s => slotOpen(st.date, s));
    if (!open.includes(st.time)) st.time = open.includes('19:00') ? '19:00' : open[0] || slots[0] || '19:00';
    time.innerHTML = slots.map(s => `<option value="${s}" ${s === st.time ? 'selected' : ''} ${open.includes(s) ? '' : 'disabled'}>${s}</option>`).join('');
  }

  function refreshTables() {
    const map = {};
    data.tables.forEach(t => map[t.id] = tableState(t));
    V.setStates(map);
    if (!S.floor(st.floor)) st.floor = data.floors[0].id;
    const here = data.tables.filter(t => t.floor === st.floor), freeOn = id => data.tables.filter(t => t.floor === id && map[t.id] === 'free').length;
    $('#floorTabs').classList.toggle('hidden', data.floors.length < 2);
    $('#floorTabs').innerHTML = data.floors.map(f => `<button type="button" data-floor="${esc(f.id)}" class="${f.id === st.floor ? 'on' : ''}" aria-pressed="${f.id === st.floor}">${esc(f.name)}<small>${freeOn(f.id)} free</small></button>`).join('');
    $('#tableList').innerHTML = here.map(t => {
      const s = map[t.id];
      return `<button class="table-card" data-id="${t.id}" ${s === 'free' ? '' : 'disabled'}>
        <span><b>${esc(t.name)}</b><small>${t.seats} seats · ${esc(t.zone)} · ${esc(t.shape)}</small></span>
        <span class="state"><i class="dot ${s}"></i>${STATE_TXT[s]}</span></button>`;
    }).join('') || '<p class="empty">No tables on this floor yet.</p>';
    $('#pickerSub').textContent = `${freeOn(st.floor)} of ${here.length} tables free on the ${S.floor(st.floor).name} · ${fmtDate(st.date)}, ${st.time}`;
  }
  function pickFloor(id) { st.floor = id; V.showFloor(id); refreshTables(); }

  function chooseTable(id) { window.AMApp.withLogin(() => sitDown(id)); } // log in first, then sit
  function sitDown(id) {
    const t = S.table(id); if (!t) return;
    const s = tableState(t);
    if (s !== 'free') { toast(`${t.name} is ${STATE_TXT[s].toLowerCase()} for ${st.time}. Try another table or time.`); return; }
    st.tableId = id;
    document.body.classList.add('locked');
    hideTip();
    V.sitAt(id);
    $('#seatName').textContent = t.name;
    $('#seatMeta').textContent = `${S.floor(t.floor).name} · ${t.zone} · ${t.seats} seats · ${fmtDate(st.date)}, ${st.time} · ${st.guests} pax`;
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
    renderMenu(); menuScroller().scrollTop = 0;
  }

  /* ---------- allergies ---------- */
  const lower = keys => S.allergenNames(keys).map(n => n.toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' and $1');
  const clash = (kind, id) => S.allergensOf(kind, id).keys.filter(k => st.allergies.includes(k));
  function allergenLine(kind, id) {
    const a = S.allergensOf(kind, id), hit = clash(kind, id);
    if (hit.length) return `<div class="contains hit"><b>Allergy warning</b> Contains ${esc(lower(hit))}${a.keys.length > hit.length ? '. Also contains ' + esc(lower(a.keys.filter(k => !hit.includes(k)))) : ''}</div>`;
    const ask = a.known ? '' : a.keys.length ? '. Ask our staff about the rest' : 'Ask our staff about allergens';
    return `<div class="contains">${a.keys.length ? 'Contains ' + esc(lower(a.keys)) : ''}${ask}${a.known && !a.keys.length ? 'No common allergens' : ''}</div>`;
  }
  function renderAllergies() {
    $('#allergyBtn').textContent = st.allergies.length ? 'My allergies: ' + S.allergenNames(st.allergies).join(', ') : 'Do you have food allergies?';
    $('#allergyBtn').classList.toggle('on', st.allergies.length > 0);
    $('#allergyPick').innerHTML = Object.entries(S.ALLERGENS).map(([k, n]) => `<button type="button" data-allergen="${k}" aria-pressed="${st.allergies.includes(k)}">${n}</button>`).join('');
  }
  function toggleAllergy(k) {
    st.allergies = st.allergies.includes(k) ? st.allergies.filter(x => x !== k) : st.allergies.concat(k);
    const me = S.currentUser(); if (me) { me.allergies = st.allergies.slice(); S.save(); }
    renderAllergies(); renderMenu();
  }

  function qtyOf(kind, id) { const l = st.cart.find(c => c.kind === kind && c.id === id); return l ? l.qty : 0; }
  function addBtn(kind, id) {
    const q = qtyOf(kind, id);
    if (!q) return `<button class="btn gold add" data-add="${kind}:${id}">+ Add</button>`;
    return `<span class="qty"><button data-dec="${kind}:${id}">−</button><b>${q}</b><button data-add="${kind}:${id}">+</button></span>`;
  }

  const priceTag = i => S.money(i.price) + (i.unit ? `<small>per ${esc(i.unit)}</small>` : '');

  /* the course buttons: jump to a course, and see which part of a 3-course meal is still missing */
  function renderCourses() {
    const chosen = c => st.cart.reduce((n, l) => n + (l.kind === 'item' && (S.item(l.id) || {}).course === c ? l.qty : 0), 0);
    const nav = $('#courseNav'), done = MEAL.filter(chosen).length;
    nav.classList.toggle('hidden', st.tab === 'sets');
    nav.innerHTML = `<p>${done === 3 ? 'Your 3-course meal is complete.' : done ? `3-course meal: ${done} of 3 chosen` : 'Make it a 3-course meal: appetizer, main dish, dessert'}</p><div>` +
      COURSES.map(c => `<button type="button" data-course="${esc(c)}" class="${chosen(c) ? 'has' : ''}">${esc(c)}${chosen(c) ? `<b>${chosen(c)}</b>` : ''}</button>`).join('') + '</div>';
  }

  /* on phones the whole panel scrolls, on bigger screens only the list */
  const menuScroller = () => getComputedStyle($('#menuList')).overflowY === 'visible' ? $('#menuPanel') : $('#menuList');

  function renderMenu() {
    const list = $('#menuList');
    renderCourses();
    if (st.tab === 'sets') {
      document.querySelectorAll('#setTabs button').forEach(b => b.classList.toggle('on', b.dataset.c === st.setCuisine));
      const sets = data.sets.filter(s => s.cuisine === st.setCuisine).sort((a, b) => a.code.localeCompare(b.code));
      list.innerHTML = sets.map(s => {
        const chips = s.items.map(id => S.item(id)).filter(Boolean).map(i => `<span>${esc(i.name)}</span>`).join('');
        return `<div class="dish ${st.preview === 'set:' + s.id ? 'on' : ''} ${clash('set', s.id).length ? 'warn' : ''}" data-preview="set:${s.id}">
          <b><span class="set-code">${esc(s.code)}</span>Set ${esc(s.code)} · ${esc(s.name)}</b><span class="price">${S.money(s.price)}</span>
          <p>${esc(s.desc)}</p><div class="set-items">${chips}</div>${allergenLine('set', s.id)}
          <div class="row"><span class="tag">${s.cuisine === 'western' ? 'Western set' : 'Local set'}</span>${addBtn('set', s.id)}</div></div>`;
      }).join('') || '<p class="empty">No sets yet.</p>';
      return;
    }
    const items = data.menu.filter(m => m.cuisine === st.tab && m.available !== false);
    const order = COURSES.concat([...new Set(items.map(i => i.course))].filter(c => !COURSES.includes(c)));
    list.innerHTML = order.map(course => {
      const its = items.filter(i => i.course === course);
      if (!its.length) return '';
      return `<div class="course-title" data-title="${esc(course)}">${esc(course)}</div>` + its.map(i => `
        <div class="dish ${PHOTOS[i.id] ? 'pic' : ''} ${st.preview === 'item:' + i.id ? 'on' : ''} ${clash('item', i.id).length ? 'warn' : ''}" data-preview="item:${i.id}">
          ${PHOTOS[i.id] ? `<img src="assets/dishes/${i.id}.webp" width="84" height="84" loading="lazy" decoding="async" alt="">` : ''}<b>${esc(i.name)}</b><span class="price">${priceTag(i)}</span>
          <p>${esc(i.desc)}</p>${allergenLine('item', i.id)}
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
      cap.innerHTML = `<b>${esc(i.name)}</b><span>${S.money(i.price)}${i.unit ? ' per ' + esc(i.unit) : ''} · ${i.cuisine === 'western' ? 'Western' : 'Sarawak local'}</span>`;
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
  function nameOf(l) { if (l.kind === 'set') { const s = S.set(l.id); return s ? `Set ${s.code} – ${s.name} (${s.cuisine === 'western' ? 'Western' : 'Local'})` : 'Set'; } const i = S.item(l.id); return i ? i.name + (i.unit ? ` (${i.unit})` : '') : 'Item'; }
  function subtotal() { return st.cart.reduce((a, l) => a + priceOf(l) * l.qty, 0); }

  async function changeQty(kind, id, d) {
    let l = st.cart.find(c => c.kind === kind && c.id === id);
    const hit = d > 0 && !l ? clash(kind, id) : [];
    if (hit.length) {
      const ok = await window.AMApp.ask({ title: 'Allergy warning', body: `<b>${esc(nameOf({ kind, id }))}</b> contains <b>${esc(lower(hit))}</b>. You told us you are allergic to that.`, yes: 'Add anyway', no: 'Do not add', danger: true });
      if (!ok) return;
      l = st.cart.find(c => c.kind === kind && c.id === id);
    }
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
    if (!S.currentUser()) return window.AMApp.withLogin(openCheckout); // logged out while sitting
    const sub = subtotal(), tot = S.totals(sub), cfg = data.settings, me = S.currentUser();
    const val = v => v ? ` value="${esc(v)}"` : '', risky = st.cart.filter(l => clash(l.kind, l.id).length);
    const lines = st.cart.map(l => `<div class="sum-line"><span>${l.qty} × ${esc(nameOf(l))}</span><span>${S.money(priceOf(l) * l.qty)}</span></div>`).join('') || '<p class="empty">Table reservation only (no pre-order).</p>';
    $('#checkoutBody').innerHTML = `
      <h2>Confirm your reservation</h2>
      <p class="sub">Aram Makai · ${esc(cfg.address)}<br>${esc(S.hoursText())}</p>
      <div class="checkout-grid">
        <form class="form" id="coForm" autocomplete="on">
          <div class="section-label">Your details</div>
          <label>Full name *<input name="name" required maxlength="60" autocomplete="name"${val(me && !S.isStaff(me) && me.name)}></label>
          <label>Phone *<input name="phone" required maxlength="20" inputmode="tel" autocomplete="tel" placeholder="01x-xxxxxxx"${val(me && me.phone)}></label>
          <label class="full">Email<input name="email" type="email" maxlength="80" autocomplete="email"${val(me && !S.isStaff(me) && me.login)}></label>
          <label>Guests<select name="guests">${Array.from({ length: t.seats }, (_, i) => `<option ${i + 1 === Math.min(st.guests, t.seats) ? 'selected' : ''}>${i + 1}</option>`).join('')}</select></label>
          <label>Occasion<select name="occasion"><option>None</option><option>Birthday</option><option>Anniversary</option><option>Business</option><option>Family gathering</option></select></label>
          <label class="full">Special requests<textarea name="notes" maxlength="300" placeholder="High chair, cake message, other allergies…"></textarea></label>
          ${risky.length ? `<div class="notice bad full"><b>Allergy warning</b>${risky.map(l => `${esc(nameOf(l))} contains ${esc(lower(clash(l.kind, l.id)))}.`).join('<br>')}</div>` : ''}
          ${st.allergies.length ? `<div class="notice full"><b>Sent to the kitchen</b>Allergies: ${esc(S.allergenNames(st.allergies).join(', '))}</div>` : ''}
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
            <div><small>Table</small>${esc(t.name)}</div><div><small>Floor</small>${esc(S.floor(t.floor).name)}, ${esc(t.zone)}</div>
            <div><small>Date</small>${fmtDate(st.date)}</div><div><small>Time</small>${esc(st.time)}</div>
          </div>
          ${lines}
          <div class="sum-line muted"><span>Subtotal</span><span>${S.money(tot.subtotal)}</span></div>
          <div class="sum-line muted"><span>Service charge (${cfg.serviceCharge}%)</span><span>${S.money(tot.service)}</span></div>
          <div class="sum-line muted"><span>SST (${cfg.sst}%)</span><span>${S.money(tot.tax)}</span></div>
          <div class="sum-line total"><span>Total</span><span>${S.money(tot.total)}</span></div>
          <p class="sub" style="margin-top:10px">Tables are held for 15 minutes after your booking time. Cancel within ${cfg.refundDays} days of booking, before your visit, for a full refund.</p>
          <div class="err" id="coErr"></div>
          <button class="btn gold" style="width:100%;padding:14px" id="coConfirm">Confirm reservation</button>
        </div>
      </div>`;
    $('#checkout').classList.remove('hidden');
    $('#coConfirm').addEventListener('click', confirmBooking);
  }

  function confirmBooking() {
    if (!S.currentUser()) return window.AMApp.withLogin(confirmBooking);
    const f = $('#coForm'), err = $('#coErr');
    const v = Object.fromEntries(new FormData(f).entries());
    if (!v.name || v.name.trim().length < 2) { err.textContent = 'Please enter your name.'; return; }
    if (!/^[0-9+\-\s]{8,20}$/.test(v.phone || '')) { err.textContent = 'Please enter a valid phone number.'; return; }
    S.refresh(); data = S.load();
    const tb = S.table(st.tableId), me = S.currentUser();
    if (!tb || tb.status === 'closed') { err.textContent = 'Sorry, this table is no longer available. Please choose another.'; return; }
    if (!S.isOpenOn(st.date)) { err.textContent = 'Sorry, we are closed on that day. Please choose another date.'; return; }
    if (!slotOpen(st.date, st.time)) { err.textContent = 'That time is no longer available. Please choose another one.'; return; }
    if (S.bookingFor(st.tableId, st.date, st.time)) { err.textContent = 'Sorry, this table was just booked. Please choose another.'; return; }
    const sub = subtotal(), tot = S.totals(sub);
    const r = {
      id: S.uid('AM-'), tableId: st.tableId, name: v.name.trim(), phone: v.phone.trim(), email: (v.email || '').trim(),
      guests: +v.guests || st.guests, date: st.date, time: st.time,
      notes: [v.occasion && v.occasion !== 'None' ? v.occasion : '', (v.notes || '').trim()].filter(Boolean).join(' – '),
      lines: st.cart.map(l => ({ kind: l.kind, id: l.id, qty: l.qty, name: nameOf(l), price: priceOf(l) })),
      allergies: st.allergies.slice(), userId: me && !S.isStaff(me) ? me.id : null, paid: v.pay !== 'Pay at restaurant',
      subtotal: tot.subtotal, total: tot.total, payment: v.pay, status: v.pay === 'Pay at restaurant' ? 'pending' : 'confirmed', createdAt: Date.now()
    };
    data.reservations.push(r);
    S.save(data);
    const t = S.table(st.tableId), info = S.cancelInfo(r);
    $('#checkoutBody').innerHTML = `
      <div class="success">
        <div class="tick">✓</div>
        <h2>See you at Aram Makai!</h2>
        <p class="sub">Your booking code</p>
        <div class="code">${esc(r.id)}</div>
        <p class="sub">${esc(t ? t.name + ', ' + S.floor(t.floor).name : '')} · ${fmtDate(r.date)} at ${esc(r.time)} · ${r.guests} guest${r.guests > 1 ? 's' : ''} · ${S.money(r.total)}<br>${esc(r.payment)}</p>
        <p class="sub">You can cancel under <button type="button" class="link" data-open="bookings">My bookings</button> any time before your visit${!r.paid ? '' : S.diningTime(r) <= info.deadline ? ' and get a full refund' : `. You get a full refund until ${fmtDate(S.today(0, info.deadline))}`}.${r.userId ? '' : ' Keep this code: you need it with your phone number to find the booking.'}</p>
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
    const toTables = smooth => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    $('#navBook').addEventListener('click', e => { e.preventDefault(); window.AMApp.withLogin(() => toTables(true)); });
    if (location.hash === '#tables') toTables(); // links from the home page
  }

  /* ---------- wire everything ---------- */
  function bind() {
    const nav = $('#topnav'), tog = $('#navToggle'), setNav = on => { nav.classList.toggle('open', on); tog.setAttribute('aria-expanded', on); };
    tog.addEventListener('click', () => setNav(!nav.classList.contains('open')));
    nav.addEventListener('click', e => { if (e.target.closest('.pill')) setNav(false); });
    $('#tableList').addEventListener('click', e => { const c = e.target.closest('.table-card'); if (c && !c.disabled) chooseTable(c.dataset.id); });
    $('#tableList').addEventListener('mouseover', e => { const c = e.target.closest('.table-card'); V.highlight(c ? c.dataset.id : null); });
    $('#tableList').addEventListener('mouseleave', () => V.highlight(null));
    $('#floorTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) pickFloor(b.dataset.floor); });
    $('#allergyBtn').addEventListener('click', () => { const open = $('#allergyPick').classList.toggle('hidden') === false; $('#allergyBtn').setAttribute('aria-expanded', open); });
    $('#allergyPick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) toggleAllergy(b.dataset.allergen); });
    $('#menuTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTab(b.dataset.tab); });
    $('#setTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { st.setCuisine = b.dataset.c; menuScroller().scrollTop = 0; renderMenu(); } });
    $('#courseNav').addEventListener('click', e => {
      const b = e.target.closest('button'), box = menuScroller(); if (!b) return;
      const title = [...document.querySelectorAll('#menuList .course-title')].find(t => t.dataset.title === b.dataset.course);
      const covered = box.id === 'menuPanel' ? $('#courseNav').offsetHeight : 0;
      if (title) box.scrollTo({ top: box.scrollTop + title.getBoundingClientRect().top - box.getBoundingClientRect().top - covered - 8, behavior: 'smooth' });
    });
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
    document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#dialog').open || $('#askDialog').open) return; if (!$('#checkout').classList.contains('hidden')) closeCheckout(); else if (document.body.classList.contains('seated')) standUp(); } });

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
    let layoutKey = JSON.stringify([data.floors, data.tables]), infoKey = layoutKey + JSON.stringify([data.menu, data.sets, data.settings]);
    S.onChange((d, src) => {
      if (src !== 'remote') return;
      data = d;
      const layout = JSON.stringify([d.floors, d.tables]), info = layout + JSON.stringify([d.menu, d.sets, d.settings]);
      if (info === infoKey) { refreshTables(); return; } // only bookings, users or reviews changed
      infoKey = info;
      const gone = st.tableId && !S.table(st.tableId); // the owner removed the table this guest is sitting at
      if (layout !== layoutKey) { layoutKey = layout; V.setLayout(d); V.showFloor(st.floor = V.getFloor()); }
      if (gone) {
        st.tableId = null; st.preview = null; justBooked = false;
        $('#checkout').classList.add('hidden'); $('#dishCaption').classList.add('hide');
        document.body.classList.remove('seated', 'locked');
      }
      fixDate(); renderTimes(); refreshTables(); renderMenu(); renderCart(); window.AMApp.accountChanged();
      toast(gone ? 'That table was removed. Please pick another one.' : 'Restaurant info was updated');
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

  /* shared with js/app-account.js */
  window.AMApp = {
    toast, fmtDate, lower,
    allergies: () => st.allergies.slice(),
    setAllergies(list) { st.allergies = (list || []).slice(); renderAllergies(); renderMenu(); },
    bookingsChanged() { data = S.load(); refreshTables(); }
  };

  V.bootUI = function () {
    data = S.load();
    initGraphicsButton();
    document.querySelectorAll('[data-name]').forEach(el => el.textContent = data.settings.name);
    initPicker(); initStory(); bind();
    st.floor = V.getFloor();
    refreshTables(); renderAllergies(); renderMenu(); renderCart();
    window.AMApp.initAccount();
  };
})();
