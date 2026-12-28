/* Reports & Analytics, User & Role Management, Settings */
'use strict';

/* ---------- shared date-range bar ---------- */
function rangeBar(S0, act) {
  return '<div class="card pad mb rangebar-card"><div class="row"><label class="fld" style="grid-column:auto"><span>' + t('From') + '</span><input type="date" id="' + act + 'F" value="' + S0.from + '"></label><label class="fld" style="grid-column:auto"><span>' + t('To') + '</span><input type="date" id="' + act + 'T" value="' + S0.to + '"></label>' +
    '<div class="row" style="align-self:flex-end">' + [[tb('7 days', '৭ দিন'), 6], [tb('30 days', '৩০ দিন'), 29], [tb('This month', 'এই মাস'), 'm'], [tb('Last month', 'গত মাস'), 'lm'], [tb('90 days', '৯০ দিন'), 89]].map(([l, n]) => '<button class="btn sm" data-a="' + act + '" data-id="' + n + '">' + h(l) + '</button>').join('') + '</div></div></div>';
}
function bindRange(S0, act) {
  const f = $('#' + act + 'F'), z = $('#' + act + 'T');
  const go = () => { if (f.value && z.value) { S0.from = f.value < z.value ? f.value : z.value; S0.to = f.value < z.value ? z.value : f.value; rerender(); } };
  f.addEventListener('change', go); z.addEventListener('change', go);
  ACT[act] = n => {
    const td = today();
    if (n === 'm') { S0.from = td.slice(0, 8) + '01'; S0.to = td; }
    else if (n === 'lm') { const d = parseD(td.slice(0, 8) + '01'); d.setDate(0); S0.to = ymd(d); S0.from = S0.to.slice(0, 8) + '01'; }
    else { S0.from = addDays(td, -n); S0.to = td; }
    rerender();
  };
}
const daysIn = (a, z) => { const out = []; for (let d = a; d <= z && out.length < 400; d = addDays(d, 1)) out.push(d); return out; };
const LIVE = ['checked_in', 'checked_out', 'confirmed', 'pending']; // same rule as the dashboard (occOn / roomRevOn)

/* ---------- Reports & Analytics ---------- */
function reportData(from, to) {
  const days = daysIn(from, to), nRooms = sellable();
  const bks = where('bookings', b => LIVE.includes(b.status) && b.room_id && b.check_in <= to && b.check_out > from);
  const daily = days.map(d => {
    const occ = bks.filter(b => b.check_in <= d && b.check_out > d);
    const roomRev = sum(occ, b => b.rate);
    const rest = sum(where('orders', o => o.status === 'closed' && String(o.created).slice(0, 10) === d), o => o.total);
    const other = sum(where('charges', c => !c.order_id && c.date === d), c => c.qty * c.amount);
    const coll = payOn(d);
    const exp = sum(where('expenses', x => x.date === d), x => x.amount);
    return { d, sold: occ.length, occ: occ.length / nRooms * 100, roomRev, rest, other, coll, exp };
  });
  const T = k => sum(daily, x => x[k]);
  const sold = T('sold'), roomRev = T('roomRev'), rest = T('rest'), other = T('other'), exp = T('exp'), coll = T('coll');
  const avail = nRooms * days.length;
  const byType = all('room_types').map(rt => {
    const ids = where('rooms', r => r.type_id === rt.id).map(r => r.id);
    let n = 0, rev = 0;
    for (const b of bks) if (ids.includes(b.room_id)) for (const d of days) if (b.check_in <= d && b.check_out > d) { n++; rev += +b.rate; }
    return { rt, rooms: ids.length, n, rev, occ: ids.length ? n / (ids.length * days.length) * 100 : 0 };
  });
  const created = where('bookings', b => String(b.created).slice(0, 10) >= from && String(b.created).slice(0, 10) <= to);
  const bySrc = {}; created.forEach(b => { const k = b.source || 'Walk-in'; (bySrc[k] = bySrc[k] || { n: 0, v: 0 }); bySrc[k].n++; if (b.status !== 'cancelled' && b.status !== 'no_show') bySrc[k].v += folio(b).total; });
  const byM = {}; where('payments', p => p.date >= from && p.date <= to).forEach(p => byM[p.method] = (byM[p.method] || 0) + (p.kind === 'refund' ? -p.amount : p.amount));
  const byExp = {}; where('expenses', x => x.date >= from && x.date <= to).forEach(x => { const c = (get('expense_categories', x.category_id) || {}).name || '—'; byExp[c] = (byExp[c] || 0) + x.amount; });
  const gs = {}; where('bookings', b => b.status === 'checked_out' && b.check_out >= from && b.check_out <= to).forEach(b => { const g = gs[b.guest_id] || (gs[b.guest_id] = { id: b.guest_id, stays: 0, nights: 0, v: 0 }); g.stays++; g.nights += nights(b.check_in, b.check_out); g.v += folio(b).total; });
  const topG = Object.values(gs).sort((a, b) => b.v - a.v).slice(0, 8);
  const cancels = created.filter(b => b.status === 'cancelled' || b.status === 'no_show').length;
  const stayLen = bks.length ? sum(bks, b => nights(b.check_in, b.check_out)) / bks.length : 0;
  const menuSales = {}; where('orders', o => o.status === 'closed' && String(o.created).slice(0, 10) >= from && String(o.created).slice(0, 10) <= to).forEach(o => o.items.forEach(i => { const m = menuSales[i.name] || (menuSales[i.name] = { q: 0, v: 0 }); m.q += i.qty; m.v += i.qty * i.price; }));
  const topMenu = Object.entries(menuSales).sort((a, b) => b[1].v - a[1].v).slice(0, 8);
  return { days, daily, nRooms, sold, avail, roomRev, rest, other, exp, coll, revenue: roomRev + rest + other, occ: sold / avail * 100, adr: sold ? roomRev / sold : 0, revpar: roomRev / avail, byType, bySrc, byM, byExp, topG, created, cancels, stayLen, topMenu };
}
const pct = v => (Math.round(v * 10) / 10) + '%';
const barsHtml = (arr, fmt = money) => { const mx = Math.max(1, ...arr.map(x => x[1])); return arr.length ? '<div class="bars">' + arr.map(([l, v, sub]) => '<div class="br"><span>' + h(l) + (sub ? ' <small class="muted">' + h(sub) + '</small>' : '') + '</span><div class="bt"><i style="width:' + (v / mx * 100) + '%"></i></div><b class="r num">' + fmt(v) + '</b></div>').join('') + '</div>' : '<p class="muted">' + t('No records found') + '</p>'; };

