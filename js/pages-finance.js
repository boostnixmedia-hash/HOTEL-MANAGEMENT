/* Finance: billing & invoice, payments, expenses */
'use strict';
function inWords(n) {
  n = Math.round(n); if (!n) return 'Zero';
  const a = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const b = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = x => x < 20 ? a[x] : b[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : '');
  const three = x => (x >= 100 ? a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  let s = '', cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3;
  if (cr) s += three(cr) + ' Crore '; if (lk) s += two(lk) + ' Lakh '; if (th) s += two(th) + ' Thousand '; if (n) s += three(n);
  return s.trim();
}
function invHeader(title, no, date) {
  const st = S();
  return '<div class="iv-h"><div>' + brandImg('navy', 58) + '<div style="color:#555;font-size:13px;line-height:1.5;margin-top:6px"><b style="color:#111">' + h(st.hotel_name) + '</b><br>' + h(st.address) + '<br>' + h(st.phone) + ' · ' + h(st.email) + (st.bin ? '<br>BIN: ' + h(st.bin) : '') + '</div></div>' +
    '<div style="text-align:right"><h2>' + h(title) + '</h2><div style="font-size:13px;color:#555;line-height:1.7">' + tb('No', 'নং') + ': <b style="color:#111">' + h(no) + '</b><br>' + tb('Date', 'তারিখ') + ': <b style="color:#111">' + dfmt(date) + '</b></div></div></div>';
}

/* ---------- invoice for a stay ---------- */
GACT.invoice = id => { location.hash = 'invoice-' + id; };
PAGES.invoice = el => {
  const id = +(location.hash.split('-')[1] || 0); const f = (can('billing') || can('bookings')) ? folio(id) : null;
  if (!f) { el.innerHTML = '<div class="card empty">' + t('No records found') + '</div>'; return; }
  const b = f.b, g = get('guests', b.guest_id) || {}, r = get('rooms', b.room_id) || {};
  const no = b.invoice_no || ('PRO-' + b.code); setPage('A4');
  const lines = [{ d: b.check_in, desc: typeName(r.type_id) + ' · ' + tb('Room', 'রুম') + ' ' + r.number + ' (' + f.n + ' ' + tb('nights', 'রাত') + ' × ' + money(b.rate) + ')', q: f.n, u: b.rate, a: f.n * b.rate }];
  if (b.late_fee) lines.push({ d: b.check_out, desc: tb('Late check-out fee', 'লেট চেক-আউট চার্জ'), q: 1, u: b.late_fee, a: +b.late_fee });
  f.charges.forEach(c => lines.push({ d: c.date, desc: c.category + ' · ' + c.description, q: c.qty, u: c.amount, a: c.qty * c.amount }));
  el.innerHTML = head(t('Invoice') + ' ' + no, b.invoice_no ? badge('Final invoice', 'green') : badge('Proforma (guest still in house)', 'amber'),
    '<button class="btn ghost" data-a="openBooking" data-id="' + b.id + '">' + icon('arrow-left', 18) + tb('Back to booking', 'বুকিংয়ে ফিরুন') + '</button>' + printBtn() + (FRAMED ? '<span class="muted" style="font-size:12.5px">' + h(tb('Printing works when the demo is opened in its own browser tab.', 'নিজস্ব ট্যাবে খুললে প্রিন্ট কাজ করবে।')) + '</span>' : '')) +
    '<div class="invoice">' + invHeader(b.invoice_no ? tb('INVOICE', 'ইনভয়েস') : tb('PROFORMA', 'প্রোফর্মা'), no, b.actual_out ? b.actual_out.slice(0, 10) : today()) +
    '<div class="meta"><div><small>' + tb('Billed to', 'বিল প্রাপক') + '</small><b>' + h(g.name) + '</b><br>' + h(g.phone) + (g.email ? '<br>' + h(g.email) : '') + (g.company ? '<br>' + h(g.company) : '') + (g.address ? '<br>' + h(g.address) : '') + '</div>' +
    '<div style="text-align:right"><small>' + tb('Stay', 'থাকা') + '</small><b>' + dfmt(b.check_in) + ' → ' + dfmt(b.check_out) + '</b><br>' + tb('Room', 'রুম') + ' ' + h(r.number) + ' · ' + b.adults + ' ' + tb('adult(s)', 'বড়') + (b.children ? ', ' + b.children + ' ' + tb('child', 'শিশু') : '') + '<br>' + tb('Booking', 'বুকিং') + ' ' + h(b.code) + ' · ' + h(b.meal_plan) + '</div></div>' +
    '<table><thead><tr><th>' + tb('Date', 'তারিখ') + '</th><th>' + tb('Description', 'বিবরণ') + '</th><th style="text-align:right">' + tb('Qty', 'পরিমাণ') + '</th><th style="text-align:right">' + tb('Rate', 'দর') + '</th><th style="text-align:right">' + tb('Amount', 'টাকা') + '</th></tr></thead><tbody>' +
    lines.map(l => '<tr><td>' + dshort(l.d) + '</td><td>' + h(l.desc) + '</td><td style="text-align:right">' + l.q + '</td><td style="text-align:right">' + money(l.u) + '</td><td style="text-align:right">' + money(l.a) + '</td></tr>').join('') + '</tbody></table>' +
    '<table class="tot" style="width:330px;margin-left:auto;margin-top:10px"><tr><td>' + tb('Subtotal', 'সাবটোটাল') + '</td><td style="text-align:right">' + money(f.sub) + '</td></tr>' + (f.disc ? '<tr><td>' + tb('Discount', 'ছাড়') + '</td><td style="text-align:right">-' + money(f.disc) + '</td></tr>' : '') +
    '<tr><td>' + tb('Service charge', 'সার্ভিস চার্জ') + ' (' + f.scp + '%)</td><td style="text-align:right">' + money(f.sc) + '</td></tr><tr><td>' + tb('VAT', 'ভ্যাট') + ' (' + f.vatp + '%)</td><td style="text-align:right">' + money(f.vat) + '</td></tr>' +
    '<tr class="g"><td>' + tb('Grand total', 'সর্বমোট') + '</td><td style="text-align:right">' + money(f.total) + '</td></tr><tr><td>' + tb('Paid', 'পরিশোধিত') + '</td><td style="text-align:right">' + money(f.paid) + '</td></tr><tr><td><b>' + tb('Balance', 'বাকি') + '</b></td><td style="text-align:right"><b>' + money(f.due) + '</b></td></tr></table>' +
    '<p style="font-size:13px;margin:14px 0 0"><b>' + tb('In words', 'কথায়') + ':</b> ' + h(amountWords(f.total)) + '</p>' +
    (f.pays.length ? '<p style="font-size:12.5px;color:#555;margin:8px 0 0">' + tb('Payments', 'পেমেন্ট') + ': ' + f.pays.map(p => dshort(p.date) + ' ' + h(p.method) + ' ' + (p.kind === 'refund' ? '-' : '') + money(p.amount)).join(' · ') + '</p>' : '') +
    '<div class="iv-f"><div>' + h(ivNote()) + '<br>' + tb('Prepared by', 'প্রস্তুতকারী') + ': ' + h(ME.name) + '</div><div style="text-align:right"><span class="stamp ' + (f.due > 0.5 ? 'due' : '') + '">' + (f.due > 0.5 ? tb('DUE ', 'বাকি ') + money(f.due) : tb('PAID', 'পরিশোধিত')) + '</span><br><br>______________________<br>' + tb('Authorised signature', 'অনুমোদিত স্বাক্ষর') + '</div></div></div>';
};
/* ---------- restaurant receipt ---------- */
GACT.receipt = id => { location.hash = 'receipt-' + id; };
PAGES.receipt = el => {
  const o = (can('restaurant') || can('billing')) ? get('orders', +(location.hash.split('-')[1] || 0)) : null; if (!o) { el.innerHTML = '<div class="card empty">' + t('No records found') + '</div>'; return; }
  const st = S(); setPage('80mm');
  el.innerHTML = head(tb('Restaurant bill', 'রেস্টুরেন্ট বিল') + ' ' + o.code, '', '<button class="btn ghost" data-a="go" data-id="restaurant">' + icon('arrow-left', 18) + t('Back') + '</button>' + printBtn()) +
    '<div class="receipt"><div class="c">' + brandImg('navy', 40) + '<br><b style="font-size:14px">' + h(st.hotel_name) + '</b><br>' + h(tb('Restaurant & café', 'রেস্টুরেন্ট ও ক্যাফে')) + '<br>' + h(st.phone) + (st.bin ? '<br>BIN ' + h(st.bin) : '') + '</div><hr>' +
    tb('Bill', 'বিল') + ': ' + h(o.code) + '<br>' + h(o.created) + '<br>' + h(o.type) + (o.table_id ? ' · ' + h((get('tables', o.table_id) || {}).name) : '') + (o.booking_id ? ' · ' + tb('Room', 'রুম') + ' ' + h(roomNo((get('bookings', o.booking_id) || {}).room_id)) : '') + '<hr><table>' +
    o.items.map(i => '<tr><td>' + h(i.name) + '<br>' + i.qty + ' × ' + money(i.price, false) + '</td><td style="text-align:right;vertical-align:bottom">' + money(i.qty * i.price, false) + '</td></tr>').join('') + '</table><hr><table>' +
    '<tr><td>' + tb('Subtotal', 'সাবটোটাল') + '</td><td style="text-align:right">' + money(o.subtotal, false) + '</td></tr>' + (o.discount ? '<tr><td>' + tb('Discount', 'ছাড়') + '</td><td style="text-align:right">-' + money(o.discount, false) + '</td></tr>' : '') +
    '<tr><td>SC ' + st.service_charge + '%</td><td style="text-align:right">' + money(o.sc, false) + '</td></tr><tr><td>VAT ' + st.vat + '%</td><td style="text-align:right">' + money(o.vat, false) + '</td></tr><tr><td><b>' + tb('TOTAL', 'মোট') + '</b></td><td style="text-align:right"><b>৳' + money(o.total, false) + '</b></td></tr></table><hr>' +
    '<div class="c">' + (o.status === 'closed' ? (o.settle === 'Room' ? tb('Charged to room bill', 'রুমের বিলে যোগ হয়েছে') : tb('Paid by ', 'পরিশোধ: ') + h(o.settle)) : tb('NOT PAID', 'পরিশোধ হয়নি')) + '<br>' + tb('Cashier', 'ক্যাশিয়ার') + ': ' + h(userName(o.created_by)) + '<br><br>________________<br>' + tb('Signature', 'স্বাক্ষর') + '<br><br>' + tb('Thank you! Please come again.', 'ধন্যবাদ! আবার আসবেন।') + '</div></div>';
};

/* ---------- Billing & Invoice ---------- */
PAGES.billing = el => {
  const S0 = st('bill', { tab: 'invoices' });
  const td = today(), ms = td.slice(0, 8) + '01';
  const finals = where('bookings', b => b.invoice_no);
  const open = where('bookings', b => b.status === 'checked_in');
  const billedM = sum(finals.filter(b => (b.actual_out || b.check_out) >= ms), b => folio(b).total) + sum(where('orders', o => o.status === 'closed' && o.settle !== 'Room' && o.closed >= ms), o => o.total);
  const outstanding = sum(where('bookings', b => ['checked_in', 'checked_out'].includes(b.status)), b => Math.max(0, folio(b).due));
  const rbills = where('orders', o => o.status !== 'void');
  el.innerHTML = head(t('Billing & Invoice'), h(tb('Every stay and restaurant bill with VAT ' + S().vat + '% and service charge ' + S().service_charge + '%', 'সব রুম আর রেস্টুরেন্ট বিল, ভ্যাট ' + S().vat + '% ও সার্ভিস চার্জ ' + S().service_charge + '%'))) +
    '<div class="kpis">' + kpi(tb('Billed this month', 'এই মাসে বিল'), money(billedM), finals.filter(b => (b.actual_out || b.check_out) >= ms).length + ' ' + tb('final invoices', 'টি ফাইনাল ইনভয়েস'), 'file-invoice', 'accent') +
    kpi(tb('Open folios', 'চলমান বিল'), open.length, money(sum(open, b => folio(b).total)) + ' ' + tb('running', 'চলছে'), 'door-enter') + kpi(tb('Outstanding', 'বাকি'), money(outstanding), tb('across guests', 'সব গেস্ট মিলিয়ে'), 'wallet') +
    kpi(tb('Restaurant bills', 'রেস্টুরেন্ট বিল'), rbills.filter(o => (o.created || '').slice(0, 7) === td.slice(0, 7)).length, tb('this month', 'এই মাসে'), 'tools-kitchen-2') + '</div>' +
    tabs([['invoices', tb('Room invoices', 'রুম ইনভয়েস'), finals.length], ['open', tb('Open folios', 'চলমান বিল'), open.length], ['rest', tb('Restaurant bills', 'রেস্টুরেন্ট বিল'), rbills.length]], S0.tab, 'billTab');
  ACT.billTab = k => { S0.tab = k; rerender(); };
  const box = document.createElement('div'); el.appendChild(box);
  if (S0.tab === 'rest') {
    crudView(box, { key: 'rb', tb: 'orders', mod: 'billing', title: tb('Restaurant bills', 'রেস্টুরেন্ট বিল'), noHead: 1, rows: () => rbills, sort: (a, b) => (b.created || '') < (a.created || '') ? -1 : 1,
      text: o => o.code + ' ' + o.type + ' ' + o.customer + ' ' + o.settle, filters: [{ k: 'type', l: 'Type', opts: ['Dine-in', 'Room service', 'Takeaway'] }, { k: 'settle', l: tb('Paid by', 'পরিশোধ'), opts: ['Cash', 'Card', 'bKash', 'Nagad', 'Room'] }],
      cols: [{ l: tb('Bill', 'বিল'), r: o => '<b>' + h(o.code) + '</b>' }, { l: 'Date', r: o => h(o.created) }, { l: 'Type', r: o => h(o.type) + (o.booking_id ? ' · ' + t('Room') + ' ' + h(roomNo((get('bookings', o.booking_id) || {}).room_id)) : '') }, { l: 'Items', r: o => o.items.reduce((a, i) => a + i.qty, 0) }, { l: 'Status', r: o => sBadge(o.status) + (o.settle ? ' <small class="muted">' + h(o.settle) + '</small>' : '') }, { l: 'Total', num: 1, r: o => money(o.total) }],
      acts: o => ibtn('receipt', 'printer', o.id, tb('Bill', 'বিল')) });
    return;
  }
  const rows = S0.tab === 'open' ? open : finals;
  crudView(box, { key: 'inv' + S0.tab, tb: 'bookings', mod: 'billing', title: t('Invoice'), noHead: 1, rows: () => rows, sort: (a, b) => (b.actual_out || b.check_out) < (a.actual_out || a.check_out) ? -1 : 1,
    text: b => (b.invoice_no || '') + ' ' + b.code + ' ' + guestName(b.guest_id) + ' ' + roomNo(b.room_id),
    filters: [{ k: 'due', l: t('Status'), opts: [['due', tb('With balance due', 'বাকি আছে')], ['paid', tb('Fully paid', 'সম্পূর্ণ পরিশোধিত')]], fn: (b, v) => v === 'due' ? folio(b).due > 0.5 : folio(b).due <= 0.5 }],
    cols: [{ l: t('Invoice'), r: b => '<b>' + h(b.invoice_no || tb('Proforma', 'প্রোফর্মা')) + '</b><br><small class="muted">' + h(b.code) + '</small>', csv: b => b.invoice_no || b.code }, { l: 'Guest', r: b => h(guestName(b.guest_id)), csv: b => guestName(b.guest_id) }, { l: 'Room', r: b => h(roomNo(b.room_id)) },
      { l: 'Date', r: b => dfmt((b.actual_out || b.check_out).slice(0, 10)) }, { l: 'Total', num: 1, r: b => money(folio(b).total), csv: b => folio(b).total }, { l: 'Paid', num: 1, r: b => money(folio(b).paid), csv: b => folio(b).paid },
      { l: 'Due', num: 1, r: b => { const d = folio(b).due; return d > 0.5 ? '<b class="down">' + money(d) + '</b>' : badge('Paid', 'green'); }, csv: b => folio(b).due }],
    acts: b => ibtn('invoice', 'file-invoice', b.id, t('Invoice')) + ibtn('openBooking', 'eye', b.id, t('View')) });
};

/* ---------- Payment Management ---------- */
PAGES.payments = el => {
  const S0 = st('pay', { tab: 'all', from: addDays(today(), -29), to: today() });
  const inRange = p => p.date >= S0.from && p.date <= S0.to;
  const ps = where('payments', inRange);
  const net = sum(ps, p => p.kind === 'refund' ? -p.amount : p.amount), refunds = sum(ps.filter(p => p.kind === 'refund'), p => p.amount);
  const byM = {}; ps.forEach(p => byM[p.method] = (byM[p.method] || 0) + (p.kind === 'refund' ? -p.amount : p.amount));
  const dues = where('bookings', b => ['checked_in', 'checked_out'].includes(b.status)).map(b => ({ b, d: folio(b).due })).filter(x => x.d > 0.5);
  el.innerHTML = head(t('Payment Management'), h(tb('Cash, card, bKash, Nagad and bank, with partial payments, refunds and dues', 'ক্যাশ, কার্ড, বিকাশ, নগদ, ব্যাংক: আংশিক পেমেন্ট, ফেরত আর বাকি'))) +
    '<div class="card pad mb"><div class="row"><label class="fld" style="grid-column:auto"><span>' + t('From') + '</span><input type="date" id="pf" value="' + S0.from + '"></label><label class="fld" style="grid-column:auto"><span>' + t('To') + '</span><input type="date" id="pt" value="' + S0.to + '"></label>' +
    '<div class="row" style="align-self:flex-end">' + [[tb('Today', 'আজ'), 0], [tb('7 days', '৭ দিন'), 6], [tb('30 days', '৩০ দিন'), 29], [tb('This month', 'এই মাস'), 'm']].map(([l, n]) => '<button class="btn sm" data-a="payRange" data-id="' + n + '">' + h(l) + '</button>').join('') + '</div></div></div>' +
    '<div class="grid g-main mb"><div class="kpis" style="margin:0;grid-template-columns:repeat(2,minmax(0,1fr))">' + kpi(tb('Net collected', 'মোট আদায়'), money(net), ps.length + ' ' + tb('transactions', 'টি লেনদেন'), 'cash', 'accent') + kpi(tb('Refunds', 'ফেরত'), money(refunds), ps.filter(p => p.kind === 'refund').length + ' ' + tb('refunds', 'টি ফেরত'), 'arrow-left') +
    kpi(tb('Guest dues', 'গেস্টের বাকি'), money(sum(dues, x => x.d)), dues.length + ' ' + tb('folios', 'টি বিল'), 'wallet') + kpi(tb('Average payment', 'গড় পেমেন্ট'), money(ps.length ? Math.round(net / ps.length) : 0), '', 'trending-up') + '</div>' +
    '<div class="card"><div class="c-h"><h3>' + h(tb('By payment method', 'মাধ্যম অনুযায়ী')) + '</h3></div><div class="c-b">' + donut(Object.entries(byM).sort((a, b) => b[1] - a[1]).map(([l, v], i) => ({ l, v: Math.round(v), c: PAL[i], fmt: money(v) })), 130) + '</div></div></div>' +
    tabs([['all', tb('All transactions', 'সব লেনদেন'), ps.length], ['dues', tb('Dues', 'বাকি'), dues.length]], S0.tab, 'payTab');
  ACT.payTab = k => { S0.tab = k; rerender(); };
  ACT.payRange = n => { S0.to = today(); S0.from = n === 'm' ? today().slice(0, 8) + '01' : addDays(today(), -n); rerender(); };
  $('#pf').addEventListener('change', e => { S0.from = e.target.value; rerender(); }); $('#pt').addEventListener('change', e => { S0.to = e.target.value; rerender(); });
  const box = document.createElement('div'); el.appendChild(box);
  if (S0.tab === 'dues') {
    box.innerHTML = '<div class="card">' + table([{ l: 'Guest', r: x => guestCell(x.b) }, { l: 'Room', r: x => h(roomNo(x.b.room_id)) }, { l: 'Status', r: x => sBadge(x.b.status) }, { l: 'Total', num: 1, r: x => money(folio(x.b).total) }, { l: 'Due', num: 1, r: x => '<b class="down">' + money(x.d) + '</b>' },
      { l: 'Actions', cls: 'acts', r: x => (canEdit('payments') ? btn(t('Take payment'), 'takePay', 'cash', 'pri sm', x.b.id) : '') + ibtn('openBooking', 'eye', x.b.id, t('View')) }], dues.sort((a, b) => b.d - a.d), { empty: tb('No dues. Everyone has paid.', 'কোনো বাকি নেই।'), emptyIcon: 'check' }) + '</div>';
    return;
  }
  crudView(box, { key: 'payl', tb: 'payments', mod: 'payments', title: tb('Transactions', 'লেনদেন'), noHead: 1, rows: () => ps, sort: (a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.id - a.id,
    text: p => p.method + ' ' + p.ref + ' ' + p.note + ' ' + (p.booking_id ? (get('bookings', p.booking_id) || {}).code + ' ' + guestName((get('bookings', p.booking_id) || {}).guest_id) : '') + ' ' + (p.order_id ? (get('orders', p.order_id) || {}).code : ''),
    filters: [{ k: 'method', l: 'Method', opts: payMethods() }, { k: 'kind', l: 'Type', opts: [['payment', tb('Payment', 'পেমেন্ট')], ['refund', tb('Refund', 'ফেরত')]] }, { k: 'src', l: tb('For', 'কিসের'), opts: [['room', tb('Room bill', 'রুম বিল')], ['rest', tb('Restaurant', 'রেস্টুরেন্ট')]], fn: (p, v) => v === 'room' ? !!p.booking_id : !!p.order_id }],
    cols: [{ l: 'Date', r: p => dfmt(p.date), csv: p => p.date }, { l: tb('For', 'কিসের'), r: p => { if (p.booking_id) { const b = get('bookings', p.booking_id) || {}; return '<a href="#folio-' + b.id + '" style="font-weight:700;color:var(--p)">' + h(b.code) + '</a> · ' + h(guestName(b.guest_id)); } const o = get('orders', p.order_id) || {}; return h(tb('Restaurant', 'রেস্টুরেন্ট')) + ' ' + h(o.code || ''); }, csv: p => p.booking_id ? (get('bookings', p.booking_id) || {}).code : (get('orders', p.order_id) || {}).code },
      { l: 'Method', r: p => h(p.method) }, { l: tb('Ref', 'রেফ'), r: p => h(p.ref || '—') }, { l: 'Type', r: p => p.kind === 'refund' ? badge('Refund', 'red') : badge('Payment', 'green'), csv: p => p.kind }, { l: tb('Received by', 'গ্রহণকারী'), r: p => h(userName(p.received_by)) }, { l: 'Amount', num: 1, r: p => (p.kind === 'refund' ? '<b class="down">-' : '<b>') + money(p.amount) + '</b>', csv: p => (p.kind === 'refund' ? -1 : 1) * p.amount }] });
};

/* ---------- Expenses ---------- */
function expenseForm(row) {
  modal((row ? t('Edit') : t('Add expense')), fields([['date', 'Date', 'date', { req: 1, def: today() }], ['category_id', 'Category', 'select', { req: 1, opts: kv('expense_categories') }], ['title', tb('Title', 'বিবরণ'), 'text', { req: 1, col: 'full' }], ['amount', 'Amount', 'money', { req: 1 }], ['method', 'Method', 'select', { req: 1, opts: payMethods() }],
    ['supplier_id', tb('Supplier (optional)', 'সাপ্লায়ার (ঐচ্ছিক)'), 'select', { opts: kv('suppliers') }], ['ref', tb('Receipt / voucher no.', 'রসিদ / ভাউচার নং'), 'text'], ['note', 'Note', 'textarea', { col: 'full' }]], row || {}), {
    onOk: d => { d.category_id = +d.category_id; d.supplier_id = d.supplier_id ? +d.supplier_id : null; if (row) put('expenses', row.id, d); else add('expenses', { ...d, created_by: ME.id }); logAct(row ? 'Expense updated' : 'Expense added', d.title + ' ' + money(d.amount)); toast(t('Saved')); refresh(); }
  });
}
PAGES.expenses = el => {
  const S0 = st('exp', { tab: 'list', month: today().slice(0, 7) });
  const mx = where('expenses', x => x.date.slice(0, 7) === S0.month);
  const prevM = (() => { const d = parseD(S0.month + '-01'); d.setMonth(d.getMonth() - 1); return ymd(d).slice(0, 7); })();
  const prev = sum(where('expenses', x => x.date.slice(0, 7) === prevM), x => x.amount);
  const tot = sum(mx, x => x.amount);
  const byC = all('expense_categories').map(c => ({ c, v: sum(mx.filter(x => x.category_id === c.id), x => x.amount) })).filter(x => x.v).sort((a, b) => b.v - a.v);
  const months = [...Array(6)].map((_, i) => { const d = parseD(S0.month + '-01'); d.setMonth(d.getMonth() - 5 + i); return ymd(d).slice(0, 7); });
  el.innerHTML = head(t('Expenses Management'), h(tb('Track every taka going out, with categories and monthly summary', 'প্রতিটি খরচের হিসাব, ক্যাটাগরি আর মাসিক সারাংশ')), '<input type="month" id="expM" value="' + S0.month + '" style="height:40px;border:1px solid var(--line);border-radius:10px;padding:0 10px;background:var(--card)">' + (canEdit('expenses') ? btn(t('Add expense'), 'expAdd', 'plus', 'pri') : '')) +
    '<div class="grid g-main mb"><div><div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + kpi(tb('This month', 'এই মাস'), money(tot), mx.length + ' ' + tb('entries', 'টি এন্ট্রি'), 'receipt', 'accent') + kpi(tb('Last month', 'গত মাস'), money(prev), prev ? (tot > prev ? '<span class="down">▲ ' + Math.round((tot - prev) / prev * 100) + '%</span>' : '<span class="up">▼ ' + Math.round((prev - tot) / prev * 100) + '%</span>') : '', 'calendar') + kpi(tb('Biggest category', 'সবচেয়ে বেশি'), byC[0] ? h(byC[0].c.name) : '—', byC[0] ? money(byC[0].v) : '', 'chart-pie') + '</div>' +
    '<div class="card"><div class="c-h"><h3>' + h(tb('Monthly spending', 'মাসিক খরচ')) + '</h3></div><div class="c-b">' + chartBox('chExp', 190) + '</div></div></div>' +
    '<div class="card"><div class="c-h"><h3>' + h(tb('By category', 'ক্যাটাগরি অনুযায়ী')) + '</h3><button class="lnk" data-a="expCats">' + h(tb('Manage categories', 'ক্যাটাগরি ঠিক করুন')) + '</button></div><div class="c-b bars">' + (byC.length ? byC.map(x => '<div class="br"><span>' + h(x.c.name) + '</span><div class="bt"><i style="width:' + (x.v / byC[0].v * 100) + '%"></i></div><b class="r num">' + money(x.v) + '</b></div>').join('') : '<p class="muted">' + t('No records found') + '</p>') + '</div></div></div>';
  { const ev = months.map(m => sum(where('expenses', x => x.date.slice(0, 7) === m), x => x.amount)); let f0 = ev.findIndex(v => v > 0); if (f0 < 0) f0 = 0; f0 = Math.min(f0, months.length - 2); barChart('chExp', months.slice(f0).map(m => MON[+m.slice(5) - 1]), [{ name: 'Expenses', data: ev.slice(f0), color: cssv('--p') }]); }
  $('#expM').addEventListener('change', e => { S0.month = e.target.value || today().slice(0, 7); rerender(); });
  ACT.expAdd = () => expenseForm(null);
  ACT.expCats = () => {
    modal(tb('Expense categories', 'খরচের ক্যাটাগরি'), '<div id="ecList">' + all('expense_categories').map(c => '<div class="row between" style="padding:7px 0;border-bottom:1px dashed var(--line)"><span>' + h(c.name) + ' <small class="muted">(' + where('expenses', x => x.category_id === c.id).length + ')</small></span>' + ibtn('ecDel', 'trash', c.id, t('Delete'), 'danger') + '</div>').join('') + '</div>' + fields([['name', tb('New category', 'নতুন ক্যাটাগরি'), 'text', { col: 'full' }]]), {
      ok: t('Add new'), onOk: d => { if (!d.name) return false; add('expense_categories', { name: d.name }); toast(t('Saved')); refresh(); }
    });
    ACT.ecDel = async id => { if (where('expenses', x => x.category_id === +id).length) { toast(tb('Category is in use', 'ক্যাটাগরিটি ব্যবহার হচ্ছে'), 'red'); return; } del('expense_categories', id); toast(t('Deleted')); refresh(); };
  };
  const box = document.createElement('div'); el.appendChild(box);
  crudView(box, { key: 'expl', tb: 'expenses', mod: 'expenses', title: tb('Expenses in ', 'খরচ: ') + MON[+S0.month.slice(5) - 1] + ' ' + S0.month.slice(0, 4), noHead: 1, noAdd: 1, rows: () => mx, sort: (a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.id - a.id,
    text: x => x.title + ' ' + x.ref + ' ' + x.note + ' ' + ((get('expense_categories', x.category_id) || {}).name || ''), filters: [{ k: 'category_id', l: 'Category', opts: kv('expense_categories') }, { k: 'method', l: 'Method', opts: payMethods() }],
    cols: [{ l: 'Date', r: x => dfmt(x.date), csv: x => x.date }, { l: tb('Title', 'বিবরণ'), r: x => '<b>' + h(x.title) + '</b>' + (x.supplier_id ? '<br><small class="muted">' + h((get('suppliers', x.supplier_id) || {}).name) + '</small>' : ''), csv: x => x.title }, { l: 'Category', r: x => h((get('expense_categories', x.category_id) || {}).name), csv: x => (get('expense_categories', x.category_id) || {}).name },
      { l: 'Method', k: 'method' }, { l: tb('Voucher', 'ভাউচার'), r: x => h(x.ref || '—') }, { l: 'Amount', num: 1, r: x => '<b>' + money(x.amount) + '</b>', csv: x => x.amount }],
    acts: x => canEdit('expenses') ? ibtn('expEdit', 'pencil', x.id, t('Edit')) + ibtn('expDel', 'trash', x.id, t('Delete'), 'danger') : '', noActs: 0,
    foot: rows => '<div class="row between" style="padding:12px 16px;border-top:1px solid var(--line);font-weight:800"><span>' + t('Total') + '</span><span class="num">' + money(sum(rows, x => x.amount)) + '</span></div>' });
  ACT.expEdit = id => expenseForm(get('expenses', id));
  ACT.expDel = async id => { if (await ask(tb('Delete this expense?', 'এই খরচ মুছবেন?'))) { del('expenses', id); logAct('Expense deleted', '#' + id); toast(t('Deleted')); refresh(); } };
};

/* ---------- amount in Bangla words ---------- */
const BN_W = 'শূন্য এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আঠাশ ঊনত্রিশ ত্রিশ একত্রিশ বত্রিশ তেত্রিশ চৌত্রিশ পঁয়ত্রিশ ছত্রিশ সাঁইত্রিশ আটত্রিশ ঊনচল্লিশ চল্লিশ একচল্লিশ বিয়াল্লিশ তেতাল্লিশ চুয়াল্লিশ পঁয়তাল্লিশ ছেচল্লিশ সাতচল্লিশ আটচল্লিশ ঊনপঞ্চাশ পঞ্চাশ একান্ন বায়ান্ন তিপ্পান্ন চুয়ান্ন পঞ্চান্ন ছাপ্পান্ন সাতান্ন আটান্ন ঊনষাট ষাট একষট্টি বাষট্টি তেষট্টি চৌষট্টি পঁয়ষট্টি ছেষট্টি সাতষট্টি আটষট্টি ঊনসত্তর সত্তর একাত্তর বাহাত্তর তিয়াত্তর চুয়াত্তর পঁচাত্তর ছিয়াত্তর সাতাত্তর আটাত্তর ঊনআশি আশি একাশি বিরাশি তিরাশি চুরাশি পঁচাশি ছিয়াশি সাতাশি আটাশি ঊননব্বই নব্বই একানব্বই বিরানব্বই তিরানব্বই চুরানব্বই পঁচানব্বই ছিয়ানব্বই সাতানব্বই আটানব্বই নিরানব্বই'.split(' ');
function bnWords(n) {
  n = Math.round(n); if (!n) return BN_W[0];
  const parts = []; const cr = Math.floor(n / 1e7); n %= 1e7; const lk = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3; const hu = Math.floor(n / 100); n %= 100;
  if (cr) parts.push((cr >= 100 ? bnWords(cr) : BN_W[cr]) + ' কোটি'); if (lk) parts.push(BN_W[lk] + ' লাখ'); if (th) parts.push(BN_W[th] + ' হাজার'); if (hu) parts.push(BN_W[hu] + 'শ'); if (n) parts.push(BN_W[n]);
  return parts.join(' ');
}
const amountWords = n => LANG === 'bn' ? bnWords(n) + ' টাকা মাত্র' : 'Taka ' + inWords(n) + ' only';

/* ---------- printable documents: #doc-<kind>-<id> ---------- */
function setPage(size) { let s = $('#pgsize'); if (!s) { s = document.createElement('style'); s.id = 'pgsize'; document.head.appendChild(s); } if (size === '80mm') { s.textContent = '@page{size:80mm 200mm;margin:3mm}'; requestAnimationFrame(() => { const r = $('.receipt'); if (r) { const w = r.style.width; r.style.width = '74mm'; const hh = r.scrollHeight; r.style.width = w; s.textContent = '@page{size:80mm ' + Math.ceil(hh * 0.2646 * 1.05 + 12) + 'mm;margin:3mm}'; } }); return; }
  s.textContent = '@page{size:A4;margin:12mm 12mm 16mm;@bottom-right{content:"' + tb('Page', 'পৃষ্ঠা') + ' " counter(page) " / " counter(pages);font:9pt sans-serif;color:#666}@bottom-left{content:"' + S().hotel_name.replace(/"/g, '') + '";font:9pt sans-serif;color:#666}}'; }
const docKV = rows => '<table class="kvt">' + rows.map(([k, v]) => '<tr><th>' + h(k) + '</th><td>' + v + '</td></tr>').join('') + '</table>';
const sigs = (...who) => '<div class="sigs">' + who.map(w => '<div><span></span>' + h(w) + '</div>').join('') + '</div>';
const ivNote = () => { const n = S().invoice_note || ''; return (!n || n.startsWith('Thank you for staying')) ? tb('Thank you for staying with us. We hope to welcome you back soon.', 'আমাদের সাথে থাকার জন্য ধন্যবাদ। আবার আপনাকে স্বাগত জানাতে চাই।') : n; };
const thanks = () => '<p class="iv-thanks">' + h(ivNote()) + '</p>';
GACT.doc = id => { location.hash = 'doc-' + id; };
PAGES.doc = el => {
  const [, kind, rid] = location.hash.slice(1).split('-'); const id = +rid; const st = S();
  let back = ['dashboard', t('Back')], body = '', title = '', size = 'A4', ok = true;
  if (kind === 'confirm' || kind === 'regcard') {
    ok = can('bookings') || can('frontdesk'); const f = folio(id); if (!f) ok = false;
    if (ok) {
      const b = f.b, g = get('guests', b.guest_id) || {}, r = get('rooms', b.room_id) || {};
      back = ['folio-' + b.id, tb('Back to booking', 'বুকিংয়ে ফিরুন')];
      if (kind === 'confirm') {
        title = tb('Booking confirmation', 'বুকিং কনফার্মেশন');
        body = invHeader(tb('BOOKING CONFIRMATION', 'বুকিং কনফার্মেশন'), b.code, b.created) +
          '<p style="margin:16px 0 4px">' + h(tb('Dear ', 'প্রিয় ')) + '<b>' + h(g.name) + '</b>,</p><p style="margin:0 0 10px">' + h(tb('Thank you for choosing ' + st.hotel_name + '. Your reservation is confirmed as below.', st.hotel_name + ' বেছে নেওয়ার জন্য ধন্যবাদ। আপনার বুকিং নিচের মতো নিশ্চিত করা হলো।')) + '</p>' +
          docKV([[tb('Booking number', 'বুকিং নম্বর'), '<b>' + h(b.code) + '</b> · ' + h(t(BSTATUS[b.status][0]))], [tb('Guest', 'গেস্ট'), h(g.name) + ' · ' + h(g.phone)], [tb('Check-in', 'চেক-ইন'), dfmt(b.check_in) + ' ' + h(tb('from', 'থেকে')) + ' ' + h(st.check_in_time)], [tb('Check-out', 'চেক-আউট'), dfmt(b.check_out) + ' ' + h(tb('by', 'এর মধ্যে')) + ' ' + h(st.check_out_time)],
            [tb('Room', 'রুম'), h(typeName(r.type_id)) + ' · ' + h(tb('Room', 'রুম')) + ' ' + h(r.number)], [tb('Nights', 'রাত'), nightsTxt(f.n)], [tb('Guests', 'অতিথি'), b.adults + ' ' + t('Adults') + (b.children ? ', ' + b.children + ' ' + t('Children') : '')], [tb('Meal plan', 'খাবার'), h(b.meal_plan)],
            [tb('Room rate', 'রুম ভাড়া'), money(b.rate) + ' / ' + tb('night', 'রাত')], [tb('Estimated total (incl. SC & VAT)', 'আনুমানিক মোট (সার্ভিস চার্জ ও ভ্যাটসহ)'), '<b>' + money(f.total) + '</b>'], [tb('Advance paid', 'অগ্রিম পরিশোধ'), money(f.paid)], [tb('Balance at hotel', 'হোটেলে পরিশোধযোগ্য'), '<b>' + money(Math.max(0, f.due)) + '</b>']]) +
          '<p style="font-size:12.5px;color:#555;margin-top:14px">' + h(tb('Please bring a valid NID or passport at check-in. Free cancellation up to 24 hours before arrival. Restaurant, laundry and other services are charged extra.', 'চেক-ইনের সময় বৈধ এনআইডি বা পাসপোর্ট আনুন। আসার ২৪ ঘণ্টা আগে পর্যন্ত বাতিল ফ্রি। রেস্টুরেন্ট, লন্ড্রি ও অন্যান্য সেবার চার্জ আলাদা।')) + '</p>' +
          sigs(tb('Reservations', 'রিজার্ভেশন')) + thanks();
      } else {
        title = tb('Guest registration card', 'গেস্ট রেজিস্ট্রেশন কার্ড');
        body = invHeader(tb('GUEST REGISTRATION CARD', 'গেস্ট রেজিস্ট্রেশন কার্ড'), b.code, b.actual_in ? b.actual_in.slice(0, 10) : b.check_in) +
          '<div class="grid2">' + docKV([[tb('Full name', 'পুরো নাম'), '<b>' + h(g.name) + '</b>'], [tb('Phone', 'ফোন'), h(g.phone)], ['Email', h(g.email || '')], [tb('Nationality', 'জাতীয়তা'), h(g.nationality || '')], [tb('ID type & number', 'আইডি ধরন ও নম্বর'), h((g.id_type || '') + ' ' + (g.id_no || ''))], [tb('Address', 'ঠিকানা'), h(g.address || '') + '<span class="line"></span>'], [tb('Company', 'প্রতিষ্ঠান'), h(g.company || '') + '<span class="line"></span>']]) +
          docKV([[tb('Room', 'রুম'), h(r.number) + ' · ' + h(typeName(r.type_id))], [tb('Arrival', 'আগমন'), dfmt(b.check_in) + (b.actual_in ? ' ' + b.actual_in.slice(11) : '')], [tb('Departure', 'প্রস্থান'), dfmt(b.check_out)], [tb('Guests', 'অতিথি'), b.adults + ' + ' + b.children], [tb('Rate', 'ভাড়া'), money(b.rate) + ' / ' + tb('night', 'রাত')], [tb('Payment by', 'পেমেন্ট মাধ্যম'), '<span class="line"></span>'], [tb('Purpose of visit', 'আসার উদ্দেশ্য'), '<span class="line"></span>']]) + '</div>' +
          '<p style="font-size:12.5px;color:#555;margin-top:12px">' + h(tb('I agree to the hotel rules and to settle all charges before departure. The hotel is not responsible for valuables not kept in the safe.', 'আমি হোটেলের নিয়ম মানব এবং চলে যাওয়ার আগে সব বিল পরিশোধ করব। সেফে না রাখা মূল্যবান জিনিসের দায় হোটেলের নয়।')) + '</p>' +
          sigs(tb('Guest signature', 'গেস্টের স্বাক্ষর'), tb('Front office', 'ফ্রন্ট অফিস')) + thanks();
      }
    }
  } else if (kind === 'kot') {
    ok = can('restaurant'); const o = get('orders', id); if (!o) ok = false;
    if (ok) { size = '80mm'; back = ['restaurant', t('Back')]; title = 'KOT ' + o.code;
      body = '<div class="c"><b style="font-size:16px">' + h(tb('KITCHEN ORDER TICKET', 'কিচেন অর্ডার টিকিট')) + '</b><br>' + h(st.hotel_name) + '</div><hr>' + h(tb('Order', 'অর্ডার')) + ': <b>' + h(o.code) + '</b><br>' + h(orderWhere(o)) + '<br>' + h(o.created) + '<hr>' +
        '<table class="kot-t">' + o.items.map(i => '<tr><td><b>' + i.qty + ' ×</b></td><td><b>' + h(i.name) + '</b></td></tr>').join('') + '</table><hr>' + (o.note ? h(o.note) + '<hr>' : '') + '<div class="c">' + h(tb('Taken by ', 'অর্ডার নিয়েছেন ')) + h(userName(o.created_by)) + '<br>' + h(tb('Printed ', 'প্রিন্ট ')) + nowStamp() + '</div>'; }
  } else if (kind === 'slip') {
    ok = can('employees'); const p = get('payroll', id); if (!p) ok = false;
    if (ok) { const e = get('employees', p.employee_id) || {}; back = ['employees', t('Back')]; title = tb('Salary slip', 'বেতন স্লিপ');
      body = invHeader(tb('SALARY SLIP', 'বেতন স্লিপ'), 'SAL-' + p.month.replace('-', '') + '-' + (e.code || p.employee_id), p.paid_on || today()) +
        '<div class="grid2" style="margin-top:14px">' + docKV([[tb('Employee', 'কর্মী'), '<b>' + h(e.name) + '</b>'], [tb('Employee ID', 'কর্মী আইডি'), h(e.code || '')], [tb('Designation', 'পদবি'), h(e.designation || '')], [tb('Department', 'বিভাগ'), h((get('departments', e.department_id) || {}).name || '')]]) +
        docKV([[tb('Salary month', 'বেতনের মাস'), MON[+p.month.slice(5) - 1] + ' ' + p.month.slice(0, 4)], [tb('Paid on', 'পরিশোধের তারিখ'), dfmt(p.paid_on)], [tb('Method', 'মাধ্যম'), h(p.method)], [tb('Joined', 'যোগদান'), dfmt(e.join_date)]]) + '</div>' +
        '<table><thead><tr><th>' + h(tb('Earnings', 'আয়')) + '</th><th style="text-align:right">' + h(tb('Amount', 'টাকা')) + '</th><th>' + h(tb('Deductions', 'কর্তন')) + '</th><th style="text-align:right">' + h(tb('Amount', 'টাকা')) + '</th></tr></thead><tbody>' +
        '<tr><td>' + h(tb('Basic salary', 'মূল বেতন')) + '</td><td style="text-align:right">' + money(p.basic) + '</td><td>' + h(tb('Absence / other', 'অনুপস্থিতি / অন্যান্য')) + '</td><td style="text-align:right">' + money(p.deduction) + '</td></tr>' +
        '<tr><td>' + h(tb('Bonus', 'বোনাস')) + '</td><td style="text-align:right">' + money(p.bonus) + '</td><td></td><td></td></tr></tbody></table>' +
        '<table class="tot" style="width:330px;margin-left:auto;margin-top:10px"><tr class="g"><td>' + h(tb('Net pay', 'নিট বেতন')) + '</td><td style="text-align:right">' + money(p.net) + '</td></tr></table>' +
        '<p style="font-size:13px;margin:12px 0 0"><b>' + h(tb('In words', 'কথায়')) + ':</b> ' + h(amountWords(p.net)) + '</p>' + sigs(tb('Employee', 'কর্মী'), tb('Accounts', 'হিসাব বিভাগ'), tb('Authorised by', 'অনুমোদনকারী')); }
  } else if (kind === 'po') {
    ok = can('suppliers') || canEdit('inventory'); const sp = get('suppliers', id); if (!sp) ok = false;
    if (ok) { back = ['suppliers', t('Back')]; title = tb('Purchase order', 'পারচেজ অর্ডার');
      let items = where('inv_items', i => i.supplier_id === sp.id && +i.qty <= +i.reorder * 1.5); if (!items.length) items = where('inv_items', i => i.supplier_id === sp.id);
      const rows = items.map(i => { const q = Math.max(+i.reorder, +i.reorder * 2 - +i.qty); return { i, q, a: q * +i.cost }; });
      const tot = sum(rows, r => r.a), no = 'PO-' + today().replace(/-/g, '').slice(2) + '-' + String(sp.id).padStart(2, '0');
      body = invHeader(tb('PURCHASE ORDER', 'পারচেজ অর্ডার'), no, today()) +
        '<div class="meta"><div><small>' + h(tb('Supplier', 'সাপ্লায়ার')) + '</small><b>' + h(sp.name) + '</b><br>' + h(sp.contact_person || '') + '<br>' + h(sp.phone || '') + '<br>' + h(sp.address || '') + '</div><div style="text-align:right"><small>' + h(tb('Deliver to', 'ডেলিভারি')) + '</small><b>' + h(st.hotel_name) + '</b><br>' + h(st.address) + '<br>' + h(tb('Required by ', 'যে তারিখের মধ্যে ')) + dfmt(addDays(today(), 3)) + '</div></div>' +
        '<table><thead><tr><th>#</th><th>' + h(tb('Item', 'আইটেম')) + '</th><th style="text-align:right">' + h(tb('In stock', 'স্টকে')) + '</th><th style="text-align:right">' + h(tb('Order qty', 'অর্ডার')) + '</th><th style="text-align:right">' + h(tb('Unit cost', 'একক দাম')) + '</th><th style="text-align:right">' + h(tb('Amount', 'টাকা')) + '</th></tr></thead><tbody>' +
        (rows.length ? rows.map((r, k) => '<tr><td>' + (k + 1) + '</td><td>' + h(r.i.name) + '</td><td style="text-align:right">' + r.i.qty + ' ' + h(r.i.unit) + '</td><td style="text-align:right"><b>' + r.q + ' ' + h(r.i.unit) + '</b></td><td style="text-align:right">' + money(r.i.cost) + '</td><td style="text-align:right">' + money(r.a) + '</td></tr>').join('') : '<tr><td colspan="6">' + h(tb('No stock items are linked to this supplier yet.', 'এই সাপ্লায়ারের সাথে কোনো স্টক আইটেম যুক্ত নেই।')) + '</td></tr>') + '</tbody></table>' +
        '<table class="tot" style="width:330px;margin-left:auto;margin-top:10px"><tr class="g"><td>' + h(tb('Order total', 'মোট')) + '</td><td style="text-align:right">' + money(tot) + '</td></tr></table>' +
        '<p style="font-size:13px;margin:12px 0 0"><b>' + h(tb('In words', 'কথায়')) + ':</b> ' + h(amountWords(tot)) + '</p><p style="font-size:12.5px;color:#555">' + h(tb('Please send the items with a delivery challan and bill quoting this PO number.', 'এই পিও নম্বর উল্লেখ করে চালান ও বিলসহ মাল পাঠান।')) + '</p>' + sigs(tb('Prepared by', 'প্রস্তুতকারী'), tb('Approved by', 'অনুমোদনকারী')); }
  } else if (kind === 'list') {
    const P = PRINT_LIST; if (!P) { location.hash = 'dashboard'; return; }
    back = [P.back, t('Back')]; title = P.title;
    const strip = v => String(v).replace(/<br\s*\/?>/g, ' · ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    const cell = (c, r) => c.pr ? c.pr(r) : h(strip(c.r ? c.r(r) : r[c.k] ?? ''));
    const tots = P.cols.map(c => c.tot ? c.tot(P.rows) : null);
    body = invHeader(P.title.toUpperCase(), P.rows.length + ' ' + tb('records', 'টি রেকর্ড'), today()) + (P.sub ? '<p style="margin:10px 0 0;font-size:12.5px;color:#555">' + h(P.sub) + '</p>' : '') +
      '<table class="plist"><thead><tr><th>#</th>' + P.cols.map(c => '<th' + (c.num ? ' style="text-align:right"' : '') + '>' + h(t(c.l)) + '</th>').join('') + '</tr></thead><tbody>' +
      P.rows.map((r, k) => '<tr><td>' + (k + 1) + '</td>' + P.cols.map(c => '<td' + (c.num ? ' style="text-align:right;white-space:nowrap"' : '') + '>' + cell(c, r) + '</td>').join('') + '</tr>').join('') + '</tbody>' +
      (tots.some(v => v != null) ? '<tfoot><tr><td></td>' + P.cols.map((c, i) => '<td' + (c.num ? ' style="text-align:right;white-space:nowrap"' : '') + '><b>' + (tots[i] != null ? tots[i] : i === 0 ? h(tb('Total', 'মোট')) : '') + '</b></td>').join('') + '</tr></tfoot>' : '') + '</table>' +
      sigs(tb('Prepared by', 'প্রস্তুতকারী'), tb('Checked by', 'যাচাইকারী'));
  } else if (kind === 'stmt') {
    ok = can('suppliers'); const sp = get('suppliers', id); if (!sp) ok = false;
    if (ok) { const l = supLedger(sp); back = ['suppliers', t('Back')]; title = tb('Supplier statement', 'সাপ্লায়ার স্টেটমেন্ট');
      body = invHeader(tb('SUPPLIER STATEMENT', 'সাপ্লায়ার স্টেটমেন্ট'), 'ST-' + today().replace(/-/g, '').slice(2) + '-' + String(sp.id).padStart(2, '0'), today()) +
        '<div class="meta"><div><small>' + h(tb('Supplier', 'সাপ্লায়ার')) + '</small><b>' + h(sp.name) + '</b><br>' + h(sp.contact_person || '') + '<br>' + h(sp.phone || '') + '<br>' + h(sp.address || '') + '</div><div style="text-align:right"><small>' + h(tb('Summary', 'সারাংশ')) + '</small>' +
        h(tb('Opening due', 'শুরুর বাকি')) + ': <b>' + money(l.opening) + '</b><br>' + h(tb('Purchases', 'কেনা')) + ': <b>' + money(l.purchases) + '</b><br>' + h(tb('Paid', 'পরিশোধ')) + ': <b>' + money(l.paid) + '</b><br>' + h(tb('Balance due', 'বাকি')) + ': <b>' + money(l.due) + '</b></div></div>' +
        '<table><thead><tr><th>' + h(t('Date')) + '</th><th>' + h(tb('Details', 'বিবরণ')) + '</th><th style="text-align:right">' + h(tb('Bill', 'বিল')) + '</th><th style="text-align:right">' + h(tb('Paid', 'পরিশোধ')) + '</th><th style="text-align:right">' + h(tb('Balance', 'ব্যালেন্স')) + '</th></tr></thead><tbody>' +
        '<tr><td></td><td><i>' + h(tb('Opening balance', 'শুরুর ব্যালেন্স')) + '</i></td><td></td><td></td><td style="text-align:right">' + money(l.opening) + '</td></tr>' +
        l.rows.map(r => '<tr><td>' + dfmt(r.date) + '</td><td>' + h(r.d) + '</td><td style="text-align:right">' + (r.dr ? money(r.dr) : '') + '</td><td style="text-align:right">' + (r.cr ? money(r.cr) : '') + '</td><td style="text-align:right">' + money(r.bal) + '</td></tr>').join('') + '</tbody></table>' +
        '<table class="tot" style="width:330px;margin-left:auto;margin-top:10px"><tr class="g"><td>' + h(tb('Balance due', 'বাকি')) + '</td><td style="text-align:right">' + money(l.due) + '</td></tr></table>' +
        '<p style="font-size:13px;margin:12px 0 0"><b>' + h(tb('In words', 'কথায়')) + ':</b> ' + h(amountWords(Math.max(0, l.due))) + '</p>' + sigs(tb('Accounts', 'হিসাব বিভাগ'), tb('Supplier', 'সাপ্লায়ার')); }
  } else ok = false;
  if (!ok) { el.innerHTML = '<div class="card empty">' + icon('lock', 40) + '<h3>' + h(tb('This document is not available for your role', 'আপনার রোলে এই ডকুমেন্ট দেখা যাবে না')) + '</h3></div>'; return; }
  setPage(size);
  el.innerHTML = head(title, '<span class="muted">' + h(tb('Preview. Use Print / PDF to print or save as PDF.', 'প্রিভিউ। প্রিন্ট বা PDF সেভ করতে Print / PDF চাপুন।')) + '</span>', '<button class="btn ghost" data-a="go" data-id="' + back[0] + '">' + icon('arrow-left', 18) + h(back[1]) + '</button>' + printBtn()) +
    '<div class="' + (size === '80mm' ? 'receipt' : 'invoice doc') + '">' + body + '</div>';
};
