/* Northmere House public website: rooms, dining, contact and online booking.
   Uses the same browser data as the management system, so a booking made here
   shows up in Booking & Reservation as a pending website booking. */
const UP = p => p;
const logoSrc = v => UP(v === 'white' ? (S().logo_white || 'img/logo-white.webp') : (S().logo_navy || 'img/logo-black.webp'));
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

/* Overview page sections, laid out like a big booking site but for one hotel (owner reference, 29 Dec) */
const FAVS = () => { try { return JSON.parse(localStorage.getItem('hms-favs') || '[]'); } catch (e) { return []; } };
function homeMore(st, types, dishes, minRate) {
  const fav = FAVS(), n = stayNights();
  const row = (id, title, sub, items, more) => '<section class="hrow"><div class="wrap"><div class="hh"><div><h2>' + h(title) + '</h2>' + (sub ? '<p>' + h(sub) + '</p>' : '') + '</div>' + (more || '') + '</div><div class="rail-w"><div class="rail" id="' + id + '">' + items + '</div><button class="rail-btn prev" data-a="rail" data-id="' + id + ':-1" aria-label="' + tb('Previous', 'আগে') + '">' + icon('chevron-left', 20) + '</button><button class="rail-btn next" data-a="rail" data-id="' + id + ':1" aria-label="' + tb('Next', 'পরে') + '">' + icon('chevron-right', 20) + '</button></div></div></section>';
  const recent = '<section class="hrow"><div class="wrap"><div class="hh"><div><h2>' + tb('Your search', 'আপনার খোঁজ') + '</h2></div></div><a class="recent" href="#rooms"><img src="' + h((types[0] || {}).photo || 'img/login.webp') + '" alt="" loading="lazy"><div><b>' + h(st.hotel_name) + '</b><span>' + icon('calendar', 14) + dfmt(Q.ci) + ' – ' + dfmt(Q.co) + '</span><span>' + icon('users', 14) + Q.g + ' ' + tb(Q.g > 1 ? 'guests' : 'guest', 'জন') + '</span></div></a></div></section>';
  const offer = '<section class="hrow"><div class="wrap"><div class="hh"><div><h2>' + tb('Offers', 'অফার') + '</h2><p>' + tb('Good to know before you book', 'বুক করার আগে জেনে নিন') + '</p></div></div><div class="offer"><div><small>' + tb('Suites', 'স্যুট') + '</small><h3>' + tb('Free airport pickup with every suite', 'প্রতিটি স্যুটের সাথে ফ্রি এয়ারপোর্ট পিকআপ') + '</h3><p>' + tb('Book a Junior or Presidential Suite and our driver meets you at arrivals. Pay at the hotel.', 'জুনিয়র বা প্রেসিডেনশিয়াল স্যুট বুক করুন, আমাদের ড্রাইভার এয়ারপোর্টে থাকবে। টাকা দেবেন হোটেলে।') + '</p><a class="btn btn-dark" href="#rooms" data-a="rfgo" data-id="family">' + tb('See suites', 'স্যুট দেখুন') + '</a></div><img src="img/room-presidential.webp" alt="" loading="lazy"></div></div></section>';
  const tiles = [['rooms', tb('Rooms & suites', 'রুম ও স্যুট'), 'img/room-presidential.webp'], ['dining', tb('Restaurant', 'রেস্টুরেন্ট'), (dishes[0] || {}).photo || 'img/login.webp'], ['amenities', tb('Pool & spa', 'পুল ও স্পা'), 'img/login.webp'], ['gallery', tb('Gallery', 'ছবি'), 'img/exterior.webp'], ['location', tb('Location', 'লোকেশন'), 'img/bathroom.webp']];
  const explore = '<section class="hrow"><div class="wrap"><div class="hh"><div><h2>' + h(tb('Explore ' + st.hotel_name, st.hotel_name + ' ঘুরে দেখুন')) + '</h2><p>' + tb('Everything you need for a calm, easy stay', 'আরামের থাকার জন্য যা যা লাগে') + '</p></div></div><div class="tiles">' + tiles.map(([id, l, img], i) => '<a class="tile t' + i + '" href="#' + id + '"><img src="' + h(img) + '" alt="" loading="lazy"><b>' + h(l) + '</b></a>').join('') + '</div></div></section>';
  const byType = row('rtype', tb('Browse by room type', 'ধরন দেখে রুম বাছুন'), '', types.map(tp => '<a class="pcard" href="#rooms"><img src="' + h(tp.photo) + '" alt="" loading="lazy"><b>' + h(tp.name) + '</b><span>' + h(tp.size) + ' · ' + h(tp.beds) + '</span></a>').join(''));
  const best = row('rbest', tb('Stay in our best rooms', 'আমাদের সেরা রুমে থাকুন'), tb('Prices for ' + n + ' nights, taxes and service included', n + ' রাতের দাম, ট্যাক্স ও সার্ভিস সহ'), types.slice().reverse().map(tp => { const q = quote(tp.id), free = freeOf(tp.id).length;
    return '<article class="scard"><div class="ph"><img src="' + h(tp.photo) + '" alt="" loading="lazy"><button class="fav' + (fav.includes(tp.id) ? ' on' : '') + '" data-a="fav" data-id="' + tp.id + '" aria-label="' + tb('Save', 'সেভ') + '" aria-pressed="' + fav.includes(tp.id) + '">' + icon('heart', 18) + '</button></div><div class="bd"><small>' + tb('Room', 'রুম') + ' <span class="st">' + icon('star', 11).repeat(+st.star || 5) + '</span></small><b>' + h(tp.name) + '</b><span class="sloc">' + h(placeLine()) + '</span><ul>' + String(tp.amenities || '').split(',').slice(0, 3).map(a => '<li>' + icon('check', 14) + h(a.trim()) + '</li>').join('') + '</ul>' + (free && free <= 2 ? '<em class="left">' + tb('Only ' + free + ' left', 'আর মাত্র ' + free + 'টি') + '</em>' : '') + '<div class="pr"><small>' + tb(n + ' nights', n + ' রাত') + '</small> <b>' + money(q.total) + '</b></div><button class="lnk" data-a="book" data-id="' + tp.id + '"' + (free ? '' : ' disabled') + '>' + (free ? tb('Book room', 'রুম বুক করুন') + ' ' + icon('arrow-right', 14) : tb('Sold out for these dates', 'এই তারিখে খালি নেই')) + '</button></div></article>'; }).join(''), '<a class="lnk" href="#rooms">' + tb('See all rooms', 'সব রুম দেখুন') + '</a>');
  const food = row('rfood', tb('Taste our kitchen', 'আমাদের খাবার'), tb('Bangladeshi favourites and international plates, all day', 'দেশি প্রিয় খাবার আর বিদেশি পদ, সারাদিন'), dishes.slice(0, 8).map(d => '<a class="pcard" href="#menu"><img src="' + h(d.photo) + '" alt="" loading="lazy"><b>' + h(d.name) + '</b><span>' + money(d.price) + '</span></a>').join(''), '<a class="lnk" href="#menu">' + tb('See the menu', 'মেনু দেখুন') + '</a>');
  const direct = '<section class="hrow"><div class="wrap"><div class="hh"><div><h2>' + tb('Book direct, stay easy', 'সরাসরি বুক করুন, নিশ্চিন্তে থাকুন') + '</h2></div></div><div class="offer slim"><div><h3>' + tb('No booking fees. Pay at the hotel.', 'কোনো বুকিং ফি নেই। টাকা দেবেন হোটেলে।') + '</h3><p>' + tb('Free cancellation up to 24 hours before arrival. Cash, card, bKash or Nagad.', 'পৌঁছানোর ২৪ ঘণ্টা আগে পর্যন্ত ফ্রি বাতিল। নগদ, কার্ড, বিকাশ বা নগদ।') + '</p><div class="dl2"><a class="btn btn-dark" href="#rooms">' + tb('Check free rooms', 'খালি রুম দেখুন') + '</a><button class="lnk" data-a="myBk">' + tb('Find my booking', 'আমার বুকিং খুঁজুন') + '</button></div></div><span class="big-ic">' + icon('wallet', 54) + '</span></div></div></section>';
  const KN = [[tb('Rooms', 'রুম'), types.map(tp => [tp.name, '#rooms'])], [tb('Dining', 'খাবার'), [[tb('Restaurant & café', 'রেস্টুরেন্ট ও ক্যাফে'), '#dining'], [tb('Restaurant menu', 'মেনু'), '#menu'], [tb('Room service 24 hours', '২৪ ঘণ্টা রুম সার্ভিস'), '#dining'], [tb('Breakfast buffet', 'নাশতার বুফে'), '#dining']]], [tb('Services', 'সুবিধা'), [[tb('Outdoor pool', 'সুইমিং পুল'), '#amenities'], [tb('Spa & massage', 'স্পা ও ম্যাসাজ'), '#amenities'], [tb('Fitness centre', 'জিম'), '#amenities'], [tb('Airport transfer', 'এয়ারপোর্ট ট্রান্সফার'), '#amenities'], [tb('Free parking', 'ফ্রি পার্কিং'), '#amenities']]], [tb('Good to know', 'জেনে রাখুন'), [[tb('Check-in and check-out', 'চেক-ইন ও চেক-আউট'), '#facts'], [tb('Questions', 'প্রশ্ন'), '#faq'], [tb('Nearby', 'আশেপাশে'), '#nearby'], [tb('Location and map', 'লোকেশন ও ম্যাপ'), '#location'], [tb('My booking', 'আমার বুকিং'), '#']]]];
  const know = '<section class="hrow"><div class="wrap"><div class="hh"><div><h2>' + h(tb('Popular at ' + st.hotel_name, st.hotel_name + '-এ জনপ্রিয়')) + '</h2></div></div><div class="kpills" role="tablist">' + KN.map(([l], i) => '<button role="tab" data-a="kn" data-id="' + i + '" class="' + (i ? '' : 'on') + '" aria-selected="' + !i + '">' + h(l) + '</button>').join('') + '</div>' + KN.map(([, ls], i) => '<div class="klinks"' + (i ? ' hidden' : '') + ' data-k="' + i + '">' + ls.map(([t, hr]) => '<a href="' + hr + '"' + (hr === '#' ? ' data-a="myBk"' : '') + '>' + h(t) + '</a>').join('') + '</div>').join('') + '</div></section>';
  return recent + offer + explore + byType + best + food + direct + know;
}
function page() {
  const st = S(), types = sellTypes();
  const minRate = Math.min(...types.map(t => +t.base_rate));
  const city = placeLine().split(',').pop().trim();
  const dishes = all('menu_items').filter(m => m.photo && m.available);
  const amen = [['wifi', tb('Free high-speed Wi-Fi', 'ফ্রি দ্রুত ওয়াই-ফাই'), tb('In every room and public area', 'সব রুম ও লবিতে')], ['swimming', tb('Outdoor pool', 'সুইমিং পুল'), tb('Open 7 am to 10 pm', 'সকাল ৭টা থেকে রাত ১০টা')],
    ['massage', tb('Spa & massage', 'স্পা ও ম্যাসাজ'), tb('Book at the front desk', 'ফ্রন্ট ডেস্কে বুক করুন')], ['tools-kitchen-2', tb('Restaurant & café', 'রেস্টুরেন্ট ও ক্যাফে'), tb('Bangladeshi, Asian and continental', 'দেশি, এশিয়ান ও কন্টিনেন্টাল')],
    ['plane-arrival', tb('Airport transfer', 'এয়ারপোর্ট ট্রান্সফার'), tb('Book a car with your room', 'রুমের সাথে গাড়ি বুক করুন')], ['parking', tb('Free parking', 'ফ্রি পার্কিং'), tb('Secure basement parking', 'নিরাপদ বেসমেন্ট পার্কিং')],
    ['barbell', tb('Fitness centre', 'জিম'), tb('Open 24 hours', '২৪ ঘণ্টা খোলা')], ['clock-hour-4', tb('24-hour front desk', '২৪ ঘণ্টা ফ্রন্ট ডেস্ক'), tb('Always here to help', 'সবসময় সাহায্যের জন্য')]];
  const near = [['map-pin', tb('Gulshan Lake Park', 'গুলশান লেক পার্ক'), tb('0.8 km · 3 min by car', '০.৮ কিমি · গাড়িতে ৩ মিনিট'), tb('A green lakeside walk for a quiet morning or evening.', 'লেকের পাশে সবুজ হাঁটার পথ, সকাল বা সন্ধ্যার জন্য।')],
    ['plane-arrival', tb('Hazrat Shahjalal International Airport', 'হযরত শাহজালাল আন্তর্জাতিক বিমানবন্দর'), tb('9 km · 25 min by car', '৯ কিমি · গাড়িতে ২৫ মিনিট'), tb('Book an airport transfer with your room.', 'রুমের সাথে এয়ারপোর্ট ট্রান্সফার বুক করুন।')],
    ['building', tb('Gulshan 1 & 2 shopping', 'গুলশান ১ ও ২ শপিং'), tb('1.5 km · 6 min by car', '১.৫ কিমি · গাড়িতে ৬ মিনিট'), tb('Shops, cafés and restaurants close by.', 'কাছেই দোকান, ক্যাফে আর রেস্টুরেন্ট।')],
    ['building', tb('Bashundhara City', 'বসুন্ধরা সিটি'), tb('7 km · 25 min by car', '৭ কিমি · গাড়িতে ২৫ মিনিট'), tb('One of the largest shopping malls in South Asia.', 'দক্ষিণ এশিয়ার বড় শপিং মলগুলোর একটি।')],
    ['building', tb('National Parliament House', 'জাতীয় সংসদ ভবন'), tb('8 km · 30 min by car', '৮ কিমি · গাড়িতে ৩০ মিনিট'), tb('Louis Kahn’s landmark building and its open lawns.', 'লুই কানের বিখ্যাত স্থাপত্য আর খোলা মাঠ।')],
    ['map-pin', tb('Hatirjheel', 'হাতিরঝিল'), tb('5 km · 18 min by car', '৫ কিমি · গাড়িতে ১৮ মিনিট'), tb('Lakeside roads, bridges and evening lights.', 'লেকের পাশে রাস্তা, ব্রিজ আর সন্ধ্যার আলো।')]];
  const faq = [[tb('What are the check-in and check-out times?', 'চেক-ইন আর চেক-আউট কখন?'), tb('Check-in is from ' + st.check_in_time + ' and check-out is by ' + st.check_out_time + '. Early check-in and late check-out depend on availability.', 'চেক-ইন ' + st.check_in_time + ' থেকে, চেক-আউট ' + st.check_out_time + ' এর মধ্যে। আগে চেক-ইন বা দেরিতে চেক-আউট রুম খালি থাকার উপর নির্ভর করে।')],
    [tb('Do I pay online?', 'অনলাইনে কি টাকা দিতে হবে?'), tb('No. Your booking is confirmed by phone and you pay at the hotel by cash, card, bKash or Nagad.', 'না। ফোনে বুকিং নিশ্চিত করা হয়, টাকা দেবেন হোটেলে নগদ, কার্ড, বিকাশ বা নগদে।')],
    [tb('Can I cancel my booking?', 'বুকিং কি বাতিল করা যায়?'), tb('Yes, free of charge up to 24 hours before arrival. Call the front desk with your booking number.', 'হ্যাঁ, পৌঁছানোর ২৪ ঘণ্টা আগে পর্যন্ত ফ্রি। বুকিং নম্বর নিয়ে ফ্রন্ট ডেস্কে ফোন করুন।')],
    [tb('Is breakfast included?', 'নাশতা কি দামের মধ্যে আছে?'), tb('Room prices are room only. You can add breakfast when you book or at the desk.', 'রুমের দাম শুধু রুমের। বুকিংয়ের সময় বা ফ্রন্ট ডেস্কে নাশতা যোগ করা যায়।')],
    [tb('Is there parking?', 'পার্কিং আছে?'), tb('Yes, free secure basement parking for guests.', 'হ্যাঁ, অতিথিদের জন্য ফ্রি নিরাপদ বেসমেন্ট পার্কিং।')],
    [tb('Which ID do I need at check-in?', 'চেক-ইনে কোন পরিচয়পত্র লাগবে?'), tb('A national ID card or passport for every adult guest.', 'প্রত্যেক বড় অতিথির জাতীয় পরিচয়পত্র বা পাসপোর্ট।')]];
  const star = '<span class="stars" aria-label="' + (st.star || 5) + ' star">' + icon('star', 15).repeat(+st.star || 5) + '</span>';
  const tabs = [['#overview', tb('Overview', 'সংক্ষেপে'), 'home'], ['#rooms', tb('Rooms', 'রুম'), 'bed'], ['#dining', tb('Restaurant', 'রেস্টুরেন্ট'), 'tools-kitchen-2'], ['#menu', tb('Menu', 'মেনু'), 'chef-hat'], ['#amenities', tb('Services', 'সুবিধা'), 'sparkles'], ['#gallery', tb('Gallery', 'ছবি'), 'photo'], ['#facts', tb('Quick facts', 'জরুরি তথ্য'), 'info-circle'], ['#nearby', tb('Nearby', 'আশেপাশে'), 'building'], ['#location', tb('Location', 'ঠিকানা ও ম্যাপ'), 'map-pin'], ['#faq', tb('FAQ', 'প্রশ্ন'), 'list-details']];
  const sec = (id, title, sub, body) => '<section id="' + id + '"><div class="wrap"><div class="sec-h"><h2>' + title + '</h2>' + (sub ? '<p>' + h(sub) + '</p>' : '') + '</div>' + body + '</div></section>';
  return '<header class="hdr over" id="hdr"><div class="wrap"><a href="#top" class="logo" aria-label="' + h(st.hotel_name) + '"><img src="' + logoSrc('white') + '" alt="' + h(st.hotel_name) + '" width="128" height="42"></a>' +
    '<div class="tools"><span class="cur" title="' + tb('Prices in Bangladeshi taka', 'দাম বাংলাদেশি টাকায়') + '">BDT</span>' + langMenu() + '<a class="ic-btn help" href="#location" aria-label="' + tb('Help and contact', 'সাহায্য ও যোগাযোগ') + '">' + icon('info-circle', 20) + '</a>' +
    '<button class="pill mybk" data-a="myBk" aria-label="' + tb('My booking', 'আমার বুকিং') + '">' + icon('ticket', 16) + '<span>' + tb('My booking', 'আমার বুকিং') + '</span></button><a class="pill dark staff" href="staff.html" rel="nofollow">' + icon('lock', 15) + '<span>Staff login</span></a>' +
    '<button class="ic-btn mnu" data-a="siteMenu" aria-label="' + tb('Menu', 'মেনু') + '">' + icon('menu-2', 22) + '</button></div></div>' +
    '<div class="wrap"><nav class="tabs" id="tabs">' + tabs.map(([href, l, ic], i) => '<a href="' + href + '"' + (i ? '' : ' class="on"') + '>' + icon(ic, 17) + '<span>' + h(l) + '</span></a>').join('') + '</nav></div></header>' +
    '<main id="top"><section class="hero2"><img src="img/login.webp" alt="" fetchpriority="high"><div class="wrap"><div class="tx"><p class="kick">' + star + ' ' + h(placeLine()) + '</p><h1>' + h(tb('Your stay at ' + st.hotel_name, st.hotel_name + '-এ আপনার থাকা')) + '</h1><p class="sub">' + h(tb('Pick your dates, see free rooms and book in two minutes. Pay at the hotel.', 'তারিখ দিন, খালি রুম দেখুন, দুই মিনিটে বুক করুন। টাকা দেবেন হোটেলে।')) + '</p></div><div class="ph2"><figure class="c1"><img src="img/login.webp" alt="" fetchpriority="high"></figure><figure class="c2"><img src="img/room-suite.webp" alt="" loading="lazy"></figure><figure class="c3"><img src="img/exterior.webp" alt="" loading="lazy"></figure><a class="gal" href="#gallery">' + icon('photo', 16) + tb('See the gallery', 'সব ছবি দেখুন') + '</a></div></div></section>' +
    '<div class="strip" id="strip"><div class="wrap"><form class="bbar" id="bbar">' +
    '<label class="dl">' + icon('calendar', 20) + '<div><span>' + tb('Check-in', 'চেক-ইন') + '</span><b class="dtx" id="qciT">' + dfmt(Q.ci) + '</b><input type="date" id="qci" value="' + Q.ci + '" min="' + today() + '" required></div></label>' +
    '<label class="dl">' + icon('calendar', 20) + '<div><span>' + tb('Check-out', 'চেক-আউট') + '</span><b class="dtx" id="qcoT">' + dfmt(Q.co) + '</b><input type="date" id="qco" value="' + Q.co + '" min="' + addDays(today(), 1) + '" required></div></label>' +
    '<label>' + icon('users', 20) + '<div><span>' + tb('Guests', 'অতিথি') + '</span><select id="qg">' + [1, 2, 3, 4, 5, 6].map(n => '<option value="' + n + '"' + (n === Q.g ? ' selected' : '') + '>' + n + ' ' + (LANG === 'bn' && !BN_LIGHT ? 'জন' : (n > 1 ? 'adults' : 'adult')) + '</option>').join('') + '</select></div></label>' +
    '<button class="btn btn-dark">' + tb('Search', 'খালি রুম দেখুন') + '</button></form>' +
    '</div></div>' +
    '<section class="why"><div class="wrap"><h2>' + h(tb('Why ' + st.hotel_name, 'কেন ' + st.hotel_name)) + '</h2><div class="why4"><div>' + icon('wallet', 22) + '<b>' + tb('Pay at the hotel', 'টাকা দেবেন হোটেলে') + '</b><p>' + tb('No online payment needed. Pay by cash, card, bKash or Nagad when you arrive.', 'অনলাইনে টাকা লাগবে না। এসে নগদ, কার্ড, বিকাশ বা নগদে দিন।') + '</p></div><div>' + icon('clock', 22) + '<b>' + tb('Check-in from '+st.check_in_time+'', 'চেক-ইন '+st.check_in_time+' থেকে') + '</b><p>' + tb('Check-out by '+st.check_out_time+'. Tell us your arrival time when you book.', 'চেক-আউট '+st.check_out_time+'-এর মধ্যে। বুকিংয়ের সময় কখন আসবেন জানান।') + '</p></div><div>' + icon('tools-kitchen-2', 22) + '<b>' + tb('Room service 24 hours', '২৪ ঘণ্টা রুম সার্ভিস') + '</b><p>' + tb('All-day restaurant with Bangladeshi, Chinese, Thai and Continental food.', 'সারাদিনের রেস্টুরেন্ট: দেশি, চাইনিজ, থাই আর কন্টিনেন্টাল খাবার।') + '</p></div><div>' + icon('wifi', 22) + '<b>' + tb('Free Wi-Fi', 'ফ্রি Wi-Fi') + '</b><p>' + tb('Free Wi-Fi, air conditioning and a smart TV in every room type.', 'প্রতিটা রুমে ফ্রি Wi-Fi, এসি আর স্মার্ট টিভি।') + '</p></div></div></div></section>' +

    homeMore(st, types, dishes, minRate) + '<section id="overview"><div class="wrap"><div class="card ov"><div class="main"><h2>' + h(tb('Business comfort and resort-style calm in ' + city, city + '-এ ব্যবসার সুবিধা আর রিসোর্টের মতো শান্তি')) + '</h2>' +
    '<p>' + h(tb('Welcome to ' + st.hotel_name + '. Every room is quiet, spotless and made for real rest, with fast Wi-Fi, blackout curtains and a proper work desk.', st.hotel_name + '-এ স্বাগতম। প্রতিটি রুম শান্ত, পরিষ্কার আর আরামের জন্য তৈরি। দ্রুত ওয়াই-ফাই, অন্ধকার পর্দা আর কাজের ডেস্ক আছে।')) + '</p>' +
    '<p>' + h(tb('Our team looks after business travellers, families and long-stay guests with the same care. Breakfast, airport transfer and late check-out can be added at the desk.', 'ব্যবসায়ী, পরিবার আর দীর্ঘদিন থাকা অতিথি, সবার যত্ন একইভাবে নিই। নাশতা, এয়ারপোর্ট ট্রান্সফার আর দেরিতে চেক-আউট ফ্রন্ট ডেস্কে যোগ করা যায়।')) + '</p>' +
    '<div class="feat3"><div>' + icon('building', 34) + h(tb('Central location', 'শহরের কেন্দ্রে')) + '</div><div>' + icon('tools-kitchen-2', 34) + h(tb('All-day dining', 'সারাদিনের খাবার')) + '</div><div>' + icon('users-group', 34) + h(tb('Meetings & events', 'মিটিং ও অনুষ্ঠান')) + '</div></div></div>' +
    '<aside><h3>' + tb('Featured services', 'বিশেষ সুবিধা') + '</h3><ul>' + [tb('Breakfast buffet', 'নাশতার বুফে'), tb('Fitness centre', 'জিম'), tb('Free Wi-Fi', 'ফ্রি ওয়াই-ফাই'), tb('Meeting rooms', 'মিটিং রুম'), tb('Outdoor pool', 'সুইমিং পুল'), tb('Airport transfer', 'এয়ারপোর্ট ট্রান্সফার')].map(x => '<li>' + icon('check', 15) + h(x) + '</li>').join('') + '</ul></aside></div></div></section>' +

    '<section id="rooms" style="padding-top:0"><div class="wrap"><div class="rbar" id="rbar"></div><div class="sec-h"><h2>' + tb('Room types', 'রুমের ধরন') + '</h2><p id="stayLine"></p></div><div class="rfilt" id="rfilt" role="group" aria-label="' + tb('Filter rooms', 'রুম বাছাই') + '"></div><div class="rooms" id="roomList"></div></div></section>' +

    sec('facts', tb('Quick facts', 'জরুরি তথ্য'), '', '<div class="card qf"><table><thead><tr><th>' + tb('Check-in and check-out', 'চেক-ইন ও চেক-আউট') + '</th><th>' + tb('Rooms', 'রুম') + '</th><th>' + tb('Dining', 'খাবার') + '</th><th>' + tb('Parking', 'পার্কিং') + '</th><th>' + tb('Payment', 'পেমেন্ট') + '</th><th>' + tb('Location', 'অবস্থান') + '</th></tr></thead><tbody><tr>' +
      '<td>' + tb('Check-in', 'চেক-ইন') + ' ' + h(st.check_in_time) + '<br>' + tb('Check-out', 'চেক-আউট') + ' ' + h(st.check_out_time) + '</td><td>' + all('rooms').length + ' ' + tb('rooms, ' + types.length + ' room types', 'রুম, ' + types.length + ' ধরনের') + '</td><td>' + tb('Restaurant & café, room service 24 hours', 'রেস্টুরেন্ট ও ক্যাফে, ২৪ ঘণ্টা রুম সার্ভিস') + '</td><td>' + tb('Free basement parking', 'ফ্রি বেসমেন্ট পার্কিং') + '</td><td>' + tb('Cash, card, bKash, Nagad at the hotel', 'হোটেলে নগদ, কার্ড, বিকাশ, নগদ') + '</td><td>' + h(placeLine()) + '</td></tr></tbody></table></div>') +

    '<section id="dining" style="padding-top:0"><div class="wrap"><div class="card dine"><div class="txt"><h2>' + tb('Restaurant & café', 'রেস্টুরেন্ট ও ক্যাফে') + '</h2><p>' + h(tb('From kacchi biryani to grilled salmon, our kitchen cooks Bangladeshi favourites and international plates all day. Room service runs around the clock.', 'কাচ্চি বিরিয়ানি থেকে গ্রিলড স্যামন, দেশি আর বিদেশি খাবার সারাদিন। রুম সার্ভিস ২৪ ঘণ্টা।')) + '</p>' +
    '<div class="hours"><div><span>' + tb('Breakfast', 'নাশতা') + '</span><b>7:00 – 10:30</b></div><div><span>' + tb('Lunch', 'দুপুরের খাবার') + '</span><b>12:30 – 15:30</b></div><div><span>' + tb('Dinner', 'রাতের খাবার') + '</span><b>19:00 – 23:00</b></div><div><span>' + tb('Room service', 'রুম সার্ভিস') + '</span><b>' + tb('24 hours', '২৪ ঘণ্টা') + '</b></div></div>' +
    '<a class="btn btn-line" href="#menu" style="margin-top:20px">' + tb('See the menu', 'মেনু দেখুন') + '</a></div><div class="pic4">' + ['kacchi', 'salmon', 'tikka', 'cheesecake'].map(k => dishes.find(d => d.name.toLowerCase().includes(k))).filter(Boolean).map(d => '<figure><img src="' + h(d.photo) + '" alt="" loading="lazy"><figcaption>' + h(d.name) + '</figcaption></figure>').join('') + '</div></div></div></section>' +

    menuSection() +
    sec('amenities', tb('Amenities', 'সুবিধা'), tb('Thoughtful extras that make a stay easier, for one night or one month.', 'এক রাত বা এক মাস, থাকা সহজ করার মতো সব সুবিধা।'), '<div class="am-grid">' + amen.map(([ic, b, s]) => '<div>' + icon(ic, 28) + '<b>' + h(b) + '</b><small>' + h(s) + '</small></div>').join('') + '</div>') +
    sec('gallery', tb('Gallery', 'ছবি'), '', '<div class="gal">' + ['img/login.webp', 'img/room-suite.webp', 'img/bathroom.webp', 'img/room-executive.webp', 'img/exterior.webp'].map(g => '<img src="' + g + '" alt="" loading="lazy">').join('') + '</div>') +
    sec('nearby', tb('Nearby attractions', 'আশেপাশের জায়গা'), '', '<div class="near">' + near.map(([ic, b, d, p]) => '<div>' + icon(ic, 22) + '<b>' + h(b) + '</b><small>' + h(d) + '</small><p>' + h(p) + '</p></div>').join('') + '</div>') +
    '<section id="location" class="loc"><div class="wrap"><div class="sec-h"><h2>' + tb('How to get to ' + st.hotel_name, st.hotel_name + '-এ কীভাবে আসবেন') + '</h2><p>' + h(tb('From the airport it is about 25 minutes by car. Book a transfer and our driver meets you at arrivals.', 'বিমানবন্দর থেকে গাড়িতে প্রায় ২৫ মিনিট। ট্রান্সফার বুক করলে আমাদের ড্রাইভার আপনাকে নিতে আসবে।')) + '</p></div>' +
    '<div class="loc-g"><div class="c-card">' +
    '<div class="c-row">' + icon('map-pin', 20) + '<div><small>' + tb('Address', 'ঠিকানা') + '</small>' + h(st.address) + '</div></div>' +
    '<div class="c-row">' + icon('phone', 20) + '<div><small>' + tb('Reservations', 'রিজার্ভেশন') + '</small>' + h(st.phone) + '</div></div>' +
    '<div class="c-row">' + icon('mail', 20) + '<div><small>' + tb('Email', 'ইমেইল') + '</small>' + h(st.email) + '</div></div>' +
    '<div class="c-row">' + icon('plane-arrival', 20) + '<div><small>' + tb('From the airport', 'বিমানবন্দর থেকে') + '</small>' + h(tb('About 9 km, 25 minutes by car', 'প্রায় ৯ কিমি, গাড়িতে ২৫ মিনিট')) + '</div></div>' +
    '<a class="btn btn-dark" href="#top" data-a="toTop" style="margin-top:14px">' + tb('Book your stay', 'রুম বুক করুন') + '</a></div>' +
    '<div class="c-map"><iframe title="' + h(tb('Map', 'ম্যাপ')) + '" src="https://maps.google.com/maps?q=' + mapQ() + '&z=15&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe><a class="btn btn-dark" href="https://www.google.com/maps/search/?api=1&query=' + mapQ() + '" target="_blank" rel="noopener">' + icon('map-pin', 17) + tb('Open in Google Maps', 'গুগল ম্যাপে খুলুন') + '</a></div></div></div></section>' +
    sec('faq', tb('Frequently asked questions', 'সাধারণ প্রশ্ন'), '', '<div class="card faq">' + faq.map(([q, a]) => '<details><summary>' + h(q) + icon('plus', 18) + '</summary><p>' + h(a) + '</p></details>').join('') + '</div>') +
    '</main><footer class="foot2"><div class="wrap"><div class="fcols">' +
    '<div><h4>' + tb('Your stay', 'আপনার থাকা') + '</h4><a href="#rooms">' + tb('Rooms and prices', 'রুম ও দাম') + '</a><a href="#" data-a="myBk">' + tb('My booking', 'আমার বুকিং') + '</a><a href="#facts">' + tb('Check-in and check-out', 'চেক-ইন ও চেক-আউট') + '</a><a href="#faq">' + tb('Questions', 'প্রশ্ন') + '</a></div>' +
    '<div><h4>' + tb('Discover', 'ঘুরে দেখুন') + '</h4><a href="#dining">' + tb('Restaurant', 'রেস্টুরেন্ট') + '</a><a href="#menu">' + tb('Menu', 'মেনু') + '</a><a href="#amenities">' + tb('Services', 'সুবিধা') + '</a><a href="#gallery">' + tb('Gallery', 'ছবি') + '</a><a href="#nearby">' + tb('Nearby', 'আশেপাশে') + '</a></div>' +
    '<div><h4>' + tb('Contact', 'যোগাযোগ') + '</h4><a href="tel:' + h(String(st.phone).replace(/[^\d+]/g, '')) + '">' + h(st.phone) + '</a><a href="mailto:' + h(st.email) + '">' + h(st.email) + '</a><a href="#location">' + h(placeLine()) + '</a></div>' +
    '<div><h4>' + tb('Hotel', 'হোটেল') + '</h4><a href="#overview">' + tb('About the hotel', 'হোটেল সম্পর্কে') + '</a><a href="#location">' + tb('Location and map', 'ঠিকানা ও ম্যাপ') + '</a><a href="staff.html" rel="nofollow">Staff login</a></div></div>' +
    '<div class="fmeta"><span class="lc">' + flag(LANG) + '<span>' + h(LANGS.find(l => l[0] === LANG)[1]) + '</span></span><b>BDT</b></div>' +
    '<div class="fcp">© ' + new Date().getFullYear() + ' ' + h(st.hotel_name) + '. ' + tb('All rights reserved.', 'সর্বস্বত্ব সংরক্ষিত।') + '</div>' +
    '<div class="fnames"><img src="' + logoSrc('navy') + '" alt="' + h(st.hotel_name) + '" width="110" height="36" loading="lazy"><span class="sep"></span><div class="cr"><small>Designed &amp; developed by</small><div><a class="mk mk-ab" href="https://www.linkedin.com/in/abid-islam-a926ab2b5/" target="_blank" rel="noopener"><span class="mi">in</span>Abid Islam</a><a class="mk mk-bx" href="https://boostnixmedia.com/" target="_blank" rel="noopener"><span class="mi">B</span>Boostnix Media</a><span class="mk mk-ad"><span class="mi">A</span>Abidora</span></div></div></div></div></footer>' +
    '<div class="mbar"><div><small>' + tb('Rooms from', 'রুম শুরু') + '</small><b>' + money(minRate) + '</b> <small style="display:inline">/ ' + tb('night', 'রাত') + '</small></div><a class="btn btn-dark" href="#top" data-a="toTop">' + tb('Book now', 'বুক করুন') + '</a></div>';
}

