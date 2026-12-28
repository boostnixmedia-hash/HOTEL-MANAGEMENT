/* Operations: restaurant POS, housekeeping, inventory, suppliers, employees */
'use strict';
/* ================= RESTAURANT ================= */
const CART = { items: [], type: 'Dine-in', table_id: '', booking_id: '', customer: '', discount: 0, editing: null };
PAGES.restaurant = el => {
  const S0 = st('rest', { tab: 'pos', cat: 0 });
  const open = where('orders', o => o.status === 'open');
  const td = today();
  const todaySales = sum(where('orders', o => (o.created || '').slice(0, 10) === td && o.status !== 'void'), o => o.total);
  el.innerHTML = head(t('Restaurant Management'), h(tb('Take orders, send them to the kitchen, and bill to a table, a takeaway or a guest room', 'অর্ডার নিন, কিচেনে পাঠান, আর টেবিল, টেকঅ্যাওয়ে বা গেস্টের রুমে বিল করুন'))) +
    '<div class="kpis' + (S0.tab === 'pos' ? ' m-hide' : '') + '">' + kpi(tb('Sales today', 'আজকের বিক্রি'), money(todaySales), where('orders', o => (o.created || '').slice(0, 10) === td).length + ' ' + tb('orders', 'টি অর্ডার'), 'cash', 'accent') + kpi(t('Open orders'), open.length, money(sum(open, o => o.total)), 'clock') +
    kpi(tb('Tables busy', 'টেবিল ব্যস্ত'), new Set(open.filter(o => o.table_id).map(o => o.table_id)).size + ' / ' + all('tables').length, '', 'layout-grid') + kpi(tb('Room service today', 'আজ রুম সার্ভিস'), where('orders', o => (o.created || '').slice(0, 10) === td && o.type === 'Room service').length, tb('charged to rooms', 'রুমের বিলে'), 'bed') + '</div>' +
    tabs([['pos', tb('New order (POS)', 'নতুন অর্ডার (POS)')], ['open', t('Open orders'), open.length], ['kitchen', tb('Kitchen display', 'কিচেন ডিসপ্লে')], ['tables', t('Tables')], ['menu', t('Menu'), all('menu_items').length], ['history', tb('Order history', 'অর্ডার ইতিহাস')]], S0.tab, 'rTab');
  ACT.rTab = k => { S0.tab = k; rerender(); };
  const box = document.createElement('div'); el.appendChild(box);
  ({ pos: posView, open: openOrders, kitchen: kitchenView, tables: tablesView, menu: menuView, history: historyView })[S0.tab](box, S0);
};
function posView(box, S0) {
  const ed = canEdit('restaurant');
  const cats = all('menu_categories').sort((a, b) => a.sort - b.sort);
  const items = where('menu_items', i => !S0.cat || i.category_id === S0.cat);
  const inh = where('bookings', b => b.status === 'checked_in');
  const tmp = calcOrder({ items: CART.items, discount: CART.discount });
  box.innerHTML = '<div class="pos"><div><div class="search-in mb" style="max-width:none">' + icon('search', 18) + '<input id="posQ" placeholder="' + h(tb('Search the menu…', 'মেনুতে খুঁজুন…')) + '"></div>' +
    '<div class="cats"><button class="' + (!S0.cat ? 'on' : '') + '" data-a="posCat" data-id="0">' + t('All') + '</button>' + cats.map(c => '<button class="' + (S0.cat === c.id ? 'on' : '') + '" data-a="posCat" data-id="' + c.id + '">' + h(c.name) + '</button>').join('') + '</div>' +
    '<div class="menu-grid" id="posGrid">' + items.map(i => { const inC = CART.items.findIndex(x => x.item_id === i.id); return '<div class="mi ' + (i.available ? '' : 'na') + (inC >= 0 ? ' inc' : '') + '" role="button" tabindex="0" data-a="posAdd" data-id="' + i.id + '" data-name="' + h(i.name.toLowerCase()) + '">' + (i.photo ? '<img src="' + h(i.photo) + '" alt="" loading="lazy">' : '<span class="mi-ph">' + icon('tools-kitchen-2', 22) + '</span>') + '<span class="mi-t"><span class="muted" style="font-size:11.5px">' + (i.veg ? '<i class="veg"></i> ' : '') + h((get('menu_categories', i.category_id) || {}).name) + '</span><b>' + h(i.name) + '</b><span class="pr">' + money(i.price) + '</span></span>' + (inC >= 0 ? '<span class="mi-q"><button data-a="posQty" data-id="' + inC + '|-1" aria-label="Less">' + icon('minus', 16) + '</button><em>' + CART.items[inC].qty + '</em><button data-a="posQty" data-id="' + inC + '|1" aria-label="More">' + icon('plus', 16) + '</button></span>' : '') + '</div>'; }).join('') + '</div></div>' +
    (CART.items.length ? '<div class="cartbar only-m"><span><b>' + CART.items.reduce((a, x) => a + x.qty, 0) + ' ' + h(tb('items', 'আইটেম')) + '</b><small>' + money(tmp.total) + '</small></span><button class="btn gold" data-a="cartOpen">' + icon('shopping-cart', 18) + '<span>' + h(tb('Place order', 'অর্ডার দিন')) + '</span></button></div>' : '') +
    '<div class="cart-scrim only-m" data-a="cartClose"></div><div class="card cart' + (CART.open ? ' open' : '') + '"><div class="c-h"><button class="icon-btn only-m" data-a="cartClose" aria-label="Close">' + icon('x') + '</button><h3>' + (CART.editing ? tb('Edit order ', 'অর্ডার এডিট ') + h(get('orders', CART.editing).code) : tb('Current order', 'বর্তমান অর্ডার')) + '</h3>' + (CART.items.length ? '<button class="lnk" data-a="posClear">' + h(tb('Clear', 'মুছুন')) + '</button>' : '') + '</div><div class="c-b">' +
    '<div class="seg mb" style="width:100%">' + ['Dine-in', 'Room service', 'Takeaway'].map(x => '<button style="flex:1;justify-content:center" class="' + (CART.type === x ? 'on' : '') + '" data-a="posType" data-id="' + x + '">' + h(tb(x, { 'Dine-in': 'টেবিল', 'Room service': 'রুম সার্ভিস', 'Takeaway': 'টেকঅ্যাওয়ে' }[x])) + '</button>').join('') + '</div>' +
    (CART.type === 'Dine-in' ? '<label class="fld mb"><span>' + t('Tables') + '</span><select id="posTable">' + opts(all('tables').map(x => [x.id, x.name + ' · ' + x.seats + ' seats · ' + x.area]), CART.table_id, true) + '</select></label>' : '') +
    (CART.type === 'Room service' ? '<label class="fld mb"><span>' + h(tb('Guest room (bill goes to the room)', 'গেস্টের রুম (বিল রুমে যাবে)')) + '</span><select id="posRoom">' + opts(inh.map(b => [b.id, roomNo(b.room_id) + ' · ' + guestName(b.guest_id)]), CART.booking_id, true) + '</select></label>' : '') +
    (CART.type === 'Takeaway' ? '<label class="fld mb"><span>' + h(tb('Customer name', 'কাস্টমারের নাম')) + '</span><input id="posCust" value="' + h(CART.customer) + '"></label>' : '') +
    (CART.items.length ? CART.items.map((it, k) => '<div class="ci"><span><b>' + h(it.name) + '</b><br><small class="muted">' + money(it.price) + '</small></span><span class="qty"><button data-a="posQty" data-id="' + k + '|-1">−</button><span>' + it.qty + '</span><button data-a="posQty" data-id="' + k + '|1">+</button></span><b class="num">' + money(it.price * it.qty) + '</b></div>').join('') : '<div class="empty" style="padding:24px 0">' + icon('tools-kitchen-2', 30) + '<p>' + h(tb('Tap menu items to add them', 'মেনু থেকে আইটেম চাপুন')) + '</p></div>') +
    '<div class="sumbox mt"><div class="ln"><span>' + t('Subtotal') + '</span><b>' + money(tmp.subtotal) + '</b></div><div class="ln"><span>' + t('Discount') + '</span><input id="posDisc" type="number" min="0" value="' + (CART.discount || 0) + '" style="width:90px;text-align:right;border:1px solid var(--line);border-radius:7px;padding:3px 6px;background:var(--card)"></div><div class="ln"><span>SC ' + S().service_charge + '% + VAT ' + S().vat + '%</span><b>' + money(tmp.sc + tmp.vat) + '</b></div><div class="ln tot"><span>' + t('Total') + '</span><b>' + money(tmp.total) + '</b></div></div>' +
    (ed ? '<div class="row mt"><button class="btn" style="flex:1" data-a="posSave"' + (CART.items.length ? '' : ' disabled') + '>' + icon('printer', 18) + h(tb('Send to kitchen', 'কিচেনে পাঠান')) + '</button><button class="btn pri" style="flex:1" data-a="posPay"' + (CART.items.length ? '' : ' disabled') + '>' + icon('cash', 18) + h(CART.type === 'Room service' ? tb('Charge to room', 'রুমে বিল') : tb('Pay now', 'এখন পেমেন্ট')) + '</button></div>' : '') + '</div></div></div>';
  const q = $('#posQ'); q.addEventListener('input', () => { const s = q.value.toLowerCase(); $$('#posGrid .mi').forEach(b => b.style.display = b.dataset.name.includes(s) ? '' : 'none'); });
  const bindSel = (id, k) => { const x = $(id); if (x) x.addEventListener('change', () => CART[k] = x.value); };
  bindSel('#posTable', 'table_id'); bindSel('#posRoom', 'booking_id'); bindSel('#posCust', 'customer');
  const dc = $('#posDisc'); dc.addEventListener('change', () => { CART.discount = Math.max(0, +dc.value || 0); rerender(); });
  ACT.posCat = id => { S0.cat = +id; rerender(); };
  ACT.cartOpen = () => { CART.open = 1; $('.cart').classList.add('open'); document.body.classList.add('noscroll'); try { history.pushState({ m: 1 }, ''); } catch (e) {} };
  ACT.cartClose = fromPop => { CART.open = 0; $('.cart').classList.remove('open'); document.body.classList.remove('noscroll'); if (fromPop !== 1) try { if (history.state && history.state.m) history.replaceState({ stale: 1 }, ''); } catch (e) {} };
  ACT.posType = x => { CART.type = x; rerender(); };
  ACT.posAdd = id => { const m = get('menu_items', id); const ex = CART.items.find(i => i.item_id === m.id); if (ex) ex.qty++; else CART.items.push({ item_id: m.id, name: m.name, price: m.price, qty: 1, kot: 'new' }); rerender(); };
  ACT.posQty = id => { const [k, d] = id.split('|').map(Number); CART.items[k].qty += d; if (CART.items[k].qty <= 0) CART.items.splice(k, 1); rerender(); };
  ACT.posClear = () => { Object.assign(CART, { items: [], discount: 0, editing: null, table_id: '', booking_id: '', customer: '', open: 0 }); document.body.classList.remove('noscroll'); rerender(); };
  const valid = () => { if (CART.type === 'Dine-in' && !CART.table_id) { toast(tb('Choose a table', 'টেবিল বাছুন'), 'red'); return false; } if (CART.type === 'Room service' && !CART.booking_id) { toast(tb('Choose the guest room', 'গেস্টের রুম বাছুন'), 'red'); return false; } return true; };
  const saveOrder = () => {
    const data = { type: CART.type, table_id: CART.type === 'Dine-in' ? +CART.table_id : null, booking_id: CART.type === 'Room service' ? +CART.booking_id : null, customer: CART.customer, items: CART.items.map(i => ({ ...i })), discount: CART.discount };
    calcOrder(data);
    let o;
    if (CART.editing) { o = put('orders', CART.editing, data); }
    else o = add('orders', { code: nextCode('OR', 'orders'), status: 'open', paid: 0, settle: '', note: '', created: nowStamp(), closed: '', created_by: ME.id, ...data });
    // kitchen uses stock: reduce basic ingredients is out of scope; log only
    logAct(CART.editing ? 'Order updated' : 'Order placed', o.code + ' ' + money(o.total));
    Object.assign(CART, { items: [], discount: 0, editing: null, customer: '', open: 0 }); document.body.classList.remove('noscroll');
    return o;
  };
  ACT.posSave = () => { if (!valid()) return; const o = saveOrder(); toast(tb('Order ' + o.code + ' sent to kitchen', o.code + ' কিচেনে পাঠানো হয়েছে')); refresh(); };
  ACT.posPay = () => { if (!valid()) return; const o = saveOrder(); settleOrder(o.id); };
}
function settleOrder(id) {
  const o = get('orders', id);
  if (o.type === 'Room service' && o.booking_id) {
    const b = get('bookings', o.booking_id);
    put('orders', o.id, { status: 'closed', settle: 'Room', closed: today() });
    add('charges', { booking_id: b.id, date: today(), category: 'Restaurant', description: 'Restaurant ' + o.code + ' (' + o.items.map(i => i.qty + '× ' + i.name).join(', ') + ')', qty: 1, amount: o.subtotal - (o.discount || 0), order_id: o.id, created_by: ME.id });
    logAct('Order charged to room', o.code + ' → ' + roomNo(b.room_id) + ' ' + money(o.subtotal));
    toast(tb(money(o.subtotal - (o.discount || 0)) + ' added to room ' + roomNo(b.room_id) + ' bill', roomNo(b.room_id) + ' নম্বর রুমের বিলে ' + money(o.subtotal - (o.discount || 0)) + ' যোগ হয়েছে'));
    refresh(); return;
  }
  modal(tb('Settle bill ', 'বিল মেটান ') + o.code, '<div class="sumbox mb"><div class="ln tot"><span>' + t('Total') + '</span><b>' + money(o.total) + '</b></div></div>' + fields([['method', 'Method', 'select', { req: 1, opts: payMethods() }], ['received', tb('Cash received', 'ক্যাশ পাওয়া গেছে'), 'money', { def: o.total }], ['ref', tb('Transaction ref', 'ট্রানজেকশন নং')]]) + '<p class="muted" id="chg" style="margin:8px 0 0"></p>', {
    ok: tb('Receive & close', 'টাকা নিন ও বন্ধ করুন'),
    onOpen: f => { const upd = () => { const c = (+f.received.value || 0) - o.total; $('#chg').textContent = c >= 0 ? tb('Change to return: ', 'ফেরত দিতে হবে: ') + money(c) : tb('Short by ', 'কম আছে ') + money(-c); }; f.received.addEventListener('input', upd); upd(); },
    onOk: d => { if (d.method === 'Cash' && d.received < o.total) { toast(tb('Cash received is less than the total', 'ক্যাশ মোটের চেয়ে কম'), 'red'); return false; }
      put('orders', o.id, { status: 'closed', settle: d.method, paid: 1, closed: today() });
      add('payments', { booking_id: null, order_id: o.id, date: today(), method: d.method, amount: o.total, ref: d.ref, note: 'Restaurant ' + o.code, kind: 'payment', received_by: ME.id });
      logAct('Order paid', o.code + ' ' + money(o.total) + ' ' + d.method); toast(tb('Paid. Bill ' + o.code + ' closed.', 'পেমেন্ট হয়েছে। বিল ' + o.code + ' বন্ধ।')); location.hash = 'receipt-' + o.id; refresh(); }
  });
}
function orderWhere(o) { return o.type === 'Room service' ? t('Room') + ' ' + roomNo((get('bookings', o.booking_id) || {}).room_id) + ' · ' + guestName((get('bookings', o.booking_id) || {}).guest_id) : o.type === 'Takeaway' ? tb('Takeaway', 'টেকঅ্যাওয়ে') + (o.customer ? ' · ' + o.customer : '') : (get('tables', o.table_id) || {}).name || '—'; }
function openOrders(box) {
  const ed = canEdit('restaurant');
  const open = where('orders', o => o.status === 'open').sort((a, b) => a.created < b.created ? -1 : 1);
  box.innerHTML = '<div class="card">' + table([{ l: tb('Order', 'অর্ডার'), r: o => '<b>' + h(o.code) + '</b><br><small class="muted">' + h(o.created.slice(11)) + '</small>' }, { l: tb('Where', 'কোথায়'), r: o => h(orderWhere(o)) }, { l: 'Items', r: o => o.items.map(i => i.qty + '× ' + h(i.name)).join('<br>') },
    { l: 'Kitchen', r: o => { const k = o.items.every(i => i.kot === 'ready' || i.kot === 'served') ? ['Ready', 'green'] : o.items.some(i => i.kot === 'cooking') ? ['Cooking', 'amber'] : ['New', 'blue']; return badge(k[0], k[1]); } }, { l: 'Total', num: 1, r: o => money(o.total) },
    { l: 'Actions', cls: 'acts', r: o => (ed ? btn(o.type === 'Room service' ? tb('Charge room', 'রুমে বিল') : t('Settle bill'), 'oSettle', 'cash', 'pri sm', o.id) + ' ' + ibtn('oEdit', 'pencil', o.id, t('Edit')) + ibtn('oVoid', 'ban', o.id, tb('Void', 'বাতিল'), 'danger') : '') + ibtn('doc', 'chef-hat', 'kot-' + o.id, tb('Print KOT', 'KOT প্রিন্ট')) + ibtn('receipt', 'printer', o.id, tb('Bill', 'বিল')) }], open, { empty: tb('No open orders', 'কোনো চলমান অর্ডার নেই'), emptyIcon: 'check' }) + '</div>';
  ACT.oSettle = id => settleOrder(+id);
  ACT.oEdit = id => { const o = get('orders', id); Object.assign(CART, { items: o.items.map(i => ({ ...i })), type: o.type, table_id: o.table_id || '', booking_id: o.booking_id || '', customer: o.customer || '', discount: o.discount || 0, editing: o.id }); st('rest').tab = 'pos'; rerender(); };
  ACT.oVoid = async id => { if (await ask(tb('Void this order?', 'অর্ডারটি বাতিল করবেন?'), tb('Void', 'বাতিল'))) { const o = put('orders', +id, { status: 'void', closed: today() }); logAct('Order voided', o.code); toast(tb('Order voided', 'অর্ডার বাতিল')); refresh(); } };
}
function kitchenView(box) {
  const open = where('orders', o => o.status === 'open').sort((a, b) => a.created < b.created ? -1 : 1);
  const next = { new: 'cooking', cooking: 'ready', ready: 'served', served: 'served' };
  box.innerHTML = '<p class="muted">' + h(tb('Kitchen order tickets (KOT). Tap an item to move it New → Cooking → Ready → Served.', 'কিচেন অর্ডার টিকিট। আইটেমে চাপুন: নতুন → রান্না → রেডি → পরিবেশিত।')) + '</p><div class="kot-grid">' + (open.length ? open.map(o => '<div class="kot"><div class="kh"><span>' + h(o.code) + ' · ' + h(orderWhere(o)) + '</span><span class="muted">' + h(o.created.slice(11)) + '</span></div><ul>' +
    o.items.map((i, k) => '<li><span>' + i.qty + '× ' + h(i.name) + '</span><button class="badge b-' + ({ new: 'blue', cooking: 'amber', ready: 'green', served: 'gray' }[i.kot] || 'blue') + '" style="border:0;cursor:pointer" data-a="kotNext" data-id="' + o.id + '|' + k + '">' + h(tb(i.kot, { new: 'নতুন', cooking: 'রান্না', ready: 'রেডি', served: 'পরিবেশিত' }[i.kot])) + '</button></li>').join('') + '</ul><div class="kf">' + btn(tb('All ready', 'সব রেডি'), 'kotAll', 'check', 'sm', o.id) + btn(tb('Print', 'প্রিন্ট'), 'doc', 'printer', 'sm ghost', 'kot-' + o.id) + '</div></div>').join('') : '<div class="card empty">' + h(tb('Kitchen is clear', 'কিচেন খালি')) + '</div>') + '</div>';
  ACT.kotNext = id => { const [oid, k] = id.split('|').map(Number); const o = get('orders', oid); o.items[k].kot = next[o.items[k].kot] || 'new'; put('orders', oid, { items: o.items }); rerender(); };
  ACT.kotAll = id => { const o = get('orders', id); o.items.forEach(i => i.kot = 'ready'); put('orders', o.id, { items: o.items }); toast(tb('Marked ready', 'রেডি')); rerender(); };
}
function tablesView(box) {
  const open = where('orders', o => o.status === 'open' && o.table_id);
  box.innerHTML = '<div class="tables-grid">' + all('tables').map(tb0 => { const o = open.find(x => x.table_id === tb0.id); return '<button class="tb-card ' + (o ? 'busy' : '') + '" data-a="tableTap" data-id="' + tb0.id + '"><b>' + h(tb0.name) + '</b><span class="muted" style="font-size:12.5px">' + tb0.seats + ' ' + tb('seats', 'আসন') + ' · ' + h(tb0.area) + '</span><br>' + (o ? badge(money(o.total), 'amber') : badge('Free', 'green')) + '</button>'; }).join('') + '</div>' +
    (canEdit('restaurant') ? '<div class="mt">' + btn(tb('Add table', 'টেবিল যোগ'), 'tableAdd', 'plus', 'sm') + '</div>' : '');
  ACT.tableTap = id => { const o = open.find(x => x.table_id === +id); if (o) { ACT.oEdit = ACT.oEdit || (() => {}); Object.assign(CART, { items: o.items.map(i => ({ ...i })), type: 'Dine-in', table_id: o.table_id, booking_id: '', customer: '', discount: o.discount || 0, editing: o.id }); } else Object.assign(CART, { items: [], type: 'Dine-in', table_id: +id, editing: null, discount: 0 }); st('rest').tab = 'pos'; rerender(); };
  ACT.tableAdd = () => modal(tb('Add table', 'টেবিল যোগ'), fields([['name', 'Name', 'text', { req: 1, def: 'T' + (all('tables').length + 1) }], ['seats', tb('Seats', 'আসন'), 'number', { def: 4 }], ['area', tb('Area', 'এলাকা'), 'text', { def: 'Main hall' }]]), { onOk: d => { add('tables', d); toast(t('Saved')); rerender(); } });
}
function menuView(box) {
  crudView(box, { key: 'menu', tb: 'menu_items', mod: 'restaurant', title: t('Menu'), one: tb('Menu item', 'মেনু আইটেম'), noHead: 1, sort: (a, b) => a.category_id - b.category_id || a.name.localeCompare(b.name),
    text: i => i.name + ' ' + ((get('menu_categories', i.category_id) || {}).name || ''), filters: [{ k: 'category_id', l: 'Category', opts: kv('menu_categories') }, { k: 'available', l: tb('Availability', 'পাওয়া যায়'), opts: [['1', tb('Available', 'আছে')], ['0', tb('Sold out', 'শেষ')]] }],
    cols: [{ l: 'Name', r: i => (i.photo ? '<img class="tthumb" src="' + h(A(i.photo)) + '" alt="" loading="lazy">' : '') + (i.veg ? '<i class="veg"></i> ' : '') + '<b>' + h(i.name) + '</b>', csv: i => i.name }, { l: 'Category', r: i => h((get('menu_categories', i.category_id) || {}).name) }, { l: tb('Price', 'দাম'), num: 1, r: i => money(i.price), csv: i => i.price },
      { l: tb('Availability', 'পাওয়া যায়'), r: i => '<button class="badge b-' + (i.available ? 'green' : 'red') + '" style="border:0;cursor:pointer" data-a="miToggle" data-id="' + i.id + '">' + h(i.available ? tb('Available', 'আছে') : tb('Sold out', 'শেষ')) + '</button>', csv: i => i.available ? 'yes' : 'no' }],
    form: () => [['photo', tb('Photo', 'ছবি'), 'photo', { opts: [['img/food/alfredo.webp', 'Alfredo'], ['img/food/bbq-chicken.webp', 'Bbq Chicken'], ['img/food/breakfast.webp', 'Breakfast'], ['img/food/burger.webp', 'Burger'], ['img/food/caesar.webp', 'Caesar'], ['img/food/cappuccino.webp', 'Cappuccino'], ['img/food/cheesecake.webp', 'Cheesecake'], ['img/food/chow-mein.webp', 'Chow Mein'], ['img/food/doughnuts.webp', 'Doughnuts'], ['img/food/espresso.webp', 'Espresso'], ['img/food/fried-rice.webp', 'Fried Rice'], ['img/food/fruit.webp', 'Fruit'], ['img/food/grill.webp', 'Grill'], ['img/food/iced-tea.webp', 'Iced Tea'], ['img/food/kacchi.webp', 'Kacchi'], ['img/food/khichuri.webp', 'Khichuri'], ['img/food/lava-cake.webp', 'Lava Cake'], ['img/food/lime-soda.webp', 'Lime Soda'], ['img/food/masala-tea.webp', 'Masala Tea'], ['img/food/morog-polao.webp', 'Morog Polao'], ['img/food/noodles.webp', 'Noodles'], ['img/food/orange-juice.webp', 'Orange Juice'], ['img/food/pancakes.webp', 'Pancakes'], ['img/food/paratha-curry.webp', 'Paratha Curry'], ['img/food/parfait.webp', 'Parfait'], ['img/food/rezala.webp', 'Rezala'], ['img/food/rice-dal.webp', 'Rice Dal'], ['img/food/salmon.webp', 'Salmon'], ['img/food/sandwich.webp', 'Sandwich'], ['img/food/steak.webp', 'Steak'], ['img/food/sweet-sour.webp', 'Sweet Sour'], ['img/food/tandoori.webp', 'Tandoori'], ['img/food/tikka-masala.webp', 'Tikka Masala'], ['img/food/tom-yum.webp', 'Tom Yum'], ['img/food/water.webp', 'Water']] }], ['name', 'Name', 'text', { req: 1, col: 'full' }], ['category_id', 'Category', 'select', { req: 1, opts: kv('menu_categories') }], ['price', tb('Price', 'দাম'), 'money', { req: 1 }], ['veg', tb('Vegetarian', 'নিরামিষ'), 'check'], ['available', tb('Available', 'পাওয়া যায়'), 'check', { def: 1 }], ['description', tb('Description', 'বিবরণ'), 'text', { col: 'full' }]],
    save: d => { d.category_id = +d.category_id; return d; } });
  ACT.miToggle = id => { if (!canEdit('restaurant')) return; const i = get('menu_items', id); put('menu_items', i.id, { available: i.available ? 0 : 1 }); rerender(); };
}
function historyView(box) {
  crudView(box, { key: 'ohist', tb: 'orders', mod: 'restaurant', title: tb('Order history', 'অর্ডার ইতিহাস'), noHead: 1, rows: () => where('orders', o => o.status !== 'open'), sort: (a, b) => (b.created || '') < (a.created || '') ? -1 : 1,
    text: o => o.code + ' ' + orderWhere(o) + ' ' + o.items.map(i => i.name).join(' '), filters: [{ k: 'type', l: 'Type', opts: ['Dine-in', 'Room service', 'Takeaway'] }, { k: 'status', l: 'Status', opts: [['closed', tb('Closed', 'বন্ধ')], ['void', tb('Void', 'বাতিল')]] }],
    cols: [{ l: tb('Order', 'অর্ডার'), r: o => '<b>' + h(o.code) + '</b>' }, { l: 'Date', r: o => h(o.created) }, { l: tb('Where', 'কোথায়'), r: o => h(orderWhere(o)) }, { l: 'Status', r: o => sBadge(o.status) + ' <small class="muted">' + h(o.settle || '') + '</small>' }, { l: 'Total', num: 1, r: o => money(o.total), csv: o => o.total }],
    acts: o => ibtn('receipt', 'printer', o.id, tb('Bill', 'বিল')) });
}

