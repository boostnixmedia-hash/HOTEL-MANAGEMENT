/* Hotel Management System - demo core: helpers, data store, auth, layout, UI kit */
'use strict';
const VERSION = '1.6.2';
const PAGES = {};
let CUR = 'dashboard';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const ASSET = (document.documentElement.dataset.base || '');
const A = p => (!p || /^(data:|https?:|\/|blob:)/.test(p)) ? p : ASSET + p;
const cssv = (n, d) => (getComputedStyle(document.documentElement).getPropertyValue(n) || '').trim() || d;
const h = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FRAMED = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();

/* ---------- dates & money ---------- */
const pad = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseD = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
const today = () => ymd(new Date());
const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 864e5);
const nights = (a, b) => Math.max(1, diffDays(a, b));
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dfmt = s => { if (!s) return '—'; const d = parseD(s); return pad(d.getDate()) + ' ' + MON[d.getMonth()] + ' ' + d.getFullYear(); };
const dshort = s => { const d = parseD(s); return pad(d.getDate()) + ' ' + MON[d.getMonth()]; };
const nowStamp = () => { const d = new Date(); return ymd(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
/* currency: always 'BDT 8,584' (the owner does not want the taka sign anywhere) */
const CURR = () => { const c = S().currency; return (c && c !== '৳' && c !== 'BDT') ? c : 'BDT\u00a0'; };
const money = (n, sym = true) => { n = Math.round((+n || 0) * 100) / 100; const neg = n < 0; const s = Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 }); return (neg ? '-' : '') + (sym ? CURR() : '') + s; };
const round2 = n => Math.round((+n || 0) * 100) / 100;

