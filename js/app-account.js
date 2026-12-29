/* =========================================================
   Aram Makai – accounts, my bookings (with cancel and refund)
   and customer reviews, shown in dialogs on the home page and the 3D page.
   Any button with data-open="account", "bookings" or "reviews" opens one.
   ========================================================= */
(function () {
  const S = window.AMStore, App = window.AMApp, esc = S.esc;
  const $ = s => document.querySelector(s);
  const dlg = $('#dialog'), body = $('#dialogBody'), askDlg = $('#askDialog');
  const STATUS = { pending: 'Waiting for the restaurant', confirmed: 'Confirmed', seated: 'Seated', completed: 'Completed', cancelled: 'Cancelled' };
  const day = ts => App.fmtDate(S.today(0, ts));

  /* ---------- dialogs ---------- */
  function open(html) {
    body.innerHTML = html;
    document.body.classList.add('dialog-open');
    if (!dlg.open) dlg.showModal();
    dlg.scrollTop = 0;
    const first = body.querySelector('input:not([type=radio]), select, textarea') || dlg.querySelector('[data-close]');
    if (first && window.innerWidth > 700) first.focus({ preventScroll: true });
  }
  function close() { if (dlg.open) dlg.close(); }

  /* yes / no question; resolves true or false */
  App.ask = function (o) {
    return new Promise(res => {
      $('#askBody').innerHTML = `<h2>${esc(o.title)}</h2><p>${o.body}</p>
        <div class="actions"><button class="btn" value="no">${esc(o.no)}</button><button class="btn ${o.danger ? 'danger' : 'gold'}" value="yes">${esc(o.yes)}</button></div>`;
      askDlg.returnValue = 'no';
      const done = () => { askDlg.removeEventListener('close', done); res(askDlg.returnValue === 'yes'); };
      askDlg.addEventListener('close', done);
      askDlg.querySelectorAll('button').forEach(b => { b.onclick = () => askDlg.close(b.value); });
      askDlg.showModal();
    });
  };

  function formData(f) { return Object.fromEntries(new FormData(f).entries()); }
  function onSubmit(sel, fn) { // runs once at a time; fn returns an error message or nothing
    const f = body.querySelector(sel); if (!f) return;
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const b = f.querySelector('[type=submit]'), err = f.querySelector('.err');
      if (b.disabled) return;
      b.disabled = true; err.textContent = '';
      try { err.textContent = await fn(formData(f), f) || ''; } finally { b.disabled = false; }
    });
  }

  /* ---------- login and sign up ---------- */
  /* Booking needs an account. Runs next() now if someone is logged in, or right after they log in or sign up. */
  let afterLogin = null;
  App.withLogin = function (next) {
    if (S.currentUser()) return next();
    afterLogin = next;
    showLogin('customer');
  };

  function showLogin(side) {
    side = side || 'customer';
    const staff = side === 'staff';
    open(`<h2 id="dialogTitle">Log in</h2>
      <p class="sub">${staff ? 'For restaurant staff and the owner.' : afterLogin ? 'You need an account to book a table. Log in, or create one below.' : 'You need an account to book a table and see your bookings.'}</p>
      <div class="tabs" id="side"><button type="button" data-side="customer" class="${staff ? '' : 'on'}" aria-pressed="${!staff}">Customer</button><button type="button" data-side="staff" class="${staff ? 'on' : ''}" aria-pressed="${staff}">Staff</button></div>
      <form class="form one" id="loginF">
        <label>${staff ? 'Username' : 'Email'}<input name="login" ${staff ? '' : 'type="email"'} required maxlength="80" autocomplete="username" autocapitalize="none"></label>
        <label>Password<input name="password" type="password" required maxlength="72" autocomplete="current-password"></label>
        <div class="err" role="alert"></div>
        <button class="btn gold" type="submit">Log in</button>
      </form>
      ${staff ? '<p class="sub foot">Staff accounts are created by the owner on the admin page.</p>' : '<p class="sub foot">New here? <button type="button" class="link" id="toSignup">Create an account</button><br>Have a booking code? <button type="button" class="link" data-open="bookings">Find my booking</button></p>'}`);
    body.querySelectorAll('#side button').forEach(b => b.addEventListener('click', () => showLogin(b.dataset.side)));
    if (!staff) $('#toSignup').addEventListener('click', showSignup);
    onSubmit('#loginF', async v => {
      const r = await S.login(v.login, v.password, side);
      if (r.error) return r.error;
      if (staff) { location.href = 'admin.html'; return; }
      const me = S.currentUser(); // allergies ticked before logging in are kept, together with the saved ones
      if (App.allergies && App.allergies().length) { me.allergies = [...new Set([...(me.allergies || []), ...App.allergies()])]; S.save(); }
      signedIn(`Welcome back, ${r.user.name.split(' ')[0]}`);
    });
  }

  const allergyChecks = list => `<fieldset class="full checks-row"><legend>Food allergies</legend>${Object.entries(S.ALLERGENS).map(([k, n]) => `<label><input type="checkbox" name="al_${k}" ${list.includes(k) ? 'checked' : ''}>${n}</label>`).join('')}</fieldset>`;
  const pickedAllergies = v => Object.keys(S.ALLERGENS).filter(k => v['al_' + k]);

  function showSignup() {
    open(`<h2 id="dialogTitle">Create an account</h2>
      <p class="sub">Your account is saved in this browser on this device.</p>
      <form class="form" id="signF">
        <label>Full name<input name="name" required maxlength="60" autocomplete="name"></label>
        <label>Phone<input name="phone" maxlength="20" inputmode="tel" autocomplete="tel" placeholder="01x-xxxxxxx"></label>
        <label>Email<input name="login" type="email" required maxlength="80" autocomplete="username"></label>
        <label>Password<input name="password" type="password" required minlength="6" maxlength="72" autocomplete="new-password" placeholder="At least 6 characters"></label>
        <div class="err full" role="alert"></div>
        <button class="btn gold full" type="submit">Create account</button>
      </form>
      <p class="sub foot">Already have an account? <button type="button" class="link" id="toLogin">Log in</button></p>`);
    $('#toLogin').addEventListener('click', () => showLogin('customer'));
    onSubmit('#signF', async v => {
      const r = await S.addUser({ role: 'customer', name: v.name, login: v.login, phone: v.phone, password: v.password, allergies: App.allergies ? App.allergies() : [] }); // keeps what they already ticked on the 3D menu
      if (r.error) return r.error;
      const l = await S.login(v.login, v.password, 'customer');
      if (l.error) return l.error;
      signedIn(`Welcome, ${r.user.name.split(' ')[0]}`);
    });
  }
  function signedIn(msg) {
    const next = afterLogin; afterLogin = null;
    close(); App.accountChanged(true); App.toast(msg);
    if (next) next(); // carry on with the booking
  }

  function showProfile() {
    const me = S.currentUser(); if (!me) return showLogin();
    if (S.isStaff(me)) {
      open(`<h2 id="dialogTitle">${esc(me.name)}</h2><p class="sub">Logged in as ${me.role === 'admin' ? 'the owner' : 'staff'}.</p>
        <div class="actions"><button class="btn" id="doLogout">Log out</button><a class="btn gold" href="admin.html">Open the admin page</a></div>`);
    } else {
      open(`<h2 id="dialogTitle">My account</h2><p class="sub">${esc(me.login)}<br><button type="button" class="link" data-open="bookings">See my bookings</button></p>
        <form class="form" id="profF">
          <label>Full name<input name="name" required maxlength="60" value="${esc(me.name)}" autocomplete="name"></label>
          <label>Phone<input name="phone" maxlength="20" inputmode="tel" value="${esc(me.phone)}" autocomplete="tel"></label>
          ${allergyChecks(me.allergies || [])}
          <label>Current password<input name="old" type="password" maxlength="72" autocomplete="current-password" placeholder="Only to change it"></label>
          <label>New password<input name="password" type="password" maxlength="72" autocomplete="new-password" placeholder="Leave blank to keep"></label>
          <div class="err full" role="alert"></div>
          <div class="actions full"><button class="btn" type="button" id="doLogout">Log out</button><button class="btn gold" type="submit">Save changes</button></div>
        </form>`);
      onSubmit('#profF', async v => {
        const u = S.currentUser(); if (!u) return 'You have been logged out.';
        if (v.name.trim().length < 2) return 'Please enter your name.';
        if (v.password) {
          if (v.password.length < 6) return 'The new password must be at least 6 characters.';
          if (!await S.checkPassword(u, v.old || '')) return 'The current password is not right.';
          await S.setPassword(u, v.password);
        }
        Object.assign(u, { name: v.name.trim(), phone: v.phone.trim(), allergies: pickedAllergies(v) });
        S.save(); signedIn('Account saved');
      });
    }
    $('#doLogout').addEventListener('click', () => { S.logout(); close(); App.accountChanged(true); App.toast('You are logged out'); });
  }

  /* ---------- my bookings ---------- */
  function refundLine(r) {
    const i = S.cancelInfo(r);
    if (r.status === 'cancelled') {
      const f = r.refund || { amount: 0, status: 'none' };
      const when = r.cancelledAt ? ` on ${day(r.cancelledAt)}` : '', who = r.cancelledBy === 'staff' ? 'Cancelled by the restaurant' : 'Cancelled';
      return who + when + '. ' + (f.status === 'done' ? `${S.money(f.amount)} was refunded.` : f.status === 'due' ? `Full refund of ${S.money(f.amount)} is being processed.` : i.paid ? 'Cancelled after the refund window, so no refund.' : 'Nothing had been paid, so there is no refund.');
    }
    if (!i.canCancel) return '';
    if (!i.paid) return 'You pay at the restaurant, so you can cancel free of charge any time before your visit.';
    return i.inWindow ? (S.diningTime(r) <= i.deadline ? 'Full refund if you cancel before your visit.' : `Full refund if you cancel by ${day(i.deadline)}. After that you can still cancel, without a refund.`) : `The ${i.days}-day refund window ended on ${day(i.deadline)}. You can still cancel, without a refund.`;
  }
  const canReview = r => r.status !== 'cancelled' && (r.status === 'completed' || r.status === 'seated' || S.diningTime(r) < Date.now()) && !S.load().feedback.some(f => f.bookingId === r.id);

  function card(r) {
    const t = S.table(r.tableId), f = t && S.floor(t.floor), line = refundLine(r);
    const items = (r.lines || []).map(l => { const o = l.kind === 'set' ? S.set(l.id) : S.item(l.id); return `${l.qty} × ${esc(l.name || (o ? (l.kind === 'set' ? 'Set ' + o.code + ' ' + o.name : o.name) : 'Item'))}`; }).join(', ');
    return `<article class="booking" data-id="${esc(r.id)}">
      <header><b>${esc(r.id)}</b><span class="state-tag ${esc(r.status)}">${STATUS[r.status] || esc(r.status)}</span></header>
      <dl>
        <div><dt>Dining date</dt><dd>${App.fmtDate(r.date)}, ${esc(r.time)}</dd></div>
        <div><dt>Booked on</dt><dd>${day(r.createdAt)}</dd></div>
        <div><dt>Table</dt><dd>${t ? esc(t.name) + ', ' + esc(f.name) : 'To be confirmed'}</dd></div>
        <div><dt>Guests</dt><dd>${+r.guests || 1}</dd></div>
        <div><dt>Total</dt><dd>${S.money(r.total)}, ${esc((r.payment || '').toLowerCase())}</dd></div>
        <div><dt>Order</dt><dd>${items || 'Table only'}</dd></div>
        ${(r.allergies || []).length ? `<div><dt>Allergies</dt><dd>${esc(S.allergenNames(r.allergies).join(', '))}</dd></div>` : ''}
      </dl>
      ${line ? `<p class="refund">${esc(line)}</p>` : ''}
      <div class="actions">${canReview(r) ? '<button class="btn" data-review>Write a review</button>' : ''}${S.cancelInfo(r).canCancel ? '<button class="btn danger" data-cancel>Cancel booking</button>' : ''}</div>
    </article>`;
  }

  let found = null; // booking a guest looked up with code + phone
  function showBookings() {
    const me = S.currentUser(), mine = me && !S.isStaff(me) ? S.load().reservations.filter(r => r.userId === me.id).sort((a, b) => b.createdAt - a.createdAt) : null;
    const hit = found && S.load().reservations.find(r => r.id === found);
    open(`<h2 id="dialogTitle">My bookings</h2>
      ${mine ? (mine.length ? `<div class="bookings">${mine.map(card).join('')}</div>` : '<p class="sub">You have no bookings yet. Pick a table to make one.</p>') : ''}
      ${mine && mine.length ? '<h3>Find another booking</h3>' : ''}
      <p class="sub">${mine ? 'Have another booking code? Enter it with the phone number you used.' : 'Enter your booking code and the phone number you used, or <button type="button" class="link" id="toLogin">log in</button> to see all your bookings.'}</p>
      <form class="form lookup" id="findF">
        <label>Booking code<input name="code" required maxlength="12" placeholder="AM-XXXXX" autocapitalize="characters" autocomplete="off"></label>
        <label>Phone<input name="phone" required maxlength="20" inputmode="tel" autocomplete="tel"></label>
        <button class="btn gold" type="submit">Find</button>
        <div class="err full" role="alert"></div>
      </form>
      ${hit && !(mine || []).includes(hit) ? `<div class="bookings">${card(hit)}</div>` : ''}`);
    if ($('#toLogin')) $('#toLogin').addEventListener('click', () => showLogin('customer'));
    onSubmit('#findF', v => {
      const digits = p => String(p).replace(/\D/g, ''), code = v.code.trim().toUpperCase().replace(/^(AM-?)?/, 'AM-');
      const r = S.load().reservations.find(x => x.id === code && digits(x.phone) === digits(v.phone));
      if (!r) return 'No booking matches that code and phone number.';
      found = r.id; showBookings();
      const el = body.querySelector(`[data-id="${r.id}"]`); if (el) el.scrollIntoView({ block: 'nearest' });
    });
    body.querySelectorAll('.booking').forEach(el => {
      const c = el.querySelector('[data-cancel]'), w = el.querySelector('[data-review]');
      if (c) c.addEventListener('click', () => cancel(el.dataset.id));
      if (w) w.addEventListener('click', () => showReviews(el.dataset.id));
    });
  }

  async function cancel(id) {
    const r = S.load().reservations.find(x => x.id === id); if (!r) return;
    const i = S.cancelInfo(r);
    const text = !i.paid ? 'Nothing has been paid yet, so there is nothing to refund.'
      : i.inWindow ? `You booked on ${day(r.createdAt)}, which is within ${i.days} days, so you get a full refund of <b>${S.money(r.total)}</b>.`
        : `The ${i.days}-day refund window ended on ${day(i.deadline)}, so <b>${S.money(r.total)}</b> will not be refunded.`;
    const ok = await App.ask({ title: 'Cancel this booking?', body: `${App.fmtDate(r.date)} at ${esc(r.time)}. ${text} The table is released to other guests.`, yes: 'Cancel booking', no: 'Keep booking', danger: true });
    if (!ok) return;
    const done = S.cancelBooking(id, 'customer');
    if (App.bookingsChanged) App.bookingsChanged();
    showBookings();
    if (!done) body.querySelector('.err').textContent = 'This booking can no longer be cancelled here. Please call the restaurant.';
  }

  /* ---------- reviews ---------- */
  const stars = n => `<span class="stars" role="img" aria-label="${n} out of 5 stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;
  function showReviews(bookingId, thanks) {
    const all = S.load().feedback, pub = all.filter(f => f.status === 'published').sort((a, b) => b.createdAt - a.createdAt);
    const avg = pub.length ? pub.reduce((a, f) => a + f.rating, 0) / pub.length : 0, me = S.currentUser();
    open(`<h2 id="dialogTitle">Reviews</h2>
      <p class="sub">${pub.length ? `${stars(Math.round(avg))} ${avg.toFixed(1)} from ${pub.length} review${pub.length > 1 ? 's' : ''}` : 'No reviews yet. Be the first to tell us how it was.'}</p>
      ${thanks ? '<div class="notice good"><b>Thank you</b>The restaurant reads every review before it appears here.</div>' : `
      <form class="form" id="revF">
        <fieldset class="full rate"><legend>${bookingId ? 'Your visit, booking ' + esc(bookingId) : 'Your visit'}</legend>${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="rating" value="${n}" required aria-label="${n} star${n > 1 ? 's' : ''}"><span>★</span></label>`).join('')}</fieldset>
        <label class="full">What did you like, or what can we do better?<textarea name="comment" required minlength="3" maxlength="600"></textarea></label>
        <label>Name shown<input name="name" required maxlength="40" value="${esc(me && !S.isStaff(me) ? me.name : '')}" autocomplete="name"></label>
        <button class="btn gold" type="submit">Send review</button>
        <div class="err full" role="alert"></div>
      </form>`}
      <div class="reviews">${pub.map(f => `<article><header>${stars(f.rating)}<b>${esc(f.name)}</b><small>${day(f.createdAt)}</small></header><p>${esc(f.comment)}</p>${f.reply ? `<p class="reply"><b>Aram Makai replied</b>${esc(f.reply)}</p>` : ''}</article>`).join('')}</div>`);
    const rate = body.querySelector('.rate');
    if (rate) rate.addEventListener('change', () => { const v = +rate.querySelector('input:checked').value; rate.querySelectorAll('label').forEach((l, i) => l.classList.toggle('on', i < v)); });
    onSubmit('#revF', v => {
      const rating = Math.max(1, Math.min(5, +v.rating || 0)), comment = v.comment.trim(), name = v.name.trim();
      if (!v.rating) return 'Please choose a star rating.';
      if (comment.length < 3 || !name) return 'Please add a few words and your name.';
      S.load().feedback.push({ id: S.uid('F-') + Date.now().toString(36), userId: me ? me.id : null, bookingId: bookingId || null, name, rating, comment, reply: '', status: 'new', createdAt: Date.now() });
      S.save(); showReviews(null, true);
    });
  }

  /* ---------- header ---------- */
  App.accountChanged = function (applyAllergies) {
    const me = S.currentUser();
    $('#navAccount').textContent = me ? me.name.split(' ')[0] : 'Log in';
    if (applyAllergies && App.setAllergies) App.setAllergies(me ? me.allergies : []);
  };

  App.initAccount = function () {
    dlg.addEventListener('close', () => { document.body.classList.remove('dialog-open'); afterLogin = null; });
    [dlg, askDlg].forEach(d => d.addEventListener('mousedown', e => { // click outside closes
      if (e.target !== d) return;
      const r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close('no');
    }));
    dlg.querySelector('[data-close]').addEventListener('click', close);
    const show = { account: () => S.currentUser() ? showProfile() : showLogin(), bookings: showBookings, reviews: () => showReviews() };
    document.addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) { e.preventDefault(); show[b.dataset.open](); } });
    document.addEventListener('click', e => { // the Book now! links
      const a = e.target.closest('a[data-book]');
      if (a && !S.currentUser()) { e.preventDefault(); App.withLogin(() => { location.href = a.href; }); }
    });
    const linked = location.hash.slice(1); // such as index.html#bookings
    if (Object.prototype.hasOwnProperty.call(show, linked)) show[linked]();
    App.accountChanged(!!S.currentUser());
  };
})();