let MENU_CAT = 0;
function menuSection() {
  const cats = all('menu_categories').sort((a, b) => a.sort - b.sort).filter(c => all('menu_items').some(m => m.category_id === c.id && m.available));
  if (!MENU_CAT && cats[0]) MENU_CAT = cats[0].id;
  return '<section id="menu" style="padding-top:0"><div class="wrap"><div class="sec-h"><h2>' + tb('Restaurant menu', 'রেস্টুরেন্ট মেনু') + '</h2><p>' + h(tb('Service charge and VAT are added to the bill.', 'বিলে সার্ভিস চার্জ ও ভ্যাট যোগ হবে।')) + '</p></div>' +
    '<div class="card mwrap"><div class="mtabs" role="tablist">' + cats.map(c => '<button role="tab" data-a="mcat" data-id="' + c.id + '" class="' + (c.id === MENU_CAT ? 'on' : '') + '" aria-selected="' + (c.id === MENU_CAT) + '">' + h(t(c.name)) + '</button>').join('') + '</div>' +
    '<div class="mlist" id="mlist">' + menuItems() + '</div></div></div></section>';
}
function menuItems() {
  return all('menu_items').filter(m => m.category_id === MENU_CAT && m.available).map(m => '<div class="mi">' + (m.photo ? '<img src="' + h(m.photo) + '" alt="" loading="lazy" width="56" height="56">' : '<span class="mi-ph">' + icon('tools-kitchen-2', 20) + '</span>') +
    '<div class="mi-t"><b>' + h(m.name) + '</b>' + (m.veg ? '<small class="veg">' + tb('Vegetarian', 'নিরামিষ') + '</small>' : '') + '</div><span class="mi-p">' + money(m.price) + '</span></div>').join('');
}
let RF = 'all';
function renderRooms() {
  const n = stayNights();
  document.getElementById('stayLine').textContent = tb('{1} to {2} · {3} nights · {4} guests', '{1} থেকে {2} · {3} রাত · {4} জন').replace('{1}', dfmt(Q.ci)).replace('{2}', dfmt(Q.co)).replace('{3}', n).replace('{4}', Q.g);
  const RFS = [['all', tb('All rooms', 'সব রুম')], ['free', tb('Available', 'খালি আছে')], ['family', tb('3+ adults', '৩+ বড় মানুষ')], ['lux', tb('Suites first', 'স্যুট আগে')]];
  document.getElementById('rfilt').innerHTML = RFS.map(([k, l]) => '<button type="button" data-a="rf" data-id="' + k + '" class="' + (RF === k ? 'on' : '') + '" aria-pressed="' + (RF === k) + '">' + h(l) + '</button>').join('');
  let list = sellTypes();
  if (RF === 'free') list = list.filter(tp => freeOf(tp.id).length && Q.g <= +tp.adults + +tp.children);
  if (RF === 'family') list = list.filter(tp => +tp.adults >= 3);
  if (RF === 'lux') list = list.slice().sort((a, b) => quote(b.id).rate - quote(a.id).rate);
  document.getElementById('roomList').innerHTML = (list.length ? '' : '<p class="rnone">' + tb('No rooms match. Try another filter or other dates.', 'মিলছে না। অন্য বাছাই বা অন্য তারিখ দেখুন।') + '</p>') + list.map(tp => {
    const q = quote(tp.id), free = freeOf(tp.id).length, cap = +tp.adults + +tp.children, fits = Q.g <= cap;
    const av = !fits ? '<div class="avail no">' + tb('Up to ' + cap + ' guests', 'সর্বোচ্চ ' + cap + ' জন') + '</div>' : free === 0 ? '<div class="avail no">' + tb('Sold out for these dates', 'এই তারিখে খালি নেই') + '</div>' : free <= 2 ? '<div class="avail low">' + tb('Only ' + free + ' left', 'আর মাত্র ' + free + 'টি') + '</div>' : '<div class="avail ok">' + tb('Available', 'খালি আছে') + '</div>';
    return '<article class="room"><div class="ph"><img src="' + h(tp.photo) + '" alt="" loading="lazy" width="720" height="480"><span class="tag">' + h(tp.size) + '</span><h3>' + h(tp.name) + '</h3></div><div class="bd"><div class="rn">' + h(tp.name) + '</div>' +
      '<div class="meta"><span>' + icon('bed', 16) + h(tp.beds) + '</span><span>' + icon('users', 16) + tb('Up to ' + tp.adults + ' adults', 'সর্বোচ্চ ' + tp.adults + ' জন বড়') + '</span></div>' +
      (tp.description ? '<p>' + h(tp.description) + '</p>' : '') +
      '<ul>' + String(tp.amenities || '').split(',').slice(0, 3).map(a => '<li>' + h(a.trim()) + '</li>').join('') + '</ul>' +
      '<div class="ft"><div class="price"><b>' + money(q.rate) + '</b> <small>/ ' + tb('night', 'রাত') + '</small><span class="tot">' + tb('{1} total for {2} nights, taxes and service included', '{2} রাতে মোট {1}, ট্যাক্স ও সার্ভিস সহ').replace('{1}', money(q.total)).replace('{2}', q.n) + '</span>' + av + '</div>' +
      '<button class="btn btn-dark bk" data-a="book" data-id="' + tp.id + '"' + (free && fits ? '' : ' disabled') + '>' + tb('Book room', 'রুম বুক করুন') + '</button></div></div></article>';
  }).join('');
}