/* ---------- language ---------- */
let LANG = 'en';
try { LANG = sessionStorage.getItem('hms-lang') || 'en'; } catch (e) {} /* every new visit starts in English */
const BN = {
  'Dashboard': 'ড্যাশবোর্ড', 'Room Management': 'রুম ম্যানেজমেন্ট', 'Room Categories': 'রুম ক্যাটাগরি', 'Booking & Reservation': 'বুকিং ও রিজার্ভেশন', 'Guest Management': 'গেস্ট ম্যানেজমেন্ট',
  'Check-in / Check-out': 'চেক-ইন / চেক-আউট', 'Billing & Invoice': 'বিল ও ইনভয়েস', 'Payment Management': 'পেমেন্ট ম্যানেজমেন্ট', 'Restaurant Management': 'রেস্টুরেন্ট ম্যানেজমেন্ট', 'Housekeeping': 'হাউসকিপিং',
  'Employee Management': 'কর্মচারী ম্যানেজমেন্ট', 'Expenses Management': 'খরচ ম্যানেজমেন্ট', 'Inventory Management': 'ইনভেন্টরি ম্যানেজমেন্ট', 'Supplier Management': 'সাপ্লায়ার ম্যানেজমেন্ট', 'Reports & Analytics': 'রিপোর্ট ও অ্যানালিটিক্স',
  'User & Role Management': 'ইউজার ও রোল', 'Settings': 'সেটিংস', 'Front office': 'ফ্রন্ট অফিস', 'Finance': 'হিসাব', 'Operations': 'অপারেশন', 'Admin': 'অ্যাডমিন',
  'Search': 'খুঁজুন', 'Save': 'সেভ করুন', 'Cancel': 'বাতিল', 'Delete': 'মুছুন', 'Edit': 'এডিট', 'View': 'দেখুন', 'Add new': 'নতুন যোগ', 'Back': 'ফিরে যান', 'Print': 'প্রিন্ট', 'Export CSV': 'CSV', 'Actions': 'অ্যাকশন',
  'Status': 'অবস্থা', 'Date': 'তারিখ', 'Amount': 'টাকা', 'Total': 'মোট', 'Name': 'নাম', 'Phone': 'ফোন', 'Email': 'ইমেইল', 'Address': 'ঠিকানা', 'Notes': 'নোট', 'Method': 'মাধ্যম', 'Category': 'ক্যাটাগরি', 'Type': 'ধরন',
  'Room': 'রুম', 'Guest': 'গেস্ট', 'New booking': 'নতুন বুকিং', 'Walk-in': 'ওয়াক-ইন', 'Check in': 'চেক-ইন', 'Check out': 'চেক-আউট', 'Arrivals': 'আজ আসবেন', 'Departures': 'আজ যাবেন', 'In-house': 'হোটেলে আছেন',
  'Occupancy': 'অকুপেন্সি', 'Revenue': 'আয়', 'Today': 'আজ', 'Vacant': 'খালি', 'Available': 'খালি', 'Maintenance': 'মেরামত চলছে', 'Occupied': 'ভর্তি', 'Arriving': 'আসছেন', 'Due out': 'আজ যাবেন', 'Out of order': 'বন্ধ', 'Clean': 'পরিষ্কার', 'Dirty': 'অপরিষ্কার', 'Inspected': 'চেকড',
  'Pending': 'পেন্ডিং', 'Confirmed': 'কনফার্মড', 'Checked in': 'চেক-ইন হয়েছে', 'Checked out': 'চেক-আউট হয়েছে', 'Cancelled': 'বাতিল', 'No show': 'আসেননি', 'Logout': 'লগআউট', 'Sign in': 'লগইন করুন',
  'Username': 'ইউজারনেম', 'Password': 'পাসওয়ার্ড', 'Quick actions': 'দ্রুত কাজ', 'Room status': 'রুমের অবস্থা', 'Recent bookings': 'সাম্প্রতিক বুকিং', 'View all': 'সব দেখুন', 'Balance due': 'বাকি', 'Paid': 'পরিশোধিত', 'Due': 'বাকি',
  'Payments': 'পেমেন্ট', 'Charges': 'চার্জ', 'Invoice': 'ইনভয়েস', 'Take payment': 'পেমেন্ট নিন', 'Add charge': 'চার্জ যোগ', 'Nights': 'রাত', 'Rate': 'ভাড়া', 'Adults': 'বড়', 'Children': 'শিশু', 'Source': 'সোর্স', 'Discount': 'ছাড়',
  'Subtotal': 'সাবটোটাল', 'Service charge': 'সার্ভিস চার্জ', 'VAT': 'ভ্যাট', 'Grand total': 'সর্বমোট', 'Expenses': 'খরচ', 'Profit': 'লাভ', 'Low stock': 'স্টক কম', 'Open orders': 'চলমান অর্ডার', 'No records found': 'কিছু পাওয়া যায়নি',
  'Saved': 'সেভ হয়েছে', 'Deleted': 'মুছে ফেলা হয়েছে', 'Are you sure?': 'আপনি কি নিশ্চিত?', 'Calendar': 'ক্যালেন্ডার', 'List': 'তালিকা', 'All': 'সব', 'Floor': 'ফ্লোর', 'Rooms': 'রুম', 'Guests': 'গেস্ট', 'Employees': 'কর্মচারী',
  'Attendance': 'হাজিরা', 'Payroll': 'বেতন', 'Leave': 'ছুটি', 'Items': 'আইটেম', 'Stock in': 'স্টক ইন', 'Stock out': 'স্টক আউট', 'Menu': 'মেনু', 'Orders': 'অর্ডার', 'Tables': 'টেবিল', 'New order': 'নতুন অর্ডার', 'Add expense': 'খরচ যোগ',
  'Users': 'ইউজার', 'Roles & permissions': 'রোল ও অনুমতি', 'Activity log': 'কার্যক্রম', 'Backup & restore': 'ব্যাকআপ ও রিস্টোর', 'Hotel profile': 'হোটেলের তথ্য', 'Tax & invoice': 'ট্যাক্স ও ইনভয়েস', 'Close': 'বন্ধ',
  'Tasks': 'কাজ', 'Lost & found': 'হারানো-প্রাপ্তি', 'Purchases': 'কেনাকাটা', 'Suppliers': 'সাপ্লায়ার', 'From': 'থেকে', 'To': 'পর্যন্ত', 'Kitchen': 'কিচেন', 'Settle bill': 'বিল মেটান', 'Room change': 'রুম বদল',
  'Extend stay': 'সময় বাড়ান', 'Late check-out': 'লেট চেক-আউট', 'Overview': 'সারসংক্ষেপ', 'Notifications': 'নোটিফিকেশন', 'More': 'আরও', 'Booking': 'বুকিং', 'Restaurant': 'রেস্টুরেন্ট', 'Check-in': 'চেক-ইন', 'Check-out': 'চেক-আউট',
};
const t = s => LANG === 'bn' && (!BN_LIGHT || BN_FULL) ? (BN[s] || s) : s;
/* BN_LIGHT (public website only): the Bangla version is mostly English, with Bangla kept for the booking steps (owner, 29 Dec).
   Set BN_LIGHT = false in site/site.js to bring the full Bangla website back. The staff app is not affected. */
let BN_LIGHT = false, BN_FULL = false;
const tb = (en, bn) => LANG === 'bn' ? (BN_LIGHT && !BN_FULL ? en : bn) : LANG === 'en' ? en : xlate(en);
function xlate(en) {
  const d = (window.XL || {})[LANG]; if (!d) return en; if (d[en] != null) return d[en];
  for (const k in d) { if (k.indexOf('{1}') < 0) continue; const re = d['\u0000re' + k] || (d['\u0000re' + k] = new RegExp('^' + k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d)\}/g, '(.+?)') + '$')); const m = en.match(re); if (m) return d[k].replace(/\{(\d)\}/g, (x, i) => m[+i]); }
  return en;
}
const nightsTxt = n => n + ' ' + (LANG === 'bn' && (!BN_LIGHT || BN_FULL) ? 'রাত' : n === 1 ? 'night' : 'nights');

