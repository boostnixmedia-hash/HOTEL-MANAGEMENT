/* Demo data for Northmere House. All names, numbers and figures are samples. */
'use strict';
/* Brand: logo images come from Settings (navy for light backgrounds, white for dark ones) */
function brandImg(variant = 'navy', hgt = 44, cls = 'blogo') {
  const st = S(); const src = variant === 'white' ? (st.logo_white || 'img/logo-white.webp') : (st.logo_navy || 'img/logo-black.webp');
  return '<img class="' + cls + '" src="' + h(A(src)) + '" alt="' + h(st.hotel_name || '') + '" style="height:' + hgt + 'px">';
}
function markSvg(size = 40) { const st = S(); if (st.logo_navy) return '<span class="bmark bm-txt" aria-hidden="true">' + h(String(st.hotel_name || 'H').trim().charAt(0)) + '</span>'; return '<img class="bmark" src="' + A('img/favicon-bw.png') + '" alt="" width="' + size + '" height="' + size + '">'; }
const FOOD_PHOTO = { 'Paratha with chicken curry': 'paratha-curry', 'Morog polao': 'morog-polao', 'Bhuna khichuri with beef': 'khichuri', 'Chicken tikka masala': 'tikka-masala', 'Rice with dal & curry': 'rice-dal', 'Beef rezala': 'rezala', 'Tom yum soup': 'tom-yum', 'Szechuan chicken noodles': 'noodles', 'Sweet & sour chicken': 'sweet-sour', 'Tandoori chicken': 'tandoori', 'Glazed doughnuts': 'doughnuts', 'Chocolate parfait': 'parfait', 'Iced lemon tea': 'iced-tea', 'Mineral water (1L)': 'water', 'Masala tea': 'masala-tea', 'Kacchi biryani (mutton)': 'kacchi', 'Chicken fried rice': 'fried-rice', 'Pancakes with maple syrup': 'pancakes', 'Mixed grill platter': 'grill', 'Grilled salmon': 'salmon', 'Fresh fruit platter': 'fruit', 'Espresso': 'espresso', 'Fresh lime soda': 'lime-soda', 'Club sandwich with fries': 'sandwich', 'Full American breakfast': 'breakfast', 'New York cheesecake': 'cheesecake', 'Caesar salad': 'caesar', 'Beef burger deluxe': 'burger', 'Cappuccino': 'cappuccino', 'BBQ chicken (half)': 'bbq-chicken', 'Fresh orange juice': 'orange-juice', 'Beef steak (tenderloin)': 'steak', 'Chocolate lava cake': 'lava-cake', 'Vegetable chow mein': 'chow-mein', 'Chicken Alfredo pasta': 'alfredo' };
function seedDB() {
  let s = 20261228; const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1)); const pick = a => a[Math.floor(rnd() * a.length)];
  const T = {}; TABLES.forEach(k => T[k] = []);
  const seq = {}; const ins = (tb, o) => { seq[tb] = (seq[tb] || 0) + 1; const r = { id: seq[tb], ...o }; T[tb].push(r); return r; };
  const td = today(); const D = n => addDays(td, n);

  T.settings.push({ id: 1, hotel_name: 'Northmere House', logo_navy: '', logo_white: '', tagline: 'Hotel management', address: 'Plot 12, Road 45, Gulshan 2, Dhaka 1212', phone: '+880 1700-000000', email: 'reservations@northmerehouse.example',
    website: 'www.northmerehouse.example', bin: '000000000-0101', currency: 'BDT', vat: 15, service_charge: 10, check_in_time: '14:00', check_out_time: '12:00', late_fee_pct: 50, invoice_prefix: 'NMH-', invoice_note: 'Thank you for staying with us. We hope to welcome you back soon.',
    pay_methods: 'Cash,bKash,Nagad,Card,Bank Transfer', sources: 'Walk-in,Phone,Website,Booking.com,Agoda,Expedia,Travel Agent,Corporate', star: 5, rooms_note: '' });

  const P = (o) => o; // permissions: 0 none, 1 view, 2 full
  const full = Object.fromEntries(MODULES.map(m => [m[0], 2]));
  ins('roles', { name: 'Administrator', locked: 1, perms: full });
  ins('roles', { name: 'Manager', perms: { ...full, users: 1, settings: 1 } });
  ins('roles', { name: 'Receptionist', perms: P({ dashboard: 1, frontdesk: 2, bookings: 2, rooms: 1, room_types: 1, guests: 2, billing: 2, payments: 2, housekeeping: 1, restaurant: 1 }) });
  ins('roles', { name: 'Accountant', perms: P({ dashboard: 1, billing: 2, payments: 2, expenses: 2, suppliers: 2, inventory: 1, employees: 1, reports: 2, bookings: 1, guests: 1 }) });
  ins('roles', { name: 'Housekeeping', perms: P({ dashboard: 1, housekeeping: 2, rooms: 1, inventory: 1 }) });
  ins('roles', { name: 'Restaurant', perms: P({ dashboard: 1, restaurant: 2, inventory: 1 }) });
  [['Hasan Mahmud', 'admin', 'a18ef8a430efed7397e946fe6c39e6cc51d5f6685a2443ea6ce66f1714efd02c', 1], ['Farhana Akter', 'manager', '471577160bcbb723def26a26a67232f482f57d6c8191d148959478acb23e0482', 2],
   ['Rakib Hossain', 'reception', '4d85e172926b51552a54ddc8e47d557c678fe1dd7515027c2cd77b819fc29dc2', 3], ['Nusrat Jahan', 'accounts', 'da563936dd9340ef1f08b43a6526f3da72f29aa33a114c4c917079f85e27e495', 4],
   ['Shirin Begum', 'housekeeping', '12dc9738392335d60270fa755ad0d2d6c528938d1cf616fd1e25dd9ad296dc2c', 5], ['Kamal Uddin', 'restaurant', 'd6bebf9462dc6fb173db7bb4681d36998be9dd516daa2673588d019a5c300578', 6]]
    .forEach(([name, username, pass, role_id]) => ins('users', { name, username, salt: 'hng-' + username, pass, role_id, phone: '01700-0000' + ri(10, 99), email: username + '@northmerehouse.example', active: 1, last_login: '' }));

  const types = [
    ['Standard Queen', 'STD', 4500, 5200, 2, 1, '1 Queen bed', '280 sq ft', 'Free Wi-Fi,Smart TV,Air conditioning,Tea & coffee,Rain shower', 'room-standard', '#64748b'],
    ['Twin Deluxe', 'TWN', 5500, 6200, 2, 1, '2 Twin beds', '320 sq ft', 'Free Wi-Fi,Smart TV,Air conditioning,Work desk,Mini fridge', 'room-twin', '#0e8a8a'],
    ['Deluxe King', 'DLX', 7200, 8000, 2, 2, '1 King bed', '360 sq ft', 'Free Wi-Fi,Smart TV,Mini bar,Bathtub,City view,Safe box', 'room-deluxe', '#2457d6'],
    ['Executive Room', 'EXE', 9500, 10500, 2, 2, '1 King bed + sofa', '420 sq ft', 'Lounge access,Free Wi-Fi,Mini bar,Nespresso,Bathtub,Bathrobe', 'room-executive', '#7048e8'],
    ['Junior Suite', 'JST', 14500, 16000, 3, 2, '1 King bed + living area', '620 sq ft', 'Separate living room,Lounge access,Mini bar,Jacuzzi,Butler on call', 'room-suite', '#b08d57'],
    ['Presidential Suite', 'PRS', 38000, 42000, 4, 2, '2 bedrooms', '1,450 sq ft', 'Private dining,Butler service,Panoramic view,Jacuzzi,Airport pickup', 'room-presidential', '#c8312f'],
  ];
  types.forEach(([name, code, base_rate, weekend_rate, adults, children, beds, size, amenities, photo, color], i) => ins('room_types', { name, code, base_rate, weekend_rate, adults, children, beds, size, amenities, photo: 'img/' + photo + '.webp', color, online: 1, sort: i,
    description: ['Smart, quiet room for business and short city stays.', 'Two comfortable beds, ideal for friends and colleagues.', 'Spacious king room with a deep bathtub and city view.', 'Higher floor, lounge access and a generous work area.', 'Separate living space with jacuzzi for longer stays.', 'Our finest two-bedroom suite with private dining and butler.'][i] }));
  ins('seasons', { type_id: 3, name: 'Winter holidays', start_date: D(-3), end_date: D(5), rate: 7800 });
  ins('seasons', { type_id: 5, name: 'Winter holidays', start_date: D(-3), end_date: D(5), rate: 15500 });

  const layout = { 2: [1, 1, 1, 1, 2, 2, 2, 2], 3: [2, 2, 3, 3, 3, 3, 3, 1], 4: [3, 3, 4, 4, 4, 4, 3, 3], 5: [4, 4, 5, 5, 5, 4], 6: [5, 6, 5] };
  const views = ['City view', 'Pool view', 'Garden view', 'Lake view'];
  for (const [fl, arr] of Object.entries(layout)) arr.forEach((ty, i) => ins('rooms', { number: fl + String(i + 1).padStart(2, '0'), floor: fl, type_id: ty, view_type: pick(views), smoking: 0, block: '', hk: 'clean', notes: '' }));
  T.rooms.find(r => r.number === '305').block = 'AC servicing';

  const first = ['Arif', 'Tanvir', 'Sadia', 'Mehedi', 'Nadia', 'Imran', 'Tahmina', 'Sabbir', 'Rumana', 'Faisal', 'Lamia', 'Shakil', 'Ayesha', 'Rafiq', 'Sumaiya', 'Jahid', 'Mitu', 'Naim', 'Fahim', 'Tania', 'Rezaul', 'Sharmin', 'Asif', 'Moumita', 'Ziaul', 'Priya', 'Anik', 'Shapla', 'Habib', 'Rina'];
  const last = ['Rahman', 'Hossain', 'Islam', 'Ahmed', 'Chowdhury', 'Karim', 'Sarker', 'Haque', 'Khan', 'Talukder', 'Mia', 'Siddique', 'Das', 'Roy', 'Akter'];
  const foreign = [['James Walker', 'American'], ['Emily Carter', 'British'], ['Kenji Sato', 'Japanese'], ['Arjun Mehta', 'Indian'], ['Li Wei', 'Chinese'], ['Sofia Rossi', 'Italian'], ['Daniel Kim', 'Korean'], ['Ahmed Al Mansoori', 'Emirati']];
  const cities = ['Dhanmondi, Dhaka', 'Agrabad, Chattogram', 'Zindabazar, Sylhet', 'Shaheb Bazar, Rajshahi', 'Khalishpur, Khulna', 'Uttara, Dhaka', 'Mirpur, Dhaka', 'Cumilla Sadar', 'Bogura Sadar', 'Narayanganj'];
  const companies = ['', '', '', 'Grameen Textiles Ltd', 'Bengal Pharma', 'Delta Logistics', 'Eastern Bank', 'Apex Footwear', ''];
  for (let i = 0; i < 46; i++) {
    const f = i < 38 ? null : foreign[i - 38];
    const name = f ? f[0] : pick(first) + ' ' + pick(last);
    ins('guests', { name, phone: f ? '+' + ri(1, 99) + ' ' + ri(200, 999) + ' ' + ri(100000, 999999) : '01' + pick(['7', '8', '9', '5', '3']) + '00000' + ri(100, 999), email: name.toLowerCase().replace(/[^a-z]+/g, '.') + '@mail.example',
      id_type: f ? 'Passport' : pick(['NID', 'NID', 'NID', 'Passport', 'Driving licence']), id_no: f ? pick(['A', 'P', 'K']) + ri(1000000, 9999999) : String(ri(1000000000, 9999999999)), nationality: f ? f[1] : 'Bangladeshi',
      gender: /a$|i$|Rina|Shapla|Mitu|Priya|Tania|Emily|Sofia/.test(name.split(' ')[0]) ? 'Female' : 'Male', dob: (1965 + ri(0, 35)) + '-' + pad(ri(1, 12)) + '-' + pad(ri(1, 28)), address: f ? f[1] + ' resident' : pick(cities),
      company: f ? pick(['Global Tech Inc', 'Asia Trade Co', '']) : pick(companies), vip: rnd() < .12 ? 1 : 0, blacklist: 0, notes: rnd() < .15 ? pick(['Prefers high floor', 'Allergic to nuts', 'Needs airport pickup', 'Late arrival usually', 'Likes extra pillows']) : '', created: D(-ri(50, 400)) });
  }
  const G = T.guests.length;
  // bookings across rooms: 45 days back, 24 days ahead
  let bc = 0;
  const srcs = ['Walk-in', 'Phone', 'Website', 'Booking.com', 'Agoda', 'Expedia', 'Corporate', 'Travel Agent'];
  /* one room of every type stays free for the website's default dates (tomorrow, 2 nights), so guests always see something to book */
  const keepFree = new Set(); { const seen = {}; for (const r of T.rooms) { if (r.block || seen[r.type_id]) continue; seen[r.type_id] = 1; keepFree.add(r.id); } }
  for (const r of T.rooms) {
    if (r.block) continue;
    const tp = T.room_types[r.type_id - 1];
    let d = -45 + ri(0, 3);
    while (d < 24) {
      const len = ri(1, r.type_id >= 5 ? 3 : 4);
      if (keepFree.has(r.id) && d < 3 && d + len > 1) { d += len + ri(0, 2); continue; }
      if (rnd() < (d < 0 ? .78 : d < 8 ? .7 : .45)) {
        const ci = D(d), co = D(d + len);
        let status = d + len < 0 ? 'checked_out' : d + len === 0 ? (rnd() < .55 ? 'checked_in' : 'checked_out') : d <= 0 ? 'checked_in' : 'confirmed';
        if (status === 'checked_out' && rnd() < .05) status = pick(['cancelled', 'no_show']);
        if (status === 'confirmed' && rnd() < .14) status = 'pending';
        if (status === 'checked_in' && d === 0 && rnd() < .5) status = 'confirmed';
        const dw = parseD(ci).getDay(); const rate = (dw === 5 || dw === 6) ? tp.weekend_rate : tp.base_rate;
        bc++;
        const b = ins('bookings', { code: 'BK' + String(1000 + bc), guest_id: ri(1, G), room_id: r.id, check_in: ci, check_out: co, adults: ri(1, tp.adults), children: rnd() < .25 ? 1 : 0, rate: ri(0, 4) === 0 ? Math.round(rate * .9) : rate,
          discount: rnd() < .12 ? pick([500, 1000, 1500]) : 0, status, source: pick(srcs), meal_plan: pick(['Breakfast included', 'Breakfast included', 'Room only', 'Half board']), arrival_time: pick(['12:00', '14:00', '15:30', '18:00', '21:00']), notes: '',
          group_code: '', late_fee: 0, invoice_no: status === 'checked_out' ? 'NMH-' + String(5000 + bc) : '', actual_in: ['checked_in', 'checked_out'].includes(status) ? ci + ' ' + pick(['13:40', '14:15', '15:05', '16:30', '20:10']) : '',
          actual_out: status === 'checked_out' ? co + ' ' + pick(['10:20', '11:05', '11:45', '12:00']) : '', created: D(Math.min(0, d - ri(1, 20))), created_by: pick([1, 3, 3, 2]) });
        if (['checked_in', 'checked_out'].includes(status)) {
          const nC = ri(0, 3);
          for (let k = 0; k < nC; k++) { const [cat, desc, amt] = pick([['Laundry', 'Laundry service', ri(3, 9) * 100], ['Minibar', 'Minibar items', ri(2, 8) * 120], ['Restaurant', 'Room service dinner', ri(9, 30) * 100], ['Spa', 'Spa massage (60 min)', 3500], ['Transport', 'Airport transfer', 2500]]);
            ins('charges', { booking_id: b.id, date: D(Math.min(d + k, -0 + Math.min(0, d + len - 1))), category: cat, description: desc, qty: 1, amount: amt, created_by: 3 }); }
        }
      }
      d += len + ri(0, 2);
    }
  }
  // make sure today has arrivals and departures for the demo
  const nB = T.bookings;
  // payments
  for (const b of nB) {
    if (['cancelled', 'no_show'].includes(b.status)) continue;
    const f = folioRaw(b, T);
    const m = pick(['Cash', 'Card', 'bKash', 'Nagad', 'Bank Transfer', 'Card']);
    if (b.status === 'checked_out') { ins('payments', { booking_id: b.id, order_id: null, date: b.check_out, method: m, amount: f.total, ref: m === 'Cash' ? '' : 'TX' + ri(100000, 999999), note: 'Final settlement', kind: 'payment', received_by: 3 }); }
    else if (b.status === 'checked_in') { const adv = Math.round(f.total * pick([.3, .5, .5, 1]) / 100) * 100; ins('payments', { booking_id: b.id, order_id: null, date: b.check_in, method: m, amount: adv, ref: m === 'Cash' ? '' : 'TX' + ri(100000, 999999), note: 'Advance at check-in', kind: 'payment', received_by: 3 }); }
    else if (rnd() < .5) { const adv = Math.round(f.total * .3 / 100) * 100; ins('payments', { booking_id: b.id, order_id: null, date: b.created, method: pick(['bKash', 'Bank Transfer', 'Card']), amount: adv, ref: 'TX' + ri(100000, 999999), note: 'Advance for reservation', kind: 'payment', received_by: 3 }); }
  }
  // dirty rooms: checked out today / yesterday
  for (const b of nB) if (b.status === 'checked_out' && b.check_out >= D(-1)) { const r = T.rooms[b.room_id - 1]; r.hk = 'dirty'; }
  T.rooms.filter(r => r.hk === 'clean').slice(0, 4).forEach(r => r.hk = 'inspected');

  // restaurant
  const cats = ['Breakfast', 'Bangladeshi', 'Chinese & Thai', 'Continental', 'Grill & BBQ', 'Desserts', 'Beverages'];
  cats.forEach((n, i) => ins('menu_categories', { name: n, sort: i }));
  [[1, 'Full American breakfast', 950], [1, 'Paratha with chicken curry', 420], [1, 'Pancakes with maple syrup', 550, 1], [1, 'Fresh fruit platter', 480, 1],
   [2, 'Kacchi biryani (mutton)', 980], [2, 'Morog polao', 760], [2, 'Bhuna khichuri with beef', 690], [2, 'Chicken tikka masala', 790], [2, 'Rice with dal & curry', 380, 1], [2, 'Beef rezala', 820],
   [3, 'Tom yum soup', 520], [3, 'Chicken fried rice', 620], [3, 'Szechuan chicken noodles', 650], [3, 'Vegetable chow mein', 540, 1], [3, 'Sweet & sour chicken', 780],
   [4, 'Grilled salmon', 1850], [4, 'Chicken Alfredo pasta', 890], [4, 'Caesar salad', 640, 1], [4, 'Beef steak (tenderloin)', 2200], [4, 'Club sandwich with fries', 690],
   [5, 'BBQ chicken (half)', 850], [5, 'Mixed grill platter', 1950], [5, 'Beef burger deluxe', 780], [5, 'Tandoori chicken', 950],
   [6, 'Glazed doughnuts', 280, 1], [6, 'Chocolate lava cake', 480, 1], [6, 'Chocolate parfait', 260, 1], [6, 'New York cheesecake', 520, 1],
   [7, 'Espresso', 280, 1], [7, 'Cappuccino', 380, 1], [7, 'Fresh lime soda', 220, 1], [7, 'Iced lemon tea', 320, 1], [7, 'Mineral water (1L)', 120, 1], [7, 'Fresh orange juice', 420, 1], [7, 'Masala tea', 180, 1]]
    .forEach(([c, n, p, v]) => ins('menu_items', { category_id: c, name: n, price: p, veg: v ? 1 : 0, available: 1, description: '', photo: FOOD_PHOTO[n] ? 'img/food/' + FOOD_PHOTO[n] + '.webp' : '' }));
  for (let i = 1; i <= 12; i++) ins('tables', { name: 'T' + i, seats: i <= 4 ? 2 : i <= 10 ? 4 : 8, area: i <= 8 ? 'Main hall' : 'Terrace' });
  let oc = 0;
  const mkOrder = (day, status, type) => {
    oc++;
    const items = []; const n = ri(1, 4);
    for (let k = 0; k < n; k++) { const m = T.menu_items[ri(0, T.menu_items.length - 1)]; const ex = items.find(x => x.item_id === m.id); if (ex) ex.qty++; else items.push({ item_id: m.id, name: m.name, price: m.price, qty: ri(1, 2), kot: status === 'open' ? pick(['new', 'cooking', 'ready']) : 'served' }); }
    const inh = nB.filter(b => b.status === 'checked_in');
    const bk = type === 'Room service' ? (day === 0 ? pick(inh) : nB.find(b => b.check_in <= D(day) && b.check_out > D(day) && b.status !== 'cancelled')) : null;
    const o = ins('orders', { code: 'OR' + String(2000 + oc), type: bk ? 'Room service' : type === 'Room service' ? 'Dine-in' : type, table_id: type === 'Dine-in' || !bk && type === 'Room service' ? ri(1, 12) : null, booking_id: bk ? bk.id : null, customer: type === 'Takeaway' ? pick(first) : '', status, items, discount: 0, settle: '', note: '', created: D(day) + ' ' + pad(ri(8, 22)) + ':' + pad(ri(0, 59)), closed: status === 'closed' ? D(day) : '', created_by: 6 });
    calcOrder(o, T.settings[0]);
    if (status === 'closed') {
      if (bk) { o.settle = 'Room'; ins('charges', { booking_id: bk.id, date: D(day), category: 'Restaurant', description: 'Restaurant ' + o.code, qty: 1, amount: o.subtotal, order_id: o.id, created_by: 6 }); }
      else { o.settle = pick(['Cash', 'Card', 'bKash']); o.paid = 1; ins('payments', { booking_id: null, order_id: o.id, date: D(day), method: o.settle, amount: o.total, ref: '', note: 'Restaurant ' + o.code, kind: 'payment', received_by: 6 }); }
    }
  };
  for (let d = -30; d <= 0; d++) { const n = ri(3, 7); for (let k = 0; k < n; k++) mkOrder(d, 'closed', pick(['Dine-in', 'Dine-in', 'Room service', 'Takeaway'])); }
  mkOrder(0, 'open', 'Dine-in'); mkOrder(0, 'open', 'Dine-in'); mkOrder(0, 'open', 'Room service'); mkOrder(0, 'open', 'Takeaway');

  // departments & employees
  ['Management', 'Front Office', 'Housekeeping', 'Food & Beverage', 'Kitchen', 'Maintenance', 'Security', 'Accounts'].forEach(n => ins('departments', { name: n }));
  [['Hasan Mahmud', 1, 'General Manager', 120000], ['Farhana Akter', 1, 'Operations Manager', 85000], ['Rakib Hossain', 2, 'Front Office Executive', 32000], ['Sumaiya Islam', 2, 'Receptionist', 26000], ['Tanvir Ahmed', 2, 'Night Auditor', 28000],
   ['Shirin Begum', 3, 'Executive Housekeeper', 38000], ['Monir Hossain', 3, 'Room Attendant', 18000], ['Rubina Khatun', 3, 'Room Attendant', 18000], ['Jamal Mia', 3, 'Laundry Attendant', 17000],
   ['Kamal Uddin', 4, 'Restaurant Manager', 45000], ['Sohel Rana', 4, 'Waiter', 16000], ['Nasir Uddin', 4, 'Waiter', 16000], ['Abdul Karim', 5, 'Executive Chef', 70000], ['Delwar Hossain', 5, 'Sous Chef', 42000],
   ['Mizanur Rahman', 6, 'Maintenance Engineer', 35000], ['Alamgir Kabir', 7, 'Security Supervisor', 22000], ['Babul Mia', 7, 'Security Guard', 15000], ['Nusrat Jahan', 8, 'Accounts Officer', 40000]]
    .forEach(([name, dep, des, sal], i) => ins('employees', { code: 'EMP' + String(101 + i), name, department_id: dep, designation: des, phone: '01' + pick(['7', '8', '9']) + '00001' + ri(100, 999), email: '', nid: String(ri(1000000000, 9999999999)),
      address: pick(cities), join_date: D(-ri(90, 1500)), salary: sal, shift: pick(['Morning', 'Evening', 'Night', 'General']), status: i === 8 ? 'On leave' : 'Active', notes: '' }));
  for (let d = -13; d <= 0; d++) for (const e of T.employees) { const dw = parseD(D(d)).getDay(); if (dw === 5 && rnd() < .6) continue; ins('attendance', { employee_id: e.id, date: D(d), status: e.status === 'On leave' && d > -4 ? 'L' : rnd() < .06 ? 'A' : rnd() < .05 ? 'L' : 'P' }); }
  ins('leaves', { employee_id: 9, type: 'Sick leave', from_date: D(-3), to_date: D(2), reason: 'Fever', status: 'Approved' });
  ins('leaves', { employee_id: 11, type: 'Casual leave', from_date: D(4), to_date: D(5), reason: 'Family event', status: 'Pending' });
  const lm = parseD(td); lm.setDate(1); lm.setMonth(lm.getMonth() - 1); const lmonth = ymd(lm).slice(0, 7);
  for (const e of T.employees) ins('payroll', { employee_id: e.id, month: lmonth, basic: e.salary, bonus: 0, deduction: 0, net: e.salary, paid_on: lmonth + '-28', method: 'Bank Transfer', note: '' });

  // suppliers & inventory
  [['Fresh Farm Agro', 'Rafiqul Islam', 'Food & vegetables'], ['Dhaka Linen House', 'Monir Ahmed', 'Linen & towels'], ['CleanPro Supplies', 'Sharif Hasan', 'Cleaning supplies'], ['Prime Beverage Distributors', 'Kazi Faruk', 'Beverages'],
   ['Bengal Meat & Fish', 'Abul Kalam', 'Meat & fish'], ['Royal Toiletries', 'Shahana Parvin', 'Guest amenities'], ['TechFix Engineering', 'Rony Das', 'Maintenance'], ['City Gas & Fuel', 'Jahangir Alam', 'Gas & fuel']]
    .forEach(([name, cp, cat]) => ins('suppliers', { name, contact_person: cp, phone: '01' + pick(['7', '8', '9']) + '00002' + ri(100, 999), email: name.toLowerCase().replace(/[^a-z]+/g, '') + '@mail.example', address: pick(cities), category: cat, opening_due: ri(0, 3) * 5000, notes: '', active: 1 }));
  ['Housekeeping supplies', 'Linen', 'Guest amenities', 'Kitchen & food', 'Beverages & minibar', 'Maintenance'].forEach(n => ins('inv_categories', { name: n }));
  [['Floor cleaner (5L)', 1, 'can', 14, 6, 850, 3], ['Glass cleaner', 1, 'bottle', 4, 8, 320, 3], ['Garbage bags (roll)', 1, 'roll', 40, 15, 180, 3], ['Bath towel', 2, 'pcs', 210, 120, 650, 2], ['Bed sheet (king)', 2, 'pcs', 96, 80, 1450, 2],
   ['Pillow cover', 2, 'pcs', 150, 100, 380, 2], ['Bathrobe', 2, 'pcs', 18, 25, 2400, 2], ['Shampoo 30ml', 3, 'pcs', 420, 300, 38, 6], ['Soap bar 40g', 3, 'pcs', 160, 300, 30, 6], ['Dental kit', 3, 'pcs', 350, 200, 45, 6],
   ['Slippers (pair)', 3, 'pair', 90, 150, 95, 6], ['Basmati rice', 4, 'kg', 180, 80, 165, 1], ['Chicken', 4, 'kg', 35, 40, 290, 5], ['Beef', 4, 'kg', 42, 30, 780, 5], ['Soybean oil', 4, 'litre', 60, 40, 185, 1],
   ['Onion', 4, 'kg', 25, 30, 95, 1], ['Mineral water 500ml', 5, 'pcs', 480, 300, 22, 4], ['Soft drinks can', 5, 'pcs', 140, 120, 55, 4], ['Coffee beans', 5, 'kg', 6, 5, 2600, 4], ['Tea bags (box)', 5, 'box', 12, 10, 420, 4],
   ['LED bulb 12W', 6, 'pcs', 30, 20, 260, 7], ['AC filter', 6, 'pcs', 3, 8, 950, 7], ['LPG cylinder', 6, 'pcs', 5, 4, 1450, 8]]
    .forEach(([name, c, unit, qty, reorder, cost, sup]) => ins('inv_items', { name, category_id: c, unit, qty, reorder, cost, supplier_id: sup, location: c === 4 ? 'Kitchen store' : c === 6 ? 'Engineering store' : 'Main store' }));
  for (let k = 0; k < 26; k++) { const it = T.inv_items[ri(0, T.inv_items.length - 1)]; const isIn = rnd() < .55; const q = isIn ? ri(10, 60) : ri(2, 15);
    ins('stock_moves', { item_id: it.id, date: D(-ri(0, 40)), type: isIn ? 'in' : 'out', qty: q, unit_cost: it.cost, supplier_id: isIn ? it.supplier_id : null, ref: isIn ? 'PO-' + ri(1000, 9999) : '', note: isIn ? 'Purchase' : pick(['Issued to housekeeping', 'Issued to kitchen', 'Used in rooms']), created_by: pick([2, 4, 5]) }); }
  T.stock_moves.sort((a, b) => a.date < b.date ? -1 : 1);
  for (const sp of T.suppliers) { const bought = sum(T.stock_moves.filter(m => m.type === 'in' && m.supplier_id === sp.id), m => m.qty * m.unit_cost); if (bought) ins('supplier_payments', { supplier_id: sp.id, date: D(-ri(1, 20)), amount: Math.round(bought * pick([.5, .7, 1]) / 100) * 100, method: pick(['Bank Transfer', 'Cash', 'bKash']), note: '' }); }

  // expenses
  ['Electricity', 'Gas', 'Water', 'Salary', 'Maintenance & repair', 'Food purchase', 'Laundry', 'Marketing', 'Internet & phone', 'Office & misc'].forEach(n => ins('expense_categories', { name: n }));
  const exp = (d, c, title, amount, sup) => ins('expenses', { date: D(d), category_id: c, title, amount, method: pick(['Cash', 'Bank Transfer', 'bKash']), supplier_id: sup || null, ref: '', note: '', created_by: 4 });
  for (let d = -44; d <= 0; d++) {
    exp(d, 6, pick(['Kitchen market', 'Fish & meat purchase', 'Vegetables & spices', 'Rice, oil & dry goods']), ri(250, 450) * 100, pick([1, 5]));
    if (rnd() < .6) exp(d, 7, 'Outside laundry bill', ri(40, 90) * 100);
    if (rnd() < .3) exp(d, 5, pick(['Plumbing repair', 'Lift servicing', 'Generator service', 'Paint touch-up', 'AC servicing']), ri(30, 120) * 100);
    if (rnd() < .2) exp(d, 8, pick(['Facebook ads', 'Google ads', 'Brochure printing']), ri(50, 150) * 100);
    if (rnd() < .5) exp(d, 10, pick(['Stationery', 'Courier', 'Guest gifts', 'Guest amenities', 'Fuel for hotel car']), ri(10, 60) * 100);
  }
  const md = parseD(td); md.setDate(5); const m5 = ymd(md) <= td ? ymd(md) : D(-25);
  const bills = [[1, 'DESCO electricity bill', 285000], [2, 'Titas gas bill', 58000], [3, 'WASA water bill', 26000], [9, 'Fiber internet & PBX', 18000], [4, 'Staff salary', sum(T.employees, e => e.salary)], [4, 'Outsourced security & cleaning staff', 465000], [10, 'OTA commission (Booking.com, Agoda)', 310000], [10, 'Linen & guest amenities stock', 240000], [10, 'Bank & card charges', 62000]];
  const mPrev = addDays(m5, -30);
  [m5, mPrev].forEach(day => bills.forEach(([c, title, amount]) => ins('expenses', { date: day, category_id: c, title, amount: day === m5 ? amount : Math.round(amount * (0.92 + rnd() * .12) / 100) * 100, method: 'Bank Transfer', supplier_id: null, ref: '', note: '', created_by: 4 })));

  // housekeeping tasks
  T.rooms.filter(r => r.hk === 'dirty').forEach((r, i) => ins('hk_tasks', { room_id: r.id, type: 'Cleaning', priority: i % 3 === 0 ? 'High' : 'Normal', employee_id: pick([7, 8]), status: i % 4 === 1 ? 'in_progress' : 'pending', note: 'Check-out clean', created: D(0) + ' 11:' + pad(ri(10, 59)), done_at: '' }));
  ins('hk_tasks', { room_id: T.rooms.find(r => r.number === '305').id, type: 'Maintenance', priority: 'High', employee_id: 15, status: 'in_progress', note: 'AC not cooling, gas refill', created: D(-1) + ' 16:20', done_at: '' });
  ins('hk_tasks', { room_id: 12, type: 'Turndown', priority: 'Low', employee_id: 8, status: 'done', note: 'VIP turndown with chocolates', created: D(-1) + ' 19:00', done_at: D(-1) + ' 19:40' });
  ins('lost_found', { date: D(-2), room_id: 7, item: 'Black leather wallet', found_by: 'Monir Hossain', status: 'Stored', note: 'Kept at front desk safe' });
  ins('lost_found', { date: D(-9), room_id: 15, item: 'Phone charger (USB-C)', found_by: 'Rubina Khatun', status: 'Returned', note: 'Returned to guest' });

  const act = [];
  return { v: 1, seeded: td, touched: 0, t: T, seq: Object.fromEntries(TABLES.map(k => [k, T[k].length ? Math.max(...T[k].map(r => r.id)) : 0])), act };
}
function calcOrder(o, st) {
  st = st || S();
  o.subtotal = round2(sum(o.items, i => i.price * i.qty));
  const base = Math.max(0, o.subtotal - (+o.discount || 0));
  o.sc = Math.round(base * (+st.service_charge || 0) / 100); o.vat = Math.round((base + o.sc) * (+st.vat || 0) / 100); o.total = round2(base + o.sc + o.vat);
  return o;
}
function folioRaw(b, T) {
  const n = nights(b.check_in, b.check_out), st = T.settings[0];
  const extra = sum(T.charges.filter(c => c.booking_id === b.id), c => c.qty * c.amount);
  const base = Math.max(0, n * b.rate + extra - (b.discount || 0)); const sc = Math.round(base * st.service_charge / 100); const vat = Math.round((base + sc) * st.vat / 100);
  return { total: base + sc + vat };
}
