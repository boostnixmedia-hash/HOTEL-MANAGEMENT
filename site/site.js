/* Northmere House public website: rooms, dining, contact and online booking.
   Uses the same browser data as the management system, so a booking made here
   shows up in Booking & Reservation as a pending website booking. */
const UP = p => p;
const logoSrc = v => UP(v === 'white' ? (S().logo_white || 'img/logo-white.webp') : (S().logo_navy || 'img/logo-navy.webp'));
const okPhone = v => { const d = String(v || '').replace(/[\s-]/g, ''); return /^(\+?88)?01[3-9]\d{8}$/.test(d) || /^\+\d{8,15}$/.test(d); };
const okMail = v => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const Q = { ci: addDays(today(), 1), co: addDays(today(), 3), g: 2 };
const placeLine = () => { const parts = String(S().address || '').split(',').map(x => x.replace(/\b\d{4}\b/, '').trim()).filter(Boolean); return parts.slice(-2).join(', '); };
const mapQ = () => encodeURIComponent(S().hotel_name + ', ' + (S().address || ''));
const sellTypes = () => all('room_types').filter(t => t.online !== 0).sort((a, b) => (a.sort || 0) - (b.sort || 0));
const stayNights = () => Math.max(1, diffDays(Q.ci, Q.co));
function quote(typeId) {
  const n = stayNights(); let room = 0;
  for (let i = 0; i < n; i++) room += rateFor(typeId, addDays(Q.ci, i));
  const scp = +S().service_charge || 0, vatp = +S().vat || 0;
  const rate = Math.round(room / n), base = rate * n;
  const sc = Math.round(base * scp / 100), vat = Math.round((base + sc) * vatp / 100);
  return { n, rate, base, sc, vat, scp, vatp, total: base + sc + vat };
}
const freeOf = typeId => freeRooms(Q.ci, Q.co, typeId);
function toastS(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.remove(), 3200); }

