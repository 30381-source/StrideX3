const $ = id => document.getElementById(id);
const baht = n => '฿' + Number(n).toLocaleString('th-TH');
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));

function shoeImg(c1, c2) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='${c1}'/><stop offset='1' stop-color='${c2}'/></linearGradient></defs><rect width='400' height='300' fill='#1b1b21'/><circle cx='200' cy='150' r='120' fill='${c1}' opacity='.12'/><path d='M60 200 Q70 120 130 110 L170 130 Q210 150 260 150 Q340 150 350 195 L350 215 L60 215Z' fill='url(#g)'/><rect x='60' y='212' width='290' height='22' rx='11' fill='#f4f4f6'/><path d='M150 135l25 25M175 125l25 25M200 130l25 20' stroke='#fff' stroke-width='5' stroke-linecap='round' opacity='.85'/></svg>`;
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg);
}

const defaultProducts = [
  { id: 1, name: 'StrideX Velocity Run', category: 'วิ่ง', price: 3290, stock: 18, image: shoeImg('#ff5a1f', '#c2360a') },
  { id: 2, name: 'StrideX Aero Light', category: 'วิ่ง', price: 2890, stock: 12, image: shoeImg('#2ec4b6', '#0f766e') },
  { id: 3, name: 'StrideX Court Pro', category: 'บาสเกตบอล', price: 3990, stock: 8, image: shoeImg('#6c63ff', '#3730a3') },
  { id: 4, name: 'StrideX Trail Beast', category: 'เทรล', price: 3590, stock: 4, image: shoeImg('#84cc16', '#3f6212') },
  { id: 5, name: 'StrideX Street Classic', category: 'ไลฟ์สไตล์', price: 2490, stock: 25, image: shoeImg('#f43f5e', '#9f1239') },
  { id: 6, name: 'StrideX Train Fit', category: 'เทรนนิ่ง', price: 2790, stock: 3, image: shoeImg('#fbbf24', '#b45309') }
];

let products = load('sx_products', defaultProducts);
let sales = load('sx_sales', []);
let users = load('sx_users', [{ name: 'ผู้ดูแลระบบ', username: 'admin', password: '1234' }]);
let cart = [];

function toast(msg) {
  const t = $('toast'); t.textContent = msg; t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------- AUTH ---------- */
function showAuth(type) {
  $('loginForm').classList.toggle('hidden', type !== 'login');
  $('registerForm').classList.toggle('hidden', type !== 'register');
  $('loginTab').classList.toggle('active', type === 'login');
  $('registerTab').classList.toggle('active', type === 'register');
}
$('registerForm').addEventListener('submit', e => {
  e.preventDefault();
  const username = $('regUser').value.trim();
  if (users.some(u => u.username === username)) return toast('ชื่อผู้ใช้นี้ถูกใช้แล้ว');
  users.push({ name: $('regName').value.trim(), username, password: $('regPass').value });
  save('sx_users', users);
  toast('สมัครสมาชิกสำเร็จ กรุณาเข้าสู่ระบบ');
  e.target.reset(); showAuth('login');
});
$('loginForm').addEventListener('submit', e => {
  e.preventDefault();
  const u = users.find(x => x.username === $('loginUser').value.trim() && x.password === $('loginPass').value);
  if (!u) return toast('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง');
  sessionStorage.setItem('sx_user', JSON.stringify(u));
  enterApp(u);
});
function enterApp(u) {
  $('authPage').classList.add('hidden');
  $('appPage').classList.remove('hidden');
  $('userDisplay').textContent = '👤 ' + u.name;
  $('currentDate').textContent = new Date().toLocaleDateString('th-TH', { dateStyle: 'full' });
  renderAll();
}
function logout() {
  sessionStorage.removeItem('sx_user'); cart = [];
  $('appPage').classList.add('hidden'); $('authPage').classList.remove('hidden');
  $('loginForm').reset();
}

/* ---------- NAV ---------- */
function navigate(id, btn) {
  document.querySelectorAll('.page').forEach(p => p.classList.add('hidden'));
  $(id).classList.remove('hidden');
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  renderAll();
}

/* ---------- RENDER ---------- */
function renderAll() { renderDashboard(); renderShop(); renderPOS(); renderCart(); renderStock(); renderHistory(); }

function renderDashboard() {
  $('totalSales').textContent = baht(sales.reduce((s, o) => s + o.total, 0));
  $('totalOrders').textContent = sales.length;
  $('totalStock').textContent = products.reduce((s, p) => s + p.stock, 0);
  $('lowStock').textContent = products.filter(p => p.stock < 5).length;

  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(d); }
  const totals = days.map(d => sales.filter(o => new Date(o.date).toDateString() === d.toDateString()).reduce((s, o) => s + o.total, 0));
  const max = Math.max(...totals, 1);
  $('salesChart').innerHTML = days.map((d, i) =>
    `<div class="chart-item"><strong>${totals[i] ? baht(totals[i]) : ''}</strong><div class="chart-bar" style="height:${totals[i] / max * 130}px"></div><small>${d.toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })}</small></div>`).join('');

  const recent = sales.slice(-5).reverse();
  $('recentSales').innerHTML = recent.length ? recent.map(o =>
    `<tr><td>${o.id}</td><td>${fmtDate(o.date)}</td><td>${o.method}</td><td>${baht(o.total)}</td></tr>`).join('')
    : '<tr><td colspan="4" class="empty">ยังไม่มีรายการขาย</td></tr>';
}
const fmtDate = d => new Date(d).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' });

function stockTag(p) {
  if (p.stock <= 0) return '<div class="product-stock"><span class="stock-low">สินค้าหมด</span></div>';
  return `<div class="product-stock"><span class="${p.stock < 5 ? 'stock-low' : 'stock-good'}">คงเหลือ ${p.stock} คู่${p.stock < 5 ? ' (ใกล้หมด)' : ''}</span></div>`;
}
const filtered = q => products.filter(p => p.name.toLowerCase().includes(q.trim().toLowerCase()));

function renderShop() {
  $('shopProducts').innerHTML = filtered($('shopSearch').value).map(p =>
    `<div class="product-card"><img src="${p.image}" alt="${p.name}"><div class="product-info"><h3>${p.name}</h3><p>${p.category}</p><div class="product-price">${baht(p.price)}</div>${stockTag(p)}</div></div>`).join('') || '<p class="empty">ไม่พบสินค้า</p>';
}
function renderPOS() {
  $('posProducts').innerHTML = filtered($('posSearch').value).map(p =>
    `<div class="product-card"><img src="${p.image}" alt="${p.name}"><div class="product-info"><h3>${p.name}</h3><p>${p.category}</p><div class="product-price">${baht(p.price)}</div>${stockTag(p)}<button class="primary-btn" ${p.stock <= 0 ? 'disabled' : ''} onclick="addToCart(${p.id})">+ เพิ่มลงตะกร้า</button></div></div>`).join('') || '<p class="empty">ไม่พบสินค้า</p>';
}

/* ---------- CART ---------- */
function addToCart(id) {
  const p = products.find(x => x.id === id), item = cart.find(c => c.id === id);
  if ((item ? item.qty : 0) >= p.stock) return toast('สินค้าในสต๊อกไม่พอ');
  item ? item.qty++ : cart.push({ id, qty: 1 });
  renderCart();
}
function changeQty(id, d) {
  const item = cart.find(c => c.id === id), p = products.find(x => x.id === id);
  if (d > 0 && item.qty >= p.stock) return toast('สินค้าในสต๊อกไม่พอ');
  item.qty += d;
  if (item.qty <= 0) cart = cart.filter(c => c.id !== id);
  renderCart();
}
const cartTotal = () => cart.reduce((s, c) => s + c.qty * products.find(p => p.id === c.id).price, 0);
function renderCart() {
  $('cartItems').innerHTML = cart.length ? cart.map(c => {
    const p = products.find(x => x.id === c.id);
    return `<div class="cart-row"><div><strong>${p.name}</strong><div class="qty-control"><button onclick="changeQty(${c.id},-1)">−</button>${c.qty}<button onclick="changeQty(${c.id},1)">+</button></div></div><strong>${baht(c.qty * p.price)}</strong></div>`;
  }).join('') : '<p class="empty">ยังไม่มีสินค้าในตะกร้า</p>';
  $('cartCount').textContent = cart.reduce((s, c) => s + c.qty, 0) + ' ชิ้น';
  $('cartTotal').textContent = baht(cartTotal());
}
function clearCart() { cart = []; renderCart(); }

/* ---------- PAYMENT ---------- */
function openPayment() {
  if (!cart.length) return toast('กรุณาเลือกสินค้าก่อนชำระเงิน');
  $('paymentTotal').textContent = baht(cartTotal());
  $('cashReceived').value = '';
  $('paymentMethod').value = 'เงินสด'; updatePaymentFields();
  $('paymentModal').classList.remove('hidden');
}
function closePayment() { $('paymentModal').classList.add('hidden'); }
function updatePaymentFields() {
  const m = $('paymentMethod').value;
  $('cashField').classList.toggle('hidden', m !== 'เงินสด');
  $('transferField').classList.toggle('hidden', m !== 'โอนเงิน');
  $('cardField').classList.toggle('hidden', m !== 'บัตรเครดิต/เดบิต');
}
function confirmPayment() {
  const total = cartTotal(), method = $('paymentMethod').value;
  let change = 0;
  if (method === 'เงินสด') {
    const got = Number($('cashReceived').value);
    if (got < total) return toast('จำนวนเงินที่รับมาไม่เพียงพอ');
    change = got - total;
  }
  const items = cart.map(c => { const p = products.find(x => x.id === c.id); p.stock -= c.qty; return `${p.name} x${c.qty}`; });
  sales.push({ id: 'SX' + String(sales.length + 1).padStart(4, '0'), date: new Date().toISOString(), items, method, total });
  save('sx_sales', sales); save('sx_products', products);
  cart = []; closePayment(); renderAll();
  toast(change ? `ชำระเงินสำเร็จ เงินทอน ${baht(change)}` : 'ชำระเงินสำเร็จ ✓');
}

/* ---------- STOCK ---------- */
function renderStock() {
  $('stockTable').innerHTML = products.map(p =>
    `<tr><td><img class="thumb" src="${p.image}" alt="">${p.name}</td><td>${p.category}</td><td>${baht(p.price)}</td><td><span class="${p.stock < 5 ? 'stock-low' : 'stock-good'}">${p.stock}</span></td><td><button class="edit-btn" onclick="editStock(${p.id})">แก้สต๊อก</button><button class="edit-btn" onclick="editPrice(${p.id})">แก้ราคา</button><button class="delete-btn" onclick="deleteProduct(${p.id})">ลบ</button></td></tr>`).join('');
}
$('addProductForm').addEventListener('submit', e => {
  e.preventDefault();
  products.push({
    id: Date.now(), name: $('newName').value.trim(), category: $('newCategory').value.trim(),
    price: Number($('newPrice').value), stock: Number($('newStock').value),
    image: $('newImage').value.trim() || shoeImg('#ff5a1f', '#6c63ff')
  });
  save('sx_products', products); e.target.reset(); renderAll(); toast('เพิ่มสินค้าแล้ว');
});
function editStock(id) {
  const p = products.find(x => x.id === id), v = prompt('จำนวนคงเหลือใหม่ของ ' + p.name, p.stock);
  if (v === null || isNaN(v) || v < 0) return;
  p.stock = Number(v); save('sx_products', products); renderAll();
}
function editPrice(id) {
  const p = products.find(x => x.id === id), v = prompt('ราคาใหม่ของ ' + p.name, p.price);
  if (v === null || isNaN(v) || v <= 0) return;
  p.price = Number(v); save('sx_products', products); renderAll();
}
function deleteProduct(id) {
  if (!confirm('ต้องการลบสินค้านี้หรือไม่?')) return;
  products = products.filter(p => p.id !== id); cart = cart.filter(c => c.id !== id);
  save('sx_products', products); renderAll();
}

/* ---------- HISTORY / CONTACT ---------- */
function renderHistory() {
  $('historyTable').innerHTML = sales.length ? [...sales].reverse().map(o =>
    `<tr><td>${o.id}</td><td>${fmtDate(o.date)}</td><td>${o.items.join('<br>')}</td><td>${o.method}</td><td>${baht(o.total)}</td></tr>`).join('')
    : '<tr><td colspan="5" class="empty">ยังไม่มีประวัติการขาย</td></tr>';
}
$('contactForm').addEventListener('submit', e => { e.preventDefault(); e.target.reset(); toast('ส่งข้อความเรียบร้อยแล้ว'); });

/* ---------- INIT ---------- */
const saved = sessionStorage.getItem('sx_user');
if (saved) enterApp(JSON.parse(saved));