/* ---------- data store (browser storage, demo only) ---------- */
const KEY = 'hms-northmere-v1';
const SEED_V = 2;
let DB = null;
const TABLES = ['settings', 'roles', 'users', 'room_types', 'seasons', 'rooms', 'guests', 'bookings', 'charges', 'payments', 'menu_categories', 'menu_items', 'tables', 'orders', 'hk_tasks', 'lost_found', 'departments', 'employees', 'attendance', 'leaves', 'payroll', 'expense_categories', 'expenses', 'suppliers', 'supplier_payments', 'inv_categories', 'inv_items', 'stock_moves', 'activity'];
const DATE_FIELDS = ['date', 'check_in', 'check_out', 'actual_in', 'actual_out', 'created', 'closed', 'done_at', 'join_date', 'from_date', 'to_date', 'paid_on', 'start_date', 'end_date', 'last_login'];
function saveDB() { try { localStorage.setItem(KEY, JSON.stringify(DB)); } catch (e) {} }
function loadDB() {
  try { const s = localStorage.getItem(KEY); if (s) DB = JSON.parse(s); } catch (e) { DB = null; }
  /* untouched sample data is refreshed when the sample set changes (SEED_V); a visitor's own changes are kept */
  if (!DB || !DB.v || (!DB.touched && DB.sv !== SEED_V)) { DB = seedDB(); DB.sv = SEED_V; saveDB(); return; }
  // keep the demo "live": move all dates forward to today if the data is untouched
  const gap = diffDays(DB.seeded, today());
  if (gap > 0 && !DB.touched) { shiftDates(gap); DB.seeded = today(); saveDB(); }
}
function shiftDates(n) {
  for (const tb of TABLES) for (const r of (DB.t[tb] || [])) for (const f of DATE_FIELDS) if (r[f] && /^\d{4}-\d\d-\d\d/.test(r[f])) r[f] = addDays(r[f].slice(0, 10), n) + r[f].slice(10);
  for (const r of DB.t.payroll || []) if (r.month) { const d = parseD(r.month + '-01'); d.setDate(d.getDate() + n); r.month = ymd(d).slice(0, 7); }
}
const all = tb => DB.t[tb] || (DB.t[tb] = []);
const get = (tb, id) => all(tb).find(r => r.id === +id) || null;
const where = (tb, fn) => all(tb).filter(fn);
function add(tb, o) { DB.seq[tb] = (DB.seq[tb] || all(tb).reduce((m, r) => Math.max(m, r.id), 0)) + 1; const r = { id: DB.seq[tb], ...o }; all(tb).push(r); DB.touched = 1; saveDB(); return r; }
function put(tb, id, patch) { const r = get(tb, id); if (r) Object.assign(r, patch); DB.touched = 1; saveDB(); return r; }
function del(tb, id) { DB.t[tb] = all(tb).filter(r => r.id !== +id); DB.touched = 1; saveDB(); }
const S = () => (DB && DB.t.settings[0]) || {};
const sum = (arr, fn) => arr.reduce((a, r) => a + (+fn(r) || 0), 0);
function nextCode(prefix, tb) { let n = all(tb).length + 1, c; do { c = prefix + String(n).padStart(5, '0'); n++; } while (all(tb).some(r => r.code === c)); return c; }
function logAct(action, detail = '') { if (!DB) return; all('activity').unshift({ id: (DB.seq.activity = (DB.seq.activity || 0) + 1), user_id: ME ? ME.id : null, action, detail, created: nowStamp() }); if (DB.t.activity.length > 400) DB.t.activity.length = 400; saveDB(); }

/* ---------- modules & permissions ---------- */
const MODULES = [
  ['dashboard', 'Dashboard', 'layout-dashboard'],
  ['rooms', 'Room Management', 'bed'],
  ['room_types', 'Room Categories', 'category'],
  ['bookings', 'Booking & Reservation', 'calendar-event'],
  ['guests', 'Guest Management', 'users'],
  ['frontdesk', 'Check-in / Check-out', 'door-enter'],
  ['billing', 'Billing & Invoice', 'file-invoice'],
  ['payments', 'Payment Management', 'credit-card'],
  ['restaurant', 'Restaurant Management', 'tools-kitchen-2'],
  ['housekeeping', 'Housekeeping', 'spray'],
  ['employees', 'Employee Management', 'id-badge-2'],
  ['expenses', 'Expenses Management', 'receipt'],
  ['inventory', 'Inventory Management', 'packages'],
  ['suppliers', 'Supplier Management', 'truck'],
  ['reports', 'Reports & Analytics', 'chart-bar'],
  ['users', 'User & Role Management', 'shield-lock'],
  ['settings', 'Settings', 'settings'],
];
const MOD = Object.fromEntries(MODULES.map(m => [m[0], m]));
let ME = null;
function role() { return ME ? get('roles', ME.role_id) : null; }
function perm(m) { const r = role(); if (!r) return 0; if (r.locked) return 2; return +(r.perms || {})[m] || 0; }
const can = m => perm(m) >= 1;
const canEdit = m => perm(m) >= 2;

