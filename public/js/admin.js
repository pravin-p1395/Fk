let aProducts = [];
let aBanners = [];
let aGrab = [];

window.onload = () => {
  if (sessionStorage.getItem('adminLoggedIn') === '1') {
    openDash();
  }
};

function adminLogin() {
  const pass = document.getElementById('adminPass').value;
  if (pass === 'admin123') {
    sessionStorage.setItem('adminLoggedIn', '1');
    openDash();
  } else {
    document.getElementById('loginErr').classList.remove('hidden');
  }
}
function adminLogout() {
  sessionStorage.removeItem('adminLoggedIn');
  location.reload();
}

function openDash() {
  document.getElementById('loginBox').classList.add('hidden');
  document.getElementById('dashBox').classList.remove('hidden');
  loadAnalytics();
  loadOrders();
  loadAdminProducts();
  loadAdminBanners();
  loadAdminGrab();
  loadSettings();
}

async function loadAnalytics() {
  const res = await fetch('/api/admin/analytics');
  const data = await res.json();
  document.getElementById('todayRev').innerText = '₹' + data.today.revenue;
  document.getElementById('todayOrd').innerText = data.today.orders + ' orders';
  document.getElementById('yestRev').innerText = '₹' + data.yesterday.revenue;
  document.getElementById('yestOrd').innerText = data.yesterday.orders + ' orders';
  document.getElementById('lifeRev').innerText = '₹' + data.lifetime.revenue;
  document.getElementById('lifeOrd').innerText = data.lifetime.orders + ' orders';
  document.getElementById('prodCount').innerText = data.products;
}

function showAdminTab(tab) {
  ['orders','products','banners','settings'].forEach(t => {
    document.getElementById('atab-' + t).classList.add('hidden');
  });
  document.getElementById('atab-' + tab).classList.remove('hidden');
}

async function loadOrders() {
  const res = await fetch('/api/admin/orders');
  const orders = await res.json();
  const box = document.getElementById('atab-orders');
  if (!orders.length) { box.innerHTML = '<p class="text-xs text-gray-300">No orders yet</p>'; return; }
  box.innerHTML = `<h3 class="font-bold mb-2">All Orders (${orders.length})</h3>` + orders.map(o => `
    <div class="border-b border-white/20 py-2 text-xs">
      <div class="flex justify-between">
        <span class="font-bold text-yellow-300">${o.order_code}</span>
        <span class="font-bold">₹${o.total_amount}</span>
      </div>
      <div>${o.customer_name} • ${o.customer_phone}</div>
      <div class="text-gray-300">${o.address}</div>
      <div class="text-teal-300">${o.status} • ${o.payment_method} • ${o.created_at}</div>
    </div>`).join('');
}

async function loadAdminProducts() {
  const res = await fetch('/api/products');
  aProducts = await res.json();
  document.getElementById('adminProductList').innerHTML = aProducts.map(p => `
    <div class="flex items-center justify-between bg-black/30 p-2 rounded-lg text-xs">
      <div class="min-w-0 pr-2">
        <p class="font-bold truncate">${p.title}</p>
        <p class="text-yellow-300">₹${p.price} <span class="line-through text-gray-400">₹${p.original_price}</span> • ${p.category}</p>
        <p class="text-gray-300">🛡️ ${p.warranty}</p>
      </div>
      <button onclick="deleteProduct(${p.id})" class="text-red-400 px-2"><i class="fa-solid fa-trash"></i></button>
    </div>`).join('');
}

async function addProduct() {
  const title = document.getElementById('npTitle').value.trim();
  const price = Number(document.getElementById('npPrice').value);
  if (!title || !price) return alert('Enter title and price');
  const extra = document.getElementById('npExtra').value.split(',').map(s => s.trim()).filter(Boolean);
  const mainImg = document.getElementById('npImg').value.trim() || 'https://via.placeholder.com/400';
  let images = [mainImg, ...extra];
  while (images.length < 4) images.push(mainImg);

  await fetch('/api/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      description: document.getElementById('npDesc').value,
      price,
      original_price: Number(document.getElementById('npOrig').value) || price * 2,
      wow_price: Number(document.getElementById('npWow').value) || Math.round(price * 0.95),
      image_url: mainImg,
      images,
      category: document.getElementById('npCat').value.trim() || 'General',
      rating: Number(document.getElementById('npRating').value) || 4.2,
      reviews_count: 100,
      warranty: document.getElementById('npWarranty').value.trim() || 'No warranty',
      seller: document.getElementById('npSeller').value.trim() || 'MAGIFT',
      tag: document.getElementById('npTag').value.trim() || 'SUPER DEALS',
      reviews: [{ user: 'Verified Buyer', rating: 5, title: 'Nice product', desc: 'Value for money', date: 'Just now' }]
    })
  });
  document.getElementById('npTitle').value = '';
  document.getElementById('npPrice').value = '';
  loadAnalytics();
  loadAdminProducts();
}