function page() {
  const st = S(), types = sellTypes();
  const minRate = Math.min(...types.map(t => +t.base_rate));
  const dishes = all('menu_items').filter(m => m.photo && m.available).slice(0, 6);
  const amen = [['wifi', tb('Fast free Wi-Fi', 'ফ্রি দ্রুত ওয়াই-ফাই'), tb('In every room and public area', 'সব রুম ও লবিতে')], ['swimming', tb('Rooftop pool', 'রুফটপ পুল'), tb('Open 7 am to 10 pm', 'সকাল ৭টা থেকে রাত ১০টা')],
    ['massage', tb('Spa & massage', 'স্পা ও ম্যাসাজ'), tb('Book at the front desk', 'ফ্রন্ট ডেস্কে বুক করুন')], ['tools-kitchen-2', tb('Restaurant & café', 'রেস্টুরেন্ট ও ক্যাফে'), tb('Bangladeshi, Asian and continental', 'দেশি, এশিয়ান ও কন্টিনেন্টাল')],
    ['plane-arrival', tb('Airport pickup', 'এয়ারপোর্ট পিকআপ'), tb('Book a car with your room', 'রুমের সাথে গাড়ি বুক করুন')], ['parking', tb('Free parking', 'ফ্রি পার্কিং'), tb('Secure basement parking', 'নিরাপদ বেসমেন্ট পার্কিং')],
    ['barbell', tb('Fitness centre', 'জিম'), tb('Open 24 hours', '২৪ ঘণ্টা খোলা')], ['clock-hour-4', tb('24-hour front desk', '২৪ ঘণ্টা ফ্রন্ট ডেস্ক'), tb('Always here to help', 'সবসময় সাহায্যের জন্য')]];
  const gal = ['img/login.webp', 'img/room-suite.webp', 'img/bathroom.webp', 'img/room-deluxe.webp', 'img/exterior.webp'];
  return '<header class="hdr" id="hdr"><div class="wrap"><a href="#top" class="logo" aria-label="' + h(st.hotel_name) + '"><img class="lw" src="' + logoSrc('white') + '" alt="' + h(st.hotel_name) + '" width="160" height="53"><img class="ln" src="' + logoSrc('navy') + '" alt="" width="160" height="53"></a>' +
    '<nav><a href="#rooms">' + tb('Rooms', 'রুম') + '</a><a href="#amenities">' + tb('Amenities', 'সুবিধা') + '</a><a href="#dining">' + tb('Dining', 'রেস্টুরেন্ট') + '</a><a href="#menu">' + tb('Menu', 'মেনু') + '</a><a href="#gallery">' + tb('Gallery', 'ছবি') + '</a><a href="#contact">' + tb('Contact', 'যোগাযোগ') + '</a></nav>' +
    '<div class="tools"><button class="lang" data-a="lang" aria-label="Language">' + (LANG === 'bn' ? 'EN' : 'বাং') + '</button><a class="staff" href="staff.html" rel="nofollow">' + icon('lock', 15) + '<span>Staff Login</span></a></div></div></header>' +
    '<main id="top"><section class="hero"><img class="bg" src="img/login.webp" alt="" fetchpriority="high"><div class="wrap">' +
    '<div class="stars">' + icon('star', 14).repeat(5) + '<span style="margin-left:8px">' + h(placeLine()) + '</span></div>' +
    '<h1>' + (LANG === 'bn' ? 'শহরের মাঝে <i>শান্ত, আরামের</i> একটি ঠিকানা' : 'A <i>quiet, refined</i> stay in the heart of the city') + '</h1>' +
    '<p class="lead">' + h(tb('Elegant rooms, a rooftop pool and warm Bangladeshi hospitality in the heart of the city. Book online in a minute, pay at the hotel.', 'সুন্দর রুম, রুফটপ পুল আর আন্তরিক আতিথেয়তা, শহরের প্রাণকেন্দ্রে। এক মিনিটে অনলাইনে বুক করুন, টাকা দেবেন হোটেলে।')) + '</p>' +
    '<form class="bbar" id="bbar"><label><span>' + tb('Check-in', 'চেক-ইন') + '</span><input type="date" id="qci" value="' + Q.ci + '" min="' + today() + '" required></label>' +
    '<label><span>' + tb('Check-out', 'চেক-আউট') + '</span><input type="date" id="qco" value="' + Q.co + '" min="' + addDays(today(), 1) + '" required></label>' +
    '<label><span>' + tb('Guests', 'অতিথি') + '</span><select id="qg">' + [1, 2, 3, 4, 5, 6].map(n => '<option value="' + n + '"' + (n === Q.g ? ' selected' : '') + '>' + n + ' ' + (LANG === 'bn' ? 'জন' : (n > 1 ? 'adults' : 'adult')) + '</option>').join('') + '</select></label>' +
    '<button class="btn btn-gold">' + icon('search', 18) + tb('Check availability', 'খালি রুম দেখুন') + '</button></form></div></section>' +

    '<section><div class="wrap intro"><div class="pics"><img src="img/exterior.webp" alt="' + h(tb('Hotel entrance', 'হোটেলের প্রবেশপথ')) + '" loading="lazy" width="720" height="480"><img src="img/room-executive.webp" alt="' + h(tb('Executive room', 'এক্সিকিউটিভ রুম')) + '" loading="lazy" width="720" height="480"></div>' +
    '<div><div class="eyebrow">' + tb('Welcome to ' + st.hotel_name, st.hotel_name + '-এ স্বাগতম') + '</div><h2>' + tb('Your home in the city, done properly', 'শহরে আপনার নিজের মতো থাকার জায়গা') + '</h2>' +
    '<p>' + h(tb('Every room is quiet, spotless and made for real rest, with fast Wi-Fi, blackout curtains and a proper work desk. Our team looks after business travellers, families and long-stay guests with the same care.', 'প্রতিটি রুম শান্ত, পরিষ্কার আর আরামের জন্য তৈরি। দ্রুত ওয়াই-ফাই, অন্ধকার পর্দা আর কাজের ডেস্ক আছে। ব্যবসায়ী, পরিবার আর দীর্ঘদিন থাকা অতিথি, সবার যত্ন একইভাবে নিই।')) + '</p>' +
    '<p>' + h(tb('Check-in from ' + st.check_in_time + ', check-out by ' + st.check_out_time + '. Breakfast, airport pickup and late check-out can be added at the desk.', 'চেক-ইন ' + st.check_in_time + ' থেকে, চেক-আউট ' + st.check_out_time + ' এর মধ্যে। নাশতা, এয়ারপোর্ট পিকআপ আর দেরিতে চেক-আউট ফ্রন্ট ডেস্কে যোগ করা যায়।')) + '</p>' +
    '<div class="facts"><div><b>' + all('rooms').length + '</b><small>' + tb('rooms & suites', 'রুম ও স্যুইট') + '</small></div><div><b>' + types.length + '</b><small>' + tb('room types', 'রুমের ধরন') + '</small></div><div><b>24/7</b><small>' + tb('front desk', 'ফ্রন্ট ডেস্ক') + '</small></div></div></div></div></section>' +

    '<section id="rooms" style="padding-top:0"><div class="wrap"><div class="sec-h"><div><div class="eyebrow">' + tb('Rooms & suites', 'রুম ও স্যুইট') + '</div><h2>' + tb('Choose your room', 'আপনার রুম বেছে নিন') + '</h2></div><p id="stayLine"></p></div><div class="rooms" id="roomList"></div></div></section>' +

    '<section id="amenities" class="amen"><div class="wrap"><div class="sec-h"><div><div class="eyebrow">' + tb('Amenities', 'সুবিধা') + '</div><h2>' + tb('Everything close at hand', 'যা দরকার, সব হাতের কাছে') + '</h2></div><p>' + h(tb('Thoughtful extras that make a stay easier, whether you are here for one night or one month.', 'এক রাত বা এক মাস, থাকা সহজ করার মতো সব সুবিধা।')) + '</p></div>' +
    '<div class="am-grid">' + amen.map(([ic, b, s]) => '<div>' + icon(ic, 28) + '<b>' + h(b) + '</b><small>' + h(s) + '</small></div>').join('') + '</div></div></section>' +

    '<section id="dining"><div class="wrap dine"><div><div class="eyebrow">' + tb('Dining', 'রেস্টুরেন্ট') + '</div><h2 style="font-size:clamp(34px,4vw,50px);margin:10px 0 16px">' + tb('Restaurant & café', 'রেস্টুরেন্ট ও ক্যাফে') + '</h2>' +
    '<p style="color:var(--mut)">' + h(tb('From kacchi biryani to grilled salmon, our kitchen cooks Bangladeshi favourites and international plates all day. Room service runs around the clock.', 'কাচ্চি বিরিয়ানি থেকে গ্রিলড স্যামন, দেশি আর বিদেশি খাবার সারাদিন। রুম সার্ভিস ২৪ ঘণ্টা।')) + '</p>' +
    '<div class="hours"><div><span>' + tb('Breakfast', 'নাশতা') + '</span><b>7:00 – 10:30</b></div><div><span>' + tb('Lunch', 'দুপুরের খাবার') + '</span><b>12:30 – 15:30</b></div><div><span>' + tb('Dinner', 'রাতের খাবার') + '</span><b>19:00 – 23:00</b></div><div><span>' + tb('Room service', 'রুম সার্ভিস') + '</span><b>' + tb('24 hours', '২৪ ঘণ্টা') + '</b></div></div></div>' +
    '<div class="dish-grid">' + dishes.map(d => '<div class="dish"><img src="' + UP(d.photo) + '" alt="' + h(d.name) + '" loading="lazy" width="360" height="360"><div><b>' + h(d.name) + '</b><small>' + money(d.price) + '</small></div></div>').join('') + '</div></div></section>' +

    menuSection() +

    '<section id="gallery" style="padding-top:0"><div class="wrap"><div class="sec-h"><div><div class="eyebrow">' + tb('Gallery', 'ছবি') + '</div><h2>' + tb('A look inside', 'ভেতরে এক নজর') + '</h2></div></div><div class="gal">' + gal.map(g => '<img src="' + g + '" alt="" loading="lazy">').join('') + '</div></div></section>' +

    '<section id="contact" style="padding-top:0"><div class="wrap contact"><div class="c-card"><div class="eyebrow">' + tb('Contact', 'যোগাযোগ') + '</div><h3 style="margin-top:8px">' + tb('Find us', 'আমাদের ঠিকানা') + '</h3>' +
    '<div class="c-row">' + icon('map-pin', 20) + '<div><small>' + tb('Address', 'ঠিকানা') + '</small>' + h(st.address) + '</div></div>' +
    '<div class="c-row">' + icon('phone', 20) + '<div><small>' + tb('Reservations', 'রিজার্ভেশন') + '</small>' + h(st.phone) + '</div></div>' +
    '<div class="c-row">' + icon('mail', 20) + '<div><small>' + tb('Email', 'ইমেইল') + '</small>' + h(st.email) + '</div></div>' +
    '<div class="c-row">' + icon('clock', 20) + '<div><small>' + tb('Check-in / check-out', 'চেক-ইন / চেক-আউট') + '</small>' + h(st.check_in_time + ' / ' + st.check_out_time) + '</div></div>' +
    '<a class="btn btn-navy" href="#top" data-a="toTop" style="margin-top:16px">' + icon('calendar-plus', 18) + tb('Book your stay', 'রুম বুক করুন') + '</a></div>' +
    '<div class="c-map"><iframe title="' + h(tb('Map', 'ম্যাপ')) + '" src="https://maps.google.com/maps?q=' + mapQ() + '&z=15&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><a class="btn btn-line" href="https://www.google.com/maps/search/?api=1&query=' + mapQ() + '" target="_blank" rel="noopener">' + icon('map-pin', 18) + tb('Open in Google Maps', 'গুগল ম্যাপে খুলুন') + '</a></div></div></section></main>' +

    '<footer class="foot"><div class="wrap"><img src="' + logoSrc('white') + '" alt="' + h(st.hotel_name) + '" width="126" height="42" loading="lazy"><nav><a href="#rooms">' + tb('Rooms', 'রুম') + '</a><a href="#menu">' + tb('Menu', 'মেনু') + '</a><a href="#contact">' + tb('Contact', 'যোগাযোগ') + '</a><a href="staff.html">' + tb('Staff login', 'স্টাফ লগইন') + '</a></nav>' +
    '<div class="cp">© ' + new Date().getFullYear() + ' ' + h(st.hotel_name) + '. ' + tb('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।') + '</div></div></footer>' +
    '<div class="mbar"><div><small>' + tb('Rooms from', 'রুম শুরু') + '</small><b>' + money(minRate) + '</b> <small style="display:inline">/ ' + tb('night', 'রাত') + '</small></div><a class="btn btn-gold" href="#top" data-a="toTop">' + tb('Book now', 'বুক করুন') + '</a></div>';
}