/* ---------- password hashing (SHA-256 with salt) ---------- */
async function hashPw(pw, salt) {
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pw)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
  catch (e) { let x = 5381; for (const c of salt + pw) x = ((x << 5) + x + c.charCodeAt(0)) | 0; return 'f' + (x >>> 0).toString(16); }
}

/* ---------- folio maths ---------- */
function folio(b) {
  if (typeof b !== 'object') b = get('bookings', b);
  if (!b) return null;
  const n = nights(b.check_in, b.check_out);
  const room = n * (+b.rate || 0) + (+b.late_fee || 0);
  const charges = where('charges', c => c.booking_id === b.id).sort((a, c) => a.date < c.date ? -1 : 1);
  const extra = sum(charges, c => c.qty * c.amount);
  const sub = room + extra, disc = +b.discount || 0, base = Math.max(0, sub - disc);
  const scp = +S().service_charge || 0, vatp = +S().vat || 0;
  const sc = Math.round(base * scp / 100), vat = Math.round((base + sc) * vatp / 100), total = round2(base + sc + vat);
  const pays = where('payments', p => p.booking_id === b.id);
  const paid = sum(pays, p => p.kind === 'refund' ? -p.amount : p.amount);
  return { b, n, room, charges, extra, sub, disc, base, sc, vat, scp, vatp, total, pays, paid, due: round2(total - paid) };
}
function roomFree(roomId, a, z, except = 0) { return !all('bookings').some(b => b.room_id === +roomId && b.id !== +except && ['pending', 'confirmed', 'checked_in'].includes(b.status) && b.check_in < z && b.check_out > a); }
function freeRooms(a, z, type = 0, except = 0) { return all('rooms').filter(r => !r.block && (!type || r.type_id === +type) && roomFree(r.id, a, z, except)).sort((x, y) => x.number.localeCompare(y.number, 'en', { numeric: true })); }
function rateFor(typeId, date) {
  const tp = get('room_types', typeId); if (!tp) return 0;
  const s = all('seasons').find(s => s.type_id === tp.id && s.start_date <= date && s.end_date >= date);
  if (s) return +s.rate;
  const dw = parseD(date).getDay();
  return (dw === 5 || dw === 6) && +tp.weekend_rate ? +tp.weekend_rate : +tp.base_rate;
}
function roomState(r) {
  const td = today();
  if (r.block) return { s: 'blocked' };
  const inh = all('bookings').find(b => b.room_id === r.id && b.status === 'checked_in');
  if (inh) return { s: inh.check_out <= td ? 'due_out' : 'occupied', b: inh };
  const arr = all('bookings').find(b => b.room_id === r.id && ['confirmed', 'pending'].includes(b.status) && b.check_in === td);
  if (arr) return { s: 'arriving', b: arr };
  return { s: 'vacant' };
}
const ROOM_STATE = { vacant: ['Available', 'green'], occupied: ['Occupied', 'blue'], arriving: ['Arriving', 'amber'], due_out: ['Due out', 'violet'], blocked: ['Maintenance', 'gray'] };
const BSTATUS = { pending: ['Pending', 'amber'], confirmed: ['Confirmed', 'blue'], checked_in: ['Checked in', 'green'], checked_out: ['Checked out', 'gray'], cancelled: ['Cancelled', 'red'], no_show: ['No show', 'red'] };
const HK = { clean: ['Clean', 'green'], dirty: ['Dirty', 'red'], inspected: ['Inspected', 'blue'] };
const badge = (txt, tone = 'gray') => '<span class="badge b-' + tone + '">' + h(t(txt)) + '</span>';
const sBadge = s => { const x = BSTATUS[s] || [s, 'gray']; return badge(x[0], x[1]); };
const guestName = id => (get('guests', id) || {}).name || '—';
const roomNo = id => (get('rooms', id) || {}).number || '—';
const typeName = id => (get('room_types', id) || {}).name || '—';
const userName = id => (get('users', id) || {}).name || '—';
const empName = id => (get('employees', id) || {}).name || '—';
const list = s => String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const payMethods = () => list(S().pay_methods);
const sources = () => list(S().sources);
function avatar(name, cls = '') { let x = 0; for (const c of name || '') x = (x * 31 + c.charCodeAt(0)) % 360; const p = String(name || '?').trim().split(/\s+/); return '<span class="av ' + cls + '" style="--hue:' + x + '">' + h(((p[0] || '')[0] || '') + ((p[1] || '')[0] || '')).toUpperCase() + '</span>'; }

