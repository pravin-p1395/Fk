let aProducts = [], aBanners = [], aGrab = [], aUsers = [];

window.onload = () => { if (sessionStorage.getItem('adminLoggedIn') === '1') openDash(); };

async function adminLogin() {
  const pass = document.getElementById('adminPass').value;
  const res = await fetch('/api/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pass }) });
  if (res.ok) { sessionStorage.setItem('adminLoggedIn', '1'); openDash(); }
  else document.getElementById('loginErr').classList.remove('hidden');
}
function adminLogout() { sessionStorage.removeItem('adminLoggedIn'); location.reload(); }

function openDash() {
  document.getElementById('loginBox').classList.add('hidden');
  document.getElementById('dashBox').classList.remove('hidden');
  loadAnalytics(); loadOrders(); loadAdminProducts(); loadAdminUsers(); loadAdminBanners(); loadAdminGrab(); loadSettings();
  showAdminTab('orders');
}

async function loadAnalytics() {
  const res = await fetch('/api/admin/analytics'); const d = await res.json();
  document.getElementById('todayRev').innerText = '₹' + d.today.revenue;
  document.getElementById('todayOrd').innerText = d.today.orders + ' orders';
  document.getElementById('yestRev').innerText = '₹' + d.yesterday.revenue;
  document.getElementById('yestOrd').innerText = d.yesterday.orders + ' orders';
  document.getElementById('lifeRev').innerText = '₹' + d.lifetime.revenue;
  document.getElementById('lifeOrd').innerText = d.lifetime.orders + ' orders';
  document.getElementById('prodCount').innerText = d.products;
  document.getElementById('userCount').innerText = d.users;
}

function showAdminTab(tab) {
  ['orders','products','users','banners','reviews','settings'].forEach(t => document.getElementById('atab-' + t).classList.add('hidden'));
  document.getElementById('atab-' + tab).classList.remove('hidden');
}

// ORDERS
async function loadOrders() {
  const res = await fetch('/api/admin/orders'); const orders = await res.json();
  const box = document.getElementById('atab-orders');
  if (!orders.length) { box.innerHTML = '<p class="text-xs text-gray-300">No orders yet</p>'; return; }
  box.innerHTML = `<h3 class="font-bold mb-2">All Orders (${orders.length})</h3>` + orders.map(o => `
    <div class="border-b border-white/20 py-2 text-xs">
      <div class="flex justify-between"><span class="font-bold text-yellow-300">${o.order_code}</span><span class="font-bold">₹${o.total_amount}</span></div>
      <div>${o.customer_name} • ${o.customer_phone}</div>
      <div class="text-gray-300">${o.address}</div>
      <div class="flex items-center space-x-2 mt-1">
        <select onchange="changeOrderStatus(${o.id}, this.value)" class="bg-gray-900 rounded px-2 py-1 text-[11px]">
          ${['Confirmed','Shipped','Delivered','Cancelled'].map(s => `<option ${o.status===s?'selected':''}>${s}</option>`).join('')}
        </select>
        <span class="text-teal-300 text-[11px]">${o.payment_method} • ${o.created_at}</span>
        <button onclick="deleteOrder(${o.id})" class="text-red-400 ml-auto"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join('');
}
async function changeOrderStatus(id, status) { await fetch('/api/orders/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) }); loadAnalytics(); }
async function deleteOrder(id) { if (!confirm('Delete order?')) return; await fetch('/api/orders/' + id, { method: 'DELETE' }); loadOrders(); loadAnalytics(); }

// PRODUCTS
async function loadAdminProducts() {
  const res = await fetch('/api/products'); aProducts = await res.json();
  renderAdminProducts();
  document.getElementById('rvProduct').innerHTML = aProducts.map(p => `<option value="${p.id}">${p.title} (${p.rating}★)</option>`).join('');
}
function renderAdminProducts() {
  const q = (document.getElementById('adminProdSearch')?.value || '').toLowerCase();
  document.getElementById('adminProductList').innerHTML = aProducts.filter(p => p.title.toLowerCase().includes(q)).map(p => `
    <div class="flex items-center justify-between bg-black/30 p-2 rounded-lg text-xs">
      <div class="flex items-center space-x-2 min-w-0">
        <img src="${p.image_url}" class="w-10 h-10 rounded object-cover bg-white">
        <div class="min-w-0">
          <p class="font-bold truncate">${p.title}</p>
          <p class="text-yellow-300">₹${p.price} <span class="line-through text-gray-400">₹${p.original_price}</span> • ${p.category} • ${p.rating}★ (${p.reviews_count})</p>
          <p class="text-gray-300">🛡️ ${p.warranty}</p>
        </div>
      </div>
      <div class="flex space-x-1 shrink-0">
        <button onclick="openReviewFor(${p.id})" class="bg-purple-600 px-2 py-1 rounded text-[10px]">+Review</button>
        <button onclick="openProductModal(${p.id})" class="bg-blue-600 px-2 py-1 rounded text-[10px]">Edit</button>
        <button onclick="deleteProduct(${p.id})" class="text-red-400 px-2"><i class="fa-solid fa-trash"></i></button>
      </div>
    </div>`).join('') || '<p class="text-xs text-gray-300">No products</p>';
}
function openProductModal(id = null) {
  document.getElementById('productModal').classList.remove('hidden');
  const p = id ? aProducts.find(x => x.id === id) : null;
  document.getElementById('prodModalTitle').innerText = p ? 'Edit Product' : 'Add Product';
  document.getElementById('pmId').value = p ? p.id : '';
  document.getElementById('pmTitle').value = p ? p.title : '';
  document.getElementById('pmDesc').value = p ? (p.description || '') : '';
  document.getElementById('pmPrice').value = p ? p.price : '';
  document.getElementById('pmOrig').value = p ? p.original_price : '';
  document.getElementById('pmWow').value = p ? (p.wow_price || '') : '';
  document.getElementById('pmCat').value = p ? p.category : '';
  document.getElementById('pmTag').value = p ? (p.tag || 'SUPER DEALS') : 'SUPER DEALS';
  document.getElementById('pmImg').value = p ? p.image_url : '';
  let imgs = p ? JSON.parse(p.images || '[]') : [];
  document.getElementById('pmExtra').value = imgs.slice(1).join(',');
  document.getElementById('pmWarranty').value = p ? (p.warranty || 'No warranty') : 'No warranty';
  document.getElementById('pmSeller').value = p ? (p.seller || 'MAGIFT') : 'MAGIFT';
  document.getElementById('pmRating').value = p ? p.rating : 4.2;
  document.getElementById('pmReviewsCount').value = p ? p.reviews_count : 0;
}
function closeProductModal() { document.getElementById('productModal').classList.add('hidden'); }

async function saveProduct() {
  const id = document.getElementById('pmId').value;
  const mainImg = document.getElementById('pmImg').value.trim() || 'https://via.placeholder.com/400';
  const extra = document.getElementById('pmExtra').value.split(',').map(s => s.trim()).filter(Boolean);
  let images = [mainImg, ...extra]; while (images.length < 4) images.push(mainImg);
  const payload = {
    title: document.getElementById('pmTitle').value.trim(),
    description: document.getElementById('pmDesc').value.trim(),
    price: Number(document.getElementById('pmPrice').value),
    original_price: Number(document.getElementById('pmOrig').value) || Number(document.getElementById('pmPrice').value) * 2,
    wow_price: Number(document.getElementById('pmWow').value) || Math.round(Number(document.getElementById('pmPrice').value) * 0.95),
    image_url: mainImg, images,
    category: document.getElementById('pmCat').value.trim() || 'General',
    tag: document.getElementById('pmTag').value.trim() || 'SUPER DEALS',
    warranty: document.getElementById('pmWarranty').value.trim() || 'No warranty',
    seller: document.getElementById('pmSeller').value.trim() || 'MAGIFT',
    rating: Number(document.getElementById('pmRating').value) || 4.2,
    reviews_count: Number(document.getElementById('pmReviewsCount').value) || 0
  };
  if (!payload.title || !payload.price) return alert('Title and price required');
  if (id) {
    await fetch('/api/products/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  } else {
    payload.reviews = [];
    await fetch('/api/products', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  }
  closeProductModal(); loadAdminProducts(); loadAnalytics();
}
async function deleteProduct(id) { if (!confirm('Delete product?')) return; await fetch('/api/products/' + id, { method: 'DELETE' }); loadAdminProducts(); loadAnalytics(); }

// REVIEWS
function openReviewFor(id) { showAdminTab('reviews'); document.getElementById('rvProduct').value = id; }
async function submitReviewAdmin() {
  const id = document.getElementById('rvProduct').value;
  const rating = Number(document.getElementById('rvRating').value);
  if (!id || !rating) return alert('Select product and rating');
  const res = await fetch(`/api/products/${id}/reviews`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user: document.getElementById('rvUser').value.trim(), rating, title: document.getElementById('rvTitle').value.trim(), desc: document.getElementById('rvDesc').value.trim() }) });
  if (res.ok) { alert('Review added & rating updated'); document.getElementById('rvRating').value=''; document.getElementById('rvTitle').value=''; document.getElementById('rvDesc').value=''; loadAdminProducts(); }
  else alert('Failed');
}

// USERS
async function loadAdminUsers() {
  const res = await fetch('/api/users'); aUsers = await res.json();
  document.getElementById('adminUserList').innerHTML = aUsers.map(u => `
    <div class="flex items-center justify-between bg-black/30 p-2 rounded-lg text-xs">
      <div><p class="font-bold">${u.name} <span class="${u.status==='Active'?'text-green-300':'text-red-300'}">(${u.status})</span></p><p class="text-gray-300">${u.phone} • ${u.email}</p><p class="text-gray-400 truncate max-w-xs">${u.address}</p></div>
      <div class="flex space-x-1"><button onclick="openUserModal(${u.id})" class="bg-blue-600 px-2 py-1 rounded text-[10px]">Edit</button><button onclick="deleteUser(${u.id})" class="text-red-400 px-2"><i class="fa-solid fa-trash"></i></button></div>
    </div>`).join('') || '<p class="text-xs text-gray-300">No users</p>';
}
function openUserModal(id = null) {
  document.getElementById('userModal').classList.remove('hidden');
  const u = id ? aUsers.find(x => x.id === id) : null;
  document.getElementById('userModalTitle').innerText = u ? 'Edit User' : 'Add User';
  document.getElementById('umId').value = u ? u.id : '';
  document.getElementById('umName').value = u ? u.name : '';
  document.getElementById('umPhone').value = u ? (u.phone || '') : '';
  document.getElementById('umEmail').value = u ? (u.email || '') : '';
  document.getElementById('umAddress').value = u ? (u.address || '') : '';
  document.getElementById('umStatus').value = u ? u.status : 'Active';
}
function closeUserModal() { document.getElementById('userModal').classList.add('hidden'); }
async function saveUser() {
  const id = document.getElementById('umId').value;
  const payload = { name: document.getElementById('umName').value.trim(), phone: document.getElementById('umPhone').value.trim(), email: document.getElementById('umEmail').value.trim(), address: document.getElementById('umAddress').value.trim(), status: document.getElementById('umStatus').value };
  if (!payload.name) return alert('Name required');
  if (id) await fetch('/api/users/' + id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  else await fetch('/api/users', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  closeUserModal(); loadAdminUsers(); loadAnalytics();
}
async function deleteUser(id) { if (!confirm('Delete user?')) return; await fetch('/api/users/' + id, { method: 'DELETE' }); loadAdminUsers(); loadAnalytics(); }

// BANNERS & GRAB
async function loadAdminBanners() {
  const res = await fetch('/api/banners'); aBanners = await res.json();
  document.getElementById('adminBannerList').innerHTML = aBanners.map(b => `<div class="flex justify-between items-center bg-black/30 p-2 rounded text-xs"><span class="truncate pr-2">${b.title}</span><button onclick="deleteBanner(${b.id})" class="text-red-400"><i class="fa-solid fa-trash"></i></button></div>`).join('');
}
async function addBanner() {
  const title = document.getElementById('nbTitle').value.trim(); if (!title) return alert('Enter headline');
  await fetch('/api/banners', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title, sub: document.getElementById('nbSub').value.trim() || 'Sale Live', badge: document.getElementById('nbBadge').value.trim() || 'SALE', bg: 'from-blue-900 to-indigo-800', image_url: document.getElementById('nbImg').value.trim() || 'https://via.placeholder.com/600' }) });
  loadAdminBanners();
}
async function deleteBanner(id) { await fetch('/api/banners/' + id, { method: 'DELETE' }); loadAdminBanners(); }

async function loadAdminGrab() {
  const res = await fetch('/api/grab-cards'); aGrab = await res.json();
  const cats = [...new Set(aProducts.map(p => p.category))];
  document.getElementById('grabEditBox').innerHTML = aGrab.map((c, i) => `
    <div class="bg-black/30 p-2 rounded-lg space-y-1 text-xs">
      <p class="font-bold text-yellow-300">Card ${i + 1}</p>
      <input id="gcTitle-${i}" value="${c.title}" class="w-full bg-white/10 rounded p-1.5">
      <div class="grid grid-cols-2 gap-2">
        <input id="gcPrice-${i}" value="${c.price_text}" class="bg-white/10 rounded p-1.5">
        <select id="gcCat-${i}" class="bg-gray-900 rounded p-1.5">${cats.map(cat => `<option ${cat === c.target_category ? 'selected' : ''}>${cat}</option>`).join('')}</select>
      </div>
      <input id="gcImg-${i}" value="${c.image_url}" class="w-full bg-white/10 rounded p-1.5">
    </div>`).join('');
}
async function saveGrabCards() {
  const cards = aGrab.map((c, i) => ({ title: document.getElementById(`gcTitle-${i}`).value, price_text: document.getElementById(`gcPrice-${i}`).value, target_category: document.getElementById(`gcCat-${i}`).value, image_url: document.getElementById(`gcImg-${i}`).value }));
  await fetch('/api/grab-cards', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ cards }) });
  alert('Saved');
}

// SETTINGS
async function loadSettings() {
  const res = await fetch('/api/settings'); const s = await res.json();
  document.getElementById('sUpi').value = s.upi_id || '';
  document.getElementById('sMerchant').value = s.merchant_name || '';
  document.getElementById('sZyndxUrl').value = s.zyndx_api_url || '';
  document.getElementById('sZyndxKey').value = s.zyndx_api_key || '';
}
async function saveSettings() {
  await fetch('/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ upi_id: document.getElementById('sUpi').value, merchant_name: document.getElementById('sMerchant').value, zyndx_api_url: document.getElementById('sZyndxUrl').value, zyndx_api_key: document.getElementById('sZyndxKey').value }) });
  alert('Settings saved');
}
async function changeAdminPass() {
  const np = document.getElementById('newAdminPass').value;
  if (np.length < 4) return alert('Min 4 chars');
  const r = await fetch('/api/admin/change-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ newPassword: np }) });
  if (r.ok) { alert('Password changed'); document.getElementById('newAdminPass').value = ''; }
  else alert('Failed');
  }