let MENU_CAT = 0;
function menuSection() {
  const cats = all('menu_categories').sort((a, b) => a.sort - b.sort).filter(c => all('menu_items').some(m => m.category_id === c.id && m.available));
  if (!MENU_CAT && cats[0]) MENU_CAT = cats[0].id;
  return '<section id="menu" style="padding-top:0"><div class="wrap"><div class="sec-h"><div><div class="eyebrow">' + tb('Restaurant menu', 'রেস্টুরেন্ট মেনু') + '</div><h2>' + tb('Our menu', 'আমাদের মেনু') + '</h2></div><p>' + h(tb('Prices include ingredients and cooking; service charge and VAT are added to the bill.', 'দামের সাথে সার্ভিস চার্জ ও ভ্যাট বিলে যোগ হবে।')) + '</p></div>' +
    '<div class="mtabs" role="tablist">' + cats.map(c => '<button role="tab" data-a="mcat" data-id="' + c.id + '" class="' + (c.id === MENU_CAT ? 'on' : '') + '" aria-selected="' + (c.id === MENU_CAT) + '">' + h(t(c.name)) + '</button>').join('') + '</div>' +
    '<div class="mlist" id="mlist">' + menuItems() + '</div></div></section>';
}
function menuItems() {
  return all('menu_items').filter(m => m.category_id === MENU_CAT && m.available).map(m => '<div class="mi">' + (m.photo ? '<img src="' + h(m.photo) + '" alt="" loading="lazy" width="64" height="64">' : '<span class="mi-ph">' + icon('tools-kitchen-2', 20) + '</span>') +
    '<div class="mi-t"><b>' + h(m.name) + '</b>' + (m.veg ? '<small class="veg">' + tb('Vegetarian', 'নিরামিষ') + '</small>' : '') + '</div><span class="mi-p">' + money(m.price) + '</span></div>').join('');
}
function renderRooms() {
  const n = stayNights();
  document.getElementById('stayLine').textContent = tb(dfmt(Q.ci) + ' to ' + dfmt(Q.co) + ' · ' + n + ' night' + (n > 1 ? 's' : '') + ' · ' + Q.g + ' guest' + (Q.g > 1 ? 's' : ''), dfmt(Q.ci) + ' থেকে ' + dfmt(Q.co) + ' · ' + n + ' রাত · ' + Q.g + ' জন');
  document.getElementById('roomList').innerHTML = sellTypes().map(tp => {
    const q = quote(tp.id), free = freeOf(tp.id).length, fits = Q.g <= (+tp.adults + +tp.children);
    const av = !fits ? '<div class="avail no">' + tb('Up to ' + (+tp.adults + +tp.children) + ' guests', 'সর্বোচ্চ ' + (+tp.adults + +tp.children) + ' জন') + '</div>' : free === 0 ? '<div class="avail no">' + tb('Sold out for these dates', 'এই তারিখে খালি নেই') + '</div>' : free <= 2 ? '<div class="avail low">' + tb('Only ' + free + ' left', 'আর মাত্র ' + free + 'টি') + '</div>' : '<div class="avail ok">' + tb('Available', 'খালি আছে') + '</div>';
    return '<article class="room"><div class="ph"><img src="' + UP(tp.photo) + '" alt="' + h(tp.name) + '" loading="lazy" width="720" height="480"><span class="tag">' + h(tp.size) + '</span></div><div class="bd"><h3>' + h(tp.name) + '</h3>' +
      '<div class="meta"><span>' + icon('bed', 16) + h(tp.beds) + '</span><span>' + icon('users', 16) + tb('Up to ' + tp.adults + ' adults', 'সর্বোচ্চ ' + tp.adults + ' জন বড়') + '</span></div>' +
      (tp.description ? '<p style="color:var(--mut);font-size:14.5px;margin-bottom:12px">' + h(tp.description) + '</p>' : '') +
      '<ul>' + String(tp.amenities || '').split(',').slice(0, 4).map(a => '<li>' + h(a.trim()) + '</li>').join('') + '</ul>' +
      '<div class="ft"><div class="price"><b>' + money(q.rate) + '</b> <small>/ ' + tb('night', 'রাত') + '</small>' + av + '</div>' +
      '<button class="btn ' + (free && fits ? 'btn-navy' : 'btn-line') + '" data-a="book" data-id="' + tp.id + '"' + (free && fits ? '' : ' disabled style="opacity:.55;cursor:not-allowed"') + '>' + tb('Book', 'বুক করুন') + '</button></div></div></article>';
  }).join('');
}