function sellTypesAdmin() { return all('room_types').filter(t => t.active !== 0 && t.active !== false); }
PAGES.reports = el => {
  setPage('A4');
  const S0 = st('rep', { tab: 'overview', from: addDays(today(), -29), to: today() });
  const R = reportData(S0.from, S0.to);
  const labels = R.days.map(d => dshort(d));
  const profit = R.revenue - R.exp;
  el.innerHTML = head(t('Reports & Analytics'), h(tb('Occupancy, revenue, collections and profit for any period', 'যেকোনো সময়ের অকুপেন্সি, আয়, আদায় আর লাভ-ক্ষতি')), csvBtn('repCsv') + printBtn()) +
    '<div class="print-head">' + brandImg('navy', 40) + '<div><b>' + h(t('Reports & Analytics')) + ' · ' + h(({ overview: tb('Overview', 'সারাংশ'), rooms: tb('Rooms & occupancy', 'রুম ও অকুপেন্সি'), revenue: tb('Revenue & collection', 'আয় ও আদায়'), pnl: tb('Profit & loss', 'লাভ-ক্ষতি'), guests: tb('Guests & sources', 'গেস্ট ও সোর্স'), daily: tb('Daily report', 'দৈনিক রিপোর্ট'), web: tb('Website visitors', 'ওয়েবসাইট ভিজিটর') })[S0.tab]) + '</b><br>' + dfmt(S0.from) + ' – ' + dfmt(S0.to) + ' · ' + h(tb('Printed ', 'প্রিন্ট ')) + nowStamp() + '</div></div>' +
    rangeBar(S0, 'repR') +
    '<div class="kpis">' + kpi(tb('Total revenue', 'মোট আয়'), money(R.revenue), tb('Rooms + restaurant + other', 'রুম + রেস্টুরেন্ট + অন্যান্য'), 'chart-bar', 'accent') + kpi(tb('Occupancy', 'অকুপেন্সি'), pct(R.occ), R.sold + ' / ' + R.avail + ' ' + tb('room nights', 'রুম-রাত'), 'bed') + kpi(tb('Avg room price', 'গড় রুম ভাড়া'), money(Math.round(R.adr)), tb('per night sold', 'প্রতি বিক্রি রাত'), 'tag') + kpi(tb('Income per room', 'প্রতি রুমে আয়'), money(Math.round(R.revpar)), tb('per room per night', 'প্রতি রুম প্রতি রাত'), 'trending-up') +
    kpi(tb('Collected', 'আদায়'), money(R.coll), tb('Payments minus refunds', 'পেমেন্ট বাদ ফেরত'), 'cash') + kpi(tb('Expenses', 'খরচ'), money(R.exp), '', 'receipt') + kpi(tb('Net profit', 'নিট লাভ'), '<span class="' + (profit >= 0 ? 'up' : 'down') + '">' + money(profit) + '</span>', R.revenue ? tb('Margin ', 'মার্জিন ') + pct(profit / R.revenue * 100) : '', 'scale') + kpi(tb('Bookings made', 'নতুন বুকিং'), R.created.length, R.cancels + ' ' + tb('cancelled / no-show', 'বাতিল / আসেনি'), 'calendar-event') + '</div>' +
    tabs([['overview', tb('Overview', 'সারাংশ')], ['rooms', tb('Rooms & occupancy', 'রুম ও অকুপেন্সি')], ['revenue', tb('Revenue & collection', 'আয় ও আদায়')], ['pnl', tb('Profit & loss', 'লাভ-ক্ষতি')], ['guests', tb('Guests & sources', 'গেস্ট ও সোর্স')], ['daily', tb('Daily report', 'দৈনিক রিপোর্ট')], ['web', tb('Website visitors', 'ওয়েবসাইট ভিজিটর')]], S0.tab, 'repTab') + '<div id="repBody"></div>';
  const B = $('#repBody'); let html = '';
  if (S0.tab === 'overview') {
    html = '<div class="grid g-main mb"><div class="card"><div class="c-h"><h3>' + h(tb('Revenue by day', 'দিনভিত্তিক আয়')) + '</h3></div><div class="c-b">' + chartBox('chRev', 240) + '</div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Revenue mix', 'আয়ের ভাগ')) + '</h3></div><div class="c-b">' + donut([{ l: tb('Rooms', 'রুম'), v: Math.round(R.roomRev), c: PAL[1], fmt: money(R.roomRev) }, { l: tb('Restaurant', 'রেস্টুরেন্ট'), v: Math.round(R.rest), c: PAL[3], fmt: money(R.rest) }, { l: tb('Other services', 'অন্যান্য সেবা'), v: Math.round(R.other), c: PAL[2], fmt: money(R.other) }], 140) + '</div></div></div>' +
      '<div class="grid g2 mb"><div class="card"><div class="c-h"><h3>' + h(tb('Occupancy by day', 'দিনভিত্তিক অকুপেন্সি')) + '</h3></div><div class="c-b">' + chartBox('chOcc', 210) + '</div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Income vs expenses', 'আয় বনাম খরচ')) + '</h3></div><div class="c-b">' + chartBox('chIE', 210) + '</div></div></div>';
  } else if (S0.tab === 'rooms') {
    html = '<div class="card mb"><div class="c-h"><h3>' + h(tb('Room category performance', 'রুম ক্যাটাগরির পারফরম্যান্স')) + '</h3></div>' + table([{ l: 'Category', r: x => '<b>' + h(x.rt.name) + '</b>' }, { l: tb('Rooms', 'রুম'), num: 1, r: x => x.rooms }, { l: tb('Nights sold', 'বিক্রি রাত'), num: 1, r: x => x.n }, { l: tb('Occupancy', 'অকুপেন্সি'), num: 1, r: x => pct(x.occ) }, { l: 'ADR', num: 1, r: x => money(x.n ? Math.round(x.rev / x.n) : 0) }, { l: tb('Room revenue', 'রুম আয়'), num: 1, r: x => '<b>' + money(x.rev) + '</b>' }], R.byType) + '</div>' +
      '<div class="grid g2"><div class="card"><div class="c-h"><h3>' + h(tb('Occupancy by category', 'ক্যাটাগরি অনুযায়ী অকুপেন্সি')) + '</h3></div><div class="c-b">' + barsHtml(R.byType.map(x => [x.rt.name, x.occ]), pct) + '</div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Stay facts', 'থাকার তথ্য')) + '</h3></div><div class="c-b bars">' + [[tb('Average stay', 'গড় থাকা'), R.stayLen.toFixed(1) + ' ' + tb('nights', 'রাত')], [tb('Rooms for sale', 'বিক্রয়যোগ্য রুম'), R.nRooms], [tb('Under maintenance now', 'এখন মেরামত চলছে'), where('rooms', r => r.block).length], [tb('Cancel / no-show rate', 'বাতিলের হার'), R.created.length ? pct(R.cancels / R.created.length * 100) : '0%']].map(([l, v]) => '<div class="row between" style="padding:9px 0;border-bottom:1px dashed var(--line)"><span>' + h(l) + '</span><b>' + v + '</b></div>').join('') + '</div></div></div>';
  } else if (S0.tab === 'revenue') {
    html = '<div class="card mb"><div class="c-h"><h3>' + h(tb('Rooms vs restaurant by day', 'দিনভিত্তিক রুম বনাম রেস্টুরেন্ট')) + '</h3></div><div class="c-b">' + chartBox('chRR', 240) + '</div></div>' +
      '<div class="grid g2"><div class="card"><div class="c-h"><h3>' + h(tb('Collections by method', 'মাধ্যম অনুযায়ী আদায়')) + '</h3></div><div class="c-b">' + donut(Object.entries(R.byM).sort((a, b) => b[1] - a[1]).map(([l, v], i) => ({ l, v: Math.round(v), c: PAL[i % PAL.length], fmt: money(v) })), 140) + '</div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Best-selling food', 'সবচেয়ে বেশি বিক্রি খাবার')) + '</h3></div><div class="c-b">' + barsHtml(R.topMenu.map(([n, m]) => [n, m.v, '×' + m.q])) + '</div></div></div>';
  } else if (S0.tab === 'pnl') {
    const lines = [[tb('Room revenue', 'রুম আয়'), R.roomRev], [tb('Restaurant revenue', 'রেস্টুরেন্ট আয়'), R.rest], [tb('Other services (laundry, transport, spa…)', 'অন্যান্য সেবা (লন্ড্রি, গাড়ি, স্পা…)'), R.other]];
    const ex = Object.entries(R.byExp).sort((a, b) => b[1] - a[1]);
    html = '<div class="grid g-main"><div class="card"><div class="c-h"><h3>' + h(tb('Profit & loss statement', 'লাভ-ক্ষতির হিসাব')) + '</h3><span class="muted">' + dfmt(S0.from) + ' – ' + dfmt(S0.to) + '</span></div><div class="c-b">' +
      '<div class="pl"><h4>' + h(tb('Income', 'আয়')) + '</h4>' + lines.map(([l, v]) => '<div class="row between"><span>' + h(l) + '</span><span class="num">' + money(v) + '</span></div>').join('') + '<div class="row between tot"><b>' + h(tb('Total income', 'মোট আয়')) + '</b><b class="num">' + money(R.revenue) + '</b></div>' +
      '<h4>' + h(tb('Expenses', 'খরচ')) + '</h4>' + (ex.length ? ex.map(([l, v]) => '<div class="row between"><span>' + h(l) + '</span><span class="num">' + money(v) + '</span></div>').join('') : '<p class="muted">' + t('No records found') + '</p>') + '<div class="row between tot"><b>' + h(tb('Total expenses', 'মোট খরচ')) + '</b><b class="num">' + money(R.exp) + '</b></div>' +
      '<div class="row between net ' + (profit >= 0 ? 'up' : 'down') + '"><b>' + h(profit >= 0 ? tb('Net profit', 'নিট লাভ') : tb('Net loss', 'নিট ক্ষতি')) + '</b><b class="num">' + money(profit) + '</b></div><p class="muted" style="font-size:12.5px;margin-top:10px">' + h(tb('Income is counted on the day the room was used or the bill was closed; VAT and service charge are not included.', 'রুম যেদিন ব্যবহার হয়েছে বা বিল যেদিন বন্ধ হয়েছে সেদিনের আয় ধরা হয়েছে; ভ্যাট ও সার্ভিস চার্জ ধরা হয়নি।')) + '</p></div></div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Expenses by category', 'ক্যাটাগরি অনুযায়ী খরচ')) + '</h3></div><div class="c-b">' + barsHtml(ex) + '</div></div></div>';
  } else if (S0.tab === 'web') {
    let V = {}; try { V = JSON.parse(localStorage.getItem('hms-visits') || '{}'); } catch (e) {}
    const g = (k, x) => ((V[k] || {})[x] || 0);
    const webB = where('bookings', b => b.source === 'Website' && (b.created || '').slice(0, 10) >= S0.from && (b.created || '').slice(0, 10) <= S0.to);
    const steps = [['home', tb('Opened the website', 'ওয়েবসাইট খুলেছে'), 1240], ['room', tb('Looked at rooms', 'রুম দেখেছে'), 860], ['dates', tb('Picked dates', 'তারিখ দিয়েছে'), 410], ['form', tb('Opened the booking form', 'বুকিং ফর্ম খুলেছে'), 150], ['booked', tb('Booked', 'বুক করেছে'), 0]].map(([k, l, base]) => [l, k === 'booked' ? webB.length : base + g('funnel', k)]);
    const top = steps[0][1] || 1;
    const secs = [['rooms', tb('Rooms', 'রুম'), 860], ['dining', tb('Dining', 'খাবার'), 520], ['gallery', tb('Gallery', 'গ্যালারি'), 470], ['location', tb('Location & map', 'লোকেশন ও ম্যাপ'), 390], ['menu', tb('Restaurant menu', 'রেস্টুরেন্ট মেনু'), 340], ['amenities', tb('Amenities', 'সুবিধা'), 300], ['nearby', tb('Nearby', 'আশেপাশে'), 220], ['faq', 'FAQ', 180]].map(([k, l, b]) => [l, b + g('views', k)]).sort((a, b) => b[1] - a[1]);
    const clicks = Object.entries(Object.assign({ 'Book room': 150, 'Search dates': 410, 'Menu: rooms': 330, 'Menu: dining': 190, 'Staff Login': 95, 'Open in Google Maps': 120, 'Menu: gallery': 160 }, {})).map(([k, v]) => [k, v + g('clicks', k)]);
    Object.keys(V.clicks || {}).forEach(k => { if (!clicks.find(c => c[0] === k)) clicks.push([k, V.clicks[k]]); });
    clicks.sort((a, b) => b[1] - a[1]);
    const rooms = sellTypesAdmin().map((tp, i) => [tp.name, [60, 48, 41, 26, 19, 8][i % 6] + g('roomBook', String(tp.id)), webB.filter(b => (get('rooms', b.room_id) || {}).type_id === tp.id).length]).sort((a, b) => b[1] - a[1]);
    html = '<div class="note-strip mb">' + icon('info-circle', 18) + '<span>' + h(tb('Demo: sample figures plus the clicks made in this browser. The real version counts every visitor on the server, without collecting names or phone numbers.', 'ডেমো: নমুনা সংখ্যা আর এই ব্রাউজারের ক্লিক মিলিয়ে দেখানো। আসল ভার্সনে সার্ভারে প্রত্যেক ভিজিটর গোনা হবে, নাম বা ফোন নম্বর ছাড়া।')) + '</span></div>' +
      '<div class="grid g-main mb"><div class="card"><div class="c-h"><h3>' + h(tb('Booking journey: where visitors leave', 'বুকিংয়ের পথ: কোথায় গিয়ে চলে যায়')) + '</h3></div><div class="c-b funnel">' +
      steps.map(([l, v], i) => '<div class="fn"><div class="fn-l"><b>' + h(l) + '</b><span class="num">' + v.toLocaleString('en-IN') + ' · ' + pct(v / top * 100) + '</span></div><div class="bt"><i style="width:' + Math.max(2, v / top * 100) + '%"></i></div>' + (i ? '<small class="muted">' + h(tb('Left at this step: ', 'এই ধাপে চলে গেছে: ')) + (steps[i - 1][1] - v).toLocaleString('en-IN') + ' (' + pct(steps[i - 1][1] ? (steps[i - 1][1] - v) / steps[i - 1][1] * 100 : 0) + ')</small>' : '') + '</div>').join('') +
      '<p class="muted" style="font-size:12.5px;margin-top:8px">' + h(tb('Website bookings in this period come from the real booking records.', 'এই সময়ের ওয়েবসাইট বুকিং আসল বুকিং রেকর্ড থেকে নেওয়া।')) + '</p></div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Most viewed sections', 'সবচেয়ে বেশি দেখা অংশ')) + '</h3></div><div class="c-b">' + barsHtml(secs, v => v.toLocaleString('en-IN')) + '</div></div></div>' +
      '<div class="grid g2"><div class="card"><div class="c-h"><h3>' + h(tb('Rooms people want most', 'কোন রুম মানুষ বেশি চায়')) + '</h3></div>' + table([{ l: tb('Room type', 'রুমের ধরন'), r: x => '<b>' + h(x[0]) + '</b>' }, { l: tb('Book clicks', 'বুক ক্লিক'), num: 1, r: x => x[1] }, { l: tb('Website bookings', 'ওয়েবসাইট বুকিং'), num: 1, r: x => x[2] }], rooms) + '</div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Most clicked buttons', 'সবচেয়ে বেশি চাপা বোতাম')) + '</h3></div><div class="c-b">' + barsHtml(clicks.slice(0, 8), v => v.toLocaleString('en-IN')) + '</div></div></div>';
  } else if (S0.tab === 'guests') {
    const src = Object.entries(R.bySrc).sort((a, b) => b[1].n - a[1].n);
    html = '<div class="grid g2 mb"><div class="card"><div class="c-h"><h3>' + h(tb('Bookings by source', 'সোর্স অনুযায়ী বুকিং')) + '</h3></div><div class="c-b">' + donut(src.map(([l, x], i) => ({ l, v: x.n, c: PAL[i % PAL.length], fmt: x.n + ' · ' + money(x.v) })), 140) + '</div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Guests by country', 'দেশ অনুযায়ী গেস্ট')) + '</h3></div><div class="c-b">' + (() => { const c = {}; where('bookings', b => LIVE.includes(b.status) && b.check_in <= S0.to && b.check_out > S0.from).forEach(b => { const g = get('guests', b.guest_id) || {}; const k = g.nationality || g.country || 'Bangladesh'; c[k] = (c[k] || 0) + 1; }); return barsHtml(Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 8), v => v + ' ' + tb('stays', 'বার')); })() + '</div></div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Top guests (checked out in period)', 'শীর্ষ গেস্ট (এই সময়ে চেক-আউট)')) + '</h3></div>' + table([{ l: 'Guest', r: x => '<a class="lnk" data-a="openGuest" data-id="' + x.id + '"><b>' + h(guestName(x.id)) + '</b></a>' }, { l: tb('Phone', 'ফোন'), r: x => h((get('guests', x.id) || {}).phone || '—') }, { l: tb('Stays', 'থাকা'), num: 1, r: x => x.stays }, { l: tb('Nights', 'রাত'), num: 1, r: x => x.nights }, { l: tb('Total spend', 'মোট খরচ'), num: 1, r: x => '<b>' + money(x.v) + '</b>' }], R.topG) + '</div>';
  } else {
    html = '<div class="card"><div class="c-h"><h3>' + h(tb('Day by day', 'প্রতিদিনের হিসাব')) + '</h3></div>' + table([{ l: 'Date', r: x => dfmt(x.d) }, { l: tb('Rooms sold', 'বিক্রি রুম'), num: 1, r: x => x.sold }, { l: tb('Occupancy', 'অকুপেন্সি'), num: 1, r: x => pct(x.occ) }, { l: tb('Room revenue', 'রুম আয়'), num: 1, r: x => money(x.roomRev) }, { l: tb('Restaurant', 'রেস্টুরেন্ট'), num: 1, r: x => money(x.rest) }, { l: tb('Other', 'অন্যান্য'), num: 1, r: x => money(x.other) }, { l: tb('Collected', 'আদায়'), num: 1, r: x => money(x.coll) }, { l: tb('Expenses', 'খরচ'), num: 1, r: x => money(x.exp) }], R.daily.slice().reverse()) +
      '<div class="row between" style="padding:12px 16px;border-top:1px solid var(--line);font-weight:800;flex-wrap:wrap"><span>' + t('Total') + '</span><span class="num">' + tb('Revenue ', 'আয় ') + money(R.revenue) + ' · ' + tb('Collected ', 'আদায় ') + money(R.coll) + ' · ' + tb('Expenses ', 'খরচ ') + money(R.exp) + '</span></div></div>';
  }
  B.innerHTML = html;
  barChart('chRev', labels, [{ name: tb('Revenue', 'আয়'), data: R.daily.map(x => x.roomRev + x.rest + x.other), color: cssv('--p', '#141414') }]);
  barChart('chOcc', labels, [{ name: tb('Occupancy', 'অকুপেন্সি'), data: R.daily.map(x => x.occ), color: cssv('--gold', '#8c8c8c') }], { line: 1, pct: 1 });
  barChart('chIE', labels, [{ name: tb('Income', 'আয়'), data: R.daily.map(x => x.roomRev + x.rest + x.other), color: cssv('--p', '#141414') }, { name: tb('Expenses', 'খরচ'), data: R.daily.map(x => x.exp), color: cssv('--gold', '#8c8c8c') }]);
  barChart('chRR', labels, [{ name: tb('Rooms', 'রুম'), data: R.daily.map(x => x.roomRev), color: cssv('--p', '#141414') }, { name: tb('Restaurant', 'রেস্টুরেন্ট'), data: R.daily.map(x => x.rest), color: cssv('--gold', '#8c8c8c') }]);
  bindRange(S0, 'repR');
  ACT.repTab = k => { S0.tab = k; rerender(); };
  ACT.repCsv = () => csv('report-' + S0.from + '-to-' + S0.to + '.csv', ['Date', 'Rooms sold', 'Occupancy %', 'Room revenue', 'Restaurant', 'Other', 'Collected', 'Expenses'], R.daily.map(x => [x.d, x.sold, Math.round(x.occ * 10) / 10, x.roomRev, x.rest, x.other, x.coll, x.exp]));
};

