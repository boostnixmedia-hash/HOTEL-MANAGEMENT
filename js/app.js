/* App shell: login, layout, router, search, notifications */
'use strict';

function setTheme(th) { document.documentElement.dataset.theme = th; try { localStorage.setItem('hms-theme', th); } catch (e) {} themeLogos(); }
function themeLogos() { const dark = document.documentElement.dataset.theme === 'dark'; const st = S(); $$('img.themed').forEach(i => i.src = dark ? (st.logo_white || 'img/logo-white.webp') : (st.logo_navy || 'img/logo-black.webp')); }
GACT.theme = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
GACT.lang = () => { LANG = LANG === 'bn' ? 'en' : 'bn'; try { sessionStorage.setItem('hms-lang', LANG); } catch (e) {} document.body.className = 'lang-' + LANG; boot(); };
GACT.side = () => document.body.classList.toggle('side-open');
GACT.collapse = () => { document.documentElement.classList.toggle('collapsed'); try { localStorage.setItem('hms-collapsed', document.documentElement.classList.contains('collapsed') ? '1' : '0'); } catch (e) {} };
GACT.dd = (id, el) => { const d = el.closest('.dd'); const o = d.classList.contains('open'); $$('.dd.open').forEach(x => x.classList.remove('open')); if (!o) d.classList.add('open'); };
GACT.go = id => go(id);
GACT.more = () => {
  const items = MODULES.filter(m => can(m[0]));
  modal(tb('All modules', 'সব মডিউল'), '<div class="more-grid">' + items.map(([k, l, ic]) => '<a href="#' + k + '" class="' + (CUR === k ? 'on' : '') + '">' + icon(ic, 24) + '<span>' + h(t(l)) + '</span></a>').join('') + '</div>' +
    '<div class="more-tools"><button type="button" class="btn" data-a="lang">' + icon('language', 18) + '<span>' + (LANG === 'bn' ? 'English' : 'বাংলা') + '</span></button><a class="btn" href="index.html">' + icon('world', 18) + '<span>' + h(tb('Hotel website', 'হোটেলের ওয়েবসাইট')) + '</span></a><button type="button" class="btn" data-a="theme">' + icon('moon', 18) + '<span>' + h(tb('Dark / light', 'ডার্ক / লাইট')) + '</span></button>' +
    '<button type="button" class="btn" data-a="myProfile">' + icon('key', 18) + '<span>' + h(tb('Profile', 'প্রোফাইল')) + '</span></button><button type="button" class="btn" data-a="logout">' + icon('logout', 18) + '<span>' + h(t('Logout')) + '</span></button></div>', { ok: false, cls: 'more-sheet' });
  $$('.more-grid a').forEach(a => a.addEventListener('click', () => closeModal()));
};
const TOUR = () => [
  ['sparkles', tb('Welcome to the Northmere House demo', 'Northmere House ডেমোতে স্বাগতম'), tb('Everything here is sample data, so try anything. You can bring the sample back any time from Settings > Backup & data.', 'এখানে সব নমুনা ডেটা, নির্ভয়ে সব চালিয়ে দেখুন। Settings > ব্যাকআপ ও ডেটা থেকে যেকোনো সময় নমুনা ডেটা ফেরত আনা যাবে।')],
  ['layout-grid', tb('Find every module', 'সব মডিউল এক জায়গায়'), matchMedia('(max-width:760px)').matches ? tb('Use the menu at the bottom. "More" opens all 17 modules.', 'নিচের মেনু ব্যবহার করুন। "আরও" চাপলে ১৭টা মডিউল একসাথে আসবে।') : tb('All 17 modules are in the menu on the left.', '১৭টা মডিউল বাম পাশের মেনুতে আছে।')],
  ['calendar-event', tb('Try a full guest stay', 'একজন গেস্টের পুরো থাকা চালিয়ে দেখুন'), tb('New booking, check-in, restaurant bill to the room, payment, check-out and invoice. The room then goes to housekeeping.', 'নতুন বুকিং, চেক-ইন, রুমে রেস্টুরেন্ট বিল, পেমেন্ট, চেক-আউট আর ইনভয়েস। তারপর রুমটি হাউসকিপিংয়ে যায়।')],
  ['users', tb('See each staff view', 'প্রতিটা স্টাফের ভিউ দেখুন'), tb('Log out and tap another role on the login screen. Switch to Bangla or dark mode from the top bar.', 'লগআউট করে লগইন স্ক্রিনে অন্য রোলে চাপ দিন। উপরের বার থেকে বাংলা বা ডার্ক মোড চালু করুন।')]];
