/* =========================================================
   Aram Makai – admin core: login, navigation, dashboard,
   reservations. Other pages live in admin-pages.js.
   ========================================================= */
(function () {
  const S = window.AMStore, esc = S.esc;
  const $ = s => document.querySelector(s);
  const A = (window.AMAdmin = { pages: {}, current: 'dash' });
  const STATUSES = ['pending', 'confirmed', 'seated', 'completed', 'cancelled'];

  let toastTimer;
  A.toast = function (msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  };
  A.data = () => S.load();
  A.save = (msg) => { S.save(); if (msg) A.toast(msg); };
  A.fmtDate = d => { try { return new Date(d + 'T00:00').toLocaleDateString('en-MY', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return d; } };
  A.lineText = l => {
    if (l.name) return `${l.qty}× ${l.name}`;
    const o = l.kind === 'set' ? S.set(l.id) : S.item(l.id);
    return `${l.qty}× ${o ? (l.kind === 'set' ? 'Set ' + o.code + ' ' + o.name : o.name) : l.id}`;
  };

  /* ---------- login ---------- */
  function showApp() { $('#login').classList.add('hidden'); $('#shell').classList.remove('hidden'); go(A.current); }
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const st = S.load().settings, pw = $('#pin').value;
    const ok = st.adminHash ? (await S.hashPassword(pw)) === st.adminHash : pw === String(st.adminPin);
    if (ok) { sessionStorage.setItem('amAdmin', '1'); showApp(); }
    else { $('#loginErr').textContent = 'Wrong password.'; $('#pin').value = ''; }
  });
  $('#logout').addEventListener('click', () => { sessionStorage.removeItem('amAdmin'); location.reload(); });

  /* ---------- navigation ---------- */
  function go(page) {
    A.current = page;
    document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.page === page));
    const fn = A.pages[page];
    $('#page').innerHTML = '';
    if (fn) fn($('#page'));
    window.scrollTo(0, 0);
  }
  A.go = go;
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(b.dataset.page); });

  // bookings made on the customer site in another tab appear live
  S.onChange((d, src) => { if (src === 'remote' && !$('#shell').classList.contains('hidden') && (A.current === 'dash' || A.current === 'res')) go(A.current); });

  /* ---------- dashboard ---------- */
  A.pages.dash = function (el) {
    const d = A.data(), today = S.today(0);
    const active = d.reservations.filter(r => r.status !== 'cancelled');
    const todays = active.filter(r => r.date === today).sort((a, b) => S.toMin(a.time) - S.toMin(b.time));
    const upcoming = active.filter(r => r.date >= today && r.status !== 'completed');
    const guests = todays.reduce((a, r) => a + (+r.guests || 0), 0);
    const revenue = active.filter(r => r.date === today).reduce((a, r) => a + (+r.total || 0), 0);
    const pending = d.reservations.filter(r => r.status === 'pending').length;
    el.innerHTML = `
      <div class="page-head"><div><h1>Good evening</h1><p>${A.fmtDate(today)} · ${esc(d.settings.openHours)}</p></div>
        <div class="toolbar"><button class="btn" onclick="AMAdmin.go('res')">All reservations</button></div></div>
      <div class="stats">
        <div class="panel stat"><small>Bookings today</small><b>${todays.length}</b></div>
        <div class="panel stat"><small>Guests today</small><b>${guests}</b></div>
        <div class="panel stat"><small>Pre-orders today</small><b>${S.money(revenue)}</b></div>
        <div class="panel stat"><small>Awaiting confirm</small><b>${pending}</b></div>
      </div>
      <div class="panel card"><h3>Tonight’s tables</h3>${resTable(todays, true)}</div>
      <div class="panel card"><h3>Coming up</h3>${resTable(upcoming.filter(r => r.date > today).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).slice(0, 8), true)}</div>`;
    wireRes(el);
  };

  /* ---------- reservations ---------- */
  let filt = { q: '', date: '', status: '' };
  A.pages.res = function (el) {
    const d = A.data();
    let list = d.reservations.slice().sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));
    if (filt.date) list = list.filter(r => r.date === filt.date);
    if (filt.status) list = list.filter(r => r.status === filt.status);
    if (filt.q) { const q = filt.q.toLowerCase(); list = list.filter(r => (r.id + r.name + r.phone + (r.email || '')).toLowerCase().includes(q)); }
    el.innerHTML = `
      <div class="page-head"><div><h1>Reservations</h1><p>${d.reservations.length} total · change table, status or remove a booking</p></div>
        <div class="toolbar">
          <input type="search" id="rq" placeholder="Search name, phone, code" value="${esc(filt.q)}">
          <input type="date" id="rd" value="${esc(filt.date)}">
          <select id="rs"><option value="">All statuses</option>${STATUSES.map(s => `<option ${filt.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <button class="btn sm" id="rclear">Clear</button>
        </div></div>
      <div class="panel card">${resTable(list, false)}</div>`;
    $('#rq').addEventListener('input', e => { filt.q = e.target.value; rerenderKeepFocus('#rq'); });
    $('#rd').addEventListener('change', e => { filt.date = e.target.value; go('res'); });
    $('#rs').addEventListener('change', e => { filt.status = e.target.value; go('res'); });
    $('#rclear').addEventListener('click', () => { filt = { q: '', date: '', status: '' }; go('res'); });
    wireRes(el);
  };
  function rerenderKeepFocus(sel) {
    const pos = $(sel).selectionStart; go('res'); const i = $(sel); i.focus(); i.setSelectionRange(pos, pos);
  }

  function resTable(list, compact) {
    if (!list.length) return '<p class="empty">No reservations here.</p>';
    const d = A.data();
    const tableOpts = cur => d.tables.map(t => `<option value="${t.id}" ${t.id === cur ? 'selected' : ''}>${esc(t.name)} (${t.seats})</option>`).join('');
    return `<div class="tbl-wrap"><table class="tbl"><thead><tr>
      <th>Code</th><th>Guest</th><th>When</th><th>Table</th><th>Pax</th>${compact ? '' : '<th>Order</th>'}<th>Total</th><th>Status</th>${compact ? '' : '<th></th>'}</tr></thead><tbody>
      ${list.map(r => `<tr data-id="${esc(r.id)}">
        <td><span class="code">${esc(r.id)}</span><small>${esc(r.payment || '')}</small></td>
        <td><b>${esc(r.name)}</b><small>${esc(r.phone)}${r.email ? ' · ' + esc(r.email) : ''}</small>${r.notes ? `<small>“${esc(r.notes)}”</small>` : ''}</td>
        <td>${A.fmtDate(r.date)}<small>${esc(r.time)}</small></td>
        <td><select data-f="tableId">${tableOpts(r.tableId)}</select></td>
        <td>${+r.guests || 0}</td>
        ${compact ? '' : `<td class="lines">${(r.lines || []).map(l => esc(A.lineText(l))).join('<br>') || '<span style="opacity:.6">Table only</span>'}</td>`}
        <td>${S.money(r.total)}</td>
        <td><span class="badge ${esc(r.status)}">${esc(r.status)}</span><br><select data-f="status" style="margin-top:6px">${STATUSES.map(s => `<option ${s === r.status ? 'selected' : ''}>${s}</option>`).join('')}</select></td>
        ${compact ? '' : '<td><button class="btn sm danger" data-del>Delete</button></td>'}
      </tr>`).join('')}</tbody></table></div>`;
  }

  function wireRes(el) {
    el.querySelectorAll('tr[data-id] select').forEach(sel => sel.addEventListener('change', () => {
      const d = A.data(), id = sel.closest('tr').dataset.id, r = d.reservations.find(x => x.id === id);
      if (!r) return;
      if (sel.dataset.f === 'tableId') {
        const clash = S.bookingFor(sel.value, r.date, r.time, r.id);
        if (clash && !confirm(`${S.table(sel.value).name} already has booking ${clash.id} near ${clash.time}. Move anyway?`)) { sel.value = r.tableId; return; }
      }
      r[sel.dataset.f] = sel.value;
      A.save('Reservation ' + id + ' updated');
      go(A.current);
    }));
    el.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => {
      const id = b.closest('tr').dataset.id, d = A.data();
      if (!confirm(`Delete reservation ${id}? This cannot be undone.`)) return;
      d.reservations = d.reservations.filter(r => r.id !== id);
      A.save('Reservation deleted'); go('res');
    }));
  }

  /* boot once all pages are registered */
  window.addEventListener('DOMContentLoaded', () => { if (sessionStorage.getItem('amAdmin') === '1') showApp(); else $('#pin').focus(); });
})();
