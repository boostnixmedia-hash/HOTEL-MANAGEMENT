/* Front office: dashboard, check-in/out, bookings + tape chart, folio, rooms, room categories, guests */
'use strict';
const greet = () => { const hr = new Date().getHours(); return hr < 12 ? tb('Good morning', 'শুভ সকাল') : hr < 17 ? tb('Good afternoon', 'শুভ দুপুর') : tb('Good evening', 'শুভ সন্ধ্যা'); };
const occOn = d => where('bookings', b => ['checked_in', 'checked_out', 'confirmed', 'pending'].includes(b.status) && b.check_in <= d && b.check_out > d && b.room_id).length;
const sellable = () => where('rooms', r => !r.block).length || 1;
function roomRevOn(d) { return sum(where('bookings', b => !['cancelled', 'no_show'].includes(b.status) && b.check_in <= d && b.check_out > d), b => b.rate); }
function payOn(d) { return sum(where('payments', p => p.date === d), p => p.kind === 'refund' ? -p.amount : p.amount); }
function guestCell(b) { const g = get('guests', b.guest_id) || {}; return '<div class="who">' + avatar(g.name || '?', 'sm') + '<span><b>' + h(g.name) + (g.vip ? ' <span class="vip">★ VIP</span>' : '') + '</b><small>' + h(b.code) + ' · ' + h(g.phone || '') + '</small></span></div>'; }

/* ================= DASHBOARD ================= */
PAGES.dashboard = el => {
  const fin = can('payments') || can('reports');
  const td = today(), rooms = all('rooms'), sell = sellable();
  const occ = occOn(td), occPct = Math.round(occ / sell * 100);
  const arr = where('bookings', b => ['confirmed', 'pending'].includes(b.status) && b.check_in === td);
  const arrDone = where('bookings', b => b.status !== 'cancelled' && b.actual_in && b.actual_in.slice(0, 10) === td).length;
  const dep = where('bookings', b => b.status === 'checked_in' && b.check_out <= td);
  const depDone = where('bookings', b => b.status === 'checked_out' && b.check_out === td).length;
  const inh = where('bookings', b => b.status === 'checked_in');
  const guestsIn = sum(inh, b => b.adults + b.children);
  const collected = payOn(td), yCollected = payOn(addDays(td, -1));
  const monthStart = td.slice(0, 8) + '01';
  let mRoomRev = 0, mNights = 0; for (let d = monthStart; d <= td; d = addDays(d, 1)) { mRoomRev += roomRevOn(d); mNights += occOn(d); }
  const daysSoFar = diffDays(monthStart, td) + 1;
  const adr = mNights ? mRoomRev / mNights : 0, revpar = mRoomRev / (sell * daysSoFar);
  const dues = sum(where('bookings', b => ['checked_in'].includes(b.status)), b => Math.max(0, folio(b).due));
  const states = rooms.map(r => ({ r, ...roomState(r) }));
  const cnt = k => states.filter(x => x.s === k).length;
  const dirty = rooms.filter(r => r.hk === 'dirty').length;
  const L14 = [...Array(14)].map((_, i) => addDays(td, i - 13)), N7 = [...Array(10)].map((_, i) => addDays(td, i));
  const srcMap = {}; where('bookings', b => b.check_in >= addDays(td, -30) && b.status !== 'cancelled').forEach(b => srcMap[b.source] = (srcMap[b.source] || 0) + 1);
  const srcs = Object.entries(srcMap).sort((a, b) => b[1] - a[1]);
  const recent = all('bookings').slice().sort((a, b) => (b.created || '') < (a.created || '') ? -1 : 1).slice(0, 6);
  const low = where('inv_items', i => +i.qty <= +i.reorder).slice(0, 5);
  const hk = where('hk_tasks', x => x.status !== 'done').slice(0, 5);
  const restToday = sum(where('orders', o => (o.created || '').slice(0, 10) === td && o.status !== 'void'), o => o.total);
  const trend = yCollected ? Math.round((collected - yCollected) / yCollected * 100) : 0;

  el.innerHTML =
    '<div class="hero"><div style="position:relative;z-index:1"><h2>' + greet() + ', ' + h(ME.name.split(' ')[0]) + '</h2><p>' + h(DOW[parseD(td).getDay()] + ', ' + dfmt(td)) + ' · ' + h(tb(occPct + '% occupied tonight, ' + arr.length + ' arrivals and ' + dep.length + ' departures still to handle.', 'আজ রাতে ' + occPct + '% রুম ভর্তি, ' + arr.length + 'টি চেক-ইন আর ' + dep.length + 'টি চেক-আউট বাকি।')) + '</p></div>' +
    '<div class="hq">' + (canEdit('bookings') ? btn(t('New booking'), 'newBooking', 'plus', 'gold') + btn(t('Walk-in'), 'walkIn', 'door-enter') : '') + (canEdit('restaurant') ? btn(t('New order'), 'go', 'tools-kitchen-2', '', 'restaurant') : '') + (canEdit('expenses') ? btn(t('Add expense'), 'quickExpense', 'receipt') : '') + '</div></div>' +
    '<div class="kpis">' +
    kpi(t('Occupancy') + ' · ' + t('Today'), occPct + '%', occ + ' / ' + sell + ' ' + tb('rooms sold', 'রুম বিক্রি'), 'bed', 'accent') +
    kpi(t('Arrivals'), arr.length, arrDone + ' ' + tb('checked in already', 'জন চেক-ইন হয়েছে'), 'door-enter') +
    kpi(t('Departures'), dep.length, depDone + ' ' + tb('checked out already', 'জন চেক-আউট হয়েছে'), 'door-exit') +
    kpi(t('In-house'), guestsIn, inh.length + ' ' + tb('rooms occupied', 'রুমে গেস্ট'), 'users', 'm-mid') +
    (fin ? kpi(tb('Collected today', 'আজ আদায়'), money(collected), (trend >= 0 ? '<span class="up">▲ ' + trend + '%</span>' : '<span class="down">▼ ' + Math.abs(trend) + '%</span>') + ' ' + tb('vs yesterday', 'গতকালের তুলনায়'), 'cash') +
    kpi(tb('Avg room price', 'গড় রুম ভাড়া'), money(Math.round(adr)), tb('per night sold, this month', 'প্রতি বিক্রি রাত, এই মাস'), 'trending-up', 'm-low') +
    kpi(tb('Income per room', 'প্রতি রুমে আয়'), money(Math.round(revpar)), tb('per room per night, this month', 'প্রতি রুম প্রতি রাত, এই মাস'), 'chart-pie', 'm-low') +
    kpi(tb('Guests still owe', 'গেস্টদের বাকি'), money(dues), tb('collect before check-out', 'চেক-আউটের আগে আদায় করুন'), 'wallet') :
      kpi(t('Dirty'), dirty, tb('rooms to clean', 'রুম পরিষ্কার করতে হবে'), 'spray') + kpi(t('Available'), cnt('vacant'), tb('rooms free now', 'এখন খালি রুম'), 'bed', 'm-low') +
      kpi(tb('Open tasks', 'বাকি কাজ'), where('hk_tasks', x => x.status !== 'done').length, tb('housekeeping', 'হাউসকিপিং'), 'clipboard-list', 'm-low') + kpi(tb('Open orders', 'চলমান অর্ডার'), where('orders', o => o.status === 'open').length, tb('restaurant', 'রেস্টুরেন্ট'), 'tools-kitchen-2')) +
    '</div>' +
    '<div class="grid ' + (fin ? 'g-main' : '') + ' mb">' + (fin ? '<div class="card"><div class="c-h"><h3>' + h(tb('Revenue, last 14 days', 'গত ১৪ দিনের আয়')) + '</h3><span class="muted" style="font-size:13px">' + money(sum(L14, d => roomRevOn(d))) + ' ' + tb('room revenue', 'রুম আয়') + '</span></div><div class="c-b">' + chartBox('chRev', 300) + '</div></div>' : '') +
    '<div class="card"><div class="c-h"><h3>' + t('Room status') + '</h3><a href="#rooms">' + t('View all') + '</a></div><div class="c-b">' +
    '<div class="legend-row mb">' + Object.entries(ROOM_STATE).map(([k, [l, tone]]) => '<span class="chip t-' + tone + '"><i></i>' + h(t(l)) + ' <b>' + cnt(k) + '</b></span>').join('') + '<span class="chip t-red"><i></i>' + t('Dirty') + ' <b>' + dirty + '</b></span></div>' +
    '<div class="mini-rooms">' + states.map(x => '<a href="#" class="t-' + ROOM_STATE[x.s][1] + '" data-a="openRoom" data-id="' + x.r.id + '" title="' + h(x.r.number + ' · ' + t(ROOM_STATE[x.s][0])) + '">' + h(x.r.number) + '</a>').join('') + '</div></div></div></div>' +
    '<div class="grid g3 mb"><div class="card"><div class="c-h"><h3>' + h(tb('Occupancy forecast, next 10 days', 'আগামী ১০ দিনের অকুপেন্সি')) + '</h3></div><div class="c-b">' + chartBox('chOcc', 190) + '</div></div>' +
    '<div class="card"><div class="c-h"><h3>' + h(tb('Booking sources, 30 days', 'বুকিং কোথা থেকে, ৩০ দিন')) + '</h3></div><div class="c-b">' + donut(srcs.slice(0, 6).map(([l, v], i) => ({ l, v, c: PAL[i] })), 130) + '</div></div>' +
    (fin ? '<div class="card"><div class="c-h"><h3>' + h(tb('Today at a glance', 'আজকের সারসংক্ষেপ')) + '</h3></div><div class="c-b"><div class="bars">' +
    [[tb('Restaurant sales', 'রেস্টুরেন্ট বিক্রি'), restToday], [tb('Room revenue', 'রুম আয়'), roomRevOn(td)], [tb('Payments in', 'আদায়'), collected]].concat(can('expenses') ? [[tb('Expenses', 'খরচ'), sum(where('expenses', x => x.date === td), x => x.amount)]] : [])
      .map(([l, v], i, a) => { const mx = Math.max(...a.map(x => x[1]), 1); return '<div class="br"><span>' + h(l) + '</span><div class="bt"><i style="width:' + (v / mx * 100) + '%;background:' + PAL[i] + '"></i></div><b class="r num">' + money(v) + '</b></div>'; }).join('') + '</div></div></div>' : '') + '</div>' +
    '<div class="grid g-main"><div class="card"><div class="c-h"><h3>' + t('Recent bookings') + '</h3><a href="#bookings">' + t('View all') + '</a></div>' +
    table([{ l: 'Guest', r: guestCell }, { l: 'Room', r: b => h(roomNo(b.room_id)) + '<br><small class="muted">' + h(typeName((get('rooms', b.room_id) || {}).type_id)) + '</small>' }, { l: 'Stay', r: b => dshort(b.check_in) + ' → ' + dshort(b.check_out) }, { l: 'Status', r: b => sBadge(b.status) }].concat(fin ? [{ l: 'Total', num: 1, r: b => money(folio(b).total) }] : []), recent, { rowAttr: b => ' class="clickable" data-a="openBooking" data-id="' + b.id + '"' }) + '</div>' +
    '<div class="grid"><div class="card"><div class="c-h"><h3>' + h(tb('Housekeeping queue', 'হাউসকিপিং কাজ')) + '</h3><a href="#housekeeping">' + t('View all') + '</a></div><div class="c-b">' +
    (hk.length ? hk.map(x => '<div class="row between" style="padding:6px 0;border-bottom:1px dashed var(--line)"><span><b>' + t('Room') + ' ' + h(roomNo(x.room_id)) + '</b> · ' + h(x.type) + '<br><small class="muted">' + h(empName(x.employee_id)) + '</small></span>' + badge(x.status === 'in_progress' ? 'In progress' : 'Pending', x.status === 'in_progress' ? 'amber' : 'red') + '</div>').join('') : '<p class="muted">' + h(tb('No open tasks.', 'কোনো কাজ বাকি নেই।')) + '</p>') + '</div></div>' +
    '<div class="card"><div class="c-h"><h3>' + t('Low stock') + '</h3><a href="#inventory">' + t('View all') + '</a></div><div class="c-b">' +
    (low.length ? low.map(i => '<div class="row between" style="padding:6px 0;border-bottom:1px dashed var(--line)"><span>' + h(i.name) + '</span><b class="down">' + i.qty + ' ' + h(i.unit) + '</b></div>').join('') : '<p class="muted">' + h(tb('Stock levels are fine.', 'স্টক ঠিক আছে।')) + '</p>') + '</div></div></div></div>';
  barChart('chRev', L14.map(dshort), [{ name: tb('Room revenue', 'রুম আয়'), data: L14.map(roomRevOn), color: cssv('--p', '#141414') }, { name: tb('Payments collected', 'আদায়'), data: L14.map(payOn), color: cssv('--gold', '#8c8c8c') }]);
  barChart('chOcc', N7.map(d => dshort(d)), [{ name: 'Occupancy', data: N7.map(d => occOn(d) / sell * 100), color: cssv('--p', '#141414') }], { pct: 1, line: 1 });
};
GACT.quickExpense = () => expenseForm(null);