function showTour(i = 0) {
  const steps = TOUR(); const [ic, title, body] = steps[i];
  modal(title, '<div class="tour"><div class="tour-ic">' + icon(ic, 30) + '</div><p>' + h(body) + '</p><div class="tour-dots">' + steps.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') + '</div></div>', {
    cls: 'sm tour-m', ok: i < steps.length - 1 ? tb('Next', 'পরের ধাপ') : tb('Start', 'শুরু করুন'), extra: '<button type="button" class="btn ghost" data-a="tourSkip">' + h(tb('Skip', 'বাদ দিন')) + '</button>', noCancel: 1,
    onOk: () => { if (i < steps.length - 1) { setTimeout(() => showTour(i + 1), 0); return; } try { localStorage.setItem('hms-tour', '1'); } catch (e) {} }
  });
}
GACT.tourSkip = () => { try { localStorage.setItem('hms-tour', '1'); } catch (e) {} closeModal(); };
GACT.logout = () => { logAct('Logout', ME.username); ME = null; try { localStorage.removeItem('hms-user'); } catch (e) {} showLogin(); };
GACT.resetDemo = async () => { if (await ask(tb('Reset all demo data to the original sample? Your changes will be lost.', 'সব ডেমো ডেটা আগের মতো করে দেবেন? আপনার পরিবর্তন মুছে যাবে।'), tb('Reset', 'রিসেট'))) { DB = seedDB(); DB.sv = SEED_V; saveDB(); toast(tb('Demo data restored', 'ডেমো ডেটা আগের মতো হয়েছে')); boot(); } };

function go(page) { if (!MOD[page] && !PAGES[page]) page = 'dashboard'; if (location.hash !== '#' + page) location.hash = page; else render(); }
window.addEventListener('hashchange', () => render());