let SHEET = null;
function closeSheet(fromPop) { if (!SHEET) return; SHEET.remove(); SHEET = null; document.body.style.overflow = ''; if (!fromPop && history.state && history.state.sheet) history.back(); }
function openSheet(html) {
  closeSheet(true);
  SHEET = document.createElement('div'); SHEET.className = 'sheet-bg'; SHEET.innerHTML = '<div class="sheet" role="dialog" aria-modal="true">' + html + '</div>';
  document.body.appendChild(SHEET); document.body.style.overflow = 'hidden';
  if (!(history.state && history.state.sheet)) history.pushState({ sheet: 1 }, '');
  SHEET.addEventListener('click', e => { if (e.target === SHEET) closeSheet(); });
}
window.addEventListener('popstate', () => { if (SHEET) closeSheet(true); });

function bookSheet(typeId) {
  const tp = get('room_types', typeId), q = quote(typeId);
  openSheet('<div class="sheet-h"><h3>' + tb('Complete your booking', 'বুকিং সম্পূর্ণ করুন') + '</h3><button class="x" data-a="close" aria-label="Close">' + icon('x', 20) + '</button></div>' +
    '<form class="sheet-b" id="bkForm" novalidate><div class="sum"><img src="' + UP(tp.photo) + '" alt=""><div><b>' + h(tp.name) + '</b><small>' + dfmt(Q.ci) + ' → ' + dfmt(Q.co) + ' · ' + q.n + ' ' + tb(q.n > 1 ? 'nights' : 'night', 'রাত') + ' · ' + Q.g + ' ' + tb(Q.g > 1 ? 'guests' : 'guest', 'জন') + '</small></div></div>' +
    '<div class="grid2"><label class="fld full"><span>' + tb('Full name', 'পুরো নাম') + ' *</span><input name="name" autocomplete="name" required></label>' +
    '<label class="fld"><span>' + tb('Mobile number', 'মোবাইল নম্বর') + ' *</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01XXXXXXXXX" required></label>' +
    '<label class="fld"><span>' + tb('Email (optional)', 'ইমেইল (ঐচ্ছিক)') + '</span><input name="email" type="email" autocomplete="email"></label>' +
    '<label class="fld"><span>' + tb('Arrival time', 'কখন পৌঁছাবেন') + '</span><select name="arrival">' + ['14:00', '15:00', '16:00', '18:00', '20:00', '22:00'].map(x => '<option>' + x + '</option>').join('') + '</select></label>' +
    '<label class="fld"><span>' + tb('Meal plan', 'খাবার') + '</span><select name="meal"><option value="Room only">' + tb('Room only', 'শুধু রুম') + '</option><option value="Breakfast included">' + tb('With breakfast (pay at hotel)', 'নাশতাসহ (হোটেলে পরিশোধ)') + '</option></select></label>' +
    '<label class="fld full"><span>' + tb('Special requests (optional)', 'বিশেষ অনুরোধ (ঐচ্ছিক)') + '</span><textarea name="notes" placeholder="' + h(tb('Airport pickup, high floor, extra bed…', 'এয়ারপোর্ট পিকআপ, উপরের তলা, বাড়তি বেড…')) + '"></textarea></label></div>' +
    '<div class="bill"><div><span>' + money(q.rate) + ' × ' + q.n + ' ' + tb(q.n > 1 ? 'nights' : 'night', 'রাত') + '</span><span>' + money(q.base) + '</span></div><div><span>' + tb('Service charge', 'সার্ভিস চার্জ') + ' (' + q.scp + '%)</span><span>' + money(q.sc) + '</span></div><div><span>' + tb('VAT', 'ভ্যাট') + ' (' + q.vatp + '%)</span><span>' + money(q.vat) + '</span></div><div class="tt"><span>' + tb('Total', 'মোট') + '</span><span>' + money(q.total) + '</span></div></div>' +
    '<p class="note">' + icon('info-circle', 16) + '<span>' + h(tb('No payment now. Pay at the hotel by cash, card, bKash or Nagad. Free cancellation up to 24 hours before arrival.', 'এখন কোনো টাকা লাগবে না। হোটেলে নগদ, কার্ড, বিকাশ বা নগদে পরিশোধ করবেন। পৌঁছানোর ২৪ ঘণ্টা আগে পর্যন্ত ফ্রি বাতিল।')) + '</span></p></form>' +
    '<div class="sheet-f"><div class="price"><small>' + tb('Total', 'মোট') + '</small><br><b>' + money(q.total) + '</b></div><button class="btn btn-gold" data-a="confirm" data-id="' + typeId + '">' + icon('check', 18) + tb('Confirm booking', 'বুকিং নিশ্চিত করুন') + '</button></div>');
  setTimeout(() => { const f = SHEET && SHEET.querySelector('[name=name]'); if (f && matchMedia('(min-width:761px)').matches) f.focus(); }, 50);
}