let SHEET = null;
function myBookingSheet() {
  openSheet('<div class="sheet-h"><h3>' + tb('My booking', 'আমার বুকিং') + '</h3><button class="x" data-a="close" aria-label="Close">' + icon('x', 20) + '</button></div>' +
    '<form class="sheet-b" id="mbForm" novalidate><p style="color:var(--mut);margin:0 0 12px">' + tb('Enter your booking number and mobile number to see your booking.', 'বুকিং দেখতে বুকিং নম্বর আর মোবাইল নম্বর দিন।') + '</p><div class="grid2"><label class="fld"><span>' + tb('Booking number', 'বুকিং নম্বর') + '</span><input name="code" placeholder="BK00456" autocapitalize="characters"></label><label class="fld"><span>' + tb('Mobile number', 'মোবাইল নম্বর') + '</span><input name="phone" inputmode="tel"></label></div><div id="mbRes"></div></form>' +
    '<div class="sheet-f"><button class="btn btn-dark" data-a="mbFind" style="width:100%">' + tb('Find my booking', 'বুকিং খুঁজুন') + '</button></div>');
}
function mbFind() {
  const f = document.getElementById('mbForm'); const code = f.code.value.trim().toUpperCase(), ph = f.phone.value.replace(/\D/g, '');
  const b = all('bookings').find(x => x.code === code); const g = b && get('guests', b.guest_id);
  const out = document.getElementById('mbRes');
  if (!b || !g || String(g.phone).replace(/\D/g, '').slice(-8) !== ph.slice(-8) || ph.length < 8) { out.innerHTML = '<p class="err-t">' + tb('No booking found with these details.', 'এই তথ্যে কোনো বুকিং পাওয়া যায়নি।') + '</p>'; return; }
  const st = { pending: tb('Waiting for the hotel to confirm', 'হোটেলের নিশ্চিত করার অপেক্ষায়'), confirmed: tb('Confirmed', 'নিশ্চিত'), checked_in: tb('Checked in', 'চেক-ইন হয়েছে'), checked_out: tb('Stay completed', 'থাকা শেষ'), cancelled: tb('Cancelled', 'বাতিল'), no_show: tb('Cancelled', 'বাতিল') }[b.status] || b.status;
  const tp = get('room_types', (get('rooms', b.room_id) || {}).type_id) || {};
  out.innerHTML = '<div class="bill" style="margin-top:14px"><div><span>' + tb('Booking number', 'বুকিং নম্বর') + '</span><b>' + h(b.code) + '</b></div><div><span>' + tb('Status', 'অবস্থা') + '</span><b>' + h(st) + '</b></div><div><span>' + tb('Room', 'রুম') + '</span><b>' + h(tp.name || '') + '</b></div><div><span>' + tb('Check-in', 'চেক-ইন') + '</span><b>' + dfmt(b.check_in) + '</b></div><div><span>' + tb('Check-out', 'চেক-আউট') + '</span><b>' + dfmt(b.check_out) + '</b></div></div><p class="note">' + icon('phone', 16) + '<span>' + tb('To change or cancel, call ', 'বদলাতে বা বাতিল করতে ফোন করুন ') + h(S().phone) + '</span></p>';
}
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
    '<div class="sheet-f"><div class="price"><small>' + tb('Total', 'মোট') + '</small><br><b>' + money(q.total) + '</b></div><button class="btn btn-dark" data-a="confirm" data-id="' + typeId + '">' + icon('check', 18) + tb('Confirm booking', 'বুকিং নিশ্চিত করুন') + '</button></div>');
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
    '<div class="sheet-f"><button class="btn btn-line" data-a="print">' + icon('printer', 18) + tb('Print / save PDF', 'প্রিন্ট / PDF') + '</button><button class="btn btn-dark" data-a="close">' + tb('Done', 'ঠিক আছে') + '</button></div>';
  renderRooms();
}

