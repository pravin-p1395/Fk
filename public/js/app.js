// ================= STATE =================
let products = [];
let banners = [];
let grabCards = [];
let settings = {};
let cart = [];          // [{id, qty}]
let address = null;     // {name, phone, flat, area, type}
let wishlist = [];      // [id]
let myOrders = [];
let currentCategory = 'All';
let carouselIndex = 0;
let carouselTimer = null;
let currentPdp = null;
let pdpImgIdx = 0;
let checkoutItems = []; // [{id, qty}]
let checkoutStep = 2;
let donation = 0;
let addrType = 'Home';

// ================= COOKIE HELPERS =================
function setCookie(name, val, days = 30) {
  const d = new Date();
  d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
  document.cookie = `${name}=${encodeURIComponent(JSON.stringify(val))};expires=${d.toUTCString()};path=/`;
}
function getCookie(name) {
  const m = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
  if (!m) return null;
  try { return JSON.parse(decodeURIComponent(m[2])); } catch { return null; }
}

// ================= UTILS =================
function parseJSON(str, fallback) {
  try { return JSON.parse(str); } catch { return fallback; }
}
function getDeliveryDateStr(days = 7) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
}
function showToast(msg) {
  const t = document.createElement('div');
  t.className = 'fixed bottom-24 left-1/2 -translate-x-1/2 bg-black/90 text-white text-xs px-4 py-2 rounded-full z-50';
  t.innerText = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2000);
}
function showModal(title, desc, iconClass = 'fa-solid fa-circle-info') {
  document.getElementById('modalIcon').innerHTML = `<i class="${iconClass}"></i>`;
  document.getElementById('modalTitle').innerText = title;
  document.getElementById('modalDesc').innerHTML = desc;
  document.getElementById('customModal').classList.remove('hidden');
}
function closeModal() { document.getElementById('customModal').classList.add('hidden'); }
function showTravelUnavailable() {
  showModal('This service is currently unavailable', 'Travel booking service is currently unavailable. Please try again later.', 'fa-solid fa-plane-slash');
}
function showHelpModal() { showModal('Help & Support', '24x7 Customer Care available.', 'fa-solid fa-headset'); }
function showInfoModal(t, d) { showModal(t, d, 'fa-solid fa-circle-info'); }

// ================= INIT =================
window.onload = async () => {
  const [pRes, bRes, gRes, sRes] = await Promise.all([
    fetch('/api/products'), fetch('/api/banners'), fetch('/api/grab-cards'), fetch('/api/settings')
  ]);
  products = await pRes.json();
  banners = await bRes.json();
  grabCards = await gRes.json();
  settings = await sRes.json();

  cart = getCookie('fk_cart') || JSON.parse(localStorage.getItem('fk_cart') || '[]');
  address = getCookie('fk_address') || JSON.parse(localStorage.getItem('fk_address') || 'null');
  wishlist = getCookie('fk_wishlist') || JSON.parse(localStorage.getItem('fk_wishlist') || '[]');
  myOrders = JSON.parse(localStorage.getItem('fk_my_orders') || '[]');

  updateAddressLabels();
  updateCartBadge();
  renderHome();
  renderRecentlyViewed();
};

function updateAddressLabels() {
  const label = document.getElementById('homeLocationLabel');
  const accName = document.getElementById('accountName');
  const cartStrip = document.getElementById('cartAddressStrip');
  if (address) {
    label.innerText = `${address.name} - ${address.area}`;
    accName.innerText = address.name;
    cartStrip.innerText = `${address.type || 'Home'} - ${address.flat}, ${address.area}`;
  } else {
    label.innerText = 'Select delivery location';
    accName.innerText = 'Guest';
    cartStrip.innerText = 'Select delivery address';
  }
}

// ================= HOME RENDER =================
function renderHome() {
  renderCategoriesBar();
  renderCarousel();
  renderServiceIcons();
  renderGrabOrGone();
  renderValue365();
  renderProducts();
  renderRecentlyViewed();
  startCarouselTimer();
}