async function deleteProduct(id) {
  if (!confirm('Delete product?')) return;
  await fetch('/api/products/' + id, { method: 'DELETE' });
  loadAnalytics();
  loadAdminProducts();
}

async function loadAdminBanners() {
  const res = await fetch('/api/banners');
  aBanners = await res.json();
  document.getElementById('adminBannerList').innerHTML = aBanners.map(b => `
    <div class="flex justify-between items-center bg-black/30 p-2 rounded text-xs">
      <span class="truncate pr-2">${b.title}</span>
      <button onclick="deleteBanner(${b.id})" class="text-red-400"><i class="fa-solid fa-trash"></i></button>
    </div>`).join('');
}

async function addBanner() {
  const title = document.getElementById('nbTitle').value.trim();
  if (!title) return alert('Enter headline');
  await fetch('/api/banners', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title,
      sub: document.getElementById('nbSub').value.trim() || 'Sale Live',
      badge: document.getElementById('nbBadge').value.trim() || 'SALE',
      bg: 'from-blue-900 to-indigo-800',
      image_url: document.getElementById('nbImg').value.trim() || 'https://via.placeholder.com/600'
    })
  });
  loadAdminBanners();
}

async function deleteBanner(id) {
  await fetch('/api/banners/' + id, { method: 'DELETE' });
  loadAdminBanners();
}

async function loadAdminGrab() {
  const res = await fetch('/api/grab-cards');
  aGrab = await res.json();
  const cats = [...new Set(aProducts.map(p => p.category))];
  document.getElementById('grabEditBox').innerHTML = aGrab.map((c, i) => `
    <div class="bg-black/30 p-2 rounded-lg space-y-1 text-xs">
      <p class="font-bold text-yellow-300">Card ${i + 1}</p>
      <input id="gcTitle-${i}" value="${c.title}" placeholder="Title" class="w-full bg-white/10 rounded p-1.5">
      <div class="grid grid-cols-2 gap-2">
        <input id="gcPrice-${i}" value="${c.price_text}" placeholder="Price Text" class="bg-white/10 rounded p-1.5">
        <select id="gcCat-${i}" class="bg-gray-900 rounded p-1.5">
          ${cats.map(cat => `<option value="${cat}" ${cat === c.target_category ? 'selected' : ''}>${cat}</option>`).join('')}
        </select>
      </div>
      <input id="gcImg-${i}" value="${c.image_url}" placeholder="Image URL" class="w-full bg-white/10 rounded p-1.5">
    </div>`).join('');
}

async function saveGrabCards() {
  const cards = aGrab.map((c, i) => ({
    title: document.getElementById(`gcTitle-${i}`).value,
    price_text: document.getElementById(`gcPrice-${i}`).value,
    target_category: document.getElementById(`gcCat-${i}`).value,
    image_url: document.getElementById(`gcImg-${i}`).value
  }));
  await fetch('/api/grab-cards', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cards })
  });
  alert('Grab cards saved');
}

async function loadSettings() {
  const res = await fetch('/api/settings');
  const s = await res.json();
  document.getElementById('sUpi').value = s.upi_id || '';
  document.getElementById('sMerchant').value = s.merchant_name || '';
  document.getElementById('sZyndxUrl').value = s.zyndx_api_url || '';
  document.getElementById('sZyndxKey').value = s.zyndx_api_key || '';
}

async function saveSettings() {
  await fetch('/api/settings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      upi_id: document.getElementById('sUpi').value,
      merchant_name: document.getElementById('sMerchant').value,
      zyndx_api_url: document.getElementById('sZyndxUrl').value,
      zyndx_api_key: document.getElementById('sZyndxKey').value
    })
  });
  alert('Settings saved');
        }