/* ================= BOOKING FORM ================= */
GACT.newBooking = (id, el) => bookingForm({});
GACT.walkIn = () => bookingForm({ walkin: 1 });
const validPhone = v => { const d = String(v || '').replace(/[\s-]/g, ''); return /^(\+?88)?01[3-9]\d{8}$/.test(d) || /^\+\d{8,15}$/.test(d); };
function bookingForm(pre = {}) {
  if (!canEdit('bookings')) { toast(tb('No permission', 'অনুমতি নেই'), 'red'); return; }
  const td = today();
  const st0 = { ci: pre.check_in || td, co: pre.check_out || addDays(pre.check_in || td, 1), type: pre.type_id || (pre.room_id ? get('rooms', pre.room_id).type_id : 3), sel: pre.room_id ? [pre.room_id] : [] };
  const body = '<div class="grid-f">' +
    '<div class="sec-t" style="border:0;margin:0;padding:0">' + h(tb('Guest', 'গেস্ট')) + '</div>' +
    '<label class="fld c-third"><span>' + t('Phone') + ' <i class="req">*</i></span><input name="phone" id="bf-phone" list="bf-gl" required placeholder="01XXXXXXXXX" autocomplete="off"><datalist id="bf-gl">' + all('guests').map(g => '<option value="' + h(g.phone) + '">' + h(g.name) + '</option>').join('') + '</datalist></label>' +
    '<label class="fld c-third"><span>' + t('Name') + ' <i class="req">*</i></span><input name="name" id="bf-name" required></label>' +
    '<label class="fld c-third"><span>' + t('Email') + '</span><input name="email" id="bf-email" type="email"></label>' +
    '<label class="fld c-third"><span>' + h(tb('ID type', 'আইডি ধরন')) + '</span><select name="id_type" id="bf-idt">' + opts(['NID', 'Passport', 'Driving licence', 'Birth certificate'], 'NID') + '</select></label>' +
    '<label class="fld c-third"><span>' + h(tb('ID number', 'আইডি নম্বর')) + '</span><input name="id_no" id="bf-idn"></label>' +
    '<label class="fld c-third"><span>' + h(tb('Nationality', 'জাতীয়তা')) + '</span><input name="nationality" id="bf-nat" value="Bangladeshi"></label>' +
    '<div class="sec-t">' + h(tb('Stay', 'থাকার সময়')) + '</div>' +
    '<label class="fld c-third"><span>' + t('Check-in') + '</span><input type="date" name="check_in" id="bf-ci" value="' + st0.ci + '" required></label>' +
    '<label class="fld c-third"><span>' + t('Check-out') + '</span><input type="date" name="check_out" id="bf-co" value="' + st0.co + '" required></label>' +
    '<label class="fld c-third"><span>' + h(tb('Room category', 'রুম ক্যাটাগরি')) + '</span><select name="type_id" id="bf-type">' + opts(kv('room_types'), st0.type) + '</select></label>' +
    '<div class="c-full"><div class="row between" style="margin-bottom:6px"><span class="muted" style="font-size:13px;font-weight:600" id="bf-avail"></span><span class="muted" style="font-size:12.5px">' + h(tb('Pick one room, or several for a group booking', 'একটা রুম বাছুন, গ্রুপ বুকিংয়ে একাধিক')) + '</span></div><div class="pick-rooms" id="bf-rooms"></div></div>' +
    '<label class="fld c-sixth"><span>' + t('Adults') + '</span><input type="number" name="adults" value="2" min="1"></label>' +
    '<label class="fld c-sixth"><span>' + t('Children') + '</span><input type="number" name="children" value="0" min="0"></label>' +
    '<label class="fld c-third"><span>' + h(tb('Rate per night', 'প্রতি রাতের ভাড়া')) + ' (' + CURR().trim() + ')</span><input type="number" name="rate" id="bf-rate" min="0" step="1"></label>' +
    '<label class="fld c-third"><span>' + t('Discount') + ' (' + CURR().trim() + ')</span><input type="number" name="discount" value="0" min="0"></label>' +
    '<label class="fld c-third"><span>' + t('Source') + '</span><select name="source">' + opts(sources(), pre.walkin ? 'Walk-in' : 'Phone') + '</select></label>' +
    '<label class="fld c-third"><span>' + h(tb('Meal plan', 'খাবার')) + '</span><select name="meal_plan">' + opts(['Room only', 'Breakfast included', 'Half board', 'Full board'], 'Breakfast included') + '</select></label>' +
    '<label class="fld c-third"><span>' + t('Status') + '</span><select name="status">' + opts([['confirmed', t('Confirmed')], ['pending', t('Pending')]], 'confirmed') + '</select></label>' +
    '<div class="sec-t">' + h(tb('Advance payment', 'অগ্রিম')) + '</div>' +
    '<label class="fld c-third"><span>' + t('Amount') + ' (' + CURR().trim() + ')</span><input type="number" name="advance" value="0" min="0"></label>' +
    '<label class="fld c-third"><span>' + t('Method') + '</span><select name="method">' + opts(payMethods(), 'Cash') + '</select></label>' +
    '<label class="fld c-third"><span>' + h(tb('Transaction ref', 'ট্রানজেকশন নং')) + '</span><input name="ref"></label>' +
    '<label class="fld c-full"><span>' + t('Notes') + '</span><input name="notes" placeholder="' + h(tb('Special requests, arrival time…', 'বিশেষ অনুরোধ, আসার সময়…')) + '"></label>' +
    '<label class="fld chk c-full"><input type="checkbox" name="checkin_now" id="bf-now"' + (pre.walkin || st0.ci === td ? '' : '') + (pre.walkin ? ' checked' : '') + '><span>' + h(tb('Check the guest in right now (walk-in)', 'এখনই চেক-ইন করুন (ওয়াক-ইন)')) + '</span></label>' +
    '<div class="c-full sumbox" id="bf-sum"></div></div>';
  modal(pre.walkin ? tb('Walk-in check-in', 'ওয়াক-ইন চেক-ইন') : t('New booking'), body, {
    wide: 1, steps: 1, ok: pre.walkin ? tb('Check in', 'চেক-ইন করুন') : tb('Create booking', 'বুকিং করুন'),
    stepCheck: (i, f) => { if (i === 0 && !validPhone(f.phone.value)) { toast(tb('Enter a valid phone number (e.g. 01712345678)', 'সঠিক ফোন নম্বর দিন (যেমন 01712345678)'), 'red'); f.phone.focus(); return false; } if (i === 1 && !st0.sel.length) { toast(tb('Please choose a room', 'একটা রুম বাছুন'), 'red'); return false; } },
    onOpen: f => {
      const upd = () => {
        const ci = $('#bf-ci').value, co = $('#bf-co').value, type = +$('#bf-type').value;
        if (co <= ci) $('#bf-co').value = addDays(ci, 1);
        const free = freeRooms(ci, $('#bf-co').value, type);
        st0.sel = st0.sel.filter(id => free.some(r => r.id === id));
        if (!st0.sel.length && free.length) st0.sel = [free[0].id];
        $('#bf-avail').textContent = free.length + ' ' + tb('rooms free for these dates', 'টি রুম খালি এই তারিখে');
        $('#bf-rooms').innerHTML = free.length ? free.map(r => '<label><input type="checkbox" value="' + r.id + '"' + (st0.sel.includes(r.id) ? ' checked' : '') + '><b>' + h(r.number) + '</b><span class="muted">' + h(t('Floor')) + ' ' + h(r.floor) + '</span><span class="muted">' + h(r.view_type) + '</span></label>').join('') : '<p class="muted">' + h(tb('No room of this category is free. Try other dates or another category.', 'এই ক্যাটাগরির কোনো রুম খালি নেই। অন্য তারিখ বা ক্যাটাগরি দেখুন।')) + '</p>';
        if (!f.rate.dataset.touched) f.rate.value = rateFor(type, ci);
        sumUp();
      };
      const sumUp = () => {
        const n = nights($('#bf-ci').value, $('#bf-co').value), rooms = st0.sel.length || 0, rate = +f.rate.value || 0, disc = +f.discount.value || 0;
        const base = Math.max(0, n * rate * rooms - disc), sc = Math.round(base * (+S().service_charge || 0) / 100), vat = Math.round((base + sc) * (+S().vat || 0) / 100);
        $('#bf-sum').innerHTML = '<div class="ln"><span>' + nightsTxt(n) + ' × ' + rooms + ' ' + t('Rooms') + ' × ' + money(rate) + '</span><b>' + money(n * rate * rooms) + '</b></div>' + (disc ? '<div class="ln"><span>' + t('Discount') + '</span><b>-' + money(disc) + '</b></div>' : '') +
          '<div class="ln"><span>' + t('Service charge') + ' ' + S().service_charge + '% + ' + t('VAT') + ' ' + S().vat + '%</span><b>' + money(sc + vat) + '</b></div><div class="ln tot"><span>' + t('Grand total') + '</span><b>' + money(base + sc + vat) + '</b></div>';
      };
      $('#bf-rooms').addEventListener('change', e => { st0.sel = $$('#bf-rooms input:checked').map(i => +i.value); sumUp(); });
      ['bf-ci', 'bf-co', 'bf-type'].forEach(id => $('#' + id).addEventListener('change', upd));
      f.rate.addEventListener('input', () => { f.rate.dataset.touched = 1; sumUp(); }); f.discount.addEventListener('input', sumUp);
      $('#bf-phone').addEventListener('change', () => { const g = all('guests').find(x => x.phone === $('#bf-phone').value.trim()); if (g) { $('#bf-name').value = g.name; $('#bf-email').value = g.email || ''; $('#bf-idt').value = g.id_type || 'NID'; $('#bf-idn').value = g.id_no || ''; $('#bf-nat').value = g.nationality || ''; toast(tb('Returning guest found: ', 'পুরনো গেস্ট পাওয়া গেছে: ') + g.name); } });
      if (pre.guest_id) { const g = get('guests', pre.guest_id); if (g) { $('#bf-phone').value = g.phone; $('#bf-phone').dispatchEvent(new Event('change')); } }
      upd();
    },
    onOk: d => {
      if (!validPhone(d.phone)) { toast(tb('Enter a valid phone number (e.g. 01712345678)', 'সঠিক ফোন নম্বর দিন (যেমন 01712345678)'), 'red'); return false; }
      if (!st0.sel.length) { toast(tb('Please choose a room', 'একটা রুম বাছুন'), 'red'); return false; }
      if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) { toast(tb('Email address looks wrong', 'ইমেইল ঠিক নেই'), 'red'); return false; }
      if (d.check_in < today() && !d.checkin_now) { toast(tb('Check-in date is in the past', 'চেক-ইনের তারিখ পেরিয়ে গেছে'), 'red'); return false; }
      if (d.check_out <= d.check_in) { toast(tb('Check-out must be after check-in', 'চেক-আউট চেক-ইনের পরে হতে হবে'), 'red'); return false; }
      if (d.checkin_now && d.check_in !== today()) { toast(tb('Walk-in check-in must start today', 'ওয়াক-ইন আজকের তারিখে হতে হবে'), 'red'); return false; }
      for (const rid of st0.sel) if (!roomFree(rid, d.check_in, d.check_out)) { toast(tb('Room ' + roomNo(rid) + ' was just booked. Pick another.', roomNo(rid) + ' নম্বর রুম বুক হয়ে গেছে।'), 'red'); return false; }
      let g = all('guests').find(x => x.phone === d.phone);
      if (g) put('guests', g.id, { name: d.name, email: d.email || g.email, id_type: d.id_type, id_no: d.id_no || g.id_no, nationality: d.nationality });
      else g = add('guests', { name: d.name, phone: d.phone, email: d.email, id_type: d.id_type, id_no: d.id_no, nationality: d.nationality, gender: '', dob: '', address: '', company: '', vip: 0, blacklist: 0, notes: '', created: today() });
      const grp = st0.sel.length > 1 ? 'GRP' + Date.now().toString().slice(-5) : '';
      let firstB = null;
      st0.sel.forEach((rid, i) => {
        const b = add('bookings', { code: nextCode('BK', 'bookings'), group_code: grp, guest_id: g.id, room_id: rid, check_in: d.check_in, check_out: d.check_out, adults: d.adults, children: d.children, rate: d.rate, discount: i === 0 ? d.discount : 0,
          status: d.checkin_now ? 'checked_in' : d.status, source: d.source, meal_plan: d.meal_plan, notes: d.notes, late_fee: 0, invoice_no: '', actual_in: d.checkin_now ? nowStamp() : '', actual_out: '', created: today(), created_by: ME.id });
        if (!firstB) firstB = b;
      });
      if (d.advance > 0) add('payments', { booking_id: firstB.id, order_id: null, date: today(), method: d.method, amount: d.advance, ref: d.ref, note: d.checkin_now ? 'Advance at check-in' : 'Advance for reservation', kind: 'payment', received_by: ME.id });
      logAct(d.checkin_now ? 'Walk-in check-in' : 'Booking created', firstB.code + ' · ' + g.name + (grp ? ' (group ' + st0.sel.length + ' rooms)' : ''));
      toast(d.checkin_now ? tb('Checked in to room ' + roomNo(firstB.room_id), roomNo(firstB.room_id) + ' নম্বর রুমে চেক-ইন হয়েছে') : tb('Booking ' + firstB.code + ' created', 'বুকিং ' + firstB.code + ' হয়েছে'));
      location.hash = 'folio-' + firstB.id; refresh();
    }
  });
}