function setErr(f, name, msg) { const el = f.elements[name].closest('.fld'); el.classList.toggle('err', !!msg); let m = el.querySelector('.em'); if (msg) { if (!m) { m = document.createElement('span'); m.className = 'em'; el.appendChild(m); } m.textContent = msg; } else if (m) m.remove(); return !msg; }
function confirmBooking(typeId) {
  const f = document.getElementById('bkForm'); const d = Object.fromEntries(new FormData(f));
  let ok = setErr(f, 'name', d.name.trim().length < 3 ? tb('Please write your full name', 'আপনার পুরো নাম লিখুন') : '');
  ok = setErr(f, 'phone', !okPhone(d.phone) ? tb('Enter a valid mobile number, e.g. 01712345678', 'সঠিক মোবাইল নম্বর দিন, যেমন 01712345678') : '') && ok;
  ok = setErr(f, 'email', !okMail(d.email.trim()) ? tb('This email does not look right', 'ইমেইলটা ঠিক মনে হচ্ছে না') : '') && ok;
  if (!ok) { const e = f.querySelector('.err input'); if (e) e.focus(); return; }
  if (diffDays(Q.ci, Q.co) < 1 || Q.ci < today()) { toastS(tb('Please choose valid dates', 'সঠিক তারিখ দিন')); return; }
  const room = freeOf(typeId)[0];
  if (!room) { closeSheet(); renderRooms(); toastS(tb('Sorry, this room type was just booked. Please pick another.', 'দুঃখিত, এই রুম এইমাত্র বুক হয়ে গেছে। অন্য রুম বেছে নিন।')); return; }
  const phone = d.phone.replace(/[\s-]/g, ''); const q = quote(typeId);
  let g = all('guests').find(x => String(x.phone).replace(/[\s-]/g, '') === phone);
  if (!g) g = add('guests', { name: d.name.trim(), phone, email: d.email.trim(), id_type: '', id_no: '', nationality: 'Bangladeshi', gender: '', dob: '', address: '', company: '', vip: 0, blacklist: 0, notes: '', created: today() });
  const adults = Math.min(Q.g, +get('room_types', typeId).adults), children = Math.max(0, Q.g - adults);
  const b = add('bookings', { code: nextCode('BK', 'bookings'), group_code: '', guest_id: g.id, room_id: room.id, check_in: Q.ci, check_out: Q.co, adults, children, rate: q.rate, discount: 0,
    status: 'pending', source: 'Website', meal_plan: d.meal, arrival_time: d.arrival, notes: d.notes.trim(), late_fee: 0, invoice_no: '', actual_in: '', actual_out: '', created: today(), created_by: null });
  logAct('Website booking', b.code + ' · ' + g.name);
  DB.touched = 1; saveDB();
  const tp = get('room_types', typeId);
  SHEET.querySelector('.sheet').innerHTML = '<div class="sheet-h"><h3>' + tb('Booking received', 'বুকিং পাওয়া গেছে') + '</h3><button class="x" data-a="close" aria-label="Close">' + icon('x', 20) + '</button></div>' +
    '<div class="sheet-b"><div class="done"><div class="ok">' + icon('circle-check', 40) + '</div><h3>' + tb('Thank you, ' + g.name.split(' ')[0] + '!', 'ধন্যবাদ, ' + g.name.split(' ')[0] + '!') + '</h3><p style="color:var(--mut)">' + h(tb('Your booking request is with our front desk. We will call you on ' + phone + ' to confirm.', 'আপনার বুকিং অনুরোধ ফ্রন্ট ডেস্কে পৌঁছেছে। নিশ্চিত করতে ' + phone + ' নম্বরে ফোন করব।')) + '</p>' +
    '<div class="code">' + h(b.code) + '</div>' +
    '<div class="bill"><div><span>' + tb('Room', 'রুম') + '</span><b>' + h(tp.name) + '</b></div><div><span>' + tb('Check-in', 'চেক-ইন') + '</span><b>' + dfmt(Q.ci) + ', ' + h(S().check_in_time) + '</b></div><div><span>' + tb('Check-out', 'চেক-আউট') + '</span><b>' + dfmt(Q.co) + ', ' + h(S().check_out_time) + '</b></div><div><span>' + tb('Guests', 'অতিথি') + '</span><b>' + Q.g + '</b></div><div class="tt"><span>' + tb('Total to pay at hotel', 'হোটেলে পরিশোধ করবেন') + '</span><span>' + money(q.total) + '</span></div></div>' +
    '<p class="note" style="justify-content:center">' + icon('phone', 16) + '<span>' + h(S().hotel_name + ' · ' + S().phone) + '</span></p></div></div>' +
    '<div class="sheet-f"><button class="btn btn-line" data-a="print">' + icon('printer', 18) + tb('Print / save PDF', 'প্রিন্ট / PDF') + '</button><button class="btn btn-navy" data-a="close">' + tb('Done', 'ঠিক আছে') + '</button></div>';
  renderRooms();
}