/* ================= HOUSEKEEPING ================= */
PAGES.housekeeping = el => {
  const S0 = st('hk', { tab: 'tasks' });
  const tasks = all('hk_tasks');
  const staff = where('employees', e => [3, 6].includes(e.department_id) && e.status === 'Active');
  const rooms = all('rooms');
  el.innerHTML = head(t('Housekeeping'), h(tb('Cleaning tasks, staff assignment, room status and lost & found', 'পরিষ্কারের কাজ, স্টাফ, রুমের অবস্থা আর হারানো-প্রাপ্তি')), canEdit('housekeeping') ? btn(tb('New task', 'নতুন কাজ'), 'hkNew', 'plus', 'pri') : '') +
    '<div class="kpis">' + kpi(t('Dirty'), rooms.filter(r => r.hk === 'dirty').length, tb('rooms to clean', 'রুম পরিষ্কার করতে হবে'), 'spray', 'accent') + kpi(t('Clean'), rooms.filter(r => r.hk === 'clean').length, tb('waiting inspection', 'চেকের অপেক্ষায়'), 'check') + kpi(t('Inspected'), rooms.filter(r => r.hk === 'inspected').length, tb('ready to sell', 'বিক্রির জন্য রেডি'), 'star') + kpi(tb('Open tasks', 'বাকি কাজ'), tasks.filter(x => x.status !== 'done').length, tasks.filter(x => x.status === 'done' && (x.done_at || '').slice(0, 10) === today()).length + ' ' + tb('done today', 'আজ শেষ'), 'list-details') + '</div>' +
    tabs([['tasks', t('Tasks'), tasks.filter(x => x.status !== 'done').length], ['board', tb('Room board', 'রুম বোর্ড')], ['lost', t('Lost & found'), all('lost_found').length]], S0.tab, 'hkTab');
  ACT.hkTab = k => { S0.tab = k; rerender(); };
  const box = document.createElement('div'); el.appendChild(box);
  const ed = canEdit('housekeeping');
  if (S0.tab === 'tasks') {
    const col = (s, title) => { const list = tasks.filter(x => x.status === s).sort((a, b) => (b.created || '') < (a.created || '') ? -1 : 1).slice(0, s === 'done' ? 8 : 99); return '<div class="kcol"><h4>' + h(title) + '<span class="muted">' + tasks.filter(x => x.status === s).length + '</span></h4>' + (list.map(x => '<div class="kc"><div class="row between"><b>' + t('Room') + ' ' + h(roomNo(x.room_id)) + '</b>' + badge(x.priority, x.priority === 'High' ? 'red' : x.priority === 'Low' ? 'gray' : 'blue') + '</div><div>' + h(x.type) + (x.note ? ' · <span class="muted">' + h(x.note) + '</span>' : '') + '</div>' +
      '<div class="muted" style="font-size:12.5px">' + icon('user', 14).replace('class="ic"', 'class="ic" style="display:inline;vertical-align:-2px"') + ' ' + h(x.employee_id ? empName(x.employee_id) : tb('Not assigned', 'কাউকে দেওয়া হয়নি')) + ' · ' + (x.created ? dshort(x.created.slice(0, 10)) + ' ' + h(x.created.slice(11, 16)) : '') + '</div>' +
      (ed ? '<div class="row">' + (s === 'pending' ? btn(tb('Start', 'শুরু'), 'hkMove', '', 'sm', x.id + '|in_progress') : '') + (s !== 'done' ? btn(tb('Done', 'শেষ'), 'hkMove', 'check', 'sm green', x.id + '|done') : '') + '<span class="kc-ic">' + ibtn('hkEdit', 'pencil', x.id, t('Edit')) + (s === 'done' ? '' : ibtn('hkDel', 'trash', x.id, t('Delete'), 'danger')) + '</span></div>' : '') + '</div>').join('') || '<p class="muted" style="padding:6px">—</p>') + '</div>'; };
    box.innerHTML = '<div class="kanban">' + col('pending', tb('To do', 'করতে হবে')) + col('in_progress', tb('In progress', 'চলছে')) + col('done', tb('Done', 'শেষ')) + '</div>';
  } else if (S0.tab === 'board') {
    box.innerHTML = '<div class="card"><div class="tw"><table class="tbl stack"><thead><tr><th>' + t('Room') + '</th><th>' + t('Status') + '</th><th>' + tb('Cleaning', 'পরিষ্কার') + '</th><th>' + tb('Change', 'বদলান') + '</th></tr></thead><tbody>' +
      rooms.map(r => { const s = roomState(r).s; return '<tr><td data-l="' + t('Room') + '"><b>' + h(r.number) + '</b> <small class="muted">' + h(typeName(r.type_id)) + '</small></td><td data-l="' + t('Status') + '">' + badge(ROOM_STATE[s][0], ROOM_STATE[s][1]) + '</td><td data-l="' + tb('Cleaning', 'পরিষ্কার') + '">' + badge(HK[r.hk][0], HK[r.hk][1]) + '</td><td data-l="' + tb('Change', 'বদলান') + '">' + (ed ? '<div class="seg">' + Object.entries(HK).map(([k, [l]]) => '<button class="' + (r.hk === k ? 'on' : '') + '" data-a="setHk" data-id="' + r.id + '|' + k + '">' + h(t(l)) + '</button>').join('') + '</div>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
  } else {
    crudView(box, { key: 'lf', tb: 'lost_found', mod: 'housekeeping', title: t('Lost & found'), one: tb('Item', 'জিনিস'), noHead: 1, text: x => x.item + ' ' + x.found_by + ' ' + x.note + ' ' + roomNo(x.room_id), filters: [{ k: 'status', l: 'Status', opts: ['Stored', 'Returned', 'Disposed'] }],
      cols: [{ l: 'Date', r: x => dfmt(x.date) }, { l: tb('Item', 'জিনিস'), r: x => '<b>' + h(x.item) + '</b>' }, { l: 'Room', r: x => h(roomNo(x.room_id)) }, { l: tb('Found by', 'পেয়েছেন'), k: 'found_by' }, { l: 'Status', r: x => badge(x.status, x.status === 'Returned' ? 'green' : x.status === 'Stored' ? 'amber' : 'gray') }, { l: 'Notes', k: 'note' }],
      form: () => [['date', 'Date', 'date', { req: 1, def: today() }], ['room_id', 'Room', 'select', { opts: kv('rooms', 'number') }], ['item', tb('Item', 'জিনিস'), 'text', { req: 1, col: 'full' }], ['found_by', tb('Found by', 'পেয়েছেন'), 'text'], ['status', 'Status', 'select', { req: 1, opts: ['Stored', 'Returned', 'Disposed'] }], ['note', 'Notes', 'text', { col: 'full' }]],
      save: d => { d.room_id = d.room_id ? +d.room_id : null; return d; } });
  }
  ACT.hkMove = id => { const [tid, s] = id.split('|'); const x = put('hk_tasks', +tid, { status: s, done_at: s === 'done' ? nowStamp() : '' }); if (s === 'done' && x.type === 'Cleaning') put('rooms', x.room_id, { hk: 'clean' }); if (s === 'done' && x.type === 'Maintenance') { const r = get('rooms', x.room_id); if (r.block) put('rooms', r.id, { block: '' }); } logAct('Housekeeping task ' + s, roomNo(x.room_id) + ' ' + x.type); toast(s === 'done' ? tb('Task done. Room ' + roomNo(x.room_id) + (x.type === 'Cleaning' ? ' is now clean.' : ' updated.'), 'কাজ শেষ। ' + roomNo(x.room_id) + ' নম্বর রুম আপডেট হয়েছে।') : tb('Task started', 'কাজ শুরু')); refresh(); };
  ACT.hkEdit = id => hkForm(get('hk_tasks', id));
  ACT.hkDel = async id => { if (await ask(tb('Delete this task?', 'কাজটি মুছবেন?'))) { del('hk_tasks', id); toast(t('Deleted')); refresh(); } };
};
function hkForm(x, roomId) {
  const staff = where('employees', e => e.status === 'Active' && [3, 6].includes(e.department_id));
  modal(x ? t('Edit') : tb('New housekeeping task', 'নতুন হাউসকিপিং কাজ'), fields([['room_id', 'Room', 'select', { req: 1, opts: kv('rooms', r => r.number + ' · ' + t(HK[r.hk][0])) }], ['type', 'Type', 'select', { req: 1, opts: ['Cleaning', 'Deep cleaning', 'Turndown', 'Inspection', 'Maintenance', 'Linen change'] }], ['priority', tb('Priority', 'গুরুত্ব'), 'select', { req: 1, opts: ['High', 'Normal', 'Low'], def: 'Normal' }],
    ['employee_id', tb('Assign to', 'কাকে দেবেন'), 'select', { opts: staff.map(e => [e.id, e.name + ' · ' + e.designation]) }], ['note', 'Note', 'text', { col: 'full' }]], x || { room_id: roomId }), {
    onOk: d => { d.room_id = +d.room_id; d.employee_id = d.employee_id ? +d.employee_id : null; if (x) put('hk_tasks', x.id, d); else add('hk_tasks', { ...d, status: 'pending', created: nowStamp(), done_at: '' }); logAct('Housekeeping task saved', roomNo(d.room_id) + ' ' + d.type); toast(t('Saved')); refresh(); }
  });
}
GACT.hkNew = id => { closeModal(); hkForm(null, id ? +id : ''); };

/* ================= INVENTORY ================= */
PAGES.inventory = el => {
  const S0 = st('inv', { tab: 'items' });
  const items = all('inv_items');
  const low = items.filter(i => +i.qty <= +i.reorder);
  el.innerHTML = head(t('Inventory Management'), h(tb('Stock in, stock out and low stock alerts for every store', 'সব স্টোরের স্টক ইন, স্টক আউট আর স্টক কমের সতর্কতা')), canEdit('inventory') ? btn(t('Stock in'), 'stockMove', 'download', 'pri', 'in') + btn(t('Stock out'), 'stockMove', 'arrow-right', '', 'out') : '') +
    '<div class="kpis">' + kpi(tb('Stock value', 'স্টকের মূল্য'), money(sum(items, i => i.qty * i.cost)), items.length + ' ' + t('Items'), 'packages', 'accent') + kpi(t('Low stock'), low.length, tb('need re-order', 'আবার কিনতে হবে'), 'alert-triangle') +
    kpi(tb('Purchased, 30 days', '৩০ দিনে কেনা'), money(sum(where('stock_moves', m => m.type === 'in' && m.date >= addDays(today(), -30)), m => m.qty * m.unit_cost)), '', 'truck') + kpi(tb('Issued, 30 days', '৩০ দিনে ব্যবহার'), where('stock_moves', m => m.type === 'out' && m.date >= addDays(today(), -30)).length + ' ' + tb('issues', 'বার'), '', 'arrow-right') + '</div>' +
    tabs([['items', t('Items'), items.length], ['moves', tb('Stock movements', 'স্টক লেনদেন'), all('stock_moves').length]], S0.tab, 'invTab');
  ACT.invTab = k => { S0.tab = k; rerender(); };
  const box = document.createElement('div'); el.appendChild(box);
  if (S0.tab === 'items') {
    if (CUR === 'inventory' && st('invi').f.low === undefined && low.length && location.hash.includes('low')) st('invi').f.low = '1';
    crudView(box, { key: 'invi', tb: 'inv_items', mod: 'inventory', title: t('Items'), one: tb('Item', 'আইটেম'), noHead: 1, sort: (a, b) => a.category_id - b.category_id || a.name.localeCompare(b.name),
      text: i => i.name + ' ' + i.location + ' ' + ((get('inv_categories', i.category_id) || {}).name || ''), filters: [{ k: 'category_id', l: 'Category', opts: kv('inv_categories') }, { k: 'low', l: tb('Stock', 'স্টক'), opts: [['1', t('Low stock')]], fn: i => +i.qty <= +i.reorder }],
      cols: [{ l: tb('Item', 'আইটেম'), r: i => '<b>' + h(i.name) + '</b><br><small class="muted">' + h(i.location) + '</small>', csv: i => i.name }, { l: 'Category', r: i => h((get('inv_categories', i.category_id) || {}).name) },
        { l: tb('In stock', 'স্টকে'), num: 1, r: i => '<b class="' + (+i.qty <= +i.reorder ? 'down' : '') + '">' + i.qty + ' ' + h(i.unit) + '</b>', csv: i => i.qty }, { l: tb('Re-order at', 'রি-অর্ডার'), num: 1, r: i => i.reorder + ' ' + h(i.unit) }, { l: tb('Unit cost', 'একক দাম'), num: 1, r: i => money(i.cost) }, { l: tb('Value', 'মূল্য'), num: 1, r: i => money(i.qty * i.cost) },
        { l: 'Status', r: i => +i.qty <= +i.reorder ? badge('Low stock', 'red') : badge('OK', 'green'), csv: i => +i.qty <= +i.reorder ? 'low' : 'ok' }],
      acts: i => canEdit('inventory') ? ibtn('stockMove', 'download', 'in|' + i.id, t('Stock in')) + ibtn('stockMove', 'arrow-right', 'out|' + i.id, t('Stock out')) : '',
      form: () => [['name', 'Name', 'text', { req: 1 }], ['category_id', 'Category', 'select', { req: 1, opts: kv('inv_categories') }], ['unit', tb('Unit', 'একক'), 'text', { def: 'pcs' }], ['qty', tb('Opening stock', 'শুরুর স্টক'), 'number'], ['reorder', tb('Re-order level', 'রি-অর্ডার লেভেল'), 'number'], ['cost', tb('Unit cost', 'একক দাম'), 'money'], ['supplier_id', tb('Main supplier', 'সাপ্লায়ার'), 'select', { opts: kv('suppliers') }], ['location', tb('Store location', 'স্টোর'), 'text', { def: 'Main store' }]],
      save: d => { d.category_id = +d.category_id; d.supplier_id = d.supplier_id ? +d.supplier_id : null; return d; },
      del: i => where('stock_moves', m => m.item_id === i.id).length ? tb('Item has stock history and cannot be deleted', 'এই আইটেমের লেনদেন আছে, মোছা যাবে না') : '' });
  } else {
    crudView(box, { key: 'invm', tb: 'stock_moves', mod: 'inventory', title: tb('Stock movements', 'স্টক লেনদেন'), noHead: 1, sort: (a, b) => b.date < a.date ? -1 : b.date > a.date ? 1 : b.id - a.id,
      text: m => ((get('inv_items', m.item_id) || {}).name || '') + ' ' + m.ref + ' ' + m.note + ' ' + ((get('suppliers', m.supplier_id) || {}).name || ''), filters: [{ k: 'type', l: 'Type', opts: [['in', t('Stock in')], ['out', t('Stock out')]] }, { k: 'item_id', l: tb('Item', 'আইটেম'), opts: kv('inv_items') }],
      cols: [{ l: 'Date', r: m => dfmt(m.date), csv: m => m.date }, { l: tb('Item', 'আইটেম'), r: m => '<b>' + h((get('inv_items', m.item_id) || {}).name) + '</b>', csv: m => (get('inv_items', m.item_id) || {}).name }, { l: 'Type', r: m => m.type === 'in' ? badge('Stock in', 'green') : badge('Stock out', 'amber'), csv: m => m.type },
        { l: tb('Qty', 'পরিমাণ'), num: 1, r: m => (m.type === 'in' ? '+' : '−') + m.qty + ' ' + h((get('inv_items', m.item_id) || {}).unit || '') }, { l: tb('Supplier / note', 'সাপ্লায়ার / নোট'), r: m => h(m.supplier_id ? (get('suppliers', m.supplier_id) || {}).name : m.note) + (m.ref ? ' <small class="muted">' + h(m.ref) + '</small>' : '') }, { l: 'Amount', num: 1, r: m => m.type === 'in' ? money(m.qty * m.unit_cost) : '—' }] });
  }
};
GACT.stockMove = id => {
  const [type, iid] = String(id).split('|');
  modal(type === 'in' ? tb('Stock in (purchase)', 'স্টক ইন (কেনা)') : tb('Stock out (issue)', 'স্টক আউট (ব্যবহার)'), fields([['item_id', tb('Item', 'আইটেম'), 'select', { req: 1, opts: kv('inv_items', i => i.name + ' (' + i.qty + ' ' + i.unit + ')'), def: iid }], ['qty', tb('Quantity', 'পরিমাণ'), 'number', { req: 1 }], ['date', 'Date', 'date', { def: today() }],
    ...(type === 'in' ? [['unit_cost', tb('Unit cost', 'একক দাম'), 'money'], ['supplier_id', tb('Supplier', 'সাপ্লায়ার'), 'select', { opts: kv('suppliers') }], ['ref', tb('Invoice / PO no.', 'ইনভয়েস / PO নং'), 'text'], ['paid', tb('Paid to supplier now', 'এখনই সাপ্লায়ারকে পরিশোধ'), 'check']] : [['note', tb('Issued to / reason', 'কাকে / কারণ'), 'select', { req: 1, opts: ['Issued to housekeeping', 'Issued to kitchen', 'Used in rooms', 'Issued to maintenance', 'Damaged / expired'] }]])]), {
    onOpen: f => { if (type === 'in') { const sync = () => { const it = get('inv_items', f.item_id.value); if (it) { f.unit_cost.value = it.cost; if (it.supplier_id) f.supplier_id.value = it.supplier_id; } }; f.item_id.addEventListener('change', sync); sync(); } },
    onOk: d => {
      const it = get('inv_items', d.item_id); if (!(d.qty > 0)) { toast(tb('Enter a quantity', 'পরিমাণ দিন'), 'red'); return false; }
      if (type === 'out' && d.qty > it.qty) { toast(tb('Only ' + it.qty + ' ' + it.unit + ' in stock', 'স্টকে আছে মাত্র ' + it.qty + ' ' + it.unit), 'red'); return false; }
      add('stock_moves', { item_id: it.id, date: d.date || today(), type, qty: d.qty, unit_cost: type === 'in' ? (d.unit_cost || it.cost) : it.cost, supplier_id: type === 'in' && d.supplier_id ? +d.supplier_id : null, ref: d.ref || '', note: type === 'in' ? 'Purchase' : d.note, created_by: ME.id });
      put('inv_items', it.id, { qty: round2(it.qty + (type === 'in' ? d.qty : -d.qty)), cost: type === 'in' && d.unit_cost ? d.unit_cost : it.cost });
      if (type === 'in' && d.paid && d.supplier_id) add('supplier_payments', { supplier_id: +d.supplier_id, date: today(), amount: d.qty * (d.unit_cost || it.cost), method: 'Cash', note: 'Paid on delivery ' + (d.ref || '') });
      logAct('Stock ' + type, it.name + ' ' + d.qty + ' ' + it.unit);
      toast((type === 'in' ? '+' : '−') + d.qty + ' ' + it.unit + ' ' + it.name); refresh();
    }
  });
};

/* ================= SUPPLIERS ================= */
function supLedger(sp) {
  const buys = where('stock_moves', m => m.type === 'in' && m.supplier_id === sp.id).map(m => ({ date: m.date, d: tb('Purchase', 'কেনা') + ': ' + (get('inv_items', m.item_id) || {}).name + ' ' + m.qty + ' ' + ((get('inv_items', m.item_id) || {}).unit || '') + (m.ref ? ' (' + m.ref + ')' : ''), dr: m.qty * m.unit_cost, cr: 0 }));
  const exps = where('expenses', x => x.supplier_id === sp.id).map(x => ({ date: x.date, d: tb('Paid bill', 'বিল পরিশোধ') + ': ' + x.title, dr: x.amount, cr: x.amount }));
  const pays = where('supplier_payments', p => p.supplier_id === sp.id).map(p => ({ date: p.date, d: tb('Payment', 'পেমেন্ট') + ' · ' + p.method + (p.note ? ' · ' + p.note : ''), dr: 0, cr: p.amount }));
  const rows = [...buys, ...exps, ...pays].sort((a, b) => a.date < b.date ? -1 : 1);
  let bal = +sp.opening_due || 0; rows.forEach(r => { bal += r.dr - r.cr; r.bal = bal; });
  return { rows, opening: +sp.opening_due || 0, purchases: sum(buys, r => r.dr) + sum(exps, r => r.dr), paid: sum(pays, r => r.cr) + sum(exps, r => r.cr), due: bal };
}
PAGES.suppliers = el => {
  const sps = all('suppliers'); const L = Object.fromEntries(sps.map(s => [s.id, supLedger(s)]));
  el.innerHTML = '';
  crudView(el, { key: 'sup', tb: 'suppliers', mod: 'suppliers', title: 'Supplier Management', one: tb('Supplier', 'সাপ্লায়ার'), sort: (a, b) => a.name.localeCompare(b.name),
    intro: '<div class="kpis">' + kpi(t('Suppliers'), sps.length, sps.filter(s => s.active).length + ' ' + tb('active', 'সক্রিয়'), 'truck', 'accent') + kpi(tb('Total purchases', 'মোট কেনা'), money(sum(sps, s => L[s.id].purchases)), '', 'packages') + kpi(tb('Total paid', 'মোট পরিশোধ'), money(sum(sps, s => L[s.id].paid)), '', 'cash') + kpi(tb('Total due', 'মোট বাকি'), money(sum(sps, s => Math.max(0, L[s.id].due))), tb('to pay suppliers', 'সাপ্লায়ারদের দিতে হবে'), 'wallet') + '</div>',
    text: s => s.name + ' ' + s.contact_person + ' ' + s.phone + ' ' + s.category, filters: [{ k: 'category', l: 'Category', opts: [...new Set(sps.map(s => s.category))] }, { k: 'due', l: t('Due'), opts: [['1', tb('With dues', 'বাকি আছে')]], fn: s => L[s.id] ? L[s.id].due > 0 : false }],
    cols: [{ l: tb('Supplier', 'সাপ্লায়ার'), r: s => '<b>' + h(s.name) + '</b><br><small class="muted">' + h(s.category) + '</small>', csv: s => s.name }, { l: tb('Contact', 'যোগাযোগ'), r: s => h(s.contact_person) + '<br><small class="muted">' + h(s.phone) + '</small>', csv: s => s.phone },
      ...(sps.some(s => +s.opening_due) ? [{ l: tb('Opening due', 'শুরুর বাকি'), num: 1, r: s => money((L[s.id] || supLedger(s)).opening), csv: s => (L[s.id] || supLedger(s)).opening, tot: rs => money(sum(rs, s => (L[s.id] || supLedger(s)).opening)) }] : []),
      { l: tb('Purchases', 'কেনা'), num: 1, r: s => money((L[s.id] || supLedger(s)).purchases), csv: s => (L[s.id] || supLedger(s)).purchases, tot: rs => money(sum(rs, s => (L[s.id] || supLedger(s)).purchases)) }, { l: 'Paid', num: 1, r: s => money((L[s.id] || supLedger(s)).paid), csv: s => (L[s.id] || supLedger(s)).paid, tot: rs => money(sum(rs, s => (L[s.id] || supLedger(s)).paid)) }, { l: 'Due', num: 1, r: s => { const d = (L[s.id] || supLedger(s)).due; return d > 0 ? '<b class="down">' + money(d) + '</b>' : badge('Clear', 'green'); }, pr: s => money((L[s.id] || supLedger(s)).due), csv: s => (L[s.id] || supLedger(s)).due, tot: rs => money(sum(rs, s => Math.max(0, (L[s.id] || supLedger(s)).due))) }],
    acts: s => ibtn('supView', 'eye', s.id, tb('View ledger', 'লেজার দেখুন')) + ibtn('doc', 'printer', 'stmt-' + s.id, tb('Print statement', 'স্টেটমেন্ট প্রিন্ট')) + ibtn('doc', 'clipboard-list', 'po-' + s.id, tb('Purchase order', 'পারচেজ অর্ডার')) + (canEdit('suppliers') ? ibtn('supPay', 'cash', s.id, tb('Pay', 'পরিশোধ')) : ''),
    form: () => [['name', 'Name', 'text', { req: 1 }], ['category', 'Category', 'text', { req: 1 }], ['contact_person', tb('Contact person', 'যোগাযোগকারী'), 'text'], ['phone', 'Phone', 'tel', { req: 1 }], ['email', 'Email', 'email'], ['opening_due', tb('Opening due', 'শুরুর বাকি'), 'money'], ['address', 'Address', 'text', { col: 'full' }], ['active', tb('Active', 'সক্রিয়'), 'check', { def: 1 }], ['notes', 'Notes', 'textarea', { col: 'full' }]],
    del: s => where('stock_moves', m => m.supplier_id === s.id).length ? tb('Supplier has purchases and cannot be deleted', 'এই সাপ্লায়ার থেকে কেনা আছে, মোছা যাবে না') : '' });
  ACT.supView = id => { const s = get('suppliers', id), l = supLedger(s);
    modal(s.name, '<div class="info mb">' + [[tb('Contact', 'যোগাযোগ'), s.contact_person], ['Phone', s.phone], ['Email', s.email], ['Category', s.category]].map(([a, b]) => '<div><small>' + h(a) + '</small><b>' + h(b || '—') + '</b></div>').join('') + '</div><div class="kpis" style="grid-template-columns:repeat(3,minmax(0,1fr))">' + kpi(tb('Purchases', 'কেনা'), money(l.purchases), l.opening ? tb('+ opening due ', '+ শুরুর বাকি ') + money(l.opening) : '') + kpi('Paid', money(l.paid), '') + kpi('Due', money(l.due), '') + '</div><div class="row mb" style="justify-content:flex-end">' + btn(tb('Print statement', 'স্টেটমেন্ট প্রিন্ট'), 'doc', 'printer', 'sm', 'stmt-' + s.id) + '</div>' +
      table([{ l: 'Date', r: r => r.op ? '' : dfmt(r.date) }, { l: tb('Details', 'বিবরণ'), r: r => h(r.d) }, { l: tb('Bill', 'বিল'), num: 1, r: r => r.dr ? money(r.dr) : '' }, { l: 'Paid', num: 1, r: r => r.cr ? money(r.cr) : '' }, { l: tb('Balance', 'ব্যালেন্স'), num: 1, r: r => money(r.bal) }], l.rows.slice().reverse().concat([{ date: '', d: tb('Opening balance', 'শুরুর ব্যালেন্স'), dr: 0, cr: 0, bal: l.opening, op: 1 }])), { ok: false, wide: 1 }); };
  ACT.supPay = id => { const s = get('suppliers', id), l = supLedger(s);
    modal(tb('Pay supplier', 'সাপ্লায়ারকে পরিশোধ') + ' · ' + s.name, '<div class="sumbox mb"><div class="ln due"><span>' + t('Due') + '</span><b>' + money(Math.max(0, l.due)) + '</b></div></div>' + fields([['amount', 'Amount', 'money', { req: 1, def: Math.max(0, l.due) }], ['method', 'Method', 'select', { req: 1, opts: payMethods() }], ['date', 'Date', 'date', { def: today() }], ['note', 'Note', 'text']]), {
      onOk: d => { if (!(d.amount > 0)) return false; add('supplier_payments', { supplier_id: s.id, date: d.date || today(), amount: d.amount, method: d.method, note: d.note }); logAct('Supplier paid', s.name + ' ' + money(d.amount)); toast(t('Saved')); refresh(); } }); };
};

/* ================= EMPLOYEES ================= */
PAGES.employees = el => {
  const S0 = st('emp', { tab: 'staff' });
  const emps = all('employees');
  el.innerHTML = head(t('Employee Management'), h(tb('Staff profiles, attendance, shifts, salary and leave', 'স্টাফ প্রোফাইল, হাজিরা, শিফট, বেতন আর ছুটি'))) +
    '<div class="kpis">' + kpi(t('Employees'), emps.length, emps.filter(e => e.status === 'Active').length + ' ' + tb('active', 'সক্রিয়'), 'id-badge-2', 'accent') + kpi(tb('Present today', 'আজ উপস্থিত'), where('attendance', a => a.date === today() && a.status === 'P').length, tb('of ', 'মোট ') + emps.filter(e => e.status === 'Active').length, 'check') +
    kpi(tb('On leave', 'ছুটিতে'), where('leaves', l => l.status === 'Approved' && l.from_date <= today() && l.to_date >= today()).length, where('leaves', l => l.status === 'Pending').length + ' ' + tb('requests pending', 'টি আবেদন বাকি'), 'calendar') + kpi(tb('Monthly salary', 'মাসিক বেতন'), money(sum(emps.filter(e => e.status !== 'Resigned'), e => e.salary)), '', 'cash') + '</div>' +
    tabs([['staff', tb('Staff', 'স্টাফ'), emps.length], ['att', t('Attendance')], ['pay', t('Payroll')], ['leave', t('Leave'), where('leaves', l => l.status === 'Pending').length], ['dept', tb('Departments', 'বিভাগ')]], S0.tab, 'empTab');
  ACT.empTab = k => { S0.tab = k; rerender(); };
  const box = document.createElement('div'); el.appendChild(box);
  const ed = canEdit('employees');
  if (S0.tab === 'staff') {
    crudView(box, { key: 'empl', tb: 'employees', mod: 'employees', title: tb('Staff', 'স্টাফ'), one: tb('Employee', 'কর্মচারী'), noHead: 1, sort: (a, b) => a.department_id - b.department_id || b.salary - a.salary, wide: 1,
      text: e => e.name + ' ' + e.code + ' ' + e.designation + ' ' + e.phone, filters: [{ k: 'department_id', l: tb('Department', 'বিভাগ'), opts: kv('departments') }, { k: 'shift', l: tb('Shift', 'শিফট'), opts: ['Morning', 'Evening', 'Night', 'General'] }, { k: 'status', l: 'Status', opts: ['Active', 'On leave', 'Resigned'] }],
      cols: [{ l: 'Name', r: e => '<div class="who">' + avatar(e.name, 'sm') + '<span><b>' + h(e.name) + '</b><small>' + h(e.code) + ' · ' + h(e.designation) + '</small></span></div>', csv: e => e.name }, { l: tb('Department', 'বিভাগ'), r: e => h((get('departments', e.department_id) || {}).name), csv: e => (get('departments', e.department_id) || {}).name },
        { l: 'Phone', k: 'phone' }, { l: tb('Shift', 'শিফট'), k: 'shift' }, { l: tb('Joined', 'যোগদান'), r: e => dfmt(e.join_date), csv: e => e.join_date }, { l: tb('Salary', 'বেতন'), num: 1, r: e => money(e.salary), csv: e => e.salary }, { l: 'Status', r: e => badge(e.status, e.status === 'Active' ? 'green' : e.status === 'On leave' ? 'amber' : 'gray'), csv: e => e.status }],
      form: () => [['name', 'Name', 'text', { req: 1 }], ['code', tb('Employee ID', 'আইডি'), 'text', { req: 1, def: 'EMP' + (101 + all('employees').length) }], ['department_id', tb('Department', 'বিভাগ'), 'select', { req: 1, opts: kv('departments') }], ['designation', tb('Designation', 'পদবি'), 'text', { req: 1 }], ['phone', 'Phone', 'tel', { req: 1 }], ['email', 'Email', 'email'], ['nid', 'NID', 'text'],
        ['join_date', tb('Joining date', 'যোগদানের তারিখ'), 'date', { def: today() }], ['salary', tb('Monthly salary', 'মাসিক বেতন'), 'money', { req: 1 }], ['shift', tb('Shift', 'শিফট'), 'select', { req: 1, opts: ['Morning', 'Evening', 'Night', 'General'] }], ['status', 'Status', 'select', { req: 1, opts: ['Active', 'On leave', 'Resigned'], def: 'Active' }], ['address', 'Address', 'text'], ['notes', 'Notes', 'textarea', { col: 'full' }]],
      save: d => { d.department_id = +d.department_id; return d; } });
  } else if (S0.tab === 'att') {
    const days = [...Array(14)].map((_, i) => addDays(today(), i - 13));
    const active = emps.filter(e => e.status !== 'Resigned');
    const A = {}; all('attendance').forEach(a => A[a.employee_id + '|' + a.date] = a);
    box.innerHTML = '<div class="card"><div class="c-h"><h3>' + h(tb('Last 14 days', 'গত ১৪ দিন')) + '</h3><span class="muted" style="font-size:12.5px">' + h(tb('Tap a box to change: P present, A absent, L leave, H half day', 'ঘরে চাপুন: P উপস্থিত, A অনুপস্থিত, L ছুটি, H হাফ ডে')) + '</span></div><div class="att-grid"><table class="tbl"><thead><tr><th>' + t('Name') + '</th>' + days.map(d => '<th>' + parseD(d).getDate() + '<br><small>' + DOW[parseD(d).getDay()].slice(0, 2) + '</small></th>').join('') + '<th>P</th></tr></thead><tbody>' +
      active.map(e => '<tr><td class="nm"><b>' + h(e.name) + '</b><br><small class="muted">' + h(e.designation) + '</small></td>' + days.map(d => { const a = A[e.id + '|' + d]; const s = a ? a.status : ''; return '<td><button class="att ' + s + '" data-a="att" data-id="' + e.id + '|' + d + '">' + (s || '·') + '</button></td>'; }).join('') + '<td><b>' + days.filter(d => (A[e.id + '|' + d] || {}).status === 'P').length + '</b></td></tr>').join('') + '</tbody></table></div></div>';
    ACT.att = id => { if (!ed) return; const [eid, d] = id.split('|'); const cyc = { '': 'P', P: 'A', A: 'L', L: 'H', H: '' }; const a = all('attendance').find(x => x.employee_id === +eid && x.date === d); const nx = cyc[a ? a.status : '']; if (a) { if (nx) put('attendance', a.id, { status: nx }); else del('attendance', a.id); } else add('attendance', { employee_id: +eid, date: d, status: nx }); rerender(); };
  } else if (S0.tab === 'pay') {
    const months = [...new Set(all('payroll').map(p => p.month))].sort().reverse();
    const cm = today().slice(0, 7);
    box.innerHTML = '<div class="row between mb"><b>' + h(tb('Salary sheets', 'বেতন শিট')) + '</b>' + (ed ? btn(tb('Run payroll for ', 'বেতন দিন: ') + MON[+cm.slice(5) - 1] + ' ' + cm.slice(0, 4), 'runPay', 'cash', 'pri', cm) : '') + '</div>' +
      months.map(m => { const ps = where('payroll', p => p.month === m); return '<div class="card mb"><div class="c-h"><h3>' + MON[+m.slice(5) - 1] + ' ' + m.slice(0, 4) + '</h3><b class="num">' + money(sum(ps, p => p.net)) + '</b></div>' + table([{ l: 'Name', r: p => h(empName(p.employee_id)) }, { l: tb('Basic', 'মূল'), num: 1, r: p => money(p.basic) }, { l: tb('Bonus', 'বোনাস'), num: 1, r: p => money(p.bonus) }, { l: tb('Deduction', 'কর্তন'), num: 1, r: p => money(p.deduction) }, { l: tb('Net', 'নিট'), num: 1, r: p => '<b>' + money(p.net) + '</b>' }, { l: tb('Paid on', 'পরিশোধ'), r: p => dfmt(p.paid_on) + ' · ' + h(p.method) }, { l: '', cls: 'acts', r: p => ibtn('doc', 'printer', 'slip-' + p.id, tb('Salary slip', 'বেতন স্লিপ')) }], ps) + '</div>'; }).join('');
    ACT.runPay = m => { if (where('payroll', p => p.month === m).length) { toast(tb('Payroll for this month is already done', 'এই মাসের বেতন দেওয়া হয়ে গেছে'), 'red'); return; }
      const act = emps.filter(e => e.status !== 'Resigned'); const tot = sum(act, e => e.salary);
      modal(tb('Run payroll', 'বেতন দিন') + ' · ' + MON[+m.slice(5) - 1], '<p>' + h(tb(act.length + ' employees, total ' + money(tot) + '. Absent days are deducted at salary ÷ 30.', act.length + ' জন, মোট ' + money(tot) + '। অনুপস্থিত দিনের বেতন ÷ ৩০ হারে কাটা হবে।')) + '</p>' + fields([['method', 'Method', 'select', { req: 1, opts: payMethods(), def: 'Bank Transfer' }], ['expense', tb('Also record as expense', 'খরচ হিসেবেও লিখুন'), 'check', { def: 1 }]]), {
        ok: tb('Pay salaries', 'বেতন দিন'), onOk: d => { let net = 0; act.forEach(e => { const ab = where('attendance', a => a.employee_id === e.id && a.date.slice(0, 7) === m && a.status === 'A').length; const ded = Math.round(e.salary / 30 * ab); net += e.salary - ded; add('payroll', { employee_id: e.id, month: m, basic: e.salary, bonus: 0, deduction: ded, net: e.salary - ded, paid_on: today(), method: d.method, note: ab ? ab + ' day(s) absent' : '' }); });
          if (d.expense) add('expenses', { date: today(), category_id: 4, title: 'Staff salary ' + MON[+m.slice(5) - 1], amount: net, method: d.method, supplier_id: null, ref: '', note: '', created_by: ME.id });
          logAct('Payroll run', m + ' ' + money(net)); toast(tb('Salaries paid: ', 'বেতন দেওয়া হয়েছে: ') + money(net)); rerender(); } }); };
  } else if (S0.tab === 'leave') {
    crudView(box, { key: 'lv', tb: 'leaves', mod: 'employees', title: t('Leave'), one: tb('Leave request', 'ছুটির আবেদন'), noHead: 1, text: l => empName(l.employee_id) + ' ' + l.type + ' ' + l.reason, filters: [{ k: 'status', l: 'Status', opts: ['Pending', 'Approved', 'Rejected'] }],
      cols: [{ l: 'Name', r: l => '<b>' + h(empName(l.employee_id)) + '</b>' }, { l: 'Type', k: 'type' }, { l: 'From', r: l => dfmt(l.from_date) }, { l: 'To', r: l => dfmt(l.to_date) }, { l: tb('Days', 'দিন'), num: 1, r: l => diffDays(l.from_date, l.to_date) + 1 }, { l: tb('Reason', 'কারণ'), k: 'reason' }, { l: 'Status', r: l => badge(l.status, l.status === 'Approved' ? 'green' : l.status === 'Pending' ? 'amber' : 'red') }],
      acts: l => ed && l.status === 'Pending' ? btn(tb('Approve', 'অনুমোদন'), 'lvSet', 'check', 'sm green', l.id + '|Approved') + ' ' + btn(tb('Reject', 'বাতিল'), 'lvSet', '', 'sm red', l.id + '|Rejected') : '',
      form: () => [['employee_id', tb('Employee', 'কর্মচারী'), 'select', { req: 1, opts: kv('employees') }], ['type', 'Type', 'select', { req: 1, opts: ['Casual leave', 'Sick leave', 'Annual leave', 'Unpaid leave'] }], ['from_date', 'From', 'date', { req: 1 }], ['to_date', 'To', 'date', { req: 1 }], ['reason', tb('Reason', 'কারণ'), 'text', { col: 'full' }], ['status', 'Status', 'select', { req: 1, opts: ['Pending', 'Approved', 'Rejected'], def: 'Pending' }]],
      save: d => { d.employee_id = +d.employee_id; if (d.to_date < d.from_date) { toast(tb('End date is before start date', 'শেষ তারিখ শুরুর আগে'), 'red'); return false; } return d; } });
    ACT.lvSet = id => { const [lid, s] = id.split('|'); const l = put('leaves', +lid, { status: s }); if (s === 'Approved') for (let d = l.from_date; d <= l.to_date && d <= today(); d = addDays(d, 1)) { const a = all('attendance').find(x => x.employee_id === l.employee_id && x.date === d); if (a) put('attendance', a.id, { status: 'L' }); else add('attendance', { employee_id: l.employee_id, date: d, status: 'L' }); } logAct('Leave ' + s, empName(l.employee_id)); toast(t('Saved')); refresh(); };
  } else {
    crudView(box, { key: 'dept', tb: 'departments', mod: 'employees', title: tb('Departments', 'বিভাগ'), one: tb('Department', 'বিভাগ'), noHead: 1, sort: (a, b) => a.id - b.id,
      cols: [{ l: 'Name', r: d => '<b>' + h(d.name) + '</b>' }, { l: t('Employees'), num: 1, r: d => where('employees', e => e.department_id === d.id).length }, { l: tb('Monthly salary', 'মাসিক বেতন'), num: 1, r: d => money(sum(where('employees', e => e.department_id === d.id), e => e.salary)) }],
      form: () => [['name', 'Name', 'text', { req: 1, col: 'full' }]], del: d => where('employees', e => e.department_id === d.id).length ? tb('Department has employees', 'এই বিভাগে কর্মচারী আছে') : '' });
  }
};