/* ================= BOOKINGS: list + tape chart ================= */
PAGES.bookings = el => {
  const S0 = st('bk', { view: 'chart', start: addDays(today(), -2), status: '' });
  el.innerHTML = head(t('Booking & Reservation'), isPhone() ? '' : h(tb('Drag a booking on the chart to move it to another room or date. Click an empty box to book.', 'চার্টে বুকিং টেনে অন্য রুম বা তারিখে নিন। খালি ঘরে ক্লিক করে বুক করুন।')),
    '<div class="seg">' + [['chart', 'Calendar', 'calendar'], ['list', 'List', 'list-details']].map(([k, l, ic]) => '<button class="' + (S0.view === k ? 'on' : '') + '" data-a="bkView" data-id="' + k + '">' + icon(ic, 17) + h(t(l)) + '</button>').join('') + '</div>' +
    (canEdit('bookings') ? btn(t('New booking'), 'newBooking', 'plus', 'pri') : ''));
  ACT.bkView = v => { S0.view = v; rerender(); };
  if (S0.view === 'chart') tapeChart(el, S0); else bookingList(el, S0);
};
function bookingList(el, S0) {
  const box = document.createElement('div'); el.appendChild(box);
  const counts = s => where('bookings', b => !s || b.status === s).length;
  box.innerHTML = tabs([['', 'All', counts('')], ['pending', 'Pending', counts('pending')], ['confirmed', 'Confirmed', counts('confirmed')], ['checked_in', 'Checked in', counts('checked_in')], ['checked_out', 'Checked out', counts('checked_out')], ['cancelled', 'Cancelled', counts('cancelled')]], S0.status, 'bkTab');
  ACT.bkTab = s => { S0.status = s; st('bkl').pg = 1; rerender(); };
  crudView(box, {
    key: 'bkl', tb: 'bookings', mod: 'bookings', title: 'Booking & Reservation', noHead: 1, noActs: 0, per: 15,
    rows: () => where('bookings', b => !S0.status || b.status === S0.status),
    sort: (a, b) => a.check_in < b.check_in ? 1 : -1,
    text: b => b.code + ' ' + guestName(b.guest_id) + ' ' + roomNo(b.room_id) + ' ' + (get('guests', b.guest_id) || {}).phone + ' ' + b.source,
    filters: [{ k: 'source', l: 'Source', opts: sources() }, { k: 'type', l: 'Room', opts: kv('room_types'), fn: (b, v) => (get('rooms', b.room_id) || {}).type_id === +v }],
    cols: [{ l: 'Guest', r: guestCell, csv: b => guestName(b.guest_id) }, { l: 'Room', r: b => '<b>' + h(roomNo(b.room_id)) + '</b><br><small class="muted">' + h(typeName((get('rooms', b.room_id) || {}).type_id)) + '</small>', csv: b => roomNo(b.room_id) },
      { l: 'Check-in', r: b => dfmt(b.check_in), csv: b => b.check_in }, { l: 'Check-out', r: b => dfmt(b.check_out), csv: b => b.check_out }, { l: 'Nights', r: b => nights(b.check_in, b.check_out) }, { l: 'Source', k: 'source' },
      { l: 'Status', r: b => sBadge(b.status) + (b.group_code ? ' ' + badge('Group', 'violet') : ''), csv: b => b.status }, { l: 'Total', num: 1, r: b => money(folio(b).total), csv: b => folio(b).total }, { l: 'Due', num: 1, r: b => { const d = folio(b).due; return d > 0 && b.status !== 'cancelled' ? '<b class="down">' + money(d) + '</b>' : '<span class="muted">—</span>'; }, csv: b => folio(b).due }],
    acts: b => ibtn('openBooking', 'eye', b.id, t('View')),
    rowAttr: b => ''
  });
}
function tapeChart(el, S0) {
  const ph = isPhone(), days = ph ? (S0.pdays || 3) : 16;
  if (ph && !S0.pstart) S0.pstart = today();
  if (ph) S0.start = S0.pstart;
  const D0 = S0.start, dates = [...Array(days)].map((_, i) => addDays(D0, i)), td = today(), last = addDays(D0, days);
  const rooms = all('rooms').slice().sort((a, b) => a.type_id - b.type_id || a.number.localeCompare(b.number, 'en', { numeric: true }));
  const typeF = st('bk').type || '';
  const shown = rooms.filter(r => !typeF || r.type_id === +typeF);
  const cw = 66;
  let g = '<div class="corner">' + t('Room') + '</div>';
  dates.forEach(d => { const dw = parseD(d).getDay(); g += '<div class="th ' + (d === td ? 'td' : (dw === 5 || dw === 6) ? 'we' : '') + '">' + h(DOW[dw]) + '<b>' + parseD(d).getDate() + '</b>' + h(MON[parseD(d).getMonth()]) + '</div>'; });
  shown.forEach((r, i) => {
    const row = i + 2, tp = get('room_types', r.type_id);
    g += '<div class="rh" style="grid-row:' + row + '"><b>' + h(r.number) + ' <span class="badge b-' + (HK[r.hk] || HK.clean)[1] + '" style="font-size:10.5px;padding:1px 6px">' + h(t((HK[r.hk] || HK.clean)[0])) + '</span></b><small>' + h(tp.name) + '</small></div>';
    dates.forEach((d, j) => { const dw = parseD(d).getDay(); g += '<div class="cell ' + (r.block ? 'blocked ' : '') + (d === td ? 'td' : (dw === 5 || dw === 6) ? 'we' : '') + '" style="grid-row:' + row + ';grid-column:' + (j + 2) + '" data-room="' + r.id + '" data-day="' + d + '"></div>'; });
    where('bookings', b => b.room_id === r.id && ['pending', 'confirmed', 'checked_in', 'checked_out'].includes(b.status) && b.check_in < last && b.check_out > D0).forEach(b => {
      const s = Math.max(0, diffDays(D0, b.check_in)), e = Math.min(days, diffDays(D0, b.check_out));
      if (e <= s) return;
      g += '<div class="bk s-' + b.status + '" style="grid-row:' + row + ';grid-column:' + (s + 2) + '/' + (e + 2) + '" data-bk="' + b.id + '" title="' + h(guestName(b.guest_id) + ' · ' + dshort(b.check_in) + ' → ' + dshort(b.check_out)) + '">' + h(guestName(b.guest_id)) + ' <small>' + nights(b.check_in, b.check_out) + 'N</small></div>';
    });
  });
  el.insertAdjacentHTML('beforeend', '<div class="card"><div class="toolbar"><div class="row">' + btn('', 'tapeMove', 'chevron-left', 'sm', ph ? -days : -7) + btn(t('Today'), 'tapeToday', '', 'sm') + btn('', 'tapeMove', 'chevron-right', 'sm', ph ? days : 7) +
    (ph ? '<div class="seg">' + [[1, tb('1 day', '১ দিন')], [3, tb('3 days', '৩ দিন')]].map(([n, l]) => '<button class="' + (days === n ? 'on' : '') + '" data-a="tapeDays" data-id="' + n + '">' + h(l) + '</button>').join('') + '</div>' : '') +
    '<input type="date" id="tapeDate" value="' + D0 + '" style="height:34px"></div><select id="tapeType" style="height:34px">' + opts(kv('room_types'), typeF, tb('All categories', 'সব ক্যাটাগরি')) + '</select>' +
    '<div class="legend-row tape-legend" style="margin-left:auto">' + [['confirmed', 'blue'], ['checked_in', 'green'], ['pending', 'amber'], ['checked_out', 'gray']].map(([k, tone]) => '<span class="chip t-' + tone + '" style="cursor:default"><i></i>' + h(t(BSTATUS[k][0])) + '</span>').join('') + '</div></div>' +
    (ph ? '<p class="muted tape-hint">' + h(tb('Tap an empty box to book that room. Tap a booking to open it.', 'খালি ঘরে চাপ দিলে ওই রুম বুক হবে। বুকিংয়ে চাপ দিলে বিস্তারিত খুলবে।')) + '</p>' : '') +
    '<div class="tape-wrap"><div class="tape' + (ph ? ' tape-ph' : '') + '" id="tape" style="grid-template-columns:' + (ph ? '96px repeat(' + days + ',minmax(0,1fr))' : '140px repeat(' + days + ',' + cw + 'px)') + ';grid-template-rows:auto">' + g + '</div></div></div>');
  ACT.tapeDays = n => { S0.pdays = +n; rerender(); };
  ACT.tapeMove = n => { if (ph) S0.pstart = addDays(S0.pstart, +n); else S0.start = addDays(S0.start, +n); rerender(); };
  ACT.tapeToday = () => { if (ph) S0.pstart = today(); else S0.start = addDays(today(), -2); rerender(); };
  $('#tapeDate').addEventListener('change', e => { if (ph) S0.pstart = e.target.value || today(); else S0.start = e.target.value || today(); rerender(); });
  $('#tapeType').addEventListener('change', e => { st('bk').type = e.target.value; rerender(); });
  const tape = $('#tape');
  tape.addEventListener('click', e => { const c = e.target.closest('.cell'); if (c && !c.classList.contains('blocked') && canEdit('bookings')) { const r = +c.dataset.room; if (!roomFree(r, c.dataset.day, addDays(c.dataset.day, 1))) return; bookingForm({ room_id: r, check_in: c.dataset.day }); } });
  // drag & drop bookings
  let drag = null;
  tape.addEventListener('pointerdown', e => {
    const bk = e.target.closest('.bk'); if (!bk) return;
    if (ph || e.pointerType === 'touch') { drag = { b: get('bookings', bk.dataset.bk), moved: false, tap: 1 }; return; }
    const b = get('bookings', bk.dataset.bk); const rect = bk.getBoundingClientRect();
    const grabDay = Math.floor((e.clientX - rect.left) / cw) + Math.max(0, diffDays(D0, b.check_in)) - diffDays(D0, b.check_in);
    drag = { el: bk, b, x: e.clientX, y: e.clientY, moved: false, grab: Math.max(0, grabDay), target: null };
    bk.setPointerCapture(e.pointerId);
  });
  tape.addEventListener('pointermove', e => {
    if (!drag || drag.tap) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) < 6) return;
    if (!canEdit('bookings') || ['checked_out'].includes(drag.b.status)) return;
    drag.moved = true; drag.el.classList.add('drag'); drag.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; drag.el.style.pointerEvents = 'none';
    $$('.cell.drop,.cell.nodrop', tape).forEach(c => c.classList.remove('drop', 'nodrop'));
    const c = document.elementFromPoint(e.clientX, e.clientY); const cell = c && c.closest('.cell');
    if (!cell) { drag.target = null; return; }
    const room = +cell.dataset.room, start = drag.b.status === 'checked_in' ? drag.b.check_in : addDays(cell.dataset.day, -drag.grab);
    const len = nights(drag.b.check_in, drag.b.check_out), end = addDays(start, len);
    const ok = !get('rooms', room).block && roomFree(room, start, end, drag.b.id) && (drag.b.status !== 'checked_in' || true);
    cell.classList.add(ok ? 'drop' : 'nodrop'); drag.target = ok ? { room, start, end } : null;
  });
  tape.addEventListener('pointerup', e => {
    if (!drag) return; const d = drag; drag = null;
    if (!d.moved) { openBooking(d.b.id); return; }
    if (d.target && (d.target.room !== d.b.room_id || d.target.start !== d.b.check_in)) {
      const old = roomNo(d.b.room_id) + ' ' + dshort(d.b.check_in);
      put('bookings', d.b.id, { room_id: d.target.room, check_in: d.target.start, check_out: d.target.end });
      logAct('Booking moved', d.b.code + ': ' + old + ' → ' + roomNo(d.target.room) + ' ' + dshort(d.target.start));
      toast(tb('Moved to room ' + roomNo(d.target.room) + ', ' + dshort(d.target.start), roomNo(d.target.room) + ' নম্বর রুমে, ' + dshort(d.target.start) + ' সরানো হয়েছে'));
    } else if (d.moved) toast(tb('That room is not free for these dates', 'ওই তারিখে রুমটি খালি নেই'), 'red');
    rerender();
  });
}