/* visitor tracking (demo: kept in this browser only, no personal details) */
function trk(kind, key) { try { const V = JSON.parse(localStorage.getItem('hms-visits') || '{}'); V[kind] = V[kind] || {}; V[kind][key] = (V[kind][key] || 0) + 1; localStorage.setItem('hms-visits', JSON.stringify(V)); } catch (e) {} }
function trkOnce(kind, key) { try { const f = 'trk-' + kind + '-' + key; if (sessionStorage.getItem(f)) return; sessionStorage.setItem(f, 1); } catch (e) {} trk(kind, key); }
/* small round flags (drawn as SVG, no emoji) */
const FLAGS = {
  en: '<svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice"><rect width="60" height="30" fill="#012169"/><path d="M0 0L60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0L60 30M60 0L0 30" stroke="#c8102e" stroke-width="2"/><path d="M30 0V30M0 15H60" stroke="#fff" stroke-width="10"/><path d="M30 0V30M0 15H60" stroke="#c8102e" stroke-width="6"/></svg>',
  bn: '<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice"><rect width="30" height="20" fill="#006a4e"/><circle cx="14" cy="10" r="6" fill="#f42a41"/></svg>',
  ar: '<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice"><rect width="30" height="20" fill="#006c35"/><path d="M9 8.2h12M10 9.8h10" stroke="#fff" stroke-width="1.1" stroke-linecap="round"/><path d="M9 13h12" stroke="#fff" stroke-width="1.2"/><path d="M21 12.2l1.5.8-1.5.8z" fill="#fff"/></svg>',
  hi: '<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice"><rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#ff9933"/><rect y="13.33" width="30" height="6.67" fill="#138808"/><circle cx="15" cy="10" r="2.4" fill="none" stroke="#000080" stroke-width=".7"/><circle cx="15" cy="10" r=".5" fill="#000080"/></svg>',
  zh: '<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice"><rect width="30" height="20" fill="#de2910"/><path d="M10 4.2l1.3 4h4.2l-3.4 2.5 1.3 4-3.4-2.5-3.4 2.5 1.3-4-3.4-2.5h4.2z" fill="#ffde00"/></svg>',
  ja: '<svg viewBox="0 0 30 20" preserveAspectRatio="xMidYMid slice"><rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/></svg>'
};
const flag = c => '<span class="flag" aria-hidden="true">' + (FLAGS[c] || '') + '</span>';
const LANGS = [['en', 'English'], ['bn', 'বাংলা'], ['ar', 'العربية'], ['hi', 'हिन्दी'], ['zh', '中文'], ['ja', '日本語']];
if (!LANGS.some(l => l[0] === LANG)) LANG = 'en';
function langMenu() { return '<details class="lmenu"><summary class="pill" aria-label="Language" title="' + h(LANGS.find(l => l[0] === LANG)[1]) + '">' + flag(LANG) + '</summary><div class="lm">' + LANGS.map(([c, n]) => '<button data-a="setLang" data-id="' + c + '" lang="' + c + '" class="' + (c === LANG ? 'on' : '') + '">' + flag(c) + '<span>' + h(n) + '</span></button>').join('') + '</div></details>'; }
function setLang(c) {
  LANG = c; try { sessionStorage.setItem('hms-lang', c); } catch (x) {}
  if (['ar', 'hi', 'zh', 'ja'].includes(c) && !(window.XL && XL[c])) { const sc = document.createElement('script'); sc.src = 'site/lang/' + c + '.js?v=' + VERSION; sc.onload = boot; sc.onerror = () => { LANG = 'en'; boot(); }; document.head.appendChild(sc); return; }
  boot();
}
/* English visitors get the booking steps in Bangla (owner's choice); every other language keeps its own */
BN_LIGHT = true;
function bookLang(fn) { return function () { const f0 = BN_FULL; BN_FULL = true; try { return fn.apply(this, arguments); } finally { BN_FULL = f0; } }; } /* every language, English included, keeps its own words in the booking steps (owner, 29 Dec) */
function boot() {
  trkOnce('funnel', 'home'); trkOnce('visits', today());
  if (['ar', 'hi', 'zh', 'ja'].includes(LANG) && !(window.XL && XL[LANG])) { setLang(LANG); return; }
  document.body.className = 'lang-' + LANG; document.documentElement.lang = LANG; document.documentElement.dir = LANG === 'ar' ? 'rtl' : 'ltr';
  document.getElementById('site').innerHTML = page(); renderRooms();
  const ids = [...document.querySelectorAll('#tabs a')].map(a => a.getAttribute('href').slice(1));
  const onS = () => {};
  const hdrSolid = () => { const hd = document.getElementById('hdr'); if (!hd) return; const solid = scrollY > 20 || innerWidth > 760 || PAGE !== 'overview'; if (hd.classList.contains('solid') !== solid) { hd.classList.toggle('solid', solid); const im = hd.querySelector('.logo img'); if (im) im.src = logoSrc('white'); } };
  window.onscroll = () => { onS(); hdrSolid(); }; addEventListener('resize', hdrSolid); window.hdrSolid = hdrSolid;
  tagPages(); showPage(pageFromHash(), { noHash: true });
  const railEdge = r => { const w = r.parentNode, x = Math.abs(r.scrollLeft); w.classList.toggle('at-start', x < 4); w.classList.toggle('at-end', x + r.clientWidth >= r.scrollWidth - 4); };
  document.querySelectorAll('.rail').forEach(r => { railEdge(r); r.addEventListener('scroll', () => railEdge(r), { passive: true }); });
  document.getElementById('bbar').addEventListener('submit', e => {
    e.preventDefault(); const ci = document.getElementById('qci').value, co = document.getElementById('qco').value;
    if (!ci || !co || ci < today()) { toastS(tb('Please choose a check-in date from today', 'আজ বা পরের কোনো চেক-ইন তারিখ দিন')); return; }
    if (co <= ci) { toastS(tb('Check-out must be after check-in', 'চেক-আউট চেক-ইনের পরে হতে হবে')); return; }
    if (diffDays(ci, co) > 30) { toastS(tb('Online booking is up to 30 nights. Please call us for longer stays.', 'অনলাইনে সর্বোচ্চ ৩০ রাত। বেশি হলে ফোন করুন।')); return; }
    Q.ci = ci; Q.co = co; Q.g = +document.getElementById('qg').value; renderRooms(); trkOnce('funnel', 'dates'); trkOnce('funnel', 'room'); trk('clicks', 'Search dates');
    showPage('rooms');
  });
  document.getElementById('qci').addEventListener('change', e => { const co = document.getElementById('qco'); co.min = addDays(e.target.value, 1); if (co.value <= e.target.value) co.value = addDays(e.target.value, 1); });
  const syncD = () => ['qci', 'qco'].forEach(k => { const i = document.getElementById(k), t = document.getElementById(k + 'T'); if (i && t) t.textContent = dfmt(i.value); });
  ['qci', 'qco'].forEach(k => { const i = document.getElementById(k); i.addEventListener('change', syncD); i.addEventListener('input', syncD);
    i.closest('label').addEventListener('click', e => { if (e.target !== i) e.preventDefault(); try { i.showPicker(); } catch (x) { i.focus(); } }); });
  placeBar();
}
document.addEventListener('click', e => {
  const hl = e.target.closest('a[href^="#"]'); if (hl && !hl.dataset.a) { const id = hl.getAttribute('href').slice(1); const pg = id === 'top' ? 'overview' : id === 'contact' ? 'location' : id; if (SPAGES.includes(pg)) { e.preventDefault(); const sm = document.querySelector('.smenu'); if (sm) sm.remove(); showPage(pg); } }
  const ln = e.target.closest('a[href]'); if (ln) { const tx = (ln.textContent || '').trim().slice(0, 30); const hr = ln.getAttribute('href'); trk('clicks', hr === 'staff.html' ? 'Staff Login' : hr.startsWith('#') ? 'Menu: ' + hr.slice(1) : tx || hr); }
  const a = e.target.closest('[data-a]'); if (!a) return; const k = a.dataset.a;
  if (k === 'myBk') { trk('clicks', 'My booking'); bookLang(myBookingSheet)(); }
  else if (k === 'mbFind') { e.preventDefault(); bookLang(mbFind)(); }
  else if (k === 'setLang') { a.closest('details').open = false; setLang(a.dataset.id); }
  else if (k === 'mcat') { MENU_CAT = +a.dataset.id; document.querySelectorAll('.mtabs button').forEach(b => { const on = +b.dataset.id === MENU_CAT; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); document.getElementById('mlist').innerHTML = menuItems(); }
  else if (k === 'book') { trkOnce('funnel', 'room'); trkOnce('funnel', 'form'); trk('roomBook', a.dataset.id); trk('clicks', 'Book room'); bookLang(bookSheet)(+a.dataset.id); }
  else if (k === 'confirm') { bookLang(confirmBooking)(+a.dataset.id); if (BN_LIGHT && LANG === 'bn') renderRooms(); if (document.querySelector('.sheet .done')) { trk('funnel', 'booked'); trk('clicks', 'Confirm booking'); try { ['home', 'room', 'dates', 'form'].forEach(x => sessionStorage.removeItem('trk-funnel-' + x)); } catch (x) {} } }
  else if (k === 'close') closeSheet();
  else if (k === 'print') window.print();
  else if (k === 'toTop') { e.preventDefault(); showPage('rooms'); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
const SITE_HASH = ['', '#top', '#overview', '#rooms', '#facts', '#amenities', '#dining', '#menu', '#gallery', '#nearby', '#location', '#faq', '#contact'];
if (!SITE_HASH.includes(location.hash)) location.replace('staff.html' + location.hash);
document.addEventListener('DOMContentLoaded', () => { loadDB(); document.title = S().hotel_name + ' · ' + tb('Hotel in ' + placeLine(), placeLine() + '-এ হোটেল'); boot(); });

window.addEventListener('offline', () => toastS(tb('No internet right now. Check your Wi-Fi or mobile data, then try again.', 'এখন ইন্টারনেট নেই। Wi-Fi বা মোবাইল ডেটা চালু করে আবার চেষ্টা করুন।')));
window.addEventListener('online', () => toastS(tb('You are back online.', 'ইন্টারনেট ফিরে এসেছে।')));
/* show the phone Book now bar only after the visitor has scrolled past the date search box */
(() => { let tick = false;
  const upd = () => { tick = false; const bar = document.querySelector('.mbar'), sb = document.querySelector('.bbar'); if (!bar) return;
    const past = sb ? sb.getBoundingClientRect().bottom < 0 : scrollY > 500;
    const sheet = document.querySelector('.sheet-bg');
    bar.classList.toggle('show', past && !sheet); };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(upd); } }, { passive: true });
  addEventListener('hashchange', () => setTimeout(upd, 60)); new MutationObserver(() => setTimeout(upd, 30)).observe(document.body, { childList: true }); setTimeout(upd, 300); })();

/* phone menu: sections, language, staff login */
/* PC: search card sits under the headline, beside the photos; tablet and phone: stacked box under the photo */
function placeBar() { const f = document.getElementById('bbar'); if (!f) return; const pc = innerWidth > 900;
  const to = PAGE === 'rooms' ? document.getElementById('rbar') : pc ? document.querySelector('.hero2 .tx') : document.querySelector('#strip .wrap'); if (to && f.parentNode !== to) to.appendChild(f);
  document.body.classList.toggle('bar-in', pc); }
addEventListener('resize', () => placeBar());
/* tabs: each tab opens its own page with only that content (owner, 29 Dec) */
let PAGE = 'overview';
const SPAGES = ['overview', 'rooms', 'dining', 'menu', 'amenities', 'gallery', 'facts', 'nearby', 'location', 'faq'];
const pageFromHash = () => { const id = location.hash.slice(1); return id === 'contact' ? 'location' : SPAGES.includes(id) ? id : 'overview'; };
function tagPages() { document.querySelectorAll('main#top > *').forEach(el => { el.dataset.p = SPAGES.includes(el.id) ? el.id : 'overview'; }); }
function showPage(p, o) { if (!SPAGES.includes(p)) p = 'overview'; PAGE = p;
  document.querySelectorAll('main#top > [data-p]').forEach(el => { el.hidden = el.dataset.p !== p; });
  document.body.classList.toggle('subpage', p !== 'overview');
  document.querySelectorAll('#tabs a').forEach(a => { const on = a.getAttribute('href') === '#' + p; a.classList.toggle('on', on); if (on) { a.setAttribute('aria-current', 'page'); try { a.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (x) {} } else a.removeAttribute('aria-current'); });
  if (!(o && o.noHash) && location.hash !== '#' + p) history.pushState(null, '', p === 'overview' ? location.pathname + location.search : '#' + p);
  placeBar(); window.scrollTo(0, 0); if (window.hdrSolid) hdrSolid();
  trkOnce('views', p); if (p === 'rooms') trkOnce('funnel', 'room'); }
addEventListener('popstate', () => { const p = pageFromHash(); if (p !== PAGE) showPage(p, { noHash: true }); });
GACT.rail = id => { const [r, d] = id.split(':'); const el = document.getElementById(r); if (el) el.scrollBy({ left: (+d) * el.clientWidth * .8 * (document.documentElement.dir === 'rtl' ? -1 : 1), behavior: 'smooth' }); };
GACT.fav = (id, el) => { let f = FAVS(); id = +id; f = f.includes(id) ? f.filter(x => x !== id) : f.concat(id); try { localStorage.setItem('hms-favs', JSON.stringify(f)); } catch (e) {} el.classList.toggle('on', f.includes(id)); el.setAttribute('aria-pressed', f.includes(id)); toastS(f.includes(id) ? tb('Saved to your list on this device', 'এই ডিভাইসে সেভ হয়েছে') : tb('Removed from your list', 'তালিকা থেকে সরানো হয়েছে')); };
GACT.kn = (id, el) => { document.querySelectorAll('.kpills button').forEach(b => { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); document.querySelectorAll('.klinks').forEach(k => { k.hidden = k.dataset.k !== id; }); };
GACT.rfgo = id => { RF = id; showPage('rooms'); renderRooms(); };
GACT.rf = id => { RF = id; renderRooms(); };
GACT.siteMenu = () => { const old = document.querySelector('.smenu'); if (old) { old.remove(); return; }
  const links = [...document.querySelectorAll('#tabs a')].map(a => '<a href="' + a.getAttribute('href') + '">' + a.innerHTML + '</a>').join('');
  const d = document.createElement('div'); d.className = 'smenu';
  d.innerHTML = '<div class="sm-p"><div class="sm-h"><b>' + tb('Menu', 'মেনু') + '</b><button class="ic-btn" data-a="siteMenu" aria-label="Close">' + icon('x', 20) + '</button></div><nav>' + links + '</nav><div class="sm-l"><small>' + tb('Language', 'ভাষা') + '</small><div>' + LANGS.map(([c, n]) => '<button data-a="setLang" data-id="' + c + '" class="' + (c === LANG ? 'on' : '') + '">' + flag(c) + '<span>' + h(n) + '</span></button>').join('') + '</div></div><div class="sm-f"><span class="cur">BDT</span><a class="btn btn-line" href="staff.html" rel="nofollow">' + icon('lock', 15) + 'Staff login</a></div></div>';
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('nav a')) d.remove(); }); document.body.appendChild(d); };
addEventListener('load', () => { if (PAGE !== 'overview') setTimeout(() => scrollTo(0, 0), 0); });