/* ---------- login ---------- */
function showLogin(err) {
  setTimeout(themeLogos, 0);
  const accs = [['admin', 'admin123', 'Administrator', 'অ্যাডমিন', 'crown'], ['manager', 'manager123', 'Manager', 'ম্যানেজার', 'id-badge-2'], ['reception', 'reception123', 'Receptionist', 'রিসেপশন', 'door-enter'], ['accounts', 'accounts123', 'Accountant', 'হিসাবরক্ষক', 'file-invoice'], ['housekeeping', 'house123', 'Housekeeping', 'হাউসকিপিং', 'spray'], ['restaurant', 'rest123', 'Restaurant', 'রেস্টুরেন্ট', 'tools-kitchen-2']];
  const st = S();
  document.getElementById('root').innerHTML = '<div class="login">' +
    '<div class="art"><div>' + brandImg('white', 60) + '</div>' +
    '<div><h2>' + h(tb('Run every room, guest and bill from one place.', 'রুম, গেস্ট আর বিল, সব এক জায়গা থেকে চালান।')) + '</h2><p>' + h(tb('Front desk, reservations, restaurant, housekeeping, staff, stock and accounts, connected and live.', 'ফ্রন্ট ডেস্ক, বুকিং, রেস্টুরেন্ট, হাউসকিপিং, স্টাফ, স্টক আর হিসাব, সব একসাথে যুক্ত।')) + '</p>' +
    '<div class="feat">' + [tb('17 modules', '১৭টি মডিউল'), tb('Booking calendar', 'বুকিং ক্যালেন্ডার'), tb('VAT invoice', 'ভ্যাট ইনভয়েস'), 'bKash · Nagad · Card', tb('Staff roles', 'স্টাফ রোল'), 'বাংলা / English'].map(x => '<span>' + h(x) + '</span>').join('') + '</div></div>' +
    '<small style="opacity:.7">© ' + new Date().getFullYear() + ' ' + h(st.hotel_name) + '</small></div>' +
    '<div class="form-side"><form class="form" id="loginForm" novalidate>' +
    '<div class="row between" style="flex-wrap:nowrap"><div class="login-logo">' + brandImg(document.documentElement.dataset.theme === 'dark' ? 'white' : 'navy', 46, 'blogo themed') + '</div><div class="row" style="gap:8px;flex-wrap:nowrap"><a class="btn sm" href="index.html" title="' + h(tb('Hotel website', 'হোটেলের ওয়েবসাইট')) + '">' + icon('world', 16) + '<span>' + h(tb('Hotel website', 'হোটেলের ওয়েবসাইট')) + '</span></a><button type="button" class="icon-btn" data-a="lang" aria-label="Language"><span class="lang-pill">' + (LANG === 'bn' ? 'EN' : 'বাং') + '</span></button></div></div>' +
    '<div><h1>' + h(tb('Hotel management demo', 'হোটেল ম্যানেজমেন্ট ডেমো')) + '</h1><p class="muted" style="margin:4px 0 0">' + h(tb('Sign in and explore every module with sample data.', 'লগইন করে নমুনা ডেটা দিয়ে সব মডিউল দেখুন।')) + '</p></div>' +
    (err ? '<div class="toast t-red" style="position:static;animation:none">' + icon('alert-triangle', 18) + '<span>' + h(err) + '</span></div>' : '') +
    '<label class="fld"><span>' + t('Username') + '</span><input id="lu" name="u" autocomplete="username" autocapitalize="off" value="admin" required></label>' +
    '<label class="fld"><span>' + t('Password') + '</span><input id="lp" name="p" type="password" autocomplete="current-password" value="admin123" required></label>' +
    '<button class="btn pri" style="height:48px;font-size:15px;width:100%;justify-content:center">' + icon('login', 18) + t('Sign in') + '</button>' +
    '<div class="demo-pick"><div class="muted dp-h">' + h(tb('Demo logins: tap one to fill the boxes', 'ডেমো লগইন: চাপ দিলে ঘরে বসে যাবে')) + '</div><div class="demo-acc">' + accs.map(([u, p, r, rb, ic], i) => '<button type="button" class="' + (i ? '' : 'on') + '" data-a="demoacc" data-id="' + u + '|' + p + '">' + icon(ic, 18) + '<span><b>' + h(tb(r, rb)) + '</b><small>' + u + ' / ' + p + '</small></span></button>').join('') + '</div><button type="button" class="dp-reset" data-a="resetDemo">' + icon('refresh', 15) + '<span>' + h(tb('Reset demo (bring back the sample data)', 'ডেমো রিসেট (নমুনা ডেটা ফেরত)')) + '</span></button></div>' +
    '</form></div></div>';
  ACT = { demoacc: id => { const [u, p] = id.split('|'); $('#lu').value = u; $('#lp').value = p; document.querySelectorAll('.demo-acc button').forEach(b => b.classList.toggle('on', b.dataset.id === id)); } };
  $('#loginForm').addEventListener('submit', async e => {
    e.preventDefault();
    const u = $('#lu').value.trim().toLowerCase(), p = $('#lp').value;
    if (!u || !p) { showLogin(tb('Enter your username and password', 'ইউজারনেম আর পাসওয়ার্ড দিন')); return; }
    const usr = all('users').find(x => x.username.toLowerCase() === u && x.active);
    if (!usr || (await hashPw(p, usr.salt)) !== usr.pass) { showLogin(tb('Wrong username or password', 'ইউজারনেম বা পাসওয়ার্ড ভুল')); return; }
    ME = usr; usr.last_login = nowStamp(); saveDB();
    try { localStorage.setItem('hms-user', usr.id); } catch (e) {}
    logAct('Login', usr.username);
    const first = MODULES.find(m => can(m[0]));
    location.hash = first ? first[0] : 'dashboard'; boot();
    try { if (!localStorage.getItem('hms-tour')) setTimeout(() => showTour(0), 350); } catch (e) {}
  });
}