/* ================= FOLIO (booking detail) ================= */
function openBooking(id) { location.hash = 'folio-' + id; }
GACT.openBooking = openBooking;
let FT = 'info';
PAGES.folio = el => {
  if (PAGES.folio.last !== location.hash) { FT = 'info'; PAGES.folio.last = location.hash; }
  const id = +(location.hash.split('-')[1] || 0); const f = folio(id);
  if (!can('bookings') && !can('billing') && !can('frontdesk')) { el.innerHTML = '<div class="card empty">' + icon('lock', 40) + '<h3>No access</h3></div>'; return; }
  if (!f) { el.innerHTML = '<div class="card empty"><h3>' + t('No records found') + '</h3></div>'; return; }
  const b = f.b, g = get('guests', b.guest_id) || {}, r = get('rooms', b.room_id) || {}, tp = get('room_types', r.type_id) || {};
  const ed = canEdit('bookings') || canEdit('frontdesk'), bill = canEdit('billing') || canEdit('payments') || ed;
  const act = [];
  if (b.status === 'pending' && ed) act.push(btn(tb('Confirm', 'কনফার্ম'), 'bkConfirm', 'check', 'pri', b.id));
  if (['confirmed', 'pending'].includes(b.status) && ed) act.push(btn(t('Check in'), 'checkIn', 'door-enter', 'green', b.id));
  if (b.status === 'checked_in' && ed) act.push(btn(t('Check out'), 'checkOut', 'door-exit', 'pri', b.id));
  if (['checked_in', 'checked_out'].includes(b.status) || f.paid) act.push(btn(t('Invoice'), 'invoice', 'file-invoice', '', b.id));
  const more = [];
  if (['confirmed', 'pending', 'checked_in'].includes(b.status) && ed) { more.push(['roomChange', 'Room change', 'arrow-right']); more.push(['extendStay', 'Extend stay', 'calendar-plus']); }
  if (b.status === 'checked_in' && ed) more.push(['lateCheckout', 'Late check-out', 'clock']);
  more.push(['docConfirm', tb('Print booking confirmation', 'বুকিং কনফার্মেশন প্রিন্ট'), 'printer']);
  if (b.status !== 'cancelled') more.push(['docReg', tb('Print registration card', 'রেজিস্ট্রেশন কার্ড প্রিন্ট'), 'id']);
  if (['confirmed', 'pending'].includes(b.status) && ed) { more.push(['editBooking', 'Edit', 'pencil']); more.push(['cancelBooking', tb('Cancel booking', 'বুকিং বাতিল'), 'ban']); more.push(['noShow', tb('Mark no-show', 'আসেননি'), 'x']); }
  el.innerHTML = head(b.code + ' · ' + g.name, sBadge(b.status) + (b.group_code ? ' ' + badge('Group ' + b.group_code, 'violet') : '') + ' <span class="muted">' + h(tb('Booked', 'বুকিং')) + ' ' + dfmt(b.created) + ' · ' + h(b.source) + '</span>',
    '<button class="btn ghost" data-a="go" data-id="bookings">' + icon('arrow-left', 18) + t('Back') + '</button>' + act.join('') +
    (more.length ? '<div class="dd"><button class="btn" data-a="dd">' + icon('list-details', 18) + t('More') + '</button><div class="dd-menu">' + more.map(([a, l, ic]) => '<button class="it" data-a="' + a + '" data-id="' + b.id + '">' + icon(ic, 18) + h(t(l)) + '</button>').join('') + '</div></div>' : '')) +
    '<div class="ftabs only-m">' + [['info', tb('Info', 'তথ্য')], ['bill', tb('Bill', 'বিল')], ['pay', tb('Payment', 'পেমেন্ট')], ['hist', tb('History', 'ইতিহাস')]].map(([k, l]) => '<button class="' + (FT === k ? 'on' : '') + '" data-a="ftab" data-id="' + k + '">' + h(l) + '</button>').join('') + '</div>' +
    '<div class="folio-top mb ft-' + FT + '"><div class="card pad" data-ft="info"><div class="row mb">' + avatar(g.name || '?', 'lg') + '<div><h3 style="font-size:19px">' + h(g.name) + (g.vip ? ' <span class="vip">★ VIP</span>' : '') + '</h3><div class="muted">' + h(g.phone) + ' · ' + h(g.email || '') + '</div><button class="btn sm mt" data-a="openGuest" data-id="' + g.id + '">' + icon('user', 16) + h(tb('Guest profile', 'গেস্ট প্রোফাইল')) + '</button></div></div>' +
    '<div class="info">' + [[t('Room'), r.number + ' · ' + tp.name], [t('Check-in'), dfmt(b.check_in) + (b.actual_in ? ' (' + b.actual_in.slice(11) + ')' : '')], [t('Check-out'), dfmt(b.check_out) + (b.actual_out ? ' (' + b.actual_out.slice(11) + ')' : '')], [t('Nights'), f.n],
      [tb('Guests', 'অতিথি'), b.adults + ' ' + t('Adults') + (b.children ? ', ' + b.children + ' ' + t('Children') : '')], [t('Rate'), money(b.rate) + ' / ' + tb('night', 'রাত')], [tb('Meal plan', 'খাবার'), b.meal_plan], [tb('ID', 'আইডি'), (g.id_type || '') + ' ' + maskId(g.id_no)]]
      .map(([l, v]) => '<div><small>' + h(l) + '</small><b>' + h(v) + '</b></div>').join('') + '</div>' + (b.notes ? '<p class="muted mt" style="margin-bottom:0">' + icon('file-text', 16) + ' ' + h(b.notes) + '</p>' : '') + '</div>' +
    '<div class="sumbox" data-ft="bill pay"><div class="ln"><span>' + h(tb('Room charges', 'রুম ভাড়া')) + ' (' + f.n + 'N)</span><b>' + money(f.room) + '</b></div><div class="ln"><span>' + h(tb('Extras', 'অতিরিক্ত')) + '</span><b>' + money(f.extra) + '</b></div>' +
    (f.disc ? '<div class="ln"><span>' + t('Discount') + '</span><b>-' + money(f.disc) + '</b></div>' : '') + '<div class="ln"><span>' + t('Service charge') + ' ' + f.scp + '%</span><b>' + money(f.sc) + '</b></div><div class="ln"><span>' + t('VAT') + ' ' + f.vatp + '%</span><b>' + money(f.vat) + '</b></div>' +
    '<div class="ln tot"><span>' + t('Grand total') + '</span><b>' + money(f.total) + '</b></div><div class="ln"><span>' + t('Paid') + '</span><b>' + money(f.paid) + '</b></div>' +
    '<div class="ln ' + (f.due > 0 ? 'due' : 'ok') + '"><span>' + (f.due > 0 ? t('Balance due') : f.due < 0 ? tb('Refund owed', 'ফেরত দিতে হবে') : tb('Fully paid', 'সম্পূর্ণ পরিশোধিত')) + '</span><b>' + money(Math.abs(f.due)) + '</b></div>' +
    (bill && b.status !== 'cancelled' ? '<div class="row mt">' + btn(t('Take payment'), 'takePay', 'cash', 'pri sm', b.id) + btn(t('Add charge'), 'addCharge', 'plus', 'sm', b.id) + (f.paid > 0 ? btn(tb('Refund', 'ফেরত'), 'refund', 'arrow-left', 'sm red', b.id) : '') + '</div>' : '') + '</div></div>' +
    '<div class="grid g2 ft-' + FT + '"><div class="card" data-ft="bill"><div class="c-h"><h3>' + t('Charges') + '</h3></div>' +
    table([{ l: 'Date', r: c => dfmt(c.date) }, { l: 'Category', k: 'category' }, { l: tb('Description', 'বিবরণ'), k: 'description' }, { l: 'Amount', num: 1, r: c => money(c.qty * c.amount) }, { l: '', cls: 'acts', r: c => bill && b.status !== 'checked_out' ? ibtn('delCharge', 'trash', c.id, t('Delete'), 'danger') : '' }],
      [{ id: 0, date: b.check_in, category: 'Room', description: f.n + ' ' + tb('night(s)', 'রাত') + ' × ' + money(b.rate) + (b.late_fee ? ' + ' + tb('late check-out', 'লেট চেক-আউট') : ''), qty: 1, amount: f.room }, ...f.charges]) + '</div>' +
    '<div class="card" data-ft="pay"><div class="c-h"><h3>' + t('Payments') + '</h3></div>' + table([{ l: 'Date', r: p => dfmt(p.date) }, { l: 'Method', r: p => h(p.method) + (p.kind === 'refund' ? ' ' + badge('Refund', 'red') : '') }, { l: tb('Ref', 'রেফ'), r: p => h(p.ref || '—') }, { l: 'Amount', num: 1, r: p => (p.kind === 'refund' ? '-' : '') + money(p.amount) }], f.pays, { empty: tb('No payment yet', 'এখনও কোনো পেমেন্ট নেই') }) + '</div>' +
    '<div class="card" data-ft="hist" style="grid-column:1/-1"><div class="c-h"><h3>' + h(tb('History', 'ইতিহাস')) + '</h3></div>' + table([{ l: tb('Time', 'সময়'), r: a => '<span class="num">' + h(a.created) + '</span>' }, { l: tb('Action', 'কাজ'), r: a => '<b>' + h(a.action) + '</b><br><small class="muted">' + h(a.detail) + '</small>' }, { l: tb('By', 'যিনি'), r: a => h(userName(a.user_id)) }],
      where('activity', a => String(a.detail || '').includes(b.code)).slice(0, 30), { empty: tb('Created ', 'তৈরি ') + dfmt(b.created) + ' · ' + tb('No changes since.', 'এরপর কোনো পরিবর্তন নেই।'), emptyIcon: 'history' }) + '</div></div>';
  ACT.ftab = k => { FT = k; $$('.ftabs button').forEach(x => x.classList.toggle('on', x.dataset.id === k)); $$('.folio-top,.grid.g2').forEach(x => x.className = x.className.replace(/ft-\w+/, 'ft-' + k)); };
  ACT.delCharge = async cid => { if (await ask(tb('Remove this charge?', 'চার্জটি মুছবেন?'))) { const c = get('charges', cid); del('charges', cid); logAct('Charge removed', b.code + ' ' + c.description); toast(t('Deleted')); rerender(); } };
  ACT.bkConfirm = () => { put('bookings', b.id, { status: 'confirmed' }); logAct('Booking confirmed', b.code); toast(tb('Booking confirmed', 'বুকিং কনফার্ম হয়েছে')); refresh(); };
  ACT.editBooking = () => editBooking(b);
  ACT.docConfirm = () => { location.hash = 'doc-confirm-' + b.id; };
  ACT.docReg = () => { location.hash = 'doc-regcard-' + b.id; };
  ACT.cancelBooking = async () => { if (await ask(tb('Cancel booking ' + b.code + '? The room will be free again.', b.code + ' বুকিং বাতিল করবেন? রুমটি আবার খালি হবে।'), tb('Cancel booking', 'বুকিং বাতিল'))) { put('bookings', b.id, { status: 'cancelled' }); logAct('Booking cancelled', b.code); toast(tb('Booking cancelled', 'বুকিং বাতিল হয়েছে')); refresh(); } };
  ACT.noShow = async () => { if (await ask(tb('Mark as no-show?', 'আসেননি হিসেবে চিহ্নিত করবেন?'), tb('Mark no-show', 'চিহ্নিত করুন'))) { put('bookings', b.id, { status: 'no_show' }); logAct('No-show', b.code); refresh(); } };
};
const maskId = s => { s = String(s || ''); if (!s) return '—'; return canEdit('guests') ? s : s.slice(0, 2) + '•••••' + s.slice(-2); };
function editBooking(b) {
  modal(t('Edit') + ' ' + b.code, fields([['adults', 'Adults', 'number'], ['children', 'Children', 'number'], ['rate', 'Rate', 'money'], ['discount', 'Discount', 'money'], ['source', 'Source', 'select', { opts: sources(), req: 1 }], ['meal_plan', 'Meal plan', 'select', { opts: ['Room only', 'Breakfast included', 'Half board', 'Full board'], req: 1 }], ['arrival_time', tb('Arrival time', 'আসার সময়'), 'time'], ['notes', 'Notes', 'textarea', { col: 'full' }]], b), {
    onOk: d => { put('bookings', b.id, d); logAct('Booking edited', b.code); toast(t('Saved')); rerender(); }
  });
}
GACT.takePay = id => {
  const f = folio(id);
  modal(t('Take payment') + ' · ' + f.b.code, '<div class="sumbox mb"><div class="ln due"><span>' + t('Balance due') + '</span><b>' + money(Math.max(0, f.due)) + '</b></div></div>' +
    fields([['amount', 'Amount', 'money', { req: 1, def: Math.max(0, f.due) }], ['method', 'Method', 'select', { opts: payMethods(), req: 1 }], ['ref', tb('Transaction ref', 'ট্রানজেকশন নং'), 'text', { ph: 'bKash/Nagad TrxID, card last 4…' }], ['date', 'Date', 'date', { def: today() }], ['note', 'Note', 'text', { col: 'full' }]]), {
    ok: tb('Receive payment', 'পেমেন্ট নিন'),
    onOk: d => { if (!(d.amount > 0)) { toast(tb('Enter an amount', 'টাকার পরিমাণ দিন'), 'red'); return false; } add('payments', { booking_id: f.b.id, order_id: null, date: d.date || today(), method: d.method, amount: d.amount, ref: d.ref, note: d.note || 'Payment', kind: 'payment', received_by: ME.id }); logAct('Payment received', f.b.code + ' ' + money(d.amount) + ' ' + d.method); toast(money(d.amount) + ' ' + tb('received', 'পাওয়া গেছে')); refresh(); }
  });
};
GACT.refund = id => {
  const f = folio(id);
  modal(tb('Refund', 'টাকা ফেরত') + ' · ' + f.b.code, fields([['amount', 'Amount', 'money', { req: 1, def: Math.max(0, -f.due) || '' }], ['method', 'Method', 'select', { opts: payMethods(), req: 1 }], ['note', tb('Reason', 'কারণ'), 'text', { col: 'full', req: 1 }]]), {
    ok: tb('Record refund', 'ফেরত দিন'),
    onOk: d => { if (d.amount > f.paid) { toast(tb('Refund cannot be more than paid', 'পরিশোধের বেশি ফেরত দেওয়া যাবে না'), 'red'); return false; } add('payments', { booking_id: f.b.id, order_id: null, date: today(), method: d.method, amount: d.amount, ref: '', note: d.note, kind: 'refund', received_by: ME.id }); logAct('Refund', f.b.code + ' ' + money(d.amount)); toast(tb('Refund recorded', 'ফেরত লেখা হয়েছে')); refresh(); }
  });
};
GACT.addCharge = id => {
  const b = get('bookings', id);
  modal(t('Add charge') + ' · ' + b.code, fields([['category', 'Category', 'select', { req: 1, opts: ['Restaurant', 'Minibar', 'Laundry', 'Spa', 'Transport', 'Extra bed', 'Damage', 'Other'] }], ['description', tb('Description', 'বিবরণ'), 'text', { req: 1 }], ['qty', tb('Quantity', 'পরিমাণ'), 'number', { def: 1 }], ['amount', tb('Unit price', 'একক দাম'), 'money', { req: 1 }], ['date', 'Date', 'date', { def: today() }]]), {
    onOk: d => { add('charges', { booking_id: b.id, date: d.date || today(), category: d.category, description: d.description, qty: d.qty || 1, amount: d.amount, created_by: ME.id }); logAct('Charge added', b.code + ' ' + d.description + ' ' + money(d.amount * (d.qty || 1))); toast(t('Saved')); rerender(); }
  });
};
GACT.checkIn = id => {
  const b = get('bookings', id), g = get('guests', b.guest_id), r = get('rooms', b.room_id);
  const free = freeRooms(b.check_in, b.check_out, r.type_id, b.id);
  if (b.check_in > today()) { toast(tb('This booking starts on ' + dfmt(b.check_in), 'এই বুকিং ' + dfmt(b.check_in) + ' তারিখের'), 'red'); return; }
  const f = folio(b);
  modal(t('Check in') + ' · ' + g.name, '<div class="steps"><span class="on"></span><span class="on"></span><span></span></div>' +
    fields([['room_id', 'Room', 'select', { req: 1, opts: [[r.id, r.number + ' (' + tb('booked', 'বুক করা') + ')' + (r.hk === 'dirty' ? ' · ' + t('Dirty') : '')], ...free.filter(x => x.id !== r.id).map(x => [x.id, x.number + (x.hk === 'dirty' ? ' · ' + t('Dirty') : '')])] }],
      ['id_type', tb('ID type', 'আইডি ধরন'), 'select', { req: 1, opts: ['NID', 'Passport', 'Driving licence', 'Birth certificate'] }], ['id_no', tb('ID number (verify the card)', 'আইডি নম্বর (কার্ড দেখে মিলিয়ে নিন)'), 'text', { req: 1 }], ['adults', 'Adults', 'number'], ['children', 'Children', 'number'],
      ['advance', tb('Payment now', 'এখন পেমেন্ট'), 'money', { def: Math.max(0, Math.round(f.due * .5)) }], ['method', 'Method', 'select', { opts: payMethods(), req: 1 }], ['ref', tb('Transaction ref', 'ট্রানজেকশন নং')]], { ...b, id_type: g.id_type, id_no: g.id_no }) +
    (r.hk === 'dirty' ? '<p class="badge b-amber mt">' + h(tb('Room ' + r.number + ' is not cleaned yet. Pick a clean room or tell housekeeping.', r.number + ' নম্বর রুম এখনও পরিষ্কার হয়নি।')) + '</p>' : ''), {
    ok: t('Check in'),
    onOk: d => {
      put('guests', g.id, { id_type: d.id_type, id_no: d.id_no });
      put('bookings', b.id, { room_id: +d.room_id, adults: d.adults, children: d.children, status: 'checked_in', actual_in: nowStamp(), check_in: today() < b.check_in ? b.check_in : b.check_in });
      if (d.advance > 0) add('payments', { booking_id: b.id, order_id: null, date: today(), method: d.method, amount: d.advance, ref: d.ref, note: 'Payment at check-in', kind: 'payment', received_by: ME.id });
      logAct('Check-in', b.code + ' · ' + g.name + ' → ' + roomNo(+d.room_id));
      toast(tb(g.name + ' checked in to room ' + roomNo(+d.room_id), g.name + ' ' + roomNo(+d.room_id) + ' নম্বর রুমে চেক-ইন হয়েছেন'));
      refresh();
    }
  });
};
GACT.checkOut = id => {
  const b = get('bookings', id), g = get('guests', b.guest_id);
  if (b.check_out > today()) { /* early departure: shorten the stay to today */ }
  const early = b.check_out > today() && today() > b.check_in;
  const tmp = { ...b, check_out: early ? today() : b.check_out };
  const f = folio(tmp);
  modal(t('Check out') + ' · ' + g.name, '<div class="steps"><span class="on"></span><span class="on"></span><span class="on"></span></div>' +
    (f.due > 0.5 ? '<div class="warnbox mb">' + icon('alert-triangle', 20) + '<span><b>' + h(tb('Balance due: ', 'বাকি আছে: ') + money(f.due)) + '</b><br>' + h(tb('Collect it now, or tick "allow balance due" to let the guest leave with a due.', 'এখনই আদায় করুন, অথবা বাকি রেখে যেতে দিতে নিচের টিক দিন।')) + '</span></div>' : '') +
    (early ? '<p class="badge b-amber mb">' + h(tb('Early departure: the stay will end today (' + f.n + ' nights).', 'আগে চলে যাচ্ছেন: আজ পর্যন্ত (' + f.n + ' রাত) হিসাব হবে।')) + '</p>' : '') +
    '<div class="sumbox mb"><div class="ln"><span>' + t('Grand total') + '</span><b>' + money(f.total) + '</b></div><div class="ln"><span>' + t('Paid') + '</span><b>' + money(f.paid) + '</b></div><div class="ln ' + (f.due > 0 ? 'due' : 'ok') + '"><span>' + t('Balance due') + '</span><b>' + money(Math.max(0, f.due)) + '</b></div></div>' +
    fields([['amount', tb('Collect now', 'এখন আদায়'), 'money', { def: Math.max(0, f.due) }], ['method', 'Method', 'select', { opts: payMethods(), req: 1 }], ['ref', tb('Transaction ref', 'ট্রানজেকশন নং')], ['allow_due', tb('Allow check-out with balance due (company / credit)', 'বাকি রেখে চেক-আউট (কোম্পানি / বাকি)'), 'check', { col: 'full' }]]) +
    '<p class="muted" style="font-size:13px;margin-bottom:0">' + h(tb('After check-out the room is marked dirty and a cleaning task goes to housekeeping.', 'চেক-আউটের পর রুম অপরিষ্কার হবে আর হাউসকিপিংয়ে পরিষ্কারের কাজ যাবে।')) + '</p>', {
    ok: tb('Check out & make invoice', 'চেক-আউট ও ইনভয়েস'),
    onOk: d => {
      const remaining = round2(f.due - (d.amount || 0));
      if (remaining > 0.5 && !d.allow_due) { toast(tb('Collect the full balance, or tick "allow balance due"', 'পুরো বাকি আদায় করুন, অথবা "বাকি রেখে" টিক দিন'), 'red'); return false; }
      if (d.amount > 0) add('payments', { booking_id: b.id, order_id: null, date: today(), method: d.method, amount: d.amount, ref: d.ref, note: 'Final settlement', kind: 'payment', received_by: ME.id });
      const inv = (S().invoice_prefix || 'INV-') + String(5000 + all('bookings').filter(x => x.invoice_no).length + 1);
      put('bookings', b.id, { status: 'checked_out', actual_out: nowStamp(), check_out: tmp.check_out, invoice_no: b.invoice_no || inv });
      put('rooms', b.room_id, { hk: 'dirty' });
      add('hk_tasks', { room_id: b.room_id, type: 'Cleaning', priority: 'High', employee_id: null, status: 'pending', note: 'Check-out clean (' + b.code + ')', created: nowStamp(), done_at: '' });
      logAct('Check-out', b.code + ' · ' + g.name + ' · ' + (remaining > 0.5 ? 'due ' + money(remaining) : 'settled'));
      toast(tb('Checked out. Room ' + roomNo(b.room_id) + ' sent to housekeeping.', 'চেক-আউট হয়েছে। ' + roomNo(b.room_id) + ' নম্বর রুম হাউসকিপিংয়ে গেছে।'));
      location.hash = 'invoice-' + b.id; refresh();
    }
  });
};
GACT.roomChange = id => {
  const b = get('bookings', id), r = get('rooms', b.room_id);
  const from = b.status === 'checked_in' ? today() : b.check_in;
  const free = freeRooms(from, b.check_out, 0, b.id).filter(x => x.id !== r.id);
  modal(t('Room change') + ' · ' + b.code, fields([['room_id', tb('Move to room', 'নতুন রুম'), 'select', { req: 1, opts: free.map(x => [x.id, x.number + ' · ' + typeName(x.type_id) + ' · ' + money(rateFor(x.type_id, from))]) }], ['keep_rate', tb('Keep the current rate', 'বর্তমান ভাড়া রাখুন'), 'check', { def: 1 }], ['reason', tb('Reason', 'কারণ'), 'text', { col: 'full' }]]), {
    onOk: d => {
      const nr = get('rooms', d.room_id);
      put('bookings', b.id, { room_id: nr.id, rate: d.keep_rate ? b.rate : rateFor(nr.type_id, from) });
      if (b.status === 'checked_in') { put('rooms', r.id, { hk: 'dirty' }); add('hk_tasks', { room_id: r.id, type: 'Cleaning', priority: 'Normal', employee_id: null, status: 'pending', note: 'Room change from ' + r.number, created: nowStamp(), done_at: '' }); }
      logAct('Room change', b.code + ': ' + r.number + ' → ' + nr.number + (d.reason ? ' (' + d.reason + ')' : ''));
      toast(tb('Moved to room ' + nr.number, nr.number + ' নম্বর রুমে সরানো হয়েছে')); refresh();
    }
  });
};
GACT.extendStay = id => {
  const b = get('bookings', id);
  modal(t('Extend stay') + ' · ' + b.code, fields([['check_out', tb('New check-out date', 'নতুন চেক-আউট তারিখ'), 'date', { req: 1, def: addDays(b.check_out, 1) }]]), {
    onOk: d => {
      if (d.check_out <= b.check_in) { toast(tb('Date must be after check-in', 'তারিখ চেক-ইনের পরে হতে হবে'), 'red'); return false; }
      if (d.check_out > b.check_out && !roomFree(b.room_id, b.check_out, d.check_out, b.id)) { toast(tb('Room is booked by someone else on those dates. Use room change.', 'ওই তারিখে রুমটি অন্য কেউ বুক করেছে। রুম বদল করুন।'), 'red'); return false; }
      put('bookings', b.id, { check_out: d.check_out }); logAct('Stay changed', b.code + ' check-out → ' + d.check_out); toast(tb('Stay updated to ' + nights(b.check_in, d.check_out) + ' nights', nights(b.check_in, d.check_out) + ' রাত করা হয়েছে')); refresh();
    }
  });
};
GACT.lateCheckout = id => {
  const b = get('bookings', id); const pct = +S().late_fee_pct || 50;
  modal(t('Late check-out') + ' · ' + b.code, '<p class="muted">' + h(tb('Standard check-out is ' + S().check_out_time + '. Late check-out adds a fee to the bill.', 'সাধারণ চেক-আউট ' + S().check_out_time + '। দেরিতে গেলে বিলে চার্জ যোগ হবে।')) + '</p>' +
    fields([['until', tb('Leave by', 'কখন যাবেন'), 'time', { def: '16:00' }], ['fee', tb('Late fee', 'লেট চার্জ'), 'money', { def: Math.round(b.rate * pct / 100) }]]), {
    onOk: d => { put('bookings', b.id, { late_fee: d.fee, notes: (b.notes ? b.notes + ' · ' : '') + 'Late check-out until ' + d.until }); logAct('Late check-out', b.code + ' ' + money(d.fee)); toast(t('Saved')); rerender(); }
  });
};

