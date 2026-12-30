/* =========================================================
   Aram Makai – home page
   Fills in the menu, opening hours and contact details from
   the same data the admin page edits (js/store.js).
   ========================================================= */
(function () {
  const S = window.AMStore, data = S.load(), cfg = data.settings, esc = S.esc;
  const $ = s => document.querySelector(s);
  const DRINKS = 'Water and drinks';
  let cuisine = 'local';

  const PHOTOS = window.AMPhotos || {}; // real dish photos, listed in js/photos.js

  const price = i => `RM ${+i.price % 1 ? (+i.price).toFixed(2) : +i.price}${i.unit ? `<small>per ${esc(i.unit)}</small>` : ''}`;
  const LEADS = ['l16', 'l20', 'l9', 'w23', 'w17', 'w1']; // dishes with a big photo (<id>-lg.webp) that open a course

  const photo = (i, big) => {
    const p = PHOTOS[i.id];
    if (!p) return '<span class="no-photo" aria-hidden="true"></span>';
    const tall = i.course === DRINKS, size = tall ? 'width="480" height="640"' : big ? 'width="960" height="960"' : 'width="600" height="600"';
    return `<img src="assets/dishes/${i.id}${big ? '-lg' : ''}.webp" ${size} loading="lazy" decoding="async" alt="${esc(p.alt)}">`;
  };
  const words = i => `<div class="dish-text"><b>${esc(i.name)}</b><p>${esc(i.desc)}</p><span class="price">${price(i)}</span></div>`;
  const plate = (i, big) => `<div class="dish-plate">${photo(i, big)}</div>`;

  /* dishes per row, so the last row is never left with one lonely plate */
  const perRow = (n, max) => n <= max ? n : Math.ceil(n / Math.ceil(n / max));
  const rows = n => `style="--row:${perRow(n, 5)};--row-m:${perRow(n, 3)}"`;

  function courseHtml(course) {
    const items = data.menu.filter(i => i.available && i.cuisine === cuisine && i.course === course);
    if (!items.length) return `<section class="course"><h3>${esc(course)}</h3><p>Ask us what is on tonight.</p></section>`;
    if (course === DRINKS) return `<section class="course bar"><h3>${esc(course)}</h3>
      <ul class="shelf" style="--row:${perRow(items.length, 7)};--row-m:${perRow(items.length, 4)}">${items.map(i => `<li><div class="niche">${photo(i)}</div>${words(i)}</li>`).join('')}</ul></section>`;
    const lead = items.find(i => LEADS.includes(i.id)) || items[0], rest = items.filter(i => i !== lead);
    return `<section class="course">
      <div class="lead">${plate(lead, LEADS.includes(lead.id) && PHOTOS[lead.id])}<div class="lead-side"><h3>${esc(course)}</h3>${words(lead)}</div></div>
      ${rest.length ? `<ul class="plates" ${rows(rest.length)}>${rest.map(i => `<li>${plate(i)}${words(i)}</li>`).join('')}</ul>` : ''}
    </section>`;
  }
  function renderMenu() {
    const box = $('#courses');
    box.className = cuisine; // Sarawak plates get the woven rim, Western plates a gold line
    box.innerHTML = S.COURSES.map(courseHtml).join('');
    document.querySelectorAll('#cuisine button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === cuisine));
  }

  function renderVisit() {
    const today = S.today(0), weekday = d => new Date(d + 'T00:00').getDay(), day = weekday(today);
    $('#hours').innerHTML = [1, 2, 3, 4, 5, 6, 0].map(d => {
      const open = S.sessions(d);
      return `<tr class="${d === day ? 'now' : ''}${open.length ? '' : ' shut'}"><th scope="row">${S.DAYS[d]}${d === day ? '<small>Today</small>' : ''}</th><td>${open.map(x => esc(S.span(x))).join('<br>') || 'Closed'}</td></tr>`;
    }).join('');
    const lastOf = slots => (slots || []).slice().sort().pop(), last = lastOf(cfg.timeSlots), m = cfg.morning || {}, early = (m.days || []).filter(d => S.sessions(d).length), lastEarly = early.length && lastOf(m.timeSlots);
    $('#lastTable').textContent = !last ? '' : lastEarly ? `The last table is at ${S.clock(last)}, and at ${S.clock(lastEarly)} on ${S.daysText(early)} morning.` : `Dinner only. The last table is at ${S.clock(last)}.`;

    const left = S.sessions(day).filter(x => x.timeSlots.some(t => S.diningTime({ date: today, time: t }) > Date.now())); // sessions that can still be booked today
    const later = S.nextOpenDay(S.today(1)), dayName = d => d === S.today(1) ? 'tomorrow' : 'on ' + S.DAYS[weekday(d)];
    $('#today').textContent = !(cfg.openDays || []).length ? '' : left.length ? `Open ${S.toMin(left[0].openTime) < 17 * 60 ? 'today' : 'tonight'}, ${left.map(S.span).join(' and ')}` : `${S.isOpenOn(today) ? 'No more tables tonight.' : 'Closed today.'} We open again ${dayName(later)} at ${S.clock(S.sessions(weekday(later))[0].openTime)}.`;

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

  $('#cuisine').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.c !== cuisine) { cuisine = b.dataset.c; renderMenu(); $('#courses').classList.add('serve'); } });
  const nav = $('#nav'), more = $('#more'), setNav = open => { nav.classList.toggle('open', open); more.setAttribute('aria-expanded', open); };
  more.addEventListener('click', () => setNav(!nav.classList.contains('open')));
  nav.addEventListener('click', () => setNav(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); more.focus(); } });
  const onScroll = () => document.body.classList.toggle('scrolled', window.scrollY > 40);
  window.addEventListener('scroll', onScroll, { passive: true });

  /* what js/app-account.js needs for log in, my bookings and reviews on this page */
  let toastTimer;
  window.AMApp = {
    fmtDate: S.fmtDate,
    toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2600); }
  };
  document.addEventListener('DOMContentLoaded', () => window.AMApp.initAccount());

  renderMenu(); renderVisit(); onScroll();
  if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); } // the menu has only just been added
})();
