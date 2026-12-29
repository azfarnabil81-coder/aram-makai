/* =========================================================
   Aram Makai – home page
   Fills in the menu, opening hours and contact details from
   the same data the admin page edits (js/store.js).
   ========================================================= */
(function () {
  const S = window.AMStore, data = S.load(), cfg = data.settings, esc = S.esc;
  const $ = s => document.querySelector(s);
  let cuisine = 'local';

  /* one picture per course, taken from the 3D dishes */
  const PICS = {
    local: [['l-appetizer', 'Linut with sambal'], ['l-main', 'Ikan empurau panggang'], ['l-dessert', 'Gula apong panna cotta'], ['l-drink', 'Roselle Borneo fizz']],
    western: [['w-appetizer', 'Siberian caviar on ice'], ['w-main', 'Japan A5 Miyazaki wagyu ribeye'], ['w-dessert', 'Chocolate mousse with caramel drizzle'], ['w-drink', 'Berry and mint mocktail']]
  };

  const price = i => `RM ${+i.price % 1 ? (+i.price).toFixed(2) : +i.price}${i.unit ? `<small>per ${esc(i.unit)}</small>` : ''}`;
  function renderMenu() {
    $('#courses').innerHTML = S.COURSES.map((course, n) => {
      const items = data.menu.filter(i => i.available && i.cuisine === cuisine && i.course === course), pic = PICS[cuisine][n];
      return `<section class="course${n === 3 ? ' drinks' : ''}">
        <img src="assets/home/${pic[0]}.webp" width="880" height="620" loading="lazy" alt="${esc(pic[1])}">
        <h3>${esc(course)}</h3>
        <ul>${items.map(i => `<li><b>${esc(i.name)}</b><span class="price">${price(i)}</span><p>${esc(i.desc)}</p></li>`).join('') || '<li><p>Ask us what is on tonight.</p></li>'}</ul>
      </section>`;
    }).join('');
    document.querySelectorAll('#cuisine button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === cuisine));
  }

  function renderVisit() {
    const today = S.today(0), day = new Date(today + 'T00:00').getDay(), hours = `${S.clock(cfg.openTime)} to ${S.clock(cfg.closeTime)}`;
    $('#hours').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
      const open = (cfg.openDays || []).includes(d);
      return `<tr class="${d === day ? 'now' : ''}${open ? '' : ' shut'}"><th scope="row">${S.DAYS[d]}${d === day ? '<small>Today</small>' : ''}</th><td>${open ? esc(hours) : 'Closed'}</td></tr>`;
    }).join('');
    const last = (cfg.timeSlots || []).slice().sort().pop();
    $('#lastTable').textContent = last ? `Dinner only. The last table is at ${S.clock(last)}.` : '';

    const next = S.nextOpenDay(today), slotsLeft = (cfg.timeSlots || []).some(t => S.diningTime({ date: today, time: t }) > Date.now());
    const later = S.nextOpenDay(S.today(1)), dayName = d => d === S.today(1) ? 'tomorrow' : 'on ' + S.DAYS[new Date(d + 'T00:00').getDay()];
    $('#today').textContent = !(cfg.openDays || []).length ? '' : next === today && slotsLeft ? `Open tonight, ${hours}` : `${next === today ? 'No more tables tonight.' : 'Closed today.'} We open again ${dayName(later)} at ${S.clock(cfg.openTime)}.`;

    const place = cfg.address, query = encodeURIComponent(cfg.mapPlace || place);
    $('#address').textContent = place; $('#directions').textContent = cfg.directions || '';
    $('#map').src = `https://www.google.com/maps?q=${query}&z=16&output=embed`;
    $('#mapLink').href = `https://www.google.com/maps/search/?api=1&query=${query}`;
    $('#phone').textContent = cfg.phone; $('#phone').href = 'tel:' + String(cfg.phone).replace(/[^+\d]/g, '');
    $('#email').textContent = cfg.email; $('#email').href = 'mailto:' + cfg.email;
    if (cfg.serviceCharge || cfg.sst) $('#charges').textContent = `, before ${[cfg.serviceCharge && cfg.serviceCharge + '% service charge', cfg.sst && cfg.sst + '% SST'].filter(Boolean).join(' and ')}`;
  }

  document.querySelectorAll('[data-name]').forEach(e => { e.textContent = cfg.name; });
  const floors = data.floors.map(f => f.name);
  $('#floorsText').textContent = floors.length > 1 ? `The shophouse has ${floors.length} floors to dine on: ${floors.slice(0, -1).join(', ')} and ${floors[floors.length - 1]}. You can walk through all of them in 3D and pick the exact table you want.` : 'You can walk through the dining room in 3D and pick the exact table you want.';

  $('#cuisine').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cuisine = b.dataset.c; renderMenu(); } });
  const nav = $('#nav'), more = $('#more'), setNav = open => { nav.classList.toggle('open', open); more.setAttribute('aria-expanded', open); };
  more.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', () => setNav(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); more.focus(); } });
  const onScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });

  renderMenu(); renderVisit(); onScroll();
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); } // the menu has only just been added
})();