/* ================= FRONT DESK ================= */
PAGES.frontdesk = el => {
  const S0 = st('fd', { tab: 'arrivals' }); const td = today();
  const arr = where('bookings', b => ['confirmed', 'pending'].includes(b.status) && b.check_in <= td).sort((a, b) => a.check_in < b.check_in ? -1 : 1);
  const dep = where('bookings', b => b.status === 'checked_in' && b.check_out <= td);
  const inh = where('bookings', b => b.status === 'checked_in').sort((a, b) => a.check_out < b.check_out ? -1 : 1);
  const upc = where('bookings', b => ['confirmed', 'pending'].includes(b.status) && b.check_in > td && b.check_in <= addDays(td, 7)).sort((a, b) => a.check_in < b.check_in ? -1 : 1);
  const outToday = where('bookings', b => b.status === 'checked_out' && (b.actual_out || '').slice(0, 10) === td);
  el.innerHTML = head(t('Check-in / Check-out'), h(dfmt(td)) + ' · ' + h(tb('check-in from ' + S().check_in_time + ', check-out by ' + S().check_out_time, 'চেক-ইন ' + S().check_in_time + ' থেকে, চেক-আউট ' + S().check_out_time + ' এর মধ্যে')),
    canEdit('frontdesk') ? btn(t('Walk-in'), 'walkIn', 'door-enter', 'pri') + btn(t('New booking'), 'newBooking', 'plus') : '') +
    '<div class="kpis">' + kpi(tb('To check in', 'চেক-ইন বাকি'), arr.length, tb('arrivals today', 'আজকের অ্যারাইভাল'), 'door-enter') + kpi(tb('To check out', 'চেক-আউট বাকি'), dep.length, tb('due today', 'আজ যাবেন'), 'door-exit') + kpi(t('In-house'), inh.length, tb('rooms occupied', 'রুমে গেস্ট'), 'bed') + kpi(tb('Checked out today', 'আজ চেক-আউট হয়েছে'), outToday.length, tb('rooms to clean', 'রুম পরিষ্কার করতে হবে'), 'spray') + '</div>' +
    tabs([['arrivals', 'Arrivals', arr.length], ['departures', 'Departures', dep.length], ['inhouse', 'In-house', inh.length], ['upcoming', tb('Next 7 days', 'আগামী ৭ দিন'), upc.length]], S0.tab, 'fdTab') + '<div class="card" id="fdList"></div>';
  ACT.fdTab = k => { S0.tab = k; rerender(); };
  const rows = { arrivals: arr, departures: dep, inhouse: inh, upcoming: upc }[S0.tab];
  const ed = canEdit('frontdesk') || canEdit('bookings');
  $('#fdList').innerHTML = table([{ l: 'Guest', r: guestCell }, { l: 'Room', r: b => { const r = get('rooms', b.room_id); return '<b>' + h(r.number) + '</b> <span class="badge b-' + HK[r.hk][1] + '">' + h(t(HK[r.hk][0])) + '</span><br><small class="muted">' + h(typeName(r.type_id)) + '</small>'; } },
    { l: 'Stay', r: b => dshort(b.check_in) + ' → ' + dshort(b.check_out) + '<br><small class="muted">' + nightsTxt(nights(b.check_in, b.check_out)) + (b.arrival_time && S0.tab === 'arrivals' ? ' · ETA ' + h(b.arrival_time) : '') + '</small>' },
    { l: 'Status', r: b => sBadge(b.status) + (b.check_in < td && S0.tab === 'arrivals' ? ' ' + badge('Late', 'red') : '') }, { l: 'Due', num: 1, r: b => { const d = folio(b).due; return d > 0 ? '<b class="down">' + money(d) + '</b>' : '<span class="up">' + tb('Paid', 'পরিশোধিত') + '</span>'; } },
    { l: 'Actions', cls: 'acts', r: b => (ed && S0.tab === 'arrivals' ? btn(t('Check in'), 'checkIn', 'door-enter', 'green sm', b.id) : '') + (ed && (S0.tab === 'departures' || S0.tab === 'inhouse') ? btn(t('Check out'), 'checkOut', 'door-exit', (S0.tab === 'departures' ? 'pri' : '') + ' sm', b.id) : '') + ' ' + ibtn('openBooking', 'eye', b.id, t('View')) }],
    rows, { empty: { arrivals: tb('No arrivals waiting. All guests are checked in.', 'কোনো অ্যারাইভাল বাকি নেই।'), departures: tb('No departures waiting.', 'কোনো চেক-আউট বাকি নেই।'), inhouse: tb('No guests in house.', 'হোটেলে কোনো গেস্ট নেই।'), upcoming: tb('No arrivals in the next 7 days.', 'আগামী ৭ দিনে কোনো অ্যারাইভাল নেই।') }[S0.tab], emptyIcon: 'check' });
};