/* ---------- UI kit ---------- */
let ACT = {};               // click actions for the current view: data-a="name"
const GACT = {};            // global actions
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (el) { const fn = ACT[el.dataset.a] || GACT[el.dataset.a]; if (fn) { e.preventDefault(); fn(el.dataset.id, el, e); } return; }
  if (!e.target.closest('.dd')) $$('.dd.open').forEach(d => d.classList.remove('open'));
});
function toast(msg, tone = 'green') {
  const w = $('#toasts'); const el = document.createElement('div');
  el.className = 'toast t-' + tone; el.innerHTML = icon(tone === 'red' ? 'alert-triangle' : 'check', 18) + '<span></span>';
  el.querySelector('span').textContent = msg; w.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100);
}
function modal(title, body, opt = {}) {
  closeModal();
  const m = document.createElement('div'); m.className = 'modal-bg'; m.id = 'modal';
  m.innerHTML = '<div class="modal ' + (opt.wide ? 'wide' : '') + (opt.cls ? ' ' + opt.cls : '') + '" role="dialog" aria-modal="true"><div class="m-h"><h3>' + h(title) + '</h3><button class="icon-btn" data-close aria-label="Close">' + icon('x') + '</button></div>' +
    '<form class="m-b" novalidate>' + body + (opt.ok === false ? '' : '<div class="m-f">' + (opt.extra || '') + (opt.noCancel ? '' : '<button type="button" class="btn ghost" data-close>' + t('Cancel') + '</button>') + '<button class="btn pri" type="submit">' + h(opt.ok || t('Save')) + '</button></div>') + '</form></div>';
  document.body.appendChild(m); document.body.classList.add('noscroll');
  try { if (!(history.state && history.state.m)) history.pushState({ m: 1 }, ''); } catch (e) {}
  if (opt.steps && isPhone()) stepify(m, opt);
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) closeModal(); });
  const f = m.querySelector('form');
  f.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...f.querySelectorAll('[required]')].find(i => !String(i.value).trim());
    if (bad) { bad.focus(); bad.classList.add('err'); toast(tb('Please fill the required fields', 'প্রয়োজনীয় ঘরগুলো পূরণ করুন'), 'red'); return; }
    if (opt.onOk && opt.onOk(formData(f), f) !== false) closeModal();
  });
  setTimeout(() => { const i = f.querySelector('input:not([type=hidden]),select,textarea'); if (i && !opt.nofocus && matchMedia('(min-width:700px)').matches) i.focus(); }, 30);
  if (opt.onOpen) opt.onOpen(f, m);
  return m;
}
const isPhone = () => matchMedia('(max-width:760px)').matches;
function closeModal(fromPop) {
  const m = $('#modal'); if (m) m.remove(); document.body.classList.remove('noscroll');
  if (!fromPop) try { if (history.state && history.state.m) { history.replaceState({ stale: 1 }, ''); } } catch (e) {}
}
/* phone Back button: close the open popup first, then go to the previous page */
window.addEventListener('popstate', () => {
  if ($('#modal')) { closeModal(true); return; }
  if ($('.cart.open') && ACT.cartClose) { ACT.cartClose(1); return; }
  if (history.state && history.state.stale) { history.back(); return; }
});
/* long forms become 2-3 short steps on a phone: every .sec-t heading starts a step */
function stepify(m, opt) {
  const grid = m.querySelector('.m-b > .grid-f'); if (!grid) return;
  const kids = [...grid.children]; const groups = []; let cur = null;
  kids.forEach(k => { if (k.classList.contains('sec-t') || !cur) { cur = []; groups.push(cur); } cur.push(k); });
  if (groups.length < 2) return;
  groups.forEach((g, i) => g.forEach(k => k.dataset.step = i));
  const sub = m.querySelector('.m-f button[type=submit]'), finalLabel = sub.textContent;
  const bar = document.createElement('div'); bar.className = 'steps-bar'; bar.innerHTML = groups.map((g, i) => '<i data-i="' + i + '">' + (i + 1) + '<span>' + h((g[0].classList.contains('sec-t') ? g[0].textContent : '') || '') + '</span></i>').join('');
  m.querySelector('.m-b').prepend(bar);
  const back = document.createElement('button'); back.type = 'button'; back.className = 'btn ghost'; back.textContent = tb('Back', 'পেছনে');
  sub.before(back);
  let step = 0;
  const show = () => {
    kids.forEach(k => k.classList.toggle('st-hide', +k.dataset.step !== step));
    $$('i', bar).forEach(x => { x.classList.toggle('on', +x.dataset.i === step); x.classList.toggle('done', +x.dataset.i < step); });
    back.style.display = step ? '' : 'none'; const cancel = m.querySelector('.m-f [data-close]'); if (cancel) cancel.style.display = step ? 'none' : '';
    sub.textContent = step < groups.length - 1 ? tb('Next', 'পরের ধাপ') : finalLabel; m.querySelector('.m-b').scrollTop = 0;
  };
  back.addEventListener('click', () => { step--; show(); });
  m.querySelector('form').addEventListener('submit', e => {
    if (step >= groups.length - 1) return;
    e.stopImmediatePropagation(); e.preventDefault();
    const bad = groups[step].flatMap(k => k.matches('[required]') ? [k] : [...k.querySelectorAll('[required]')]).find(i => !String(i.value).trim());
    if (bad) { bad.focus(); bad.classList.add('err'); toast(tb('Please fill the required fields', 'প্রয়োজনীয় ঘরগুলো পূরণ করুন'), 'red'); return; }
    if (opt.stepCheck && opt.stepCheck(step, m.querySelector('form')) === false) return;
    step++; show();
  }, true);
  show();
}
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeModal();
  if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { const g = $('#gq'); if (g) { e.preventDefault(); g.focus(); } }
});
function ask(msg, okLabel) {
  return new Promise(res => { modal(t('Are you sure?'), '<p class="ask">' + h(msg) + '</p>', { ok: okLabel || t('Delete'), cls: 'sm', onOk: () => { res(true); } }); const m = $('#modal'); m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-close]')) res(false); }); });
}
function formData(f) { const o = {}; for (const el of f.elements) { if (!el.name) continue; if (el.type === 'checkbox') o[el.name] = el.checked ? 1 : 0; else if (el.type === 'number') o[el.name] = el.value === '' ? 0 : +el.value; else o[el.name] = el.value.trim(); } return o; }
function opts(o, sel, blank) { let s = blank ? '<option value="">' + h(blank === true ? tb('— Select —', '— বেছে নিন —') : blank) + '</option>' : ''; const arr = Array.isArray(o) ? o.map(x => Array.isArray(x) ? x : [x, x]) : Object.entries(o); for (const [k, v] of arr) s += '<option value="' + h(k) + '"' + (String(k) === String(sel ?? '') ? ' selected' : '') + '>' + h(v) + '</option>'; return s; }
const kv = (tb, label = 'name', filter) => (filter ? where(tb, filter) : all(tb)).map(r => [r.id, typeof label === 'function' ? label(r) : r[label]]);
/* field: [name, label, type, {opts, req, col, step, ph, help}] */
function fields(defs, v = {}) {
  return '<div class="grid-f">' + defs.map(([n, l, type = 'text', o = {}]) => {
    const val = v[n] ?? o.def ?? '', req = o.req ? ' required' : '', col = o.col || 'half', ph = o.ph ? ' placeholder="' + h(o.ph) + '"' : '';
    if (type === 'check') return '<label class="fld chk c-' + col + '"><input type="checkbox" name="' + n + '"' + (val ? ' checked' : '') + '><span>' + h(t(l)) + '</span></label>';
    if (type === 'hidden') return '<input type="hidden" name="' + n + '" value="' + h(val) + '">';
    if (type === 'html') return '<div class="c-' + col + '">' + l + '</div>';
    if (type === 'photo') { const cur = val || (o.opts && o.opts[0] && o.opts[0][0]) || '';
      return '<div class="fld c-full photo-f"><span>' + h(t(l)) + '</span><div class="pf"><img class="pf-prev" src="' + h(A(cur)) + '" alt=""><div class="pf-r"><label class="btn sm">' + icon('upload', 16) + '<span>' + h(tb('Upload photo', 'ছবি আপলোড')) + '</span><input type="file" accept="image/*" hidden data-photo="' + n + '"></label><small class="muted">' + h(tb('Or pick one of the hotel photos:', 'অথবা হোটেলের একটি ছবি বেছে নিন:')) + '</small><div class="pf-th">' + (o.opts || []).map(([v, lb]) => '<button type="button" class="' + (v === cur ? 'on' : '') + '" data-pick="' + n + '" data-v="' + h(v) + '" title="' + h(lb) + '"><img src="' + h(A(v)) + '" alt="' + h(lb) + '" loading="lazy"></button>').join('') + '</div></div></div><input type="hidden" name="' + n + '" value="' + h(cur) + '"></div>'; }
    let inp;
    if (type === 'select') inp = '<select name="' + n + '" id="f-' + n + '"' + req + '>' + opts(o.opts || [], val, o.req ? false : (o.blank ?? true)) + '</select>';
    else if (type === 'textarea') inp = '<textarea name="' + n + '" id="f-' + n + '" rows="' + (o.rows || 3) + '"' + req + ph + '>' + h(val) + '</textarea>';
    else inp = '<input type="' + (type === 'money' ? 'number' : type) + '" name="' + n + '" id="f-' + n + '" value="' + h(val) + '"' + (type === 'money' ? ' step="0.01" min="0"' : type === 'number' ? ' step="' + (o.step || 'any') + '"' : '') + req + ph + (o.ro ? ' readonly' : '') + '>';
    return '<label class="fld c-' + col + '"><span>' + h(t(l)) + (o.req ? ' <i class="req">*</i>' : '') + '</span>' + inp + (o.help ? '<small>' + h(o.help) + '</small>' : '') + '</label>';
  }).join('') + '</div>';
}
/* table: cols [{l, k, r(row), cls, num}] */
function table(cols, rows, opt = {}) {
  if (!rows.length) return '<div class="empty">' + icon(opt.emptyIcon || 'inbox', 36) + '<p>' + h(opt.empty || t('No records found')) + '</p>' + (opt.emptyAct || '') + '</div>';
  const so = opt.sort; const th = (c, i) => so && i < so.n ? '<th class="' + (c.num ? 'r ' : '') + 'sortable' + (so.i === i ? ' on' : '') + '"><button data-a="' + so.act + '" data-id="' + i + '">' + h(t(c.l)) + '<i>' + (so.i === i ? (so.d > 0 ? '▲' : '▼') : '↕') + '</i></button></th>' : '<th class="' + (c.num ? 'r' : '') + '">' + h(t(c.l)) + '</th>';
  return '<div class="tw"><table class="tbl stack"><thead><tr>' + cols.map(th).join('') + '</tr></thead><tbody>' +
    rows.map(r => '<tr' + (opt.rowAttr ? opt.rowAttr(r) : '') + '>' + cols.map((c, i) => '<td data-l="' + h(t(c.l)) + '" class="' + (c.num ? 'r num' : '') + (c.cls ? ' ' + c.cls : '') + ((c.mh || (i >= 3 && !c.num && c.cls !== 'acts' && !c.m)) ? ' mh' : '') + '">' + (c.r ? c.r(r) : h(r[c.k] ?? '—')) + '</td>').join('') + '</tr>').join('') + '</tbody>' + (opt.foot ? '<tfoot>' + opt.foot + '</tfoot>' : '') + '</table></div>';
}
function pager(total, page, per, act) {
  const pages = Math.ceil(total / per); if (pages <= 1) return '';
  let s = '<div class="pager">';
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) s += '<button class="' + (i === page ? 'on' : '') + '" data-a="' + act + '" data-id="' + i + '">' + i + '</button>';
  return s + '<span class="muted">' + tb('of ' + pages, 'মোট ' + pages) + '</span></div>';
}
function kpi(label, value, sub, ic, tone = '') { return '<div class="kpi ' + tone + '"><div class="k-top"><span>' + h(label) + '</span>' + (ic ? '<i>' + icon(ic, 18) + '</i>' : '') + '</div><b>' + value + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>'; }
function tabs(items, cur, act) { return '<div class="tabs" role="tablist">' + items.map(([k, l, n]) => '<button class="' + (k === cur ? 'on' : '') + '" data-a="' + act + '" data-id="' + k + '">' + h(t(l)) + (n != null ? '<em>' + n + '</em>' : '') + '</button>').join('') + '</div>'; }
function head(title, sub, actions = '') { return '<div class="ph"><div><h1>' + h(title) + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div><div class="ph-a">' + actions + '</div></div>'; }
const btn = (label, act, ic, cls = '', id = '') => '<button class="btn ' + cls + '" data-a="' + act + '"' + (id !== '' ? ' data-id="' + h(id) + '"' : '') + '>' + (ic ? icon(ic, 18) : '') + '<span>' + h(label) + '</span></button>';
const ibtn = (act, ic, id, title, cls = '') => '<button class="icon-btn sm ' + cls + '" data-a="' + act + '" data-id="' + h(id) + '" title="' + h(title) + '" aria-label="' + h(title) + '">' + icon(ic, 17) + '</button>';

/* CSV / print: only where the browser allows it */
let DL = null;
try { if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { DL = d; }).catch(() => {}); } catch (e) {}
const canExport = () => !FRAMED || !!DL;
async function csv(name, headRow, data) {
  const esc = v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  const text = '\ufeff' + [headRow, ...data].map(r => r.map(esc).join(',')).join('\r\n');
  if (DL) { try { await DL.save({ filename: name, data: text }); return; } catch (e) { toast(tb('Download was not allowed', 'ডাউনলোড অনুমতি পায়নি'), 'red'); return; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
}
const csvBtn = act => canExport() ? btn(t('Export CSV'), act, 'download', 'ghost') : '';
function printNow() { try { window.print(); } catch (e) {} }
const printBtn = () => FRAMED ? '' : btn(t('Print') + ' / PDF', 'print', 'printer', 'pri');
GACT.print = printNow;

/* ---------- charts (SVG, drawn to container width) ---------- */
const CH = [];
function chartBox(id, h0 = 220) { return '<div class="chart" id="' + id + '" style="height:' + h0 + 'px"></div>'; }
function barChart(id, labels, series, opt = {}) { CH.push(() => drawBars(id, labels, series, opt)); }
function drawBars(id, labels, series, opt) {
  const el = document.getElementById(id); if (!el) return;
  const W = el.clientWidth || 600, H = el.clientHeight || 220, L = 46, B = 26, T = 10, R = 8;
  const max = Math.max(1, ...series.flatMap(s => s.data)) * 1.12, n = labels.length, gw = (W - L - R) / n;
  const bw = Math.max(3, Math.min(28, (gw * .7) / series.length));
  let g = '';
  for (let i = 0; i <= 4; i++) { const y = T + (H - T - B) * (1 - i / 4), v = max * i / 4; g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y + '" y2="' + y + '" class="gl"/><text x="' + (L - 6) + '" y="' + (y + 4) + '" class="ax" text-anchor="end">' + (opt.pct ? Math.round(v) + '%' : short(v)) + '</text>'; }
  const every = Math.ceil(n / Math.max(1, Math.floor((W - L) / 46)));
  labels.forEach((lb, i) => {
    const cx = L + gw * i + gw / 2;
    series.forEach((s, j) => {
      const v = s.data[i] || 0, bh = (H - T - B) * v / max, x = cx - (bw * series.length) / 2 + j * bw;
      if (opt.line) return;
      g += '<rect x="' + x.toFixed(1) + '" y="' + (H - B - bh).toFixed(1) + '" width="' + (bw - 2).toFixed(1) + '" height="' + Math.max(0, bh).toFixed(1) + '" rx="3" fill="' + s.color + '"><title>' + h(lb + ': ' + (opt.pct ? Math.round(v) + '%' : money(v))) + '</title></rect>';
    });
    if (i % every === 0) g += '<text x="' + cx + '" y="' + (H - 8) + '" class="ax" text-anchor="middle">' + h(lb) + '</text>';
  });
  if (opt.line) series.forEach(s => {
    const pts = s.data.map((v, i) => [L + gw * i + gw / 2, H - B - (H - T - B) * v / max]);
    g += '<path d="M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + (H - B) + ' L' + pts[0][0].toFixed(1) + ' ' + (H - B) + 'Z" fill="' + s.color + '" opacity=".12"/>';
    g += '<path d="M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L') + '" fill="none" stroke="' + s.color + '" stroke-width="2.4" stroke-linejoin="round"/>';
    pts.forEach((p, i) => { g += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" fill="' + s.color + '"><title>' + h(labels[i] + ': ' + (opt.pct ? Math.round(s.data[i]) + '%' : money(s.data[i]))) + '</title></circle>'; });
  });
  el.innerHTML = '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">' + g + '</svg>' + (series.length > 1 ? '<div class="legend">' + series.map(s => '<span><i style="background:' + s.color + '"></i>' + h(s.name) + '</span>').join('') + '</div>' : '');
}
function short(v) { v = Math.round(v); if (v >= 1e7) return (v / 1e7).toFixed(1) + 'Cr'; if (v >= 1e5) return (v / 1e5).toFixed(1) + 'L'; if (v >= 1e3) return (v / 1e3).toFixed(v >= 1e4 ? 0 : 1) + 'k'; return String(v); }
function donut(items, size = 150) {
  const tot = sum(items, i => i.v) || 1; let a = -Math.PI / 2, s = '';
  const r = size / 2 - 12, c = size / 2;
  for (const it of items) { const ang = it.v / tot * Math.PI * 2; if (it.v <= 0) continue; const a2 = a + ang - 0.0001, big = ang > Math.PI ? 1 : 0;
    s += '<path d="M' + (c + r * Math.cos(a)) + ' ' + (c + r * Math.sin(a)) + ' A' + r + ' ' + r + ' 0 ' + big + ' 1 ' + (c + r * Math.cos(a2)) + ' ' + (c + r * Math.sin(a2)) + '" stroke="' + it.c + '" stroke-width="20" fill="none"><title>' + h(it.l + ': ' + it.v) + '</title></path>'; a += ang; }
  return '<div class="donut"><svg width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '">' + s + '</svg><ul>' + items.map(i => '<li><i style="background:' + i.c + '"></i><span>' + h(i.l) + '</span><b>' + (i.fmt || i.v) + '</b></li>').join('') + '</ul></div>';
}
const PAL = [];
function palFix() { const d = document.documentElement.dataset.theme === 'dark'; PAL.splice(0, PAL.length, ...(d ? ['#f2f2f2', '#b5b5b5', '#8a8a8a', '#6a6a6a', '#d6d6d6', '#9e9e9e', '#555555', '#c4c4c4'] : ['#141414', '#4d4d4d', '#808080', '#b0b0b0', '#2e2e2e', '#666666', '#999999', '#cccccc'])); }
palFix();;
const ro = new ResizeObserver(() => { clearTimeout(ro.t); ro.t = setTimeout(() => CH.forEach(f => f()), 80); });

/* photo field: pick a hotel photo or upload one (shrunk to 1200px so it fits in the browser's storage) */
document.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; const f = b.closest('.photo-f'); f.querySelector('input[type=hidden]').value = b.dataset.v; f.querySelector('.pf-prev').src = A(b.dataset.v); f.querySelectorAll('[data-pick]').forEach(x => x.classList.toggle('on', x === b)); });
document.addEventListener('change', e => { const inp = e.target.closest('[data-photo]'); if (!inp || !inp.files[0]) return; const f = inp.closest('.photo-f'); const rd = new FileReader();
  rd.onload = () => { const im = new Image(); im.onload = () => { const sc = Math.min(1, 1200 / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = Math.round(im.width * sc); c.height = Math.round(im.height * sc); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); let d = c.toDataURL('image/webp', .8); if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/jpeg', .8); f.querySelector('input[type=hidden]').value = d; f.querySelector('.pf-prev').src = d; f.querySelectorAll('[data-pick]').forEach(x => x.classList.remove('on')); }; im.src = rd.result; }; rd.readAsDataURL(inp.files[0]); });
