/* =========================================================
   Aram Makai – admin pages: floor plan, menu, sets, settings
   ========================================================= */
(function () {
  const S = window.AMStore, A = window.AMAdmin, esc = S.esc;
  const $ = s => document.querySelector(s);
  const ROOM = 24, LIM = 11;
  const MODELS = {
    lavacake: 'Chocolate lava cake', slice: 'Cake slice', cheesecake: 'Cheesecake', tiramisu: 'Tiramisu', cake: 'Whole cake', macaron: 'Macarons',
    cupcake: 'Cupcakes', steak: 'Steak plate', pasta: 'Pasta bowl', fishchips: 'Fish & chips', soup: 'Soup', salad: 'Salad', coffee: 'Coffee cup',
    noodles: 'Dry noodles (kolok/kampua)', laksa: 'Soup noodles (laksa)', kompia: 'Kompia bread', bamboo: 'Bamboo chicken', midin: 'Midin fern',
    umai: 'Umai', keklapis: 'Kek lapis', tea3: 'Three-layer tea', friedrice: 'Fried rice', icecream: 'Ice cream',
    croissant: 'Croissant with butter', wings: 'Chicken wings', trufflefries: 'Truffle fries', bonemarrow: 'Bone marrow', caviar: 'Caviar', wagyu: 'Wagyu slices',
    duck: 'Duck breast', mousse: 'Chocolate mousse', cookieice: 'Cookies with ice cream', pais: 'Fish in banana leaf', kasam: 'Pickled greens', linut: 'Linut (sago)',
    tahai: 'Sambal tahai', empurau: 'Whole grilled fish', smokedbeef: 'Smoked beef', nasiaruk: 'Nasi aruk with fish', deconlaksa: 'Deconstructed laksa',
    pannacotta: 'Panna cotta', lapismodern: 'Kek lapis, modern', tebaloi: 'Tebaloi and sago', drink: 'Glass of juice or soda', cloche: 'Covered dish (generic)'
  };
  const COURSES = S.COURSES;

  /* ================= tables & seats ================= */
  let selTable = null, curFloor = null;
  function footprint(t) {
    if (t.shape === 'round') { const r = t.seats <= 2 ? 0.5 : t.seats <= 4 ? 0.72 : 0.95; return { w: 2 * (r + 0.55), h: 2 * (r + 0.55) }; }
    if (t.shape === 'long') { const hx = Math.max(1.3, Math.ceil(t.seats / 2) * 0.42); return { w: 2 * (hx + 0.55), h: 2 * (0.6 + 0.55) }; }
    return { w: 2 * (0.65 + 0.55), h: 2 * (0.65 + 0.55) };
  }
  const pct = v => ((v + ROOM / 2) / ROOM * 100);

  A.pages.tables = function (el) {
    const d = A.data();
    if (!S.floor(curFloor)) curFloor = d.floors[0].id;
    if (selTable && !d.tables.find(t => t.id === selTable && t.floor === curFloor)) selTable = null;
    const fl = S.floor(curFloor), fi = d.floors.indexOf(fl), roof = fl.style === 'rooftop' && fi > 0, count = id => d.tables.filter(t => t.floor === id).length;
    el.innerHTML = `
      <div class="page-head"><div><h1>Floors &amp; tables</h1><p>Pick a floor, then drag its tables to move them. Changes show instantly in the 3D restaurant.</p></div>
        <div class="toolbar"><button class="btn" id="addFloor">+ Add floor</button><button class="btn gold" id="addTable">+ Add table</button></div></div>
      <div class="tabs floors" id="afloors">${d.floors.map(f => `<button data-id="${esc(f.id)}" class="${f.id === curFloor ? 'on' : ''}">${esc(f.name)} (${count(f.id)})</button>`).join('')}</div>
      <div class="floor-wrap">
        <div class="panel card">
          <div class="plan ${roof ? 'roof' : ''}" id="plan">
            <span class="wall-label" style="top:8px;left:50%;transform:translateX(-50%)">${roof ? 'Back of the building' : 'Back wall'}</span>
            <span class="wall-label" style="bottom:14px;left:50%;transform:translateX(-50%)">${fi === 0 ? 'Entrance · street side' : 'Street side'}</span>
            ${d.floors.length > 1 ? `<div class="counter" style="left:${pct(-11.8)}%;top:${pct(-11.85)}%;width:${5.4 / ROOM * 100}%;height:${1.2 / ROOM * 100}%">Stairs</div>` : ''}
            ${fi === 0 ? `<div class="counter" style="left:${pct(4.65)}%;top:${pct(-11.2)}%;width:${6.5 / ROOM * 100}%;height:${1 / ROOM * 100}%">Counter</div><div class="door"></div>` : ''}
          </div>
        </div>
        <div>
          <div class="panel card" id="tableForm"></div>
          <div class="panel card">
            <h3>This floor</h3>
            <div class="grid2">
              <label class="fld full">Floor name<input id="fname" value="${esc(fl.name)}" maxlength="24"></label>
              ${fi > 0 ? `<label class="fld full">Type<select id="fstyle"><option value="indoor" ${roof ? '' : 'selected'}>Indoor room</option><option value="rooftop" ${roof ? 'selected' : ''}>Open rooftop</option></select></label>` : ''}
            </div>
            <div class="toolbar" style="margin-top:12px"><button class="btn gold" id="fsave">Save floor</button>${fi > 0 ? '<button class="btn danger" id="fdel">Delete floor</button>' : ''}</div>
          </div>
        </div>
      </div>`;
    $('#afloors').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { curFloor = b.dataset.id; selTable = null; A.pages.tables(el); } });
    $('#addFloor').addEventListener('click', () => {
      const top = d.floors[d.floors.length - 1], f = { id: 'f' + Date.now().toString(36), name: 'New floor', style: 'indoor' };
      // an open rooftop stays on top: the new floor goes under it
      if (top.style === 'rooftop' && d.floors.length > 1) d.floors.splice(d.floors.length - 1, 0, f); else d.floors.push(f);
      curFloor = f.id; selTable = null; A.save('Floor added. Name it and add tables.'); A.pages.tables(el);
    });
    $('#fsave').addEventListener('click', () => {
      const style = $('#fstyle') ? $('#fstyle').value : 'indoor';
      if (style === 'rooftop' && fi < d.floors.length - 1) { A.toast('Only the top floor can be a rooftop'); return; }
      fl.name = $('#fname').value.trim() || fl.name; fl.style = style; A.save(`${fl.name} saved`); A.pages.tables(el);
    });
    if ($('#fdel')) $('#fdel').addEventListener('click', () => {
      const ids = d.tables.filter(t => t.floor === fl.id).map(t => t.id), booked = d.reservations.filter(r => ids.includes(r.tableId) && r.date >= S.today(0) && ['pending', 'confirmed', 'seated'].includes(r.status)).length;
      if (booked) { alert(`${fl.name} has ${booked} upcoming booking(s). Move them to tables on another floor first.`); return; }
      if (!confirm(`Delete ${fl.name}${ids.length ? ` and its ${ids.length} table(s)` : ''}? This cannot be undone.`)) return;
      d.floors = d.floors.filter(f => f !== fl); d.tables = d.tables.filter(t => t.floor !== fl.id);
      curFloor = d.floors[0].id; A.save('Floor deleted'); A.pages.tables(el);
    });
    drawTokens();
    drawForm();
    $('#addTable').addEventListener('click', () => {
      const d = A.data();
      const n = d.tables.reduce((m, t) => Math.max(m, +(t.id.replace(/\D/g, '')) || 0), 0) + 1;
      const t = { id: 't' + n + S.uid('').slice(0, 2).toLowerCase(), floor: curFloor, name: 'Table ' + n, seats: 4, shape: 'square', zone: 'Main Hall', x: 0, z: 2, status: 'available' };
      d.tables.push(t); selTable = t.id; A.save('Table added – drag it into place'); A.pages.tables(el);
    });
  };

  function drawTokens() {
    const plan = $('#plan'), d = A.data();
    plan.querySelectorAll('.tok').forEach(n => n.remove());
    d.tables.filter(t => t.floor === curFloor).forEach(t => {
      const f = footprint(t), tok = document.createElement('div');
      tok.className = `tok ${t.shape} ${t.status === 'closed' ? 'closed' : ''} ${t.id === selTable ? 'sel' : ''}`;
      tok.dataset.id = t.id;
      tok.style.left = pct(t.x) + '%'; tok.style.top = pct(t.z) + '%';
      tok.style.width = (f.w / ROOM * 100) + '%'; tok.style.height = (f.h / ROOM * 100) + '%';
      tok.innerHTML = `<span>${esc(t.name.replace('Table ', 'T'))}<small>${t.seats} seats</small></span>`;
      plan.appendChild(tok);
      tok.addEventListener('pointerdown', e => startDrag(e, tok, t));
    });
  }

  function startDrag(e, tok, t) {
    e.preventDefault();
    selTable = t.id;
    document.querySelectorAll('.tok').forEach(n => n.classList.toggle('sel', n === tok));
    drawForm();
    const plan = $('#plan'), rect = plan.getBoundingClientRect();
    tok.classList.add('dragging');
    tok.setPointerCapture(e.pointerId);
    let moved = false;
    const move = ev => {
      moved = true;
      const x = Math.round(((ev.clientX - rect.left) / rect.width * ROOM - ROOM / 2) * 2) / 2;
      const z = Math.round(((ev.clientY - rect.top) / rect.height * ROOM - ROOM / 2) * 2) / 2;
      t.x = Math.max(-LIM, Math.min(LIM, x)); t.z = Math.max(-LIM, Math.min(LIM, z));
      tok.style.left = pct(t.x) + '%'; tok.style.top = pct(t.z) + '%';
      const fx = $('#tx'), fz = $('#tz'); if (fx) { fx.value = t.x; fz.value = t.z; }
    };
    const up = () => {
      tok.classList.remove('dragging');
      tok.removeEventListener('pointermove', move); tok.removeEventListener('pointerup', up);
      if (moved) A.save(`${t.name} moved`);
    };
    tok.addEventListener('pointermove', move); tok.addEventListener('pointerup', up);
  }

  function drawForm() {
    const box = $('#tableForm'), t = selTable && S.table(selTable);
    if (!t) { box.innerHTML = '<h3>Table details</h3><p class="empty">Click a table on the floor plan to edit its seats, shape or status.</p>'; return; }
    const d = A.data();
    const upcoming = d.reservations.filter(r => r.tableId === t.id && r.date >= S.today(0) && r.status !== 'cancelled').length;
    box.innerHTML = `
      <h3>${esc(t.name)}</h3>
      <div class="grid2">
        <label class="fld full">Floor<select id="tfloor">${d.floors.map(f => `<option value="${esc(f.id)}" ${f.id === t.floor ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</select></label>
        <label class="fld full">Name<input id="tname" value="${esc(t.name)}" maxlength="30"></label>
        <label class="fld">Seats<input id="tseats" type="number" min="1" max="12" value="${t.seats}"></label>
        <label class="fld">Shape<select id="tshape">${['round', 'square', 'long'].map(s => `<option ${s === t.shape ? 'selected' : ''}>${s}</option>`).join('')}</select></label>
        <label class="fld">Zone<input id="tzone" value="${esc(t.zone)}" list="zones" maxlength="24"><datalist id="zones"><option>Window</option><option>Main Hall</option><option>VIP</option><option>Terrace</option></datalist></label>
        <label class="fld">Status<select id="tstatus"><option value="available" ${t.status !== 'closed' ? 'selected' : ''}>Available</option><option value="closed" ${t.status === 'closed' ? 'selected' : ''}>Closed</option></select></label>
        <label class="fld">X (m)<input id="tx" type="number" step="0.5" min="-11" max="11" value="${t.x}"></label>
        <label class="fld">Z (m)<input id="tz" type="number" step="0.5" min="-11" max="11" value="${t.z}"></label>
      </div>
      <p class="sub" style="margin-top:12px">${upcoming} upcoming booking${upcoming === 1 ? '' : 's'} on this table.</p>
      <div class="toolbar" style="margin-top:8px"><button class="btn gold" id="tsave">Save</button><button class="btn danger" id="tdel">Delete table</button></div>`;
    $('#tsave').addEventListener('click', () => {
      t.name = $('#tname').value.trim() || t.name; t.floor = curFloor = $('#tfloor').value;
      t.seats = Math.max(1, Math.min(12, +$('#tseats').value || t.seats));
      t.shape = $('#tshape').value; t.zone = $('#tzone').value.trim() || 'Main Hall'; t.status = $('#tstatus').value;
      t.x = Math.max(-LIM, Math.min(LIM, +$('#tx').value || 0)); t.z = Math.max(-LIM, Math.min(LIM, +$('#tz').value || 0));
      A.save(`${t.name} saved`); A.go('tables');
    });
    $('#tdel').addEventListener('click', () => {
      if (!confirm(`Delete ${t.name}?${upcoming ? ` It has ${upcoming} upcoming booking(s) which will need a new table.` : ''}`)) return;
      d.tables = d.tables.filter(x => x.id !== t.id); selTable = null; A.save('Table deleted'); A.go('tables');
    });
  }

  /* ================= menu ================= */
  let selItem = null, menuCuisine = 'western';
  A.pages.menu = function (el) {
    const d = A.data();
    const items = d.menu.filter(m => m.cuisine === menuCuisine);
    const groups = COURSES.concat([...new Set(items.map(i => i.course))].filter(c => !COURSES.includes(c)));
    el.innerHTML = `
      <div class="page-head"><div><h1>Menu</h1><p>Edit dishes, prices and which 3D model appears on the table.</p></div>
        <div class="toolbar">
          <div class="tabs" style="margin:0;min-width:240px" id="mc"><button data-c="western" class="${menuCuisine === 'western' ? 'on' : ''}">Western</button><button data-c="local" class="${menuCuisine === 'local' ? 'on' : ''}">Local</button></div>
          <button class="btn gold" id="addItem">+ Add dish</button></div></div>
      <div class="menu-grid">
        <div class="panel card"><div class="rowlist">${groups.map(g => {
          const its = items.filter(i => i.course === g); if (!its.length) return '';
          return `<div class="group-title">${esc(g)}</div>` + its.map(i => `<div class="rowitem ${i.id === selItem ? 'sel' : ''} ${i.available === false ? 'off' : ''}" data-id="${i.id}">
            <span><b>${esc(i.name)}</b><small>${esc(MODELS[i.model] || i.model)}${i.available === false ? ' · hidden' : ''}</small><small>${Array.isArray(i.allergens) ? (i.allergens.length ? 'Allergens: ' + esc(S.allergenNames(i.allergens).join(', ')) : 'No common allergens') : 'Allergens not filled in'}</small></span><span class="p">${S.money(i.price)}${i.unit ? `<small>per ${esc(i.unit)}</small>` : ''}</span></div>`).join('');
        }).join('') || '<p class="empty">No dishes yet.</p>'}</div></div>
        <div class="panel card" id="itemForm"></div>
      </div>`;
    el.querySelector('#mc').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { menuCuisine = b.dataset.c; selItem = null; A.go('menu'); } });
    el.querySelectorAll('.rowitem').forEach(r => r.addEventListener('click', () => { selItem = r.dataset.id; A.go('menu'); }));
    $('#addItem').addEventListener('click', () => {
      const it = { id: (menuCuisine === 'western' ? 'w' : 'l') + S.uid('').toLowerCase(), cuisine: menuCuisine, course: 'Main dish', name: 'New dish', price: 10, model: 'cloche', desc: '', available: true };
      d.menu.push(it); selItem = it.id; A.save('Dish added'); A.go('menu');
    });
    itemForm();
  };

  function itemForm() {
    const box = $('#itemForm'), i = selItem && S.item(selItem);
    if (!i) { box.innerHTML = '<h3>Dish details</h3><p class="empty">Pick a dish to edit, or add a new one.</p>'; return; }
    box.innerHTML = `
      <h3>Edit dish</h3>
      <div class="grid2">
        <label class="fld full">Name<input id="iname" value="${esc(i.name)}" maxlength="50"></label>
        <label class="fld">Price (RM)<input id="iprice" type="number" min="0" step="0.5" value="${i.price}"></label>
        <label class="fld">Price is for (leave empty for one portion)<input id="iunit" value="${esc(i.unit)}" maxlength="20" placeholder="100 g"></label>
        <label class="fld">Course<select id="icourse">${COURSES.map(c => `<option ${c === i.course ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
        <label class="fld">Cuisine<select id="icuisine"><option value="western" ${i.cuisine === 'western' ? 'selected' : ''}>Western</option><option value="local" ${i.cuisine === 'local' ? 'selected' : ''}>Local</option></select></label>
        <label class="fld">3D model<select id="imodel">${Object.entries(MODELS).map(([k, v]) => `<option value="${k}" ${k === i.model ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="fld full">Description<textarea id="idesc" maxlength="160">${esc(i.desc)}</textarea></label>
        <div class="fld full">Allergens in this dish
          <div class="checks allergens" id="iall">${Object.entries(S.ALLERGENS).map(([k, n]) => `<label><input type="checkbox" value="${k}" ${(i.allergens || []).includes(k) ? 'checked' : ''}>${n}</label>`).join('')}<label class="wide"><input type="checkbox" value="" id="inone" ${Array.isArray(i.allergens) && !i.allergens.length ? 'checked' : ''}>None of these</label></div>
          <small class="note">Customers with an allergy are warned from this list. If nothing is ticked, the menu tells them to ask your staff.</small></div>
        <label class="switch full"><input type="checkbox" id="iavail" ${i.available !== false ? 'checked' : ''}> Show on the customer menu</label>
      </div>
      <div class="toolbar" style="margin-top:14px"><button class="btn gold" id="isave">Save</button><button class="btn danger" id="idel">Delete</button></div>`;
    $('#iall').addEventListener('change', e => {
      if (e.target.id === 'inone') { if (e.target.checked) $('#iall').querySelectorAll('input[value]:not(#inone)').forEach(x => { x.checked = false; }); }
      else if (e.target.checked) $('#inone').checked = false;
    });
    $('#isave').addEventListener('click', () => {
      const al = [...$('#iall').querySelectorAll('input:checked')].map(x => x.value).filter(Boolean);
      if (al.length || $('#inone').checked) i.allergens = al; else delete i.allergens;
      i.name = $('#iname').value.trim() || i.name; i.price = Math.max(0, +$('#iprice').value || 0);
      if ($('#iunit').value.trim()) i.unit = $('#iunit').value.trim(); else delete i.unit;
      i.course = $('#icourse').value; i.cuisine = $('#icuisine').value; i.desc = $('#idesc').value.trim();
      if (i.model !== $('#imodel').value) { i.model = $('#imodel').value; delete i.opts; }
      i.available = $('#iavail').checked;
      menuCuisine = i.cuisine; A.save(`${i.name} saved`); A.go('menu');
    });
    $('#idel').addEventListener('click', () => {
      const d = A.data();
      const inSets = d.sets.filter(s => s.items.includes(i.id)).map(s => 'Set ' + s.code + ' (' + s.cuisine + ')');
      if (!confirm(`Delete ${i.name}?${inSets.length ? '\nIt will also be removed from: ' + inSets.join(', ') : ''}`)) return;
      d.menu = d.menu.filter(m => m.id !== i.id);
      d.sets.forEach(s => s.items = s.items.filter(x => x !== i.id));
      selItem = null; A.save('Dish deleted'); A.go('menu');
    });
  }

  /* ================= sets ================= */
  A.pages.sets = function (el) {
    const d = A.data();
    ['western', 'local'].forEach(c => ['A', 'B', 'C', 'D'].forEach(code => {
      if (!d.sets.find(s => s.cuisine === c && s.code === code)) d.sets.push({ id: (c === 'western' ? 'W' : 'L') + code, code, cuisine: c, name: 'New set', price: 0, items: [], desc: '' });
    }));
    const card = s => {
      const opts = d.menu.filter(m => m.cuisine === s.cuisine);
      return `<div class="panel set-card" data-id="${s.id}">
        <div class="head"><span class="letter">${esc(s.code)}</span><div><b>Set ${esc(s.code)}</b><div class="sub" style="margin:0">${s.cuisine === 'western' ? 'Western' : 'Local'}</div></div></div>
        <div class="grid2">
          <label class="fld">Name<input data-f="name" value="${esc(s.name)}" maxlength="40"></label>
          <label class="fld">Price (RM)<input data-f="price" type="number" min="0" step="1" value="${s.price}"></label>
          <label class="fld full">Description<input data-f="desc" value="${esc(s.desc)}" maxlength="120"></label>
          <div class="fld full">Dishes in this set<div class="checks">${opts.map(m => `<label><input type="checkbox" value="${m.id}" ${s.items.includes(m.id) ? 'checked' : ''}>${esc(m.name)}</label>`).join('')}</div></div>
        </div>
        <div class="toolbar" style="margin-top:12px"><button class="btn gold sm" data-save>Save set ${esc(s.code)}</button><span class="sub" style="margin:0" data-worth></span></div>
      </div>`;
    };
    const sorted = c => d.sets.filter(s => s.cuisine === c).sort((a, b) => a.code.localeCompare(b.code));
    el.innerHTML = `
      <div class="page-head"><div><h1>Sets A–D</h1><p>Each set has a Western and a Local version. Tick the dishes that come with it.</p></div></div>
      <div class="group-title">Western sets</div><div class="sets-grid">${sorted('western').map(card).join('')}</div>
      <div class="group-title" style="margin-top:26px">Local sets</div><div class="sets-grid">${sorted('local').map(card).join('')}</div>`;
    el.querySelectorAll('.set-card').forEach(c => {
      const s = d.sets.find(x => x.id === c.dataset.id);
      const worth = () => {
        const ids = [...c.querySelectorAll('.checks input:checked')].map(i => i.value);
        const sum = ids.reduce((a, id) => a + (+(S.item(id) || {}).price || 0), 0);
        c.querySelector('[data-worth]').textContent = `Ordered separately: ${S.money(sum)}`;
      };
      worth();
      c.querySelectorAll('.checks input').forEach(i => i.addEventListener('change', worth));
      c.querySelector('[data-save]').addEventListener('click', () => {
        s.name = c.querySelector('[data-f=name]').value.trim() || s.name;
        s.price = Math.max(0, +c.querySelector('[data-f=price]').value || 0);
        s.desc = c.querySelector('[data-f=desc]').value.trim();
        s.items = [...c.querySelectorAll('.checks input:checked')].map(i => i.value);
        A.save(`Set ${s.code} (${s.cuisine}) saved`);
      });
    });
  };

  /* ================= settings ================= */
  A.pages.settings = function (el) {
    const d = A.data(), s = d.settings, m = s.morning || {};
    el.innerHTML = `
      <div class="page-head"><div><h1>Settings</h1><p>Restaurant details, booking times and charges.</p></div></div>
      <div class="panel card">
        <h3>Restaurant</h3>
        <div class="grid2">
          <label class="fld">Name<input id="sname" value="${esc(s.name)}" maxlength="40"></label>
          <label class="fld">Phone<input id="sphone" value="${esc(s.phone)}" maxlength="30"></label>
          <label class="fld full">Address<input id="saddr" value="${esc(s.address)}" maxlength="120"></label>
          <label class="fld full">Directions<input id="sdir" value="${esc(s.directions)}" maxlength="160"></label>
          <label class="fld full">Place to show on Google Maps<input id="smap" value="${esc(s.mapPlace)}" maxlength="120" placeholder="${esc(s.address)}"></label>
          <label class="fld">Email<input id="smail" type="email" value="${esc(s.email)}" maxlength="80"></label>
          <label class="fld">Tagline<input id="stag" value="${esc(s.tagline)}" maxlength="80"></label>
        </div>
      </div>
      <div class="panel card">
        <h3>Opening hours</h3>
        <div class="grid2">
          <div class="fld full">Open on<div class="checks" id="sdays">${[1, 2, 3, 4, 5, 6, 0].map(n => `<label><input type="checkbox" value="${n}" ${(s.openDays || []).includes(n) ? 'checked' : ''}>${S.DAYS[n]}</label>`).join('')}</div>
            <small class="note">Customers cannot book on a day that is not ticked.</small></div>
          <label class="fld">Opens<input id="sopen" type="time" value="${esc(s.openTime)}"></label>
          <label class="fld">Closes<input id="sclose" type="time" value="${esc(s.closeTime)}"></label>
          <div class="fld full">Also open in the morning on<div class="checks" id="smdays">${[1, 2, 3, 4, 5, 6, 0].map(n => `<label><input type="checkbox" value="${n}" ${(m.days || []).includes(n) ? 'checked' : ''}>${S.DAYS[n]}</label>`).join('')}</div></div>
          <label class="fld">Morning opens<input id="smopen" type="time" value="${esc(m.openTime || '09:00')}"></label>
          <label class="fld">Morning closes<input id="smclose" type="time" value="${esc(m.closeTime || '12:00')}"></label>
        </div>
      </div>
      <div class="panel card">
        <h3>Bookings &amp; charges</h3>
        <div class="grid3">
          <label class="fld full">Time slots (comma separated, 24h)<input id="sslots" value="${esc((s.timeSlots || []).join(', '))}"></label>
          <label class="fld full">Morning time slots<input id="smslots" value="${esc((m.timeSlots || []).join(', '))}"></label>
          <label class="fld">Service charge %<input id="ssvc" type="number" min="0" max="30" value="${s.serviceCharge}"></label>
          <label class="fld">SST %<input id="ssst" type="number" min="0" max="20" value="${s.sst}"></label>
          <label class="fld">Full refund if cancelled within (days of booking)<input id="sref" type="number" min="0" max="365" value="${s.refundDays}"></label>
        </div>
        <div class="toolbar" style="margin-top:14px"><button class="btn gold" id="ssave">Save settings</button></div>
      </div>
      <div class="panel card">
        <h3>Data</h3>
        <p class="sub">Everything is stored in this browser (localStorage). Export a backup, or reset to the demo data. A backup contains customer details, so keep it private.</p>
        <div class="toolbar"><button class="btn" id="sexport">Export backup (.json)</button><button class="btn danger" id="sreset">Reset demo data</button></div>
      </div>`;
    $('#ssave').addEventListener('click', () => {
      const times = id => $(id).value.split(',').map(x => x.trim()).filter(x => /^\d{1,2}:\d{2}$/.test(x)).map(x => x.padStart(5, '0'));
      const ticked = id => [...$(id).querySelectorAll('input:checked')].map(x => +x.value);
      const slots = times('#sslots'), early = times('#smslots');
      if (!slots.length) { A.toast('Add at least one time slot, like 19:00'); return; }
      const days = ticked('#sdays'), earlyDays = ticked('#smdays'), shut = earlyDays.find(n => !days.includes(n));
      if (!days.length) { A.toast('Tick at least one opening day'); return; }
      if (shut != null) { A.toast(`Tick ${S.DAYS[shut]} under Open on too, or untick its morning`); return; }
      if (earlyDays.length && !early.length) { A.toast('Add at least one morning time slot, like 09:00'); return; }
      Object.assign(s, {
        name: $('#sname').value.trim() || s.name, phone: $('#sphone').value.trim(), address: $('#saddr').value.trim(),
        email: $('#smail').value.trim(), directions: $('#sdir').value.trim(), mapPlace: $('#smap').value.trim(), openDays: days, openTime: $('#sopen').value || s.openTime, closeTime: $('#sclose').value || s.closeTime,
        tagline: $('#stag').value.trim(), timeSlots: slots,
        morning: { days: earlyDays, openTime: $('#smopen').value || '09:00', closeTime: $('#smclose').value || '12:00', timeSlots: early },
        serviceCharge: Math.max(0, +$('#ssvc').value || 0), sst: Math.max(0, +$('#ssst').value || 0),
        refundDays: Math.max(0, Math.min(365, Math.round(+$('#sref').value || 0)))
      });
      A.save('Settings saved');
    });
    $('#sexport').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(A.data(), null, 2)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'aram-makai-backup-' + S.today(0) + '.json'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    });
    $('#sreset').addEventListener('click', () => {
      if (!confirm('Reset all floors, tables, menu, sets, settings, reservations and feedback to the demo data? User accounts are kept. This cannot be undone.')) return;
      S.reset(); A.toast('Demo data restored'); A.go('settings');
    });
  };
})();