/* ---------- notifications ---------- */
function notifications() {
  const n = [], td = today();
  const c1 = where('bookings', b => b.status === 'pending').length; if (c1 && can('bookings')) n.push(['calendar-plus', tb(c1 + ' booking request(s) to confirm', c1 + 'টি বুকিং কনফার্ম করতে হবে'), 'bookings', 'amber']);
  const c2 = where('bookings', b => b.status === 'confirmed' && b.check_in <= td).length; if (c2 && can('frontdesk')) n.push(['door-enter', tb(c2 + ' arrival(s) waiting for check-in', c2 + 'জন গেস্ট চেক-ইনের অপেক্ষায়'), 'frontdesk', 'blue']);
  const c3 = where('bookings', b => b.status === 'checked_in' && b.check_out <= td).length; if (c3 && can('frontdesk')) n.push(['door-exit', tb(c3 + ' guest(s) due to check out', c3 + 'জন গেস্টের আজ চেক-আউট'), 'frontdesk', 'violet']);
  const c4 = where('inv_items', i => +i.qty <= +i.reorder).length; if (c4 && can('inventory')) n.push(['alert-triangle', tb(c4 + ' item(s) low on stock', c4 + 'টি আইটেমের স্টক কম'), 'inventory', 'red']);
  const c5 = where('hk_tasks', x => x.status !== 'done').length; if (c5 && can('housekeeping')) n.push(['spray', tb(c5 + ' housekeeping task(s) open', c5 + 'টি হাউসকিপিং কাজ বাকি'), 'housekeeping', 'green']);
  const c6 = where('orders', o => o.status === 'open').length; if (c6 && can('restaurant')) n.push(['tools-kitchen-2', tb(c6 + ' restaurant order(s) open', c6 + 'টি রেস্টুরেন্ট অর্ডার চলছে'), 'restaurant', 'amber']);
  if (can('billing')) { const dues = where('bookings', b => b.status === 'checked_in').map(b => folio(b).due).filter(d => d > 0.5); if (dues.length) n.push(['cash', tb(dues.length + ' in-house guest(s) owe ' + money(sum(dues, d => d)), dues.length + 'জন গেস্টের বাকি ' + money(sum(dues, d => d))), 'billing', 'red']); }
  return n;
}