/* ================= ROOMS ================= */
PAGES.rooms = el => {
  const S0 = st('rm', { view: 'board', state: '', floor: '' });
  el.innerHTML = head(t('Room Management'), all('rooms').length + ' ' + t('Rooms') + ' · ' + h(tb('live status, cleaning and blocks', 'লাইভ অবস্থা, পরিষ্কার আর বন্ধ রুম')),
    '<div class="seg">' + [['board', tb('Board', 'বোর্ড'), 'layout-grid'], ['list', 'List', 'list-details']].map(([k, l, ic]) => '<button class="' + (S0.view === k ? 'on' : '') + '" data-a="rmView" data-id="' + k + '">' + icon(ic, 17) + h(t(l)) + '</button>').join('') + '</div>');
  ACT.rmView = v => { S0.view = v; rerender(); };
  if (S0.view === 'list') {
    const box = document.createElement('div'); el.appendChild(box);
    crudView(box, { key: 'rml', tb: 'rooms', mod: 'rooms', title: 'Rooms', one: 'Room', noHead: 1, sort: (a, b) => a.number.localeCompare(b.number, 'en', { numeric: true }),
      text: r => r.number + ' ' + typeName(r.type_id) + ' ' + r.view_type, filters: [{ k: 'type_id', l: 'Category', opts: kv('room_types') }, { k: 'floor', l: 'Floor', opts: [...new Set(all('rooms').map(r => r.floor))] }],
      cols: [{ l: 'Room', r: r => '<b>' + h(r.number) + '</b>' }, { l: 'Floor', k: 'floor' }, { l: 'Category', r: r => h(typeName(r.type_id)) }, { l: tb('View', 'ভিউ'), k: 'view_type' }, { l: 'Status', r: r => { const s = roomState(r).s; return badge(ROOM_STATE[s][0], ROOM_STATE[s][1]); } }, { l: tb('Cleaning', 'পরিষ্কার'), r: r => badge(HK[r.hk][0], HK[r.hk][1]) }, { l: tb('Rate', 'ভাড়া'), num: 1, r: r => money(rateFor(r.type_id, today())) }],
      form: r => [['number', tb('Room number', 'রুম নম্বর'), 'text', { req: 1 }], ['floor', 'Floor', 'text', { req: 1 }], ['type_id', 'Category', 'select', { req: 1, opts: kv('room_types') }], ['view_type', tb('View', 'ভিউ'), 'select', { opts: ['City view', 'Pool view', 'Garden view', 'Lake view'] }], ['hk', tb('Cleaning status', 'পরিষ্কার অবস্থা'), 'select', { req: 1, opts: Object.entries(HK).map(([k, v]) => [k, t(v[0])]), def: 'clean' }], ['block', tb('Maintenance reason (blank = available)', 'মেরামতের কারণ (খালি = চালু)'), 'text'], ['notes', 'Notes', 'textarea', { col: 'full' }]],
      save: (d, row) => { d.type_id = +d.type_id; if (all('rooms').some(x => x.number === d.number && (!row || x.id !== row.id))) { toast(tb('Room number already exists', 'এই রুম নম্বর আগেই আছে'), 'red'); return false; } return d; },
      del: r => all('bookings').some(b => b.room_id === r.id) ? tb('This room has bookings. Block it instead of deleting.', 'এই রুমে বুকিং আছে। মুছে না দিয়ে বন্ধ করুন।') : '', acts: r => ibtn('openRoom', 'eye', r.id, t('View')) });
    return;
  }
  const states = all('rooms').map(r => ({ r, ...roomState(r) })).filter(x => (!S0.state || x.s === S0.state || (S0.state === 'dirty' && x.r.hk === 'dirty')) && (!S0.floor || x.r.floor === S0.floor));
  const allS = all('rooms').map(r => roomState(r).s);
  const floors = [...new Set(all('rooms').map(r => r.floor))].sort();
  el.insertAdjacentHTML('beforeend', '<div class="row mb"><div class="legend-row"><span class="chip ' + (!S0.state ? 'on' : '') + '" data-a="rmState" data-id="">' + t('All') + ' <b>' + all('rooms').length + '</b></span>' +
    Object.entries(ROOM_STATE).map(([k, [l, tone]]) => '<span class="chip t-' + tone + (S0.state === k ? ' on' : '') + '" data-a="rmState" data-id="' + k + '"><i></i>' + h(t(l)) + ' <b>' + allS.filter(x => x === k).length + '</b></span>').join('') +
    '<span class="chip t-red' + (S0.state === 'dirty' ? ' on' : '') + '" data-a="rmState" data-id="dirty"><i></i>' + t('Dirty') + ' <b>' + all('rooms').filter(r => r.hk === 'dirty').length + '</b></span></div>' +
    '<select id="rmFloor" style="height:36px;margin-left:auto;border-radius:10px;border:1px solid var(--line);background:var(--card);padding:0 10px">' + opts(floors.map(f => [f, t('Floor') + ' ' + f]), S0.floor, tb('All floors', 'সব ফ্লোর')) + '</select></div>');
  ACT.rmState = k => { S0.state = k; rerender(); };
  $('#rmFloor').addEventListener('change', e => { S0.floor = e.target.value; rerender(); });
  let html = '';
  floors.forEach(fl => {
    const list = states.filter(x => x.r.floor === fl); if (!list.length) return;
    html += '<div class="floor-h">' + t('Floor') + ' ' + h(fl) + '</div><div class="rooms-grid">' + list.map(x => {
      const [l, tone] = ROOM_STATE[x.s]; const hk = HK[x.r.hk];
      return '<button class="rm t-' + tone + '" data-a="openRoom" data-id="' + x.r.id + '"><span class="hk badge b-' + hk[1] + '" style="font-size:10.5px;padding:1px 7px">' + h(t(hk[0])) + '</span><div class="no">' + h(x.r.number) + '</div><div class="ty">' + h(typeName(x.r.type_id)) + '</div><div class="gn">' + (x.b ? h(guestName(x.b.guest_id)) : x.r.block ? h(x.r.block) : '<span class="muted">—</span>') + '</div><div class="st">' + h(t(l)) + (x.b && x.s !== 'arriving' ? ' · ' + tb('until', 'যাবেন') + ' ' + dshort(x.b.check_out) : '') + '</div></button>';
    }).join('') + '</div>';
  });
  el.insertAdjacentHTML('beforeend', html || '<div class="card empty">' + t('No records found') + '</div>');
};
GACT.openRoom = id => {
  const r = get('rooms', id), x = roomState(r), tp = get('room_types', r.type_id);
  const next = where('bookings', b => b.room_id === r.id && ['confirmed', 'pending'].includes(b.status) && b.check_in >= today()).sort((a, b) => a.check_in < b.check_in ? -1 : 1)[0];
  const ed = canEdit('rooms') || canEdit('housekeeping') || canEdit('frontdesk');
  modal(t('Room') + ' ' + r.number + ' · ' + tp.name,
    '<div class="room-card" style="border:0"><img src="' + h(tp.photo) + '" alt="" style="border-radius:12px"><div class="rc-b" style="padding:12px 0 0"><div class="row">' + badge(ROOM_STATE[x.s][0], ROOM_STATE[x.s][1]) + badge(HK[r.hk][0], HK[r.hk][1]) + '<span class="muted">' + t('Floor') + ' ' + h(r.floor) + ' · ' + h(r.view_type) + ' · ' + h(tp.beds) + '</span></div>' +
    (x.b ? '<div class="sumbox mt"><b>' + h(guestName(x.b.guest_id)) + '</b> · ' + dshort(x.b.check_in) + ' → ' + dshort(x.b.check_out) + '<div class="row mt">' + btn(tb('Open booking', 'বুকিং দেখুন'), 'openBooking', 'eye', 'sm', x.b.id) + (x.s === 'arriving' && ed ? btn(t('Check in'), 'checkIn', 'door-enter', 'green sm', x.b.id) : '') + ((x.s === 'occupied' || x.s === 'due_out') && ed ? btn(t('Check out'), 'checkOut', 'door-exit', 'pri sm', x.b.id) : '') + '</div></div>' : '') +
    (next && (!x.b || next.id !== x.b.id) ? '<p class="muted" style="margin:8px 0 0">' + h(tb('Next arrival', 'পরের অ্যারাইভাল')) + ': <b>' + h(guestName(next.guest_id)) + '</b>, ' + dfmt(next.check_in) + '</p>' : '') +
    (r.block ? '<p class="badge b-gray mt">' + h(t('Maintenance') + ': ' + r.block) + '</p>' : '') +
    (ed ? '<div class="sec-t" style="margin-top:12px">' + h(tb('Cleaning status', 'পরিষ্কার অবস্থা')) + '</div><div class="row">' + Object.entries(HK).map(([k, [l]]) => '<button type="button" class="btn sm ' + (r.hk === k ? 'pri' : '') + '" data-a="setHk" data-id="' + r.id + '|' + k + '">' + h(t(l)) + '</button>').join('') + '</div>' +
      '<div class="row mt">' + (x.s === 'vacant' && canEdit('bookings') ? btn(t('New booking'), 'roomBook', 'plus', 'sm', r.id) : '') + (canEdit('rooms') ? (r.block ? btn(tb('Re-open room', 'রুম চালু করুন'), 'unblock', 'check', 'sm green', r.id) : btn(tb('Set to maintenance', 'মেরামতে দিন'), 'blockRoom', 'tool', 'sm red', r.id)) : '') + (canEdit('housekeeping') ? btn(tb('Housekeeping task', 'হাউসকিপিং কাজ'), 'hkNew', 'spray', 'sm', r.id) : '') + '</div>' : '') + '</div></div>', { ok: false });
};
GACT.setHk = id => { const [rid, k] = id.split('|'); put('rooms', +rid, { hk: k }); logAct('Room cleaning status', roomNo(+rid) + ' → ' + k); toast(tb('Room ' + roomNo(+rid) + ' is now ' + HK[k][0].toLowerCase(), roomNo(+rid) + ' নম্বর রুম এখন ' + t(HK[k][0]))); closeModal(); refresh(); };
GACT.roomBook = id => { closeModal(); bookingForm({ room_id: +id }); };
GACT.unblock = id => { put('rooms', +id, { block: '' }); logAct('Room re-opened', roomNo(+id)); toast(t('Saved')); closeModal(); refresh(); };
GACT.blockRoom = id => {
  modal(tb('Set to maintenance', 'মেরামতে দিন') + ' · ' + roomNo(+id), fields([['block', tb('Reason', 'কারণ'), 'text', { req: 1, ph: 'AC repair, painting…' }], ['task', tb('Create a maintenance task', 'মেইনটেন্যান্স কাজ তৈরি করুন'), 'check', { def: 1, col: 'full' }]]), {
    onOk: d => { const fut = where('bookings', b => b.room_id === +id && ['confirmed', 'pending', 'checked_in'].includes(b.status) && b.check_out > today()); if (fut.some(b => b.status === 'checked_in')) { toast(tb('A guest is in this room. Move them first.', 'রুমে গেস্ট আছেন। আগে অন্য রুমে সরান।'), 'red'); return false; }
      put('rooms', +id, { block: d.block }); if (d.task) add('hk_tasks', { room_id: +id, type: 'Maintenance', priority: 'High', employee_id: null, status: 'pending', note: d.block, created: nowStamp(), done_at: '' });
      logAct('Room blocked', roomNo(+id) + ' · ' + d.block); toast(tb('Room set to maintenance', 'রুম মেরামতে দেওয়া হয়েছে') + (fut.length ? ' · ' + tb(fut.length + ' future booking(s) need a room change', fut.length + 'টি বুকিংয়ের রুম বদলাতে হবে') : ''), fut.length ? 'red' : 'green'); refresh(); }
  });
};