function boot() {
  applyTheme(); document.body.className = 'lang-' + LANG; document.documentElement.lang = LANG === 'bn' ? 'bn' : 'en';
  document.getElementById('site').innerHTML = page(); renderRooms();
  const hdr = document.getElementById('hdr'); const onS = () => hdr.classList.toggle('solid', window.scrollY > 40); onS();
  window.onscroll = onS;
  document.getElementById('bbar').addEventListener('submit', e => {
    e.preventDefault(); const ci = document.getElementById('qci').value, co = document.getElementById('qco').value;
    if (!ci || !co || ci < today()) { toastS(tb('Please choose a check-in date from today', 'আজ বা পরের কোনো চেক-ইন তারিখ দিন')); return; }
    if (co <= ci) { toastS(tb('Check-out must be after check-in', 'চেক-আউট চেক-ইনের পরে হতে হবে')); return; }
    if (diffDays(ci, co) > 30) { toastS(tb('Online booking is up to 30 nights. Please call us for longer stays.', 'অনলাইনে সর্বোচ্চ ৩০ রাত। বেশি হলে ফোন করুন।')); return; }
    Q.ci = ci; Q.co = co; Q.g = +document.getElementById('qg').value; renderRooms();
    document.getElementById('rooms').scrollIntoView({ behavior: 'smooth' });
  });
  document.getElementById('qci').addEventListener('change', e => { const co = document.getElementById('qco'); co.min = addDays(e.target.value, 1); if (co.value <= e.target.value) co.value = addDays(e.target.value, 1); });
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
  if (k === 'lang') { LANG = LANG === 'bn' ? 'en' : 'bn'; try { localStorage.setItem('hms-lang', LANG); } catch (x) {} boot(); }
  else if (k === 'mcat') { MENU_CAT = +a.dataset.id; document.querySelectorAll('.mtabs button').forEach(b => { const on = +b.dataset.id === MENU_CAT; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); document.getElementById('mlist').innerHTML = menuItems(); }
  else if (k === 'book') bookSheet(+a.dataset.id);
  else if (k === 'confirm') confirmBooking(+a.dataset.id);
  else if (k === 'close') closeSheet();
  else if (k === 'print') window.print();
  else if (k === 'toTop') { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); setTimeout(() => { const i = document.getElementById('qci'); if (i) i.focus({ preventScroll: true }); }, 500); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
const SITE_HASH = ['', '#top', '#rooms', '#amenities', '#dining', '#menu', '#gallery', '#contact'];
if (!SITE_HASH.includes(location.hash)) location.replace('staff.html' + location.hash);
document.addEventListener('DOMContentLoaded', () => { loadDB(); document.title = S().hotel_name + ' · ' + tb('Hotel in ' + placeLine(), placeLine() + '-এ হোটেল'); boot(); });