/* ---------- shell ---------- */
function shell() {
  const notes = notifications(); const r = role();
  let nav = '<div class="nav-h">' + h(tb('Modules', 'মডিউল')) + '</div>';
  for (const [k, l, ic] of MODULES) {
    if (!can(k)) continue;
    const cnt = k === 'frontdesk' ? where('bookings', b => (b.status === 'confirmed' && b.check_in <= today()) || (b.status === 'checked_in' && b.check_out <= today())).length : k === 'housekeeping' ? where('hk_tasks', x => x.status !== 'done').length : 0;
    nav += '<a href="#' + k + '" data-nav="' + k + '" title="' + h(t(l)) + '">' + icon(ic, 20) + '<span>' + h(t(l)) + '</span>' + (cnt ? '<em class="cnt">' + cnt + '</em>' : '') + '</a>';
  }
  const BBL = { dashboard: tb('Dashboard', 'ড্যাশবোর্ড'), bookings: tb('Booking', 'বুকিং'), frontdesk: tb('Check-in', 'চেক-ইন'), billing: tb('Bill', 'বিল') };
  const bb = ['dashboard', 'bookings', 'frontdesk', 'billing'].filter(k => can(k));
  for (const [k] of MODULES) { if (bb.length >= 4) break; if (can(k) && !bb.includes(k)) bb.push(k); }
  document.getElementById('root').innerHTML =
    '<div class="app"><aside class="side"><a class="brand" href="#dashboard" title="' + h(S().hotel_name) + '">' + brandImg(document.documentElement.dataset.theme === 'dark' ? 'white' : 'navy', 50, 'blogo themed') + markSvg(40) + '</a>' +
    '<nav class="nav">' + nav + '</nav><div class="side-foot">' + icon('shield-lock', 16) + '<span>' + h(r ? r.name : '') + ' · v' + VERSION + '</span></div></aside><div class="scrim" data-a="side"></div>' +
    '<main class="main"><header class="top">' +
    '<a href="#dashboard" class="only-m top-logo">' + brandImg('navy', 30, 'blogo themed') + '</a><span class="demo-badge" title="' + h(tb('Sample data. Safe to try anything.', 'নমুনা ডেটা। নির্ভয়ে সব চালিয়ে দেখুন।')) + '">' + h(tb('Demo', 'ডেমো')) + '</span><button class="icon-btn only-d" data-a="collapse" aria-label="Collapse menu">' + icon('menu-2') + '</button>' +
    '<div class="gsearch">' + icon('search', 18) + '<input id="gq" placeholder="' + h(tb('Search guests, bookings, rooms, phone…', 'গেস্ট, বুকিং, রুম, ফোন খুঁজুন…')) + '" autocomplete="off"><kbd>/</kbd><div class="gs-res" id="gsr"></div></div>' +
    '<div class="top-r">' + (canEdit('bookings') ? '<button class="btn pri sm only-d" data-a="newBooking">' + icon('plus', 18) + '<span>' + t('New booking') + '</span></button>' : '') +
    '<a class="btn ghost sm only-d site-link" href="index.html" title="' + h(tb('Open the hotel website', 'হোটেলের ওয়েবসাইট খুলুন')) + '">' + icon('world', 18) + '<span>' + h(tb('Website', 'ওয়েবসাইট')) + '</span></a>' +
    '<button class="icon-btn" data-a="lang" title="Language"><span class="lang-pill">' + (LANG === 'bn' ? 'EN' : 'বাং') + '</span></button>' +
    '<button class="icon-btn only-d-t" data-a="theme" title="Light / dark"><span class="i-sun">' + icon('sun') + '</span><span class="i-moon">' + icon('moon') + '</span></button>' +
    '<div class="dd"><button class="icon-btn" data-a="dd" aria-label="' + t('Notifications') + '">' + icon('bell') + (notes.length ? '<i class="dot">' + notes.length + '</i>' : '') + '</button><div class="dd-menu notes"><div class="dd-h">' + t('Notifications') + '</div>' +
    (notes.length ? notes.map(([ic, txt, pg, tone]) => '<a href="#' + pg + '"><span class="ni t-' + tone + '">' + icon(ic, 18) + '</span><span>' + h(txt) + '</span></a>').join('') : '<div class="muted" style="padding:10px">' + h(tb('All caught up.', 'সব ঠিক আছে।')) + '</div>') + '</div></div>' +
    '<div class="dd"><button class="user-btn" data-a="dd">' + avatar(ME.name) + '<span class="only-d"><b>' + h(ME.name) + '</b><small>' + h(r ? r.name : '') + '</small></span></button><div class="dd-menu"><div class="dd-h">' + h(ME.name) + '<small>@' + h(ME.username) + '</small></div>' +
    '<a class="it" href="index.html">' + icon('world', 18) + h(tb('Hotel website', 'হোটেলের ওয়েবসাইট')) + '</a><button class="it" data-a="myProfile">' + icon('key', 18) + h(tb('Profile & password', 'প্রোফাইল ও পাসওয়ার্ড')) + '</button>' +
    '<button class="it" data-a="resetDemo">' + icon('refresh', 18) + h(tb('Reset demo data', 'ডেমো ডেটা রিসেট')) + '</button>' +
    '<button class="it" data-a="logout">' + icon('logout', 18) + t('Logout') + '</button></div></div></div></header>' +
    '<div class="content" id="view"></div><footer class="foot"><div>© ' + new Date().getFullYear() + ' ' + h(S().hotel_name) + '. ' + h(tb('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।')) + '</div></footer></main></div>' +
    '<nav class="bbar">' + bb.map(k => '<a href="#' + k + '" data-nav="' + k + '">' + icon(MOD[k][2], 22) + '<span>' + h(BBL[k] || t(MOD[k][1]).split(/ [&/]/)[0].replace(' Management', '')) + '</span></a>').join('') + '<a href="#" data-a="more" class="bb-more">' + icon('layout-grid', 22) + '<span>' + h(tb('More', 'আরও')) + '</span></a></nav>';
  bindSearch();
}
function boot() {
  if (!ME) { try { const id = +localStorage.getItem('hms-user'); const u = id && get('users', id); if (u && u.active) ME = u; } catch (e) {} }
  if (!ME) { showLogin(); return; }
  shell(); render();
}
function render() {
  if (!ME) return;
  let page = (location.hash || '#dashboard').slice(1).split('-')[0] || 'dashboard';
  if (!MOD[page] && !PAGES[page]) page = 'dashboard';
  if (!$('#view')) shell();
  CUR = page;
  document.body.classList.remove('side-open'); closeModal();
  $$('[data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === page));
  const v = $('#view'); ACT = {}; CH.length = 0; ro.disconnect();
  if (MOD[page] && !can(page)) { v.innerHTML = '<div class="card empty">' + icon('lock', 40) + '<h3>' + h(tb('You do not have access to this section', 'এই অংশে আপনার অনুমতি নেই')) + '</h3><p>' + h(tb('Ask an administrator to give your role access.', 'অ্যাডমিনকে আপনার রোলে অনুমতি দিতে বলুন।')) + '</p></div>'; return; }
  palFix(); try { PAGES[page](v); } catch (err) { console.error(err); v.innerHTML = '<div class="card empty">' + icon('alert-circle', 40) + '<h3>' + h(tb('Sorry, this page could not open', 'দুঃখিত, পেজটি খোলা যায়নি')) + '</h3><p>' + h(tb('Please go back to the dashboard and try again.', 'ড্যাশবোর্ডে ফিরে আবার চেষ্টা করুন।')) + '</p><a class="btn primary" href="#dashboard">' + h(t('Dashboard')) + '</a></div>'; }
  document.title = t(MOD[page] ? MOD[page][1] : page) + ' · ' + S().hotel_name; themeLogos();
  if (CH.length) { CH.forEach(f => f()); ro.observe(v); }
  window.scrollTo(0, 0);
}
function refresh() { const y = window.scrollY; const keepModal = false; shell(); render(); window.scrollTo(0, y); }
function rerender() { const y = window.scrollY; const v = $('#view'); ACT = {}; CH.length = 0; palFix(); PAGES[CUR](v); if (CH.length) { CH.forEach(f => f()); ro.observe(v); } window.scrollTo(0, y); }

/* ---------- global search ---------- */
function bindSearch() {
  const q = $('#gq'), box = $('#gsr');
  const run = () => {
    const s = q.value.trim().toLowerCase(); if (s.length < 2) { box.classList.remove('open'); return; }
    const gs = all('guests').filter(g => (g.name + ' ' + g.phone + ' ' + g.email + ' ' + g.id_no).toLowerCase().includes(s)).slice(0, 6);
    const bs = all('bookings').filter(b => (b.code + ' ' + (b.invoice_no || '') + ' ' + guestName(b.guest_id) + ' ' + roomNo(b.room_id)).toLowerCase().includes(s)).sort((a, b) => b.check_in < a.check_in ? -1 : 1).slice(0, 6);
    const rs = all('rooms').filter(r => r.number.includes(s)).slice(0, 4);
    let html = '';
    if (gs.length && can('guests')) html += '<div class="gs-h">' + t('Guests') + '</div>' + gs.map(g => '<a href="#" data-a="openGuest" data-id="' + g.id + '">' + avatar(g.name, 'sm') + '<span><b>' + h(g.name) + '</b><br><small class="muted">' + h(g.phone) + '</small></span></a>').join('');
    if (bs.length && can('bookings')) html += '<div class="gs-h">' + t('Booking') + '</div>' + bs.map(b => '<a href="#" data-a="openBooking" data-id="' + b.id + '">' + icon('calendar-event', 18) + '<span><b>' + h(b.code) + ' · ' + h(guestName(b.guest_id)) + '</b><br><small class="muted">' + t('Room') + ' ' + h(roomNo(b.room_id)) + ' · ' + dshort(b.check_in) + ' → ' + dshort(b.check_out) + '</small></span><span style="margin-left:auto">' + sBadge(b.status) + '</span></a>').join('');
    if (rs.length && can('rooms')) html += '<div class="gs-h">' + t('Rooms') + '</div>' + rs.map(r => '<a href="#" data-a="openRoom" data-id="' + r.id + '">' + icon('bed', 18) + '<span><b>' + t('Room') + ' ' + h(r.number) + '</b> · ' + h(typeName(r.type_id)) + '</span></a>').join('');
    box.innerHTML = html || '<div class="muted" style="padding:10px">' + t('No records found') + '</div>'; box.classList.add('open');
  };
  q.addEventListener('input', run); q.addEventListener('focus', run);
  q.addEventListener('keydown', e => { if (e.key === 'Enter') { const a = box.querySelector('a'); if (a) a.click(); } });
  document.addEventListener('click', e => { if (!e.target.closest('.gsearch')) box.classList.remove('open'); });
  box.addEventListener('click', () => { box.classList.remove('open'); q.value = ''; });
}

GACT.myProfile = () => {
  modal(tb('Profile & password', 'প্রোফাইল ও পাসওয়ার্ড'), fields([['name', 'Name', 'text', { req: 1 }], ['phone', 'Phone'], ['email', 'Email', 'email', { col: 'full' }], ['np', tb('New password (leave blank to keep)', 'নতুন পাসওয়ার্ড (না বদলালে খালি রাখুন)'), 'password', { col: 'full' }]], ME), {
    onOk: d => { (async () => { const patch = { name: d.name, phone: d.phone, email: d.email }; if (d.np) { if (d.np.length < 6) { toast(tb('Password must be at least 6 characters', 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষর'), 'red'); return; } patch.pass = await hashPw(d.np, ME.salt); } put('users', ME.id, patch); logAct('Profile updated', ME.username); toast(t('Saved')); refresh(); })(); }
  });
};

window.addEventListener('offline', () => toast(tb('You are offline. Your work is saved on this device and will stay safe.', 'ইন্টারনেট নেই। আপনার কাজ এই ডিভাইসে সেভ আছে, কিছু হারাবে না।'), 'red'));
window.addEventListener('online', () => toast(tb('Back online', 'ইন্টারনেট আবার চালু')));
let errShown = 0;
window.addEventListener('error', e => { if (e.target && e.target.tagName === 'IMG') return; if (Date.now() - errShown > 5000) { errShown = Date.now(); toast(tb('Something did not work. Please try again.', 'কিছু একটা কাজ করেনি। আবার চেষ্টা করুন।'), 'red'); } });
window.addEventListener('unhandledrejection', () => { if (Date.now() - errShown > 5000) { errShown = Date.now(); toast(tb('Something did not work. Please try again.', 'কিছু একটা কাজ করেনি। আবার চেষ্টা করুন।'), 'red'); } });
document.addEventListener('DOMContentLoaded', () => {
  try { const th = localStorage.getItem('hms-theme'); if (th) document.documentElement.dataset.theme = th; if (localStorage.getItem('hms-collapsed') === '1') document.documentElement.classList.add('collapsed'); } catch (e) {}
  document.body.className = 'lang-' + LANG;
  loadDB(); boot(); themeLogos();
});

/* ---------- Bangla: translate fixed list values (statuses, methods, types) shown from stored English data ---------- */
const BN_VAL = { 'Stay': 'থাকা', 'In progress': 'চলছে', 'Pending': 'বাকি', 'Approved': 'অনুমোদিত', 'Rejected': 'বাতিল', 'Active': 'সক্রিয়', 'Inactive': 'নিষ্ক্রিয়', 'On leave': 'ছুটিতে', 'Resigned': 'চাকরি ছেড়েছেন',
  'Morning': 'সকাল', 'Evening': 'বিকেল', 'Night': 'রাত', 'General': 'সাধারণ', 'High': 'জরুরি', 'Normal': 'সাধারণ', 'Low': 'কম', 'Cleaning': 'পরিষ্কার', 'Check-out clean': 'চেক-আউট পরিষ্কার', 'Turndown': 'টার্নডাউন', 'Maintenance': 'মেরামত', 'Inspection': 'পরিদর্শন',
  'Stored': 'রাখা আছে', 'Returned': 'ফেরত দেওয়া', 'Disposed': 'ফেলে দেওয়া', 'Dine-in': 'ভেতরে খাওয়া', 'Room service': 'রুম সার্ভিস', 'Takeaway': 'পার্সেল', 'Cash': 'নগদ', 'Card': 'কার্ড', 'Bank Transfer': 'ব্যাংক ট্রান্সফার', 'bKash': 'বিকাশ', 'Nagad': 'নগদ (মোবাইল)', 'Room': 'রুম', 'City ledger': 'সিটি লেজার',
  'closed': 'বন্ধ', 'open': 'চলছে', 'Free': 'খালি', 'Cooking': 'রান্না হচ্ছে', 'New': 'নতুন', 'Ready': 'তৈরি', 'Served': 'পরিবেশিত', 'Payment': 'পেমেন্ট', 'Refund': 'রিফান্ড', 'Walk-in': 'সরাসরি', 'Phone': 'ফোন', 'Website': 'ওয়েবসাইট', 'Corporate': 'কর্পোরেট', 'Travel agent': 'ট্রাভেল এজেন্ট',
  'Administrator': 'অ্যাডমিন', 'Manager': 'ম্যানেজার', 'Receptionist': 'রিসেপশনিস্ট', 'Accountant': 'হিসাবরক্ষক', 'Housekeeping': 'হাউসকিপিং', 'Restaurant': 'রেস্টুরেন্ট', 'Main hall': 'মেইন হল', 'Terrace': 'টেরেস', 'Main store': 'মেইন স্টোর', 'Kitchen store': 'কিচেন স্টোর',
  'Electricity': 'বিদ্যুৎ', 'Gas': 'গ্যাস', 'Water': 'পানি', 'Salary': 'বেতন', 'Maintenance & repair': 'মেরামত', 'Food purchase': 'খাবার কেনা', 'Laundry': 'লন্ড্রি', 'Marketing': 'মার্কেটিং', 'Internet & phone': 'ইন্টারনেট ও ফোন', 'Office & misc': 'অফিস ও অন্যান্য',
  'Management': 'ম্যানেজমেন্ট', 'Front Office': 'ফ্রন্ট অফিস', 'Food & Beverage': 'খাবার ও পানীয়', 'Kitchen': 'কিচেন', 'Security': 'নিরাপত্তা', 'Accounts': 'হিসাব', 'Breakfast': 'নাশতা', 'Bangladeshi': 'বাংলাদেশি', 'Desserts': 'ডেজার্ট', 'Beverages': 'পানীয়' };
const BN_PART = [[/(\d+) seats\b/g, '$1 আসন'], [/\bETA\b/g, 'আসার সময়'], [/\bMain hall\b/g, 'মেইন হল'], [/\bTerrace\b/g, 'টেরেস']];
function bnVals(root) {
  if (LANG !== 'bn' || !root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement && n.parentElement.closest('input,textarea,script,style,.no-bn') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const list = []; while (w.nextNode()) list.push(w.currentNode);
  list.forEach(n => { const v = n.nodeValue, k = v.trim(); if (!k || !/[A-Za-z]/.test(k)) return; if (BN_VAL[k]) { n.nodeValue = v.replace(k, BN_VAL[k]); return; } let x = v; BN_PART.forEach(([re, r]) => { x = x.replace(re, r); }); if (x !== v) n.nodeValue = x; });
}
new MutationObserver(ms => { if (LANG !== 'bn') return; ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) bnVals(n); else if (n.nodeType === 3 && n.parentElement) bnVals(n.parentElement); })); }).observe(document.documentElement, { childList: true, subtree: true });
