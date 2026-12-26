/* =========================================================
   Aram Makai – admin pages: customer feedback, user accounts
   ========================================================= */
(function () {
  const S = window.AMStore, A = window.AMAdmin, esc = S.esc;
  const $ = s => document.querySelector(s);
  const day = ts => ts ? A.fmtDate(S.today(0, ts)) : 'Never';

  /* ================= feedback ================= */
  let fbFilter = '';
  const FB = { new: 'New', published: 'On the website', hidden: 'Hidden' };
  const stars = n => `<span class="stars" role="img" aria-label="${n} out of 5 stars">${'★'.repeat(n)}<i>${'★'.repeat(5 - n)}</i></span>`;

  A.pages.feedback = function (el) {
    const all = A.data().feedback.slice().sort((a, b) => b.createdAt - a.createdAt), list = all.filter(f => !fbFilter || f.status === fbFilter);
    const avg = all.length ? (all.reduce((s, f) => s + f.rating, 0) / all.length).toFixed(1) : '–';
    el.innerHTML = `
      <div class="page-head"><div><h1>Feedback</h1><p>${all.length} from customers, average ${avg} of 5. New reviews stay private until you put them on the website.</p></div>
        <div class="toolbar"><select id="ff" aria-label="Show"><option value="">All feedback</option>${Object.entries(FB).map(([k, v]) => `<option value="${k}" ${k === fbFilter ? 'selected' : ''}>${v}</option>`).join('')}</select></div></div>
      <div class="panel card">${list.map(f => `
        <article class="fb" data-id="${esc(f.id)}">
          <header>${stars(f.rating)}<b>${esc(f.name)}</b><small>${day(f.createdAt)}${f.bookingId ? ' · booking ' + esc(f.bookingId) : ''}</small><span class="badge ${f.status === 'hidden' ? 'hidden-r' : esc(f.status)}">${FB[f.status] || esc(f.status)}</span></header>
          <p>${esc(f.comment)}</p>
          <textarea aria-label="Reply to ${esc(f.name)}" maxlength="500" placeholder="Write a reply. It appears under the review on the website.">${esc(f.reply)}</textarea>
          <div class="toolbar">
            ${f.status !== 'published' ? '<button class="btn sm gold" data-do="published">Put on website</button>' : '<button class="btn sm" data-do="hidden">Take off website</button>'}
            ${f.status === 'new' ? '<button class="btn sm" data-do="hidden">Keep private</button>' : ''}
            <button class="btn sm" data-do="reply">Save reply</button>
            <button class="btn sm danger" data-do="delete">Delete</button>
          </div>
        </article>`).join('') || '<p class="empty">No feedback here yet.</p>'}</div>`;
    $('#ff').addEventListener('change', e => { fbFilter = e.target.value; A.go('feedback'); });
    el.querySelectorAll('.fb').forEach(c => c.addEventListener('click', e => {
      const b = e.target.closest('[data-do]'); if (!b) return;
      const d = A.data(), f = d.feedback.find(x => x.id === c.dataset.id), act = b.dataset.do; if (!f) return;
      f.reply = c.querySelector('textarea').value.trim();
      if (act === 'delete') { if (!confirm(`Delete the review from ${f.name}? This cannot be undone.`)) return; d.feedback = d.feedback.filter(x => x !== f); }
      else if (act !== 'reply') f.status = act;
      A.save({ published: 'Review is on the website', hidden: 'Review is private', reply: 'Reply saved', delete: 'Review deleted' }[act]);
      A.go('feedback');
    }));
  };

  /* ================= users ================= */
  let uRole = '', uq = '', selUser = null; // selUser: id, 'new' or null
  const ROLE = { customer: 'Customer', staff: 'Staff', admin: 'Owner' };

  A.pages.users = function (el) {
    const d = A.data(), q = uq.toLowerCase();
    const list = d.users.filter(u => (!uRole || u.role === uRole) && (!q || (u.name + u.login + u.phone).toLowerCase().includes(q)))
      .sort((a, b) => ['admin', 'staff', 'customer'].indexOf(a.role) - ['admin', 'staff', 'customer'].indexOf(b.role) || a.name.localeCompare(b.name));
    const n = r => d.users.filter(u => u.role === r).length;
    el.innerHTML = `
      <div class="page-head"><div><h1>Users</h1><p>${n('customer')} customer${n('customer') === 1 ? '' : 's'}, ${n('staff')} staff, ${n('admin')} owner${n('admin') > 1 ? 's' : ''}. Staff see bookings and feedback only.</p></div>
        <div class="toolbar"><input type="search" id="uq" placeholder="Search name, email, phone" value="${esc(uq)}">
          <select id="ur" aria-label="Role"><option value="">Everyone</option>${Object.entries(ROLE).map(([k, v]) => `<option value="${k}" ${k === uRole ? 'selected' : ''}>${v}</option>`).join('')}</select>
          <button class="btn gold" id="uadd">+ Add user</button></div></div>
      <div class="menu-grid">
        <div class="panel card"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Name</th><th>Role</th><th>Bookings</th><th>Last login</th><th>Status</th><th></th></tr></thead><tbody>
          ${list.map(u => `<tr><td><b>${esc(u.name)}</b><small>${esc(u.login)}${u.phone ? ' · ' + esc(u.phone) : ''}</small>${(u.allergies || []).length ? `<small class="alert">Allergies: ${esc(S.allergenNames(u.allergies).join(', '))}</small>` : ''}</td>
            <td>${ROLE[u.role]}</td><td>${u.role === 'customer' ? d.reservations.filter(r => r.userId === u.id).length : ''}</td><td>${day(u.lastLogin)}</td>
            <td><span class="badge ${u.active === false ? 'off' : 'active'}">${u.active === false ? 'Turned off' : 'Active'}</span></td>
            <td><button class="btn sm" data-edit="${esc(u.id)}">Edit</button></td></tr>`).join('') || '<tr><td colspan="6"><p class="empty">Nobody matches.</p></td></tr>'}</tbody></table></div></div>
        <div class="panel card" id="userForm"></div>
      </div>`;
    $('#uq').addEventListener('input', e => { uq = e.target.value; const p = e.target.selectionStart; A.go('users'); const i = $('#uq'); i.focus(); i.setSelectionRange(p, p); });
    $('#ur').addEventListener('change', e => { uRole = e.target.value; A.go('users'); });
    $('#uadd').addEventListener('click', () => { selUser = 'new'; form(); });
    el.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => { selUser = b.dataset.edit; form(); }));
    form();
  };

  function form() {
    const box = $('#userForm'), isNew = selUser === 'new', u = isNew ? { role: 'staff', name: '', login: '', phone: '', active: true } : selUser && S.user(selUser);
    if (!u) { box.innerHTML = '<h3>User details</h3><p class="empty">Pick a user to edit, or add a new one.</p>'; return; }
    const self = !isNew && A.me().id === u.id;
    box.innerHTML = `<h3>${isNew ? 'Add a user' : self ? 'Your account' : 'Edit user'}</h3>
      <form id="uf" autocomplete="off"><div class="grid2">
        <label class="fld full">Role<select id="urole" ${self ? 'disabled' : ''}>${Object.entries(ROLE).map(([k, v]) => `<option value="${k}" ${k === u.role ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="fld full">Name<input id="uname" value="${esc(u.name)}" maxlength="60" required></label>
        <label class="fld full"><span id="ulabel"></span><input id="ulogin" value="${esc(u.login)}" maxlength="80" required autocomplete="off" autocapitalize="none"></label>
        <label class="fld full">Phone<input id="uphone" value="${esc(u.phone)}" maxlength="20"></label>
        <label class="fld full">${isNew ? 'Password' : 'New password'}<input id="upw" type="password" maxlength="72" ${isNew ? 'required' : ''} placeholder="${isNew ? 'At least 6 characters' : 'Leave blank to keep'}" autocomplete="new-password"></label>
        ${isNew || self ? '' : `<label class="switch full"><input type="checkbox" id="uactive" ${u.active !== false ? 'checked' : ''}> Can log in</label>`}
      </div>
      <div class="form-err" id="uerr" role="alert"></div>
      <div class="toolbar"><button class="btn gold" type="submit">${isNew ? 'Add user' : 'Save'}</button>${isNew || self ? '' : '<button class="btn danger" type="button" id="udel">Delete</button>'}</div></form>`;
    const label = () => { $('#ulabel').textContent = $('#urole').value === 'customer' ? 'Email (used to log in)' : 'Username (used to log in)'; };
    label(); $('#urole').addEventListener('change', label);
    const fail = m => { $('#uerr').textContent = m; };

    $('#uf').addEventListener('submit', async e => {
      e.preventDefault();
      const v = { role: $('#urole').value, name: $('#uname').value.trim(), login: $('#ulogin').value.trim(), phone: $('#uphone').value.trim(), password: $('#upw').value };
      if (isNew) { const r = await S.addUser(v); if (r.error) return fail(r.error); selUser = null; A.toast(`${r.user.name} added`); return A.go('users'); }
      const cur = S.user(u.id); if (!cur) return fail('This user was deleted.');
      const same = S.userByLogin(v.login);
      if (v.name.length < 2) return fail('Please enter a name.');
      if (v.role === 'customer' ? !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.login) : !/^[A-Za-z0-9._@-]{3,}$/.test(v.login)) return fail(v.role === 'customer' ? 'Please enter a valid email address.' : 'Username needs at least 3 letters or numbers, without spaces.');
      if (same && same.id !== cur.id) return fail('Somebody else already uses that login.');
      if (v.password && v.password.length < 6) return fail('Password must be at least 6 characters.');
      if (v.password) { try { await S.setPassword(cur, v.password); } catch (x) { return fail(x.message); } }
      Object.assign(cur, { name: v.name, login: v.login, phone: v.phone });
      if (!self) { cur.role = v.role; cur.active = $('#uactive').checked; } // you cannot lock yourself out
      A.save(`${cur.name} saved`);
      if (self) $('#whoami').textContent = `${cur.name} · Owner`;
      A.go('users');
    });
    if ($('#udel')) $('#udel').addEventListener('click', () => {
      const d = A.data(), n = d.reservations.filter(r => r.userId === u.id).length;
      if (!confirm(`Delete the account of ${u.name}? ${n ? `Their ${n} booking(s) stay in the list. ` : ''}This cannot be undone.`)) return;
      d.users = d.users.filter(x => x.id !== u.id); selUser = null; A.save('User deleted'); A.go('users');
    });
  }
})();