function renderCategoriesBar() {
  const cats = ['All', ...new Set(products.map(p => p.category))];
  document.getElementById('categoryBar').innerHTML = cats.map(cat => {
    const active = currentCategory === cat;
    return `
      <button onclick="filterByCategory('${cat}')" class="flex flex-col items-center pb-2 shrink-0 ${active ? 'text-gray-900 font-bold' : 'text-gray-500'}">
        <span class="text-[11px] whitespace-nowrap">${cat === 'All' ? 'For You' : cat}</span>
        <div class="h-0.5 w-full mt-1.5 rounded ${active ? 'bg-[#2874f0]' : 'bg-transparent'}"></div>
      </button>`;
  }).join('');
}

function renderCarousel() {
  const track = document.getElementById('carouselTrack');
  if (!banners.length) return;
  track.innerHTML = banners.map(b => `
    <div class="min-w-full h-full bg-gradient-to-r ${b.bg || 'from-blue-900 to-indigo-800'} relative flex items-center justify-between px-4 text-white">
      <div class="z-10 max-w-[58%]">
        <span class="bg-orange-500 text-[9px] font-extrabold px-2 py-0.5 rounded">${b.badge || 'SALE'}</span>
        <h3 class="text-lg font-black leading-tight mt-1">${b.title}</h3>
        <p class="text-[11px] text-yellow-300 font-bold mt-0.5">${b.sub}</p>
      </div>
      <img src="${b.image_url}" class="w-32 h-36 object-cover rounded-xl shadow-lg border-2 border-white/20">
    </div>
  `).join('');
  updateCarouselPos();
}

function updateCarouselPos() {
  const track = document.getElementById('carouselTrack');
  if (!track || !banners.length) return;
  track.style.transform = `translateX(-${carouselIndex * 100}%)`;
  document.getElementById('carouselDots').innerHTML = banners.map((_, i) =>
    `<div class="h-1.5 rounded-full ${i === carouselIndex ? 'w-5 bg-gray-900' : 'w-1.5 bg-gray-300'}"></div>`
  ).join('');
}

function startCarouselTimer() {
  if (carouselTimer) clearInterval(carouselTimer);
  carouselTimer = setInterval(() => {
    if (document.getElementById('view-home').classList.contains('hidden')) return;
    if (!banners.length) return;
    carouselIndex = (carouselIndex + 1) % banners.length;
    updateCarouselPos();
  }, 3000);
}

function renderServiceIcons() {
  const services = [
    { name: 'Credit Card', icon: 'fa-regular fa-credit-card', bg: 'bg-pink-100 text-pink-600' },
    { name: 'Flipkart EMI', icon: 'fa-solid fa-indian-rupee-sign', bg: 'bg-yellow-100 text-blue-600' },
    { name: 'Pay Later', icon: 'fa-solid fa-clock', bg: 'bg-yellow-100 text-blue-600' },
    { name: 'Loans', icon: 'fa-solid fa-sack-dollar', bg: 'bg-purple-100 text-purple-600' },
    { name: 'Travel', icon: 'fa-solid fa-plane', bg: 'bg-sky-100 text-sky-600', travel: true }
  ];
  document.getElementById('serviceIconsRow').innerHTML = services.map(s => `
    <div onclick="${s.travel ? 'showTravelUnavailable()' : `showInfoModal('${s.name}','Service available soon')`}" class="flex flex-col items-center shrink-0 cursor-pointer">
      <div class="w-11 h-11 rounded-xl ${s.bg} flex items-center justify-center text-base shadow-sm mb-1"><i class="${s.icon}"></i></div>
      <span class="text-[10px] font-medium text-gray-700">${s.name}</span>
    </div>
  `).join('');
}

function renderGrabOrGone() {
  document.getElementById('grabOrGoneGrid').innerHTML = grabCards.map(card => `
    <div onclick="filterByCategory('${card.target_category}')" class="bg-white text-gray-900 rounded-xl p-2 cursor-pointer shadow active:scale-95 transition">
      <div class="h-24 bg-gray-50 rounded-lg overflow-hidden mb-1.5">
        <img src="${card.image_url}" class="w-full h-full object-cover">
      </div>
      <p class="text-[11px] text-gray-600 truncate">${card.title}</p>
      <p class="text-sm font-extrabold text-gray-900">${card.price_text}</p>
    </div>
  `).join('');
}