/* ================= ROOM CATEGORIES ================= */
PAGES.room_types = el => {
  const ed = canEdit('room_types');
  el.innerHTML = head(t('Room Categories'), all('room_types').length + ' ' + h(tb('categories with prices, capacity and seasonal rates', 'টি ক্যাটাগরি: দাম, ধারণক্ষমতা, সিজনাল রেট')), ed ? btn(t('Add new'), 'rtAdd', 'plus', 'pri') : '') +
    '<div class="prop-strip mb"><figure><img src="img/exterior.webp" alt="" loading="lazy"><figcaption>' + h(tb('Hotel & pool', 'হোটেল ও পুল')) + '</figcaption></figure><figure><img src="img/bathroom.webp" alt="" loading="lazy"><figcaption>' + h(tb('Bathroom (all categories)', 'বাথরুম (সব ক্যাটাগরি)')) + '</figcaption></figure></div>' +
    '<div class="grid g3 mb">' + all('room_types').sort((a, b) => a.sort - b.sort).map(tp => {
      const n = where('rooms', r => r.type_id === tp.id).length; const free = freeRooms(today(), addDays(today(), 1), tp.id).length;
      return '<div class="room-card"><img src="' + h(tp.photo) + '" alt="' + h(tp.name) + '" loading="lazy"><div class="rc-b"><div class="row between"><h3>' + h(tp.name) + '</h3><span class="badge b-gray">' + h(tp.code) + '</span></div>' +
        '<div class="price">' + money(tp.base_rate) + ' <small>/ ' + tb('night', 'রাত') + ' · ' + tb('weekend', 'উইকেন্ড') + ' ' + money(tp.weekend_rate) + '</small></div><div class="muted" style="font-size:13.5px">' + h(tp.beds) + ' · ' + h(tp.size) + ' · ' + tp.adults + ' ' + t('Adults') + ', ' + tp.children + ' ' + t('Children') + '</div>' +
        '<div class="amen">' + list(tp.amenities).map(a => '<span>' + h(a) + '</span>').join('') + '</div><div class="row between mt" style="margin-top:auto;padding-top:8px"><span class="muted" style="font-size:13px">' + n + ' ' + t('Rooms') + ' · <b class="up">' + free + ' ' + tb('free tonight', 'আজ খালি') + '</b></span>' + (ed ? '<span>' + ibtn('rtEdit', 'pencil', tp.id, t('Edit')) + ibtn('rtDel', 'trash', tp.id, t('Delete'), 'danger') + '</span>' : '') + '</div></div></div>';
    }).join('') + '</div>';
  const box = document.createElement('div'); el.appendChild(box);
  crudView(box, { key: 'season', tb: 'seasons', mod: 'room_types', title: tb('Seasonal rates', 'সিজনাল রেট'), one: tb('Seasonal rate', 'সিজনাল রেট'), noHead: 1,
    cols: [{ l: tb('Season', 'সিজন'), k: 'name' }, { l: 'Category', r: s => h(typeName(s.type_id)) }, { l: 'From', r: s => dfmt(s.start_date) }, { l: 'To', r: s => dfmt(s.end_date) }, { l: 'Rate', num: 1, r: s => money(s.rate) }],
    form: () => [['name', tb('Season name', 'সিজনের নাম'), 'text', { req: 1, ph: 'Eid holidays' }], ['type_id', 'Category', 'select', { req: 1, opts: kv('room_types') }], ['start_date', 'From', 'date', { req: 1 }], ['end_date', 'To', 'date', { req: 1 }], ['rate', tb('Rate per night', 'প্রতি রাতের ভাড়া'), 'money', { req: 1 }]],
    save: d => { d.type_id = +d.type_id; if (d.end_date < d.start_date) { toast(tb('End date is before start date', 'শেষ তারিখ শুরুর আগে'), 'red'); return false; } return d; } });
  const form = tp => modal((tp ? t('Edit') : t('Add new')) + ' · ' + tb('Room category', 'রুম ক্যাটাগরি'), fields([['photo', tb('Photo', 'ছবি'), 'photo', { opts: [['img/room-standard.webp', 'Standard'], ['img/room-twin.webp', 'Twin'], ['img/room-deluxe.webp', 'Deluxe'], ['img/room-executive.webp', 'Executive'], ['img/room-suite.webp', 'Suite'], ['img/room-presidential.webp', 'Presidential'], ['img/bathroom.webp', 'Bathroom'], ['img/exterior.webp', 'Hotel'], ['img/login.webp', 'Lobby']] }], ['name', 'Name', 'text', { req: 1 }], ['code', tb('Short code', 'কোড'), 'text', { req: 1 }], ['base_rate', tb('Rate per night', 'প্রতি রাতের ভাড়া'), 'money', { req: 1 }], ['weekend_rate', tb('Weekend rate (Fri–Sat)', 'উইকেন্ড ভাড়া (শুক্র–শনি)'), 'money'],
    ['adults', tb('Max adults', 'সর্বোচ্চ বড়'), 'number', { def: 2 }], ['children', tb('Max children', 'সর্বোচ্চ শিশু'), 'number', { def: 1 }], ['beds', tb('Beds', 'বেড'), 'text'], ['size', tb('Size', 'আকার'), 'text'], ['amenities', tb('Facilities (comma separated)', 'সুবিধা (কমা দিয়ে)'), 'textarea', { col: 'full' }], ['description', tb('Description', 'বিবরণ'), 'textarea', { col: 'full' }]
], tp || {}), {
    wide: 1, onOk: d => { if (tp) put('room_types', tp.id, d); else add('room_types', { ...d, color: '#2457d6', online: 1, sort: all('room_types').length }); logAct(tp ? 'Category updated' : 'Category added', d.name); toast(t('Saved')); refresh(); }
  });
  ACT.rtAdd = () => form(null); ACT.rtEdit = id => form(get('room_types', id));
  ACT.rtDel = async id => { if (where('rooms', r => r.type_id === +id).length) { toast(tb('Rooms use this category. Move them first.', 'এই ক্যাটাগরিতে রুম আছে। আগে সরান।'), 'red'); return; } if (await ask(tb('Delete this category?', 'ক্যাটাগরি মুছবেন?'))) { del('room_types', id); toast(t('Deleted')); refresh(); } };
};