/* ---------- User & Role Management ---------- */
const PERM_L = [[0, 'None', 'নেই'], [1, 'View', 'দেখা'], [2, 'Full', 'সব']];
function userForm(u) {
  const ed = !!u;
  modal((ed ? t('Edit') : t('Add new')) + ' · ' + tb('User', 'ইউজার'), fields([
    ['name', tb('Full name', 'পুরো নাম'), 'text', { req: 1 }], ['username', tb('Username', 'ইউজারনেম'), 'text', { req: 1, ph: 'e.g. rahim' }],
    ['role_id', tb('Role', 'রোল'), 'select', { req: 1, opts: kv('roles') }], ['phone', tb('Phone', 'ফোন'), 'tel'], ['email', 'Email', 'email', { col: 'full' }],
    ['pw', ed ? tb('New password (leave empty to keep)', 'নতুন পাসওয়ার্ড (না বদলালে খালি রাখুন)') : tb('Password', 'পাসওয়ার্ড'), 'password', { req: !ed, ph: tb('At least 6 characters', 'কমপক্ষে ৬ অক্ষর') }],
    ['active', tb('Account active (can sign in)', 'অ্যাকাউন্ট চালু (লগইন করতে পারবে)'), 'check', { col: 'full', def: 1 }]
  ], u || { active: 1 }), {
    onOk: d => {
      const un = d.username.toLowerCase().replace(/\s+/g, '');
      if (all('users').some(x => x.username.toLowerCase() === un && (!u || x.id !== u.id))) { toast(tb('This username is already taken', 'এই ইউজারনেম আগেই আছে'), 'red'); return false; }
      if (d.pw && d.pw.length < 6) { toast(tb('Password must be at least 6 characters', 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর'), 'red'); return false; }
      const admins = where('users', x => x.active && (get('roles', x.role_id) || {}).locked);
      if (u && (get('roles', u.role_id) || {}).locked && admins.length === 1 && admins[0].id === u.id && (!(get('roles', +d.role_id) || {}).locked || !d.active)) { toast(tb('Keep at least one active Administrator', 'কমপক্ষে একজন চালু অ্যাডমিন রাখতে হবে'), 'red'); return false; }
      if (u && u.id === ME.id && !d.active) { toast(tb('You cannot turn off your own account', 'নিজের অ্যাকাউন্ট বন্ধ করা যাবে না'), 'red'); return false; }
      (async () => {
        const patch = { name: d.name, username: un, role_id: +d.role_id, phone: d.phone, email: d.email, active: d.active };
        if (d.pw) { patch.salt = 'hng-' + un + '-' + Date.now().toString(36); patch.pass = await hashPw(d.pw, patch.salt); }
        else if (u && un !== u.username) { /* keep salt so the old password still works */ }
        if (u) { put('users', u.id, patch); if (u.id === ME.id) Object.assign(ME, patch); logAct('User updated', un); }
        else { add('users', { ...patch, last_login: '' }); logAct('User added', un); }
        toast(t('Saved')); refresh();
      })();
    }
  });
}
function roleForm(r) {
  modal((r ? t('Edit') : t('Add new')) + ' · ' + tb('Role', 'রোল'), fields([['name', tb('Role name', 'রোলের নাম'), 'text', { req: 1, col: 'full' }], ['copy', tb('Start with permissions of', 'যে রোলের অনুমতি কপি হবে'), 'select', { col: 'full', opts: kv('roles'), blank: tb('Nothing (view dashboard only)', 'কিছু না (শুধু ড্যাশবোর্ড)') }]].filter(f => !r || f[0] !== 'copy'), r || {}), {
    onOk: d => {
      if (all('roles').some(x => x.name.toLowerCase() === d.name.toLowerCase() && (!r || x.id !== r.id))) { toast(tb('A role with this name exists', 'এই নামে রোল আছে'), 'red'); return false; }
      if (r) put('roles', r.id, { name: d.name });
      else { const src = get('roles', d.copy); const perms = src ? (src.locked ? Object.fromEntries(MODULES.map(m => [m[0], 2])) : { ...src.perms }) : { dashboard: 1 }; const nr = add('roles', { name: d.name, perms }); st('usr').role = nr.id; }
      logAct(r ? 'Role renamed' : 'Role added', d.name); toast(t('Saved')); refresh();
    }
  });
}
PAGES.users = el => {
  const S0 = st('usr', { tab: 'users', role: 2 });
  const ed = canEdit('users');
  const roles = all('roles');
  el.innerHTML = head(t('User & Role Management'), h(tb('Staff logins, roles and what each role can open', 'স্টাফ লগইন, রোল আর কোন রোল কী দেখতে পারবে'))) +
    '<div class="kpis">' + kpi(tb('Users', 'ইউজার'), all('users').length, where('users', u => u.active).length + ' ' + tb('active', 'চালু'), 'users', 'accent') + kpi(tb('Roles', 'রোল'), roles.length, '', 'shield-lock') + kpi(tb('Signed in today', 'আজ লগইন'), where('users', u => String(u.last_login).slice(0, 10) === today()).length, '', 'login') + kpi(tb('Actions logged', 'কাজের লগ'), all('activity').length, tb('latest 400 kept', 'শেষ ৪০০টি রাখা হয়'), 'history') + '</div>' +
    tabs([['users', tb('Users', 'ইউজার'), all('users').length], ['roles', tb('Roles & permissions', 'রোল ও অনুমতি'), roles.length], ['log', tb('Activity log', 'কাজের লগ')]], S0.tab, 'usrTab') + '<div id="usrBody"></div>';
  const B = $('#usrBody');
  ACT.usrTab = k => { S0.tab = k; rerender(); };
  if (S0.tab === 'users') {
    crudView(B, { key: 'usl', tb: 'users', mod: 'users', title: tb('Users', 'ইউজার'), noHead: 1, noAdd: 1,
      head: ed ? btn(tb('Add user', 'ইউজার যোগ'), 'usrAdd', 'user-plus', 'pri') : '',
      text: u => u.name + ' ' + u.username + ' ' + u.phone + ' ' + u.email,
      filters: [{ k: 'role_id', l: tb('Role', 'রোল'), opts: kv('roles') }, { k: 'active', l: tb('Status', 'অবস্থা'), opts: [[1, tb('Active', 'চালু')], [0, tb('Disabled', 'বন্ধ')]] }],
      sort: (a, b) => a.id - b.id,
      cols: [{ l: tb('User', 'ইউজার'), r: u => '<div class="row" style="flex-wrap:nowrap">' + avatar(u.name) + '<div><b>' + h(u.name) + '</b>' + (u.id === ME.id ? ' <span class="badge b-blue">' + h(tb('You', 'আপনি')) + '</span>' : '') + '<br><small class="muted">@' + h(u.username) + '</small></div></div>', csv: u => u.name },
        { l: tb('Role', 'রোল'), r: u => badge((get('roles', u.role_id) || {}).name || '—', (get('roles', u.role_id) || {}).locked ? 'violet' : 'blue'), csv: u => (get('roles', u.role_id) || {}).name }, { l: tb('Phone', 'ফোন'), k: 'phone' }, { l: 'Email', k: 'email' },
        { l: tb('Last sign-in', 'শেষ লগইন'), r: u => h(u.last_login || '—'), csv: u => u.last_login }, { l: tb('Status', 'অবস্থা'), r: u => u.active ? badge('Active', 'green') : badge('Disabled', 'red'), csv: u => u.active ? 'Active' : 'Disabled' }],
      acts: u => ed ? ibtn('usrEdit', 'pencil', u.id, t('Edit')) + ibtn('usrToggle', u.active ? 'lock' : 'lock-open', u.id, u.active ? tb('Disable', 'বন্ধ করুন') : tb('Enable', 'চালু করুন')) + ibtn('usrDel', 'trash', u.id, t('Delete'), 'danger') : '' });
    ACT.usrAdd = () => userForm(null);
    ACT.usrEdit = id => userForm(get('users', id));
    ACT.usrToggle = id => {
      const u = get('users', id); if (u.id === ME.id) { toast(tb('You cannot turn off your own account', 'নিজের অ্যাকাউন্ট বন্ধ করা যাবে না'), 'red'); return; }
      if (u.active && (get('roles', u.role_id) || {}).locked && where('users', x => x.active && (get('roles', x.role_id) || {}).locked).length === 1) { toast(tb('Keep at least one active Administrator', 'কমপক্ষে একজন চালু অ্যাডমিন রাখতে হবে'), 'red'); return; }
      put('users', id, { active: u.active ? 0 : 1 }); logAct(u.active ? 'User enabled' : 'User disabled', u.username); toast(t('Saved')); refresh();
    };
    ACT.usrDel = async id => {
      const u = get('users', id); if (u.id === ME.id) { toast(tb('You cannot delete your own account', 'নিজের অ্যাকাউন্ট মোছা যাবে না'), 'red'); return; }
      if ((get('roles', u.role_id) || {}).locked && where('users', x => (get('roles', x.role_id) || {}).locked).length === 1) { toast(tb('Keep at least one Administrator', 'কমপক্ষে একজন অ্যাডমিন রাখতে হবে'), 'red'); return; }
      if (await ask(tb('Delete user ' + u.name + '? Their past records stay.', u.name + ' ইউজার মুছবেন? আগের রেকর্ড থেকে যাবে।'))) { del('users', id); logAct('User deleted', u.username); toast(t('Deleted')); refresh(); }
    };
  } else if (S0.tab === 'roles') {
    if (!get('roles', S0.role)) S0.role = roles[0].id;
    const r = get('roles', S0.role), lock = !!r.locked || !ed;
    const users = where('users', u => u.role_id === r.id);
    B.innerHTML = '<div class="grid" style="grid-template-columns:minmax(0,260px) minmax(0,1fr)" id="roleGrid"><div class="card"><div class="c-h"><h3>' + h(tb('Roles', 'রোল')) + '</h3>' + (ed ? '<button class="lnk" data-a="roleAdd">+ ' + h(tb('New role', 'নতুন রোল')) + '</button>' : '') + '</div><div class="rolelist">' +
      roles.map(x => '<button class="' + (x.id === r.id ? 'on' : '') + '" data-a="rolePick" data-id="' + x.id + '"><span>' + icon(x.locked ? 'crown' : 'shield', 17) + h(x.name) + '</span><em>' + where('users', u => u.role_id === x.id).length + '</em></button>').join('') + '</div></div>' +
      '<div class="card"><div class="c-h"><div><h3>' + h(r.name) + '</h3><small class="muted">' + users.length + ' ' + tb('users', 'জন ইউজার') + (users.length ? ': ' + h(users.map(u => u.name).join(', ')) : '') + '</small></div><div class="row">' +
      (ed && !r.locked ? btn(tb('Rename', 'নাম বদল'), 'roleRen', 'pencil', 'ghost sm') + btn(t('Delete'), 'roleDel', 'trash', 'ghost sm') : '') + '</div></div>' +
      (r.locked ? '<div class="c-b"><p class="note">' + icon('crown', 18) + h(tb('Administrator always has full access to every module. This cannot be changed so nobody gets locked out.', 'অ্যাডমিনের সব মডিউলে সব সময় পুরো অনুমতি থাকে, যাতে কেউ আটকে না যায়। এটা বদলানো যাবে না।')) + '</p></div>' : '') +
      '<div class="perm">' + MODULES.map(([k, l, ic]) => { const v = r.locked ? 2 : +(r.perms || {})[k] || 0; return '<div class="pr"><span>' + icon(ic, 18) + h(t(l)) + '</span><div class="seg">' + PERM_L.map(([n, en, bn]) => '<button class="' + (v === n ? 'on p' + n : '') + '"' + (lock ? ' disabled' : ' data-a="permSet" data-id="' + k + ':' + n + '"') + '>' + h(tb(en, bn)) + '</button>').join('') + '</div></div>'; }).join('') + '</div>' +
      (!lock ? '<div class="c-b row" style="border-top:1px solid var(--line)"><button class="btn sm" data-a="permAll" data-id="2">' + h(tb('Full access to all', 'সব কিছুতে পুরো অনুমতি')) + '</button><button class="btn sm" data-a="permAll" data-id="1">' + h(tb('View all', 'সব শুধু দেখা')) + '</button><button class="btn sm" data-a="permAll" data-id="0">' + h(tb('Clear all', 'সব বন্ধ')) + '</button><small class="muted">' + h(tb('Changes save instantly. View = can open and read, Full = can add, edit and delete.', 'সাথে সাথে সেভ হয়। দেখা = শুধু খুলে দেখতে পারবে, সব = যোগ, এডিট, মুছতে পারবে।')) + '</small></div>' : '') + '</div></div>';
    ACT.rolePick = id => { S0.role = +id; rerender(); };
    ACT.roleAdd = () => roleForm(null);
    ACT.roleRen = () => roleForm(r);
    ACT.roleDel = async () => { if (users.length) { toast(tb('Move its users to another role first', 'আগে এই রোলের ইউজারদের অন্য রোলে দিন'), 'red'); return; } if (await ask(tb('Delete role ' + r.name + '?', r.name + ' রোল মুছবেন?'))) { del('roles', r.id); logAct('Role deleted', r.name); S0.role = roles[0].id; toast(t('Deleted')); refresh(); } };
    ACT.permSet = v => { const [k, n] = v.split(':'); put('roles', r.id, { perms: { ...(r.perms || {}), [k]: +n } }); logAct('Permission changed', r.name + ': ' + k + ' = ' + ['none', 'view', 'full'][+n]); rerender(); toast(tb('Permission saved', 'অনুমতি সেভ হয়েছে')); };
    ACT.permAll = n => { put('roles', r.id, { perms: Object.fromEntries(MODULES.map(m => [m[0], m[0] === 'dashboard' ? Math.max(1, +n) : +n])) }); logAct('Permissions reset', r.name); rerender(); toast(tb('Permission saved', 'অনুমতি সেভ হয়েছে')); };
  } else {
    crudView(B, { key: 'actl', tb: 'activity', mod: 'users', title: tb('Activity log', 'কাজের লগ'), noHead: 1, noAdd: 1, noActs: 1, per: 25, rows: () => all('activity'),
      sort: (a, b) => b.id - a.id, text: a => a.action + ' ' + a.detail + ' ' + userName(a.user_id), filters: [{ k: 'user_id', l: tb('User', 'ইউজার'), opts: kv('users') }],
      cols: [{ l: tb('Time', 'সময়'), r: a => '<span class="num">' + h(a.created) + '</span>', csv: a => a.created }, { l: tb('User', 'ইউজার'), r: a => h(userName(a.user_id)), csv: a => userName(a.user_id) }, { l: tb('Action', 'কাজ'), r: a => '<b>' + h(a.action) + '</b>', csv: a => a.action }, { l: tb('Details', 'বিস্তারিত'), r: a => h(a.detail || '—'), csv: a => a.detail }] });
  }
};

/* ---------- Settings ---------- */
function loadImg(file) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = fr.result; }; fr.onerror = rej; fr.readAsDataURL(file); }); }
/* Make a clean logo pair from any upload: crop empty edges, drop a plain white/black background, and paint a white copy for dark backgrounds. */
async function makeLogos(file, dropBg) {
  const im = await loadImg(file);
  const sc = Math.min(1, 900 / im.width, 400 / im.height);
  const W = Math.max(1, Math.round(im.width * sc)), H = Math.max(1, Math.round(im.height * sc));
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(im, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H), p = d.data;
  if (dropBg) {
    const corner = [0, (W - 1) * 4, (H - 1) * W * 4, ((H - 1) * W + W - 1) * 4].map(i => [p[i], p[i + 1], p[i + 2], p[i + 3]]);
    const bg = corner[0]; const plain = bg[3] > 200 && corner.every(q => Math.abs(q[0] - bg[0]) + Math.abs(q[1] - bg[1]) + Math.abs(q[2] - bg[2]) < 40);
    if (plain) for (let i = 0; i < p.length; i += 4) { const dist = Math.abs(p[i] - bg[0]) + Math.abs(p[i + 1] - bg[1]) + Math.abs(p[i + 2] - bg[2]); if (dist < 30) p[i + 3] = 0; else if (dist < 90) p[i + 3] = Math.min(p[i + 3], Math.round((dist - 30) / 60 * 255)); }
  }
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let xx = 0; xx < W; xx++) if (p[(y * W + xx) * 4 + 3] > 12) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) throw new Error('empty');
  x.putImageData(d, 0, 0);
  const cw = x1 - x0 + 1, chh = y1 - y0 + 1;
  const out = document.createElement('canvas'); out.width = cw; out.height = chh; out.getContext('2d').drawImage(c, x0, y0, cw, chh, 0, 0, cw, chh);
  const navy = out.toDataURL('image/png');
  const ox = out.getContext('2d'), od = ox.getImageData(0, 0, cw, chh), q = od.data;
  for (let i = 0; i < q.length; i += 4) { q[i] = q[i + 1] = q[i + 2] = 255; }
  ox.putImageData(od, 0, 0);
  return { navy, white: out.toDataURL('image/png') };
}
function download(name, text, type) {
  if (DL) { DL.save({ filename: name, data: text }).catch(() => toast(tb('Download was not allowed', 'ডাউনলোড অনুমতি পায়নি'), 'red')); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const SET_TABS = [['hotel', 'Hotel & logo', 'হোটেল ও লোগো'], ['billing', 'Billing & tax', 'বিল ও ট্যাক্স'], ['ops', 'Front desk', 'ফ্রন্ট ডেস্ক'], ['data', 'Backup & data', 'ব্যাকআপ ও ডেটা']];
PAGES.settings = el => {
  const S0 = st('set', { tab: 'hotel' });
  const s = S(), ed = canEdit('settings');
  const lgN = s.logo_navy || 'img/logo-black.webp', lgW = s.logo_white || 'img/logo-white.webp';
  el.innerHTML = head(t('Settings'), h(tb('Hotel name, logo, tax, times and data backup', 'হোটেলের নাম, লোগো, ট্যাক্স, সময় আর ডেটা ব্যাকআপ'))) +
    tabs(SET_TABS.map(([k, en, bn]) => [k, tb(en, bn)]), S0.tab, 'setTab') + '<div id="setBody"></div>';
  const B = $('#setBody');
  ACT.setTab = k => { S0.tab = k; rerender(); };
  const form = (defs, note = '') => '<form class="card pad" id="setForm">' + note + fields(defs, s) + (ed ? '<div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn pri" type="submit">' + icon('device-floppy', 18) + h(t('Save')) + '</button></div>' : '') + '</form>';
  if (S0.tab === 'hotel') {
    B.innerHTML = '<div class="grid g-main"><div>' + form([
      ['hotel_name', tb('Hotel name', 'হোটেলের নাম'), 'text', { req: 1, col: 'full', help: tb('Shown on the login page, menu, invoices and browser tab', 'লগইন পেজ, মেনু, ইনভয়েস আর ব্রাউজার ট্যাবে দেখাবে') }],
      ['tagline', tb('Tagline', 'ট্যাগলাইন'), 'text', { col: 'full' }], ['address', tb('Address', 'ঠিকানা'), 'textarea', { col: 'full', rows: 2 }],
      ['phone', tb('Phone', 'ফোন'), 'tel'], ['email', 'Email', 'email'], ['website', tb('Website', 'ওয়েবসাইট')], ['bin', tb('VAT BIN', 'ভ্যাট বিআইএন')], ['star', tb('Star rating', 'স্টার রেটিং'), 'select', { opts: [[3, '3 ★'], [4, '4 ★'], [5, '5 ★']], blank: false }]
    ]) + '</div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Logo', 'লোগো')) + '</h3>' + (s.logo_navy ? '<button class="lnk" data-a="logoReset">' + h(tb('Use default', 'আগেরটা ফেরত')) + '</button>' : '') + '</div><div class="c-b">' +
      '<div class="logo-pv light"><img src="' + h(lgN) + '" alt=""><small>' + h(tb('On light background', 'সাদা ব্যাকগ্রাউন্ডে')) + '</small></div>' +
      '<div class="logo-pv dark"><img src="' + h(lgW) + '" alt=""><small>' + h(tb('On dark background (menu, dark mode)', 'গাঢ় ব্যাকগ্রাউন্ডে (মেনু, ডার্ক মোড)')) + '</small></div>' +
      (ed ? '<label class="fld chk" style="margin:12px 0"><input type="checkbox" id="lgBg" checked><span>' + h(tb('Remove plain background automatically', 'সাদামাটা ব্যাকগ্রাউন্ড নিজে থেকে সরাও')) + '</span></label><label class="btn pri" style="width:100%;justify-content:center;cursor:pointer">' + icon('upload', 18) + '<span>' + h(tb('Upload new logo', 'নতুন লোগো আপলোড')) + '</span><input type="file" id="lgFile" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden></label>' +
        '<p class="muted" style="font-size:12.5px;margin-top:8px">' + h(tb('PNG with a transparent background works best. A white version for dark areas is made for you.', 'স্বচ্ছ ব্যাকগ্রাউন্ডের PNG সবচেয়ে ভালো। গাঢ় জায়গার জন্য সাদা ভার্সন নিজে থেকেই তৈরি হবে।')) + '</p>' : '') + '</div></div></div>';
    const f = $('#lgFile');
    if (f) f.addEventListener('change', async () => {
      const file = f.files[0]; if (!file) return;
      if (file.size > 5e6) { toast(tb('Image is larger than 5 MB', 'ছবি ৫ MB এর বেশি'), 'red'); return; }
      try { const L = await makeLogos(file, $('#lgBg').checked); put('settings', s.id, { logo_navy: L.navy, logo_white: L.white }); logAct('Logo changed', file.name); toast(tb('Logo updated everywhere', 'সব জায়গায় লোগো বদলেছে')); boot(); }
      catch (e) { toast(tb('Could not read this image', 'ছবিটি পড়া যায়নি'), 'red'); }
    });
    ACT.logoReset = () => { put('settings', s.id, { logo_navy: '', logo_white: '' }); logAct('Logo reset'); toast(t('Saved')); boot(); };
  } else if (S0.tab === 'billing') {
    B.innerHTML = form([
      ['currency', tb('Currency symbol', 'মুদ্রার চিহ্ন'), 'text', { req: 1 }], ['invoice_prefix', tb('Invoice number prefix', 'ইনভয়েস নম্বরের শুরু'), 'text', { req: 1 }],
      ['vat', tb('VAT %', 'ভ্যাট %'), 'number', { step: '0.01' }], ['service_charge', tb('Service charge %', 'সার্ভিস চার্জ %'), 'number', { step: '0.01' }],
      ['late_fee_pct', tb('Late check-out fee (% of one night)', 'দেরিতে চেক-আউট ফি (এক রাতের %)'), 'number'], ['pay_methods', tb('Payment methods (comma separated)', 'পেমেন্টের মাধ্যম (কমা দিয়ে)'), 'text', { col: 'full' }],
      ['invoice_note', tb('Note printed on invoices', 'ইনভয়েসে লেখা নোট'), 'textarea', { col: 'full', rows: 2 }]
    ], '<p class="note mb">' + icon('info-circle', 18) + h(tb('Service charge is added first, then VAT on room + service charge. Changes apply to all open bills right away.', 'আগে সার্ভিস চার্জ যোগ হয়, তারপর (রুম + সার্ভিস চার্জ) এর উপর ভ্যাট। খোলা সব বিলে সাথে সাথে প্রযোজ্য।')) + '</p>');
  } else if (S0.tab === 'ops') {
    B.innerHTML = form([
      ['check_in_time', tb('Standard check-in time', 'চেক-ইনের সময়'), 'time'], ['check_out_time', tb('Standard check-out time', 'চেক-আউটের সময়'), 'time'],
      ['sources', tb('Booking sources (comma separated)', 'বুকিং সোর্স (কমা দিয়ে)'), 'textarea', { col: 'full', rows: 2 }]
    ]);
  } else {
    const counts = TABLES.filter(k => k !== 'settings').map(k => [k, all(k).length]);
    B.innerHTML = '<div class="grid g2"><div class="card"><div class="c-h"><h3>' + h(tb('Backup & restore', 'ব্যাকআপ ও রিস্টোর')) + '</h3></div><div class="c-b">' +
      '<p class="muted mb">' + h(tb('Download all data as one file. Keep it safe; you can restore it any time.', 'সব ডেটা একটি ফাইলে ডাউনলোড করুন। নিরাপদে রাখুন, যেকোনো সময় ফেরত আনা যাবে।')) + '</p><div class="row">' +
      btn(tb('Download backup', 'ব্যাকআপ ডাউনলোড'), 'bkDown', 'download', 'pri') + (ed ? '<label class="btn" style="cursor:pointer">' + icon('upload', 18) + '<span>' + h(tb('Restore from file', 'ফাইল থেকে রিস্টোর')) + '</span><input type="file" id="bkFile" accept=".json,application/json" hidden></label>' : '') + '</div>' +
      '<div class="bars mt">' + counts.filter(c => c[1]).map(([k, n]) => '<div class="row between" style="padding:6px 0;border-bottom:1px dashed var(--line);font-size:13.5px"><span>' + h(k.replace(/_/g, ' ')) + '</span><b class="num">' + n + '</b></div>').join('') + '</div></div></div>' +
      '<div class="card"><div class="c-h"><h3>' + h(tb('Demo data', 'ডেমো ডেটা')) + '</h3></div><div class="c-b">' +
      '<p class="muted mb">' + h(tb('This demo comes with sample guests, bookings, bills and staff so you can try everything.', 'সব কিছু চালিয়ে দেখার জন্য এই ডেমোতে নমুনা গেস্ট, বুকিং, বিল আর স্টাফ আছে।')) + '</p>' +
      (ed ? '<div class="danger-box"><b>' + h(tb('Start fresh', 'নতুন করে শুরু')) + '</b><p>' + h(tb('Deletes sample guests, bookings, bills, payments, orders, expenses, attendance and logs. Keeps rooms, categories, menu, staff list, suppliers, stock items, users and settings.', 'নমুনা গেস্ট, বুকিং, বিল, পেমেন্ট, অর্ডার, খরচ, হাজিরা আর লগ মুছে যাবে। রুম, ক্যাটাগরি, মেনু, স্টাফ তালিকা, সাপ্লায়ার, স্টক আইটেম, ইউজার আর সেটিংস থাকবে।')) + '</p>' + btn(tb('Delete demo data', 'ডেমো ডেটা মুছুন'), 'demoClear', 'trash', 'red') + '</div>' +
        '<div class="row mt">' + btn(tb('Restore the sample data', 'নমুনা ডেটা ফেরত আনুন'), 'resetDemo', 'refresh', 'ghost') + '</div>' : '') +
      '<p class="muted mt" style="font-size:12.5px">' + h(tb('Version ', 'ভার্সন ')) + VERSION + ' · ' + h(tb('Data is saved in this browser.', 'ডেটা এই ব্রাউজারে সেভ থাকে।')) + '</p></div></div></div>';
    ACT.bkDown = () => { download('northmere-backup-' + today() + '.json', JSON.stringify(DB), 'application/json'); logAct('Backup downloaded'); };
    const bf = $('#bkFile');
    if (bf) bf.addEventListener('change', async () => {
      const file = bf.files[0]; if (!file) return;
      try { const x = JSON.parse(await file.text()); if (!x || !x.t || !Array.isArray(x.t.settings) || !Array.isArray(x.t.users)) throw 0;
        if (!(await ask(tb('Replace all current data with this backup?', 'বর্তমান সব ডেটা এই ব্যাকআপ দিয়ে বদলে দেবেন?'), tb('Restore', 'রিস্টোর')))) return;
        DB = x; DB.touched = 1; TABLES.forEach(k => { if (!DB.t[k]) DB.t[k] = []; }); saveDB(); toast(tb('Backup restored', 'ব্যাকআপ ফেরত এসেছে')); const me = get('users', ME.id); if (!me || !me.active) { ME = null; sessionStorage.removeItem('hms-user'); } boot();
      } catch (e) { toast(tb('This is not a valid backup file', 'এটি সঠিক ব্যাকআপ ফাইল নয়'), 'red'); }
    });
    ACT.demoClear = async () => {
      if (!(await ask(tb('Delete all sample guests, bookings, bills and records? Rooms, menu, staff and settings stay.', 'সব নমুনা গেস্ট, বুকিং, বিল আর রেকর্ড মুছবেন? রুম, মেনু, স্টাফ আর সেটিংস থাকবে।'), tb('Delete demo data', 'ডেমো ডেটা মুছুন')))) return;
      ['guests', 'bookings', 'charges', 'payments', 'orders', 'hk_tasks', 'lost_found', 'attendance', 'leaves', 'payroll', 'expenses', 'supplier_payments', 'stock_moves', 'activity', 'seasons'].forEach(k => { DB.t[k] = []; DB.seq[k] = 0; });
      all('rooms').forEach(r => { r.hk = 'clean'; r.block = 0; r.block_note = ''; });
      all('tables').forEach(x => { x.status = 'free'; });
      DB.touched = 1; saveDB(); logAct('Demo data deleted'); toast(tb('Demo data deleted. Ready for real use.', 'ডেমো ডেটা মুছে গেছে। এখন আসল কাজের জন্য তৈরি।')); refresh();
    };
  }
  const sf = $('#setForm');
  if (sf) sf.addEventListener('submit', e => {
    e.preventDefault(); if (!ed) return;
    const bad = [...sf.querySelectorAll('[required]')].find(i => !String(i.value).trim());
    if (bad) { bad.focus(); bad.classList.add('err'); toast(tb('Please fill the required fields', 'প্রয়োজনীয় ঘরগুলো পূরণ করুন'), 'red'); return; }
    const d = formData(sf); if (d.star) d.star = +d.star;
    if (d.pay_methods !== undefined && !list(d.pay_methods).length) { toast(tb('Add at least one payment method', 'কমপক্ষে একটি পেমেন্ট মাধ্যম দিন'), 'red'); return; }
    put('settings', s.id, d); logAct('Settings updated', Object.keys(d).join(', ')); toast(t('Saved')); boot();
  });
};