function renderValue365() {
  const items = products.filter(p => p.tag === 'Value 365').slice(0, 3);
  const fallback = products.slice(0, 3);
  const list = items.length ? items : fallback;
  document.getElementById('value365Grid').innerHTML = list.map(p => `
    <div onclick="openPDP(${p.id})" class="bg-white rounded-xl overflow-hidden text-gray-900 shadow cursor-pointer">
      <img src="${p.image_url}" class="w-full h-20 object-cover">
      <div class="bg-yellow-400 text-[10px] font-extrabold text-center py-1">Just ₹${p.price}</div>
    </div>
  `).join('');
}

function filterByCategory(cat) {
  currentCategory = cat;
  goHome();
  renderCategoriesBar();
  renderProducts();
  document.getElementById('productSectionTitle').scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function clearSearch() {
  document.getElementById('globalSearch').value = '';
  document.getElementById('clearSearchBtn').classList.add('hidden');
  renderProducts();
}

function renderProducts() {
  const q = document.getElementById('globalSearch').value.trim().toLowerCase();
  document.getElementById('clearSearchBtn').classList.toggle('hidden', !q);

  let list = products.filter(p => {
    const matchCat = currentCategory === 'All' || p.category === currentCategory;
    const matchSearch = !q || p.title.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

  const badge = document.getElementById('activeFilterBadge');
  if (currentCategory !== 'All') {
    document.getElementById('productSectionTitle').innerText = `${currentCategory} Products`;
    badge.innerText = `${currentCategory} ✕`;
    badge.classList.remove('hidden');
  } else {
    document.getElementById('productSectionTitle').innerText = 'More products for you';
    badge.classList.add('hidden');
  }

  if (!list.length) {
    document.getElementById('mainProductsGrid').innerHTML = `<div class="col-span-2 text-center py-8 text-gray-400 text-sm">No products found.</div>`;
    return;
  }

  document.getElementById('mainProductsGrid').innerHTML = list.map(p => {
    const off = Math.round(((p.original_price - p.price) / p.original_price) * 100);
    return `
      <div onclick="openPDP(${p.id})" class="bg-[#f8f9fa] rounded-2xl p-2.5 border border-gray-100 shadow-sm cursor-pointer active:scale-[0.98] transition">
        <div class="relative h-36 bg-white rounded-xl overflow-hidden mb-2">
          ${p.tag ? `<span class="absolute top-1.5 left-1.5 z-10 bg-gradient-to-r from-pink-600 to-orange-500 text-white text-[9px] font-bold px-2 py-0.5 rounded">${p.tag}</span>` : ''}
          <img src="${p.image_url}" class="w-full h-full object-cover">
          <div class="absolute bottom-1.5 left-1.5 bg-white/95 text-gray-900 text-[11px] font-bold px-1.5 py-0.5 rounded shadow flex items-center space-x-1">
            <span>${p.rating}</span><i class="fa-solid fa-star text-green-600 text-[10px]"></i>
            <span class="text-gray-500 font-normal">(${p.reviews_count})</span>
          </div>
        </div>
        <h3 class="text-xs font-semibold text-gray-800 line-clamp-1">${p.title}</h3>
        <div class="flex items-center space-x-1.5 mt-1">
          <span class="text-xs text-gray-400 line-through">₹${p.original_price}</span>
          <span class="text-sm font-extrabold text-gray-900">₹${p.price}</span>
        </div>
        <p class="text-[10px] text-green-600 font-bold mt-0.5">↓ ${off}% Off</p>
      </div>`;
  }).join('');
}

// ================= VIEW NAV =================
function hideAllViews() {
  ['view-home','view-account','view-pdp','view-cart','view-checkout'].forEach(id => {
    document.getElementById(id).classList.add('hidden');
  });
}
function setNavActive(id) {
  ['nav-home','nav-account','nav-cart'].forEach(n => {
    const el = document.getElementById(n);
    el.classList.remove('bg-gray-200','text-[#2463eb]');
    el.classList.add('text-gray-700');
  });
  const a = document.getElementById(id);
  if (a) { a.classList.add('bg-gray-200','text-[#2463eb]'); a.classList.remove('text-gray-700'); }
}
function goHome() {
  hideAllViews();
  document.getElementById('view-home').classList.remove('hidden');
  document.getElementById('bottomNav').classList.remove('hidden');
  setNavActive('nav-home');
  window.scrollTo({ top: 0 });
}
function openAccount() {
  hideAllViews();
  document.getElementById('view-account').classList.remove('hidden');
  document.getElementById('bottomNav').classList.remove('hidden');
  setNavActive('nav-account');
  updateAddressLabels();
  renderRecentlyViewed();
  window.scrollTo({ top: 0 });
}
function openCartView() {
  hideAllViews();
  document.getElementById('view-cart').classList.remove('hidden');
  document.getElementById('bottomNav').classList.remove('hidden');
  setNavActive('nav-cart');
  renderCart();
  window.scrollTo({ top: 0 });
}

function renderRecentlyViewed() {
  const cats = [...new Set(products.map(p => p.category))].slice(0, 4);
  const imgs = {};
  cats.forEach(c => { const p = products.find(x => x.category === c); imgs[c] = p ? p.image_url : ''; });
  document.getElementById('recentlyViewedRow').innerHTML = cats.map(c => `
    <div onclick="filterByCategory('${c}')" class="min-w-[95px] cursor-pointer">
      <div class="h-20 bg-gray-100 rounded-xl overflow-hidden mb-1.5"><img src="${imgs[c]}" class="w-full h-full object-cover"></div>
      <p class="text-xs font-medium text-gray-800 text-center">${c}</p>
    </div>
  `).join('');
}

// ================= PDP =================
function openPDP(id) {
  currentPdp = products.find(p => p.id === id);
  if (!currentPdp) return;
  pdpImgIdx = 0;
  hideAllViews();
  document.getElementById('view-pdp').classList.remove('hidden');
  document.getElementById('bottomNav').classList.add('hidden');
  renderPDP();
  window.scrollTo({ top: 0 });
}

function pdpSearch(val) {
  if (!val) return;
  const found = products.find(p => p.title.toLowerCase().includes(val.toLowerCase()));
  if (found) openPDP(found.id);
}

function renderPDP() {
  const p = currentPdp;
  let imgs = parseJSON(p.images, [p.image_url]);
  if (!Array.isArray(imgs) || imgs.length < 4) {
    imgs = [p.image_url, p.image_url, p.image_url, p.image_url];
  }
  const off = Math.round(((p.original_price - p.price) / p.original_price) * 100);
  const wowPrice = p.wow_price || Math.round(p.price * 0.95);
  const deliveryDate = getDeliveryDateStr(7);
  const reviews = parseJSON(p.reviews, []);

  document.getElementById('pdpBuyBtnPrice').innerText = `at ₹${p.price}`;
  document.getElementById('pdpTopAd').innerHTML = `
    <img src="${p.image_url}" class="w-10 h-10 rounded object-cover mr-2">
    <div class="flex-1 min-w-0">
      <p class="text-xs font-bold text-gray-800 truncate">${p.title}</p>
      <p class="text-[11px] text-green-600 font-bold">↓ ${off}% <span class="line-through text-gray-400">₹${p.original_price}</span> ₹${p.price}</p>
    </div>
    <span class="text-[9px] bg-gray-300 text-gray-700 px-1.5 py-0.5 rounded font-bold">AD</span>`;

  const otherProducts = products.filter(x => x.id !== p.id).slice(0, 2);

  document.getElementById('pdpContent').innerHTML = `
    <div class="relative bg-gray-50 h-80 flex items-center justify-center overflow-hidden">
      <img src="${imgs[pdpImgIdx]}" class="max-h-full max-w-full object-contain">
      <button onclick="changePdpImg(-1)" class="absolute left-2 bg-white/80 w-8 h-8 rounded-full shadow flex items-center justify-center"><i class="fa-solid fa-chevron-left text-xs"></i></button>
      <button onclick="changePdpImg(1)" class="absolute right-2 bg-white/80 w-8 h-8 rounded-full shadow flex items-center justify-center"><i class="fa-solid fa-chevron-right text-xs"></i></button>
      <div class="absolute bottom-2 left-3 bg-white px-2 py-0.5 rounded shadow text-xs font-bold flex items-center space-x-1">
        <span>${p.rating}</span><i class="fa-solid fa-star text-green-600 text-[10px]"></i>
        <span class="text-gray-400 font-normal">| ${p.reviews_count}</span>
      </div>
    </div>
    <div class="flex justify-center space-x-2 py-2">
      ${imgs.map((im, i) => `<button onclick="setPdpImg(${i})" class="w-8 h-8 rounded border ${i === pdpImgIdx ? 'border-blue-600 border-2' : 'border-gray-200'} overflow-hidden"><img src="${im}" class="w-full h-full object-cover"></button>`).join('')}
    </div>

    <div class="px-3.5 pt-1">
      <h1 class="text-sm font-medium text-gray-800 leading-snug">${p.title} <span class="text-blue-600 font-semibold">...more</span></h1>
      <p class="text-[11px] font-bold text-green-700 mt-2">${p.tag || 'SUPER DEALS'}</p>
      <div class="flex items-baseline space-x-2 mt-0.5">
        <span class="text-green-700 font-extrabold text-base">↓ ${off}%</span>
        <span class="text-gray-400 line-through text-sm">₹${p.original_price}</span>
        <span class="text-gray-900 font-black text-xl">₹${p.price}</span>
      </div>
    </div>

    <div class="mx-3.5 mt-4 rounded-2xl overflow-hidden border border-blue-200 shadow-sm">
      <div class="wow-blue text-white px-3 py-2 flex justify-between items-center">
        <div class="flex items-center space-x-2">
          <span class="bg-black text-white font-black italic text-[10px] px-1.5 py-0.5 rounded">WOW!</span>
          <span class="text-xs font-semibold">Apply offers for maximum savings</span>
        </div>
        <i class="fa-solid fa-chevron-up text-xs"></i>
      </div>
      <div class="bg-blue-50 p-3">
        <p class="text-sm font-extrabold text-gray-900">Buy at ₹${wowPrice}</p>
        <div class="bg-white rounded-xl p-2.5 mt-2 border border-blue-100">
          <p class="text-[10px] text-gray-500 font-semibold">Bank offers</p>
          <p class="text-xs text-gray-800 font-bold mt-0.5">5% Cashback on Flipkart Axis Bank Card</p>
        </div>
      </div>
    </div>

    <div class="px-3.5 mt-5">
      <h3 class="font-extrabold text-sm text-gray-900 mb-2">Delivery details</h3>
      <div onclick="openAddressModal()" class="bg-blue-50 rounded-xl p-3 flex items-center justify-between text-xs mb-2 cursor-pointer">
        <div class="flex items-center space-x-2 min-w-0">
          <i class="fa-solid fa-location-dot text-gray-700"></i>
          <span class="font-bold text-gray-900 truncate">${address ? address.name : 'Location not set'}</span>
          <span class="text-[#2874f0] font-semibold shrink-0">${address ? 'Change ›' : 'Select delivery location ›'}</span>
        </div>
      </div>
      <div class="bg-gray-100 rounded-xl p-3 text-xs font-medium text-gray-800 mb-2">
        <i class="fa-solid fa-truck-fast mr-2 text-gray-600"></i> Delivery by <b>${deliveryDate}</b>
      </div>
      <div class="bg-gray-100 rounded-xl p-3 text-xs flex justify-between items-center">
        <div>
          <p class="text-gray-800 font-medium"><i class="fa-solid fa-store mr-1.5"></i> Seller: ${p.seller || 'MAGIFT'}</p>
          <p class="text-gray-500 text-[11px] mt-0.5">3.6★ • 2 years with Flipkart</p>
        </div>
        <span class="text-blue-600 font-bold">See other sellers</span>
      </div>
    </div>

    <div class="px-3.5 mt-5">
      <h3 class="font-extrabold text-sm text-gray-900 mb-2">Shop with peace of mind</h3>
      <div class="bg-gray-100 rounded-xl p-3 flex items-center space-x-3 mb-3">
        <div class="bg-white p-2 rounded-lg text-blue-600"><i class="fa-solid fa-file-shield text-lg"></i></div>
        <span class="text-xs font-bold text-gray-800">${p.warranty || 'No warranty'}</span>
      </div>
      <div class="grid grid-cols-3 gap-2 text-center text-[11px] text-gray-700">
        <div><div class="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-1"><i class="fa-solid fa-clock-rotate-left"></i></div><span>Cancellation upto 24hr</span></div>
        <div><div class="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-1"><i class="fa-solid fa-box-open"></i></div><span>7-Day Return</span></div>
        <div><div class="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-1"><i class="fa-solid fa-indian-rupee-sign"></i></div><span>Cash on Delivery</sp