/* ================= GUESTS ================= */
PAGES.guests = el => {
  crudView(el, { key: 'gst', tb: 'guests', mod: 'guests', title: 'Guest Management', one: 'Guest', per: 15,
    text: g => g.name + ' ' + g.phone + ' ' + g.email + ' ' + g.id_no + ' ' + g.company + ' ' + g.nationality,
    sort: (a, b) => a.name.localeCompare(b.name),
    filters: [{ k: 'vip', l: 'VIP', opts: [['1', 'VIP']], fn: (g, v) => +g.vip === +v }, { k: 'nationality', l: tb('Nationality', 'জাতীয়তা'), opts: [...new Set(all('guests').map(g => g.nationality))].sort() }, { k: 'inh', l: t('In-house'), opts: [['1', tb('Staying now', 'এখন হোটেলে')]], fn: g => all('bookings').some(b => b.guest_id === g.id && b.status === 'checked_in') }],
    cols: [{ l: 'Guest', r: g => '<div class="who">' + avatar(g.name, 'sm') + '<span><b>' + h(g.name) + (g.vip ? ' <span class="vip">★ VIP</span>' : '') + (g.blacklist ? ' ' + badge('Blacklisted', 'red') : '') + '</b><small>' + h(g.email || '') + '</small></span></div>', csv: g => g.name },
      { l: 'Phone', k: 'phone' }, { l: tb('ID', 'আইডি'), r: g => h(g.id_type || '') + ' <span class="muted">' + h(maskId(g.id_no)) + '</span>', csv: g => g.id_type }, { l: tb('Nationality', 'জাতীয়তা'), k: 'nationality' },
      { l: tb('Stays', 'থেকেছেন'), num: 1, r: g => where('bookings', b => b.guest_id === g.id && ['checked_out', 'checked_in'].includes(b.status)).length }, { l: tb('Total spent', 'মোট খরচ'), num: 1, r: g => money(sum(where('payments', p => all('bookings').some(b => b.id === p.booking_id && b.guest_id === g.id)), p => p.kind === 'refund' ? -p.amount : p.amount)) }],
    acts: g => ibtn('openGuest', 'eye', g.id, t('View')),
    form: g => [['name', 'Name', 'text', { req: 1 }], ['phone', 'Phone', 'tel', { req: 1 }], ['email', 'Email', 'email'], ['gender', tb('Gender', 'লিঙ্গ'), 'select', { opts: ['Male', 'Female', 'Other'] }], ['dob', tb('Date of birth', 'জন্ম তারিখ'), 'date'], ['nationality', tb('Nationality', 'জাতীয়তা'), 'text', { def: 'Bangladeshi' }],
      ['id_type', tb('ID type', 'আইডি ধরন'), 'select', { opts: ['NID', 'Passport', 'Driving licence', 'Birth certificate'] }], ['id_no', tb('ID number', 'আইডি নম্বর'), 'text'], ['company', tb('Company', 'কোম্পানি'), 'text'], ['address', 'Address', 'text'], ['vip', 'VIP', 'check'], ['blacklist', tb('Blacklist (do not accept)', 'ব্ল্যাকলিস্ট'), 'check'], ['notes', tb('Preferences & notes', 'পছন্দ ও নোট'), 'textarea', { col: 'full' }]],
    save: (d, row) => { if (all('guests').some(x => x.phone === d.phone && (!row || x.id !== row.id))) { toast(tb('A guest with this phone already exists', 'এই ফোন নম্বরে গেস্ট আগেই আছে'), 'red'); return false; } if (!row) d.created = today(); return d; },
    del: g => all('bookings').some(b => b.guest_id === g.id) ? tb('This guest has bookings and cannot be deleted.', 'এই গেস্টের বুকিং আছে, মোছা যাবে না।') : '', wide: 1 });
};
GACT.openGuest = id => {
  const g = get('guests', id); if (!g) return;
  const bs = where('bookings', b => b.guest_id === g.id).sort((a, b) => a.check_in < b.check_in ? 1 : -1);
  const spent = sum(where('payments', p => bs.some(b => b.id === p.booking_id)), p => p.kind === 'refund' ? -p.amount : p.amount);
  const nightsTot = sum(bs.filter(b => ['checked_out', 'checked_in'].includes(b.status)), b => nights(b.check_in, b.check_out));
  modal(tb('Guest profile', 'গেস্ট প্রোফাইল'), '<div class="row mb">' + avatar(g.name, 'lg') + '<div><h3 style="font-size:20px">' + h(g.name) + (g.vip ? ' <span class="vip">★ VIP</span>' : '') + '</h3><div class="muted">' + h(g.phone) + ' · ' + h(g.email || '') + '</div></div></div>' +
    '<div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + kpi(tb('Stays', 'থেকেছেন'), bs.filter(b => ['checked_out', 'checked_in'].includes(b.status)).length, '') + kpi(t('Nights'), nightsTot, '') + kpi(tb('Total spent', 'মোট খরচ'), money(spent), '') + '</div>' +
    '<div class="info mb">' + [[tb('ID', 'আইডি'), (g.id_type || '') + ' ' + maskId(g.id_no)], [tb('Nationality', 'জাতীয়তা'), g.nationality], [tb('Gender', 'লিঙ্গ'), g.gender], [tb('Date of birth', 'জন্ম তারিখ'), dfmt(g.dob)], [tb('Company', 'কোম্পানি'), g.company || '—'], ['Address', g.address || '—']].map(([l, v]) => '<div><small>' + h(l) + '</small><b>' + h(v || '—') + '</b></div>').join('') + '</div>' +
    (g.notes ? '<div class="demo-note mb">' + h(g.notes) + '</div>' : '') + '<div class="sec-t" style="border:0;padding:0">' + h(tb('Stay history', 'থাকার ইতিহাস')) + '</div>' +
    table([{ l: 'Booking', r: b => '<a href="#folio-' + b.id + '" style="color:var(--p);font-weight:700">' + h(b.code) + '</a>' }, { l: 'Room', r: b => h(roomNo(b.room_id)) }, { l: 'Stay', r: b => dshort(b.check_in) + ' → ' + dshort(b.check_out) }, { l: 'Status', r: b => sBadge(b.status) }, { l: 'Total', num: 1, r: b => money(folio(b).total) }], bs),
    { ok: false, wide: 1 });
  const mf = $('#modal .m-b'); if (canEdit('bookings')) mf.insertAdjacentHTML('beforeend', '<div class="m-f"><button type="button" class="btn ghost" data-close>' + t('Close') + '</button><button type="button" class="btn pri" data-a="guestBook" data-id="' + g.id + '">' + icon('plus', 18) + t('New booking') + '</button></div>');
};
GACT.guestBook = id => { closeModal(); bookingForm({ guest_id: +id }); };
