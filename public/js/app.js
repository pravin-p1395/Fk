let products = [], banners = [], grabCards = [], settings = {};
let cart = [], address = null, wishlist = [], myOrders = [];
let currentCategory = 'All', carouselIndex = 0, carouselTimer = null;
let currentPdp = null, pdpImgIdx = 0, checkoutItems = [], checkoutStep = 2, donation = 0, addrType = 'Home';

function setCookie(n, v, d = 30) { const e = new Date(Date.now() + d*864e5); document.cookie = `${n}=${encodeURIComponent(JSON.stringify(v))};expires=${e.toUTCString()};path=/`; }
function getCookie(n) { const m = document.cookie.match(new RegExp('(^| )'+n+'=([^;]+)')); if(!m) return null; try{return JSON.parse(decodeURIComponent(m[2]));}catch{return null;} }
function parseJSON(s, f) { try { return JSON.parse(s); } catch { return f; } }
function getDeliveryDateStr(days=7){ const d=new Date(); d.setDate(d.getDate()+days); return d.toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'}); }
function showToast(m){ const t=document.createElement('div'); t.className='fixed bottom-24 left-1/2 -translate-x-1/2 bg-black/90 text-white text-xs px-4 py-2 rounded-full z-50'; t.innerText=m; document.body.appendChild(t); setTimeout(()=>t.remove(),2000); }
function showModal(title, desc, icon='fa-solid fa-circle-info'){ document.getElementById('modalIcon').innerHTML=`<i class="${icon}"></i>`; document.getElementById('modalTitle').innerText=title; document.getElementById('modalDesc').innerHTML=desc; document.getElementById('customModal').classList.remove('hidden'); }
function closeModal(){ document.getElementById('customModal').classList.add('hidden'); }
function showTravelUnavailable(){ showModal('This service is currently unavailable','Travel booking is currently unavailable.','fa-solid fa-plane-slash'); }
function showHelpModal(){ showModal('Help & Support','24x7 Customer Care.','fa-solid fa-headset'); }
function showInfoModal(t,d){ showModal(t,d,'fa-solid fa-circle-info'); }

async function safeFetch(url, fallback) {
  try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return await r.json(); }
  catch (e) { console.warn('API fail:', url, e); return fallback; }
}

window.onload = async () => {
  try {
    products = await safeFetch('/api/products', []);
    banners = await safeFetch('/api/banners', []);
    grabCards = await safeFetch('/api/grab-cards', []);
    settings = await safeFetch('/api/settings', {});
    cart = getCookie('fk_cart') || JSON.parse(localStorage.getItem('fk_cart') || '[]');
    address = getCookie('fk_address') || JSON.parse(localStorage.getItem('fk_address') || 'null');
    wishlist = getCookie('fk_wishlist') || JSON.parse(localStorage.getItem('fk_wishlist') || '[]');
    myOrders = JSON.parse(localStorage.getItem('fk_my_orders') || '[]');
    updateAddressLabels(); updateCartBadge(); renderHome();
    if (!products.length) {
      document.getElementById('mainProductsGrid').innerHTML = '<div class="col-span-2 text-center text-xs text-gray-400 py-6">No products found. Admin panel se product add karein.</div>';
    }
  } catch (e) {
    console.error(e);
    document.body.innerHTML = `<div class="p-6 text-center text-red-500 font-bold">Kuch error aayi: ${e.message}<br><a href="/admin" class="text-blue-600 underline">Open Admin</a></div>`;
  }
};

function updateAddressLabels() {
  const label = document.getElementById('homeLocationLabel');
  const accName = document.getElementById('accountName');
  const strip = document.getElementById('cartAddressStrip');
  if (address) {
    label.innerText = `${address.name} - ${address.area}`;
    accName.innerText = address.name;
    strip.innerText = `${address.type||'Home'} - ${address.flat}, ${address.area}`;
  } else {
    label.innerText = 'Select delivery location';
    accName.innerText = 'Guest';
    strip.innerText = 'Select delivery address';
  }
}

function renderHome() {
  renderCategoriesBar(); renderCarousel(); renderServiceIcons();
  renderGrabOrGone(); renderValue365(); renderProducts(); renderRecentlyViewed(); startCarouselTimer();
}

function renderCategoriesBar() {
  const cats = ['All', ...new Set(products.map(p => p.category).filter(Boolean))];
  document.getElementById('categoryBar').innerHTML = cats.map(cat => {
    const active = currentCategory === cat;
    return `<button onclick="filterByCategory('${cat}')" class="flex flex-col items-center pb-2 shrink-0 ${active?'text-gray-900 font-bold':'text-gray-500'}">
      <span class="text-[11px] whitespace-nowrap">${cat==='All'?'For You':cat}</span>
      <div class="h-0.5 w-full mt-1.5 rounded ${active?'bg-[#2874f0]':'bg-transparent'}"></div></button>`;
  }).join('');
}

function renderCarousel() {
  const track = document.getElementById('carouselTrack');
  if (!track) return;
  if (!banners.length) { track.innerHTML = '<div class="w-full h-full flex items-center justify-center text-white text-sm">Sale Live</div>'; return; }
  track.innerHTML = banners.map(b => `
    <div class="min-w-full h-full bg-gradient-to-r ${b.bg||'from-blue-900 to-indigo-800'} relative flex items-center justify-between px-4 text-white">
      <div class="z-10 max-w-[58%]">
        <span class="bg-orange-500 text-[9px] font-extrabold px-2 py-0.5 rounded">${b.badge||'SALE'}</span>
        <h3 class="text-lg font-black leading-tight mt-1">${b.title}</h3>
        <p class="text-[11px] text-yellow-300 font-bold mt-0.5">${b.sub||''}</p>
      </div>
      <img src="${b.image_url}" class="w-32 h-36 object-cover rounded-xl shadow-lg border-2 border-white/20">
    </div>`).join('');
  updateCarouselPos();
}
function updateCarouselPos(){ const t=document.getElementById('carouselTrack'); if(!t||!banners.length) return; t.style.transform=`translateX(-${carouselIndex*100}%)`; document.getElementById('carouselDots').innerHTML=banners.map((_,i)=>`<div class="h-1.5 rounded-full ${i===carouselIndex?'w-5 bg-gray-900':'w-1.5 bg-gray-300'}"></div>`).join(''); }
function startCarouselTimer(){ if(carouselTimer) clearInterval(carouselTimer); carouselTimer=setInterval(()=>{ if(document.getElementById('view-home').classList.contains('hidden')) return; if(!banners.length) return; carouselIndex=(carouselIndex+1)%banners.length; updateCarouselPos(); },3000); }

function renderServiceIcons() {
  const arr = [
    {name:'Credit Card', icon:'fa-regular fa-credit-card', bg:'bg-pink-100 text-pink-600'},
    {name:'Flipkart EMI', icon:'fa-solid fa-indian-rupee-sign', bg:'bg-yellow-100 text-blue-600'},
    {name:'Pay Later', icon:'fa-solid fa-clock', bg:'bg-yellow-100 text-blue-600'},
    {name:'Loans', icon:'fa-solid fa-sack-dollar', bg:'bg-purple-100 text-purple-600'},
    {name:'Travel', icon:'fa-solid fa-plane', bg:'bg-sky-100 text-sky-600', travel:true}
  ];
  document.getElementById('serviceIconsRow').innerHTML = arr.map(s=>`
    <div onclick="${s.travel?'showTravelUnavailable()':`showInfoModal('${s.name}','Available soon')`}" class="flex flex-col items-center shrink-0 cursor-pointer">
      <div class="w-11 h-11 rounded-xl ${s.bg} flex items-center justify-center text-base shadow-sm mb-1"><i class="${s.icon}"></i></div>
      <span class="text-[10px] font-medium text-gray-700">${s.name}</span></div>`).join('');
}

function renderGrabOrGone() {
  document.getElementById('grabOrGoneGrid').innerHTML = (grabCards.length?grabCards:[]).map(c=>`
    <div onclick="filterByCategory('${c.target_category}')" class="bg-white text-gray-900 rounded-xl p-2 cursor-pointer shadow active:scale-95 transition">
      <div class="h-24 bg-gray-50 rounded-lg overflow-hidden mb-1.5"><img src="${c.image_url}" class="w-full h-full object-cover"></div>
      <p class="text-[11px] text-gray-600 truncate">${c.title}</p>
      <p class="text-sm font-extrabold text-gray-900">${c.price_text}</p></div>`).join('') || '<div class="text-xs text-white">No grab cards</div>';
}

function renderValue365() {
  const list = (products.filter(p=>p.tag==='Value 365').slice(0,3));
  const final = list.length?list:products.slice(0,3);
  document.getElementById('value365Grid').innerHTML = final.map(p=>`
    <div onclick="openPDP(${p.id})" class="bg-white rounded-xl overflow-hidden text-gray-900 shadow cursor-pointer">
      <img src="${p.image_url}" class="w-full h-20 object-cover">
      <div class="bg-yellow-400 text-[10px] font-extrabold text-center py-1">Just ₹${p.price}</div></div>`).join('');
}

function filterByCategory(cat) { currentCategory = cat; goHome(); renderCategoriesBar(); renderProducts(); const el=document.getElementById('productSectionTitle'); if(el) el.scrollIntoView({behavior:'smooth',block:'center'}); }
function clearSearch(){ document.getElementById('globalSearch').value=''; document.getElementById('clearSearchBtn').classList.add('hidden'); renderProducts(); }

function renderProducts() {
  const grid = document.getElementById('mainProductsGrid'); if(!grid) return;
  const q = (document.getElementById('globalSearch')?.value||'').trim().toLowerCase();
  const cb = document.getElementById('clearSearchBtn'); if(cb) cb.classList.toggle('hidden', !q);
  let list = products.filter(p => (currentCategory==='All'||p.category===currentCategory) && (!q||p.title.toLowerCase().includes(q)));
  const badge = document.getElementById('activeFilterBadge');
  const title = document.getElementById('productSectionTitle');
  if (currentCategory!=='All') { title.innerText=`${currentCategory} Products`; badge.innerText=`${currentCategory} ✕`; badge.classList.remove('hidden'); }
  else { title.innerText='More products for you'; badge.classList.add('hidden'); }
  if (!list.length) { grid.innerHTML = '<div class="col-span-2 text-center py-8 text-gray-400 text-sm">No products found.</div>'; return; }
  grid.innerHTML = list.map(p=>{
    const off = Math.round(((p.original_price-p.price)/p.original_price)*100);
    return `<div onclick="openPDP(${p.id})" class="bg-[#f8f9fa] rounded-2xl p-2.5 border border-gray-100 shadow-sm cursor-pointer active:scale-[0.98] transition">
      <div class="relative h-36 bg-white rounded-xl overflow-hidden mb-2">
        ${p.tag?`<span class="absolute top-1.5 left-1.5 z-10 bg-gradient-to-r from-pink-600 to-orange-500 text-white text-[9px] font-bold px-2 py-0.5 rounded">${p.tag}</span>`:''}
        <img src="${p.image_url}" class="w-full h-full object-cover">
        <div class="absolute bottom-1.5 left-1.5 bg-white/95 text-gray-900 text-[11px] font-bold px-1.5 py-0.5 rounded shadow flex items-center space-x-1">
          <span>${p.rating}</span><i class="fa-solid fa-star text-green-600 text-[10px]"></i><span class="text-gray-500 font-normal">(${p.reviews_count})</span>
        </div></div>
      <h3 class="text-xs font-semibold text-gray-800 line-clamp-1">${p.title}</h3>
      <div class="flex items-center space-x-1.5 mt-1"><span class="text-xs text-gray-400 line-through">₹${p.original_price}</span><span class="text-sm font-extrabold text-gray-900">₹${p.price}</span></div>
      <p class="text-[10px] text-green-600 font-bold mt-0.5">↓ ${off}% Off</p></div>`;
  }).join('');
}

function hideAllViews(){ ['view-home','view-account','view-pdp','view-cart','view-checkout'].forEach(id=>document.getElementById(id).classList.add('hidden')); }
function setNavActive(id){ ['nav-home','nav-account','nav-cart'].forEach(n=>{ const el=document.getElementById(n); el.classList.remove('bg-gray-200','text-[#2463eb]'); el.classList.add('text-gray-700'); }); const a=document.getElementById(id); if(a){a.classList.add('bg-gray-200','text-[#2463eb]'); a.classList.remove('text-gray-700');} }
function goHome(){ hideAllViews(); document.getElementById('view-home').classList.remove('hidden'); document.getElementById('bottomNav').classList.remove('hidden'); setNavActive('nav-home'); window.scrollTo({top:0}); }
function openAccount(){ hideAllViews(); document.getElementById('view-account').classList.remove('hidden'); document.getElementById('bottomNav').classList.remove('hidden'); setNavActive('nav-account'); updateAddressLabels(); renderRecentlyViewed(); window.scrollTo({top:0}); }
function openCartView(){ hideAllViews(); document.getElementById('view-cart').classList.remove('hidden'); document.getElementById('bottomNav').classList.remove('hidden'); setNavActive('nav-cart'); renderCart(); window.scrollTo({top:0}); }

function renderRecentlyViewed() {
  const row = document.getElementById('recentlyViewedRow'); if(!row) return;
  const cats = [...new Set(products.map(p=>p.category).filter(Boolean))].slice(0,4);
  row.innerHTML = cats.map(c=>{ const p=products.find(x=>x.category===c); return `<div onclick="filterByCategory('${c}')" class="min-w-[95px] cursor-pointer"><div class="h-20 bg-gray-100 rounded-xl overflow-hidden mb-1.5"><img src="${p?p.image_url:''}" class="w-full h-full object-cover"></div><p class="text-xs font-medium text-gray-800 text-center">${c}</p></div>`; }).join('');
}

function openPDP(id){ currentPdp=products.find(p=>p.id===id); if(!currentPdp) return; pdpImgIdx=0; hideAllViews(); document.getElementById('view-pdp').classList.remove('hidden'); document.getElementById('bottomNav').classList.add('hidden'); renderPDP(); window.scrollTo({top:0}); }
function pdpSearch(v){ if(!v) return; const f=products.find(p=>p.title.toLowerCase().includes(v.toLowerCase())); if(f) openPDP(f.id); }

function renderPDP(){
  const p=currentPdp; if(!p) return;
  let imgs=parseJSON(p.images,[p.image_url]); if(!Array.isArray(imgs)||imgs.length<4) imgs=[p.image_url,p.image_url,p.image_url,p.image_url];
  const off=Math.round(((p.original_price-p.price)/p.original_price)*100); const wow=p.wow_price||Math.round(p.price*0.95);
  const deliveryDate=getDeliveryDateStr(7); const reviews=parseJSON(p.reviews,[]);
  document.getElementById('pdpBuyBtnPrice').innerText=`at ₹${p.price}`;
  document.getElementById('pdpTopAd').innerHTML=`<img src="${p.image_url}" class="w-10 h-10 rounded object-cover mr-2"><div class="flex-1 min-w-0"><p class="text-xs font-bold text-gray-800 truncate">${p.title}</p><p class="text-[11px] text-green-600 font-bold">↓ ${off}% <span class="line-through text-gray-400">₹${p.original_price}</span> ₹${p.price}</p></div><span class="text-[9px] bg-gray-300 text-gray-700 px-1.5 py-0.5 rounded font-bold">AD</span>`;
  const others=products.filter(x=>x.id!==p.id).slice(0,2);
  document.getElementById('pdpContent').innerHTML=`
    <div class="relative bg-gray-50 h-80 flex items-center justify-center overflow-hidden">
      <img src="${imgs[pdpImgIdx]}" class="max-h-full max-w-full object-contain">
      <button onclick="changePdpImg(-1)" class="absolute left-2 bg-white/80 w-8 h-8 rounded-full shadow flex items-center justify-center"><i class="fa-solid fa-chevron-left text-xs"></i></button>
      <button onclick="changePdpImg(1)" class="absolute right-2 bg-white/80 w-8 h-8 rounded-full shadow flex items-center justify-center"><i class="fa-solid fa-chevron-right text-xs"></i></button>
      <div class="absolute bottom-2 left-3 bg-white px-2 py-0.5 rounded shadow text-xs font-bold flex items-center space-x-1"><span>${p.rating}</span><i class="fa-solid fa-star text-green-600 text-[10px]"></i><span class="text-gray-400 font-normal">| ${p.reviews_count}</span></div></div>
    <div class="flex justify-center space-x-2 py-2">${imgs.map((im,i)=>`<button onclick="setPdpImg(${i})" class="w-8 h-8 rounded border ${i===pdpImgIdx?'border-blue-600 border-2':'border-gray-200'} overflow-hidden"><img src="${im}" class="w-full h-full object-cover"></button>`).join('')}</div>
    <div class="px-3.5 pt-1"><h1 class="text-sm font-medium text-gray-800 leading-snug">${p.title} <span class="text-blue-600 font-semibold">...more</span></h1><p class="text-[11px] font-bold text-green-700 mt-2">${p.tag||'SUPER DEALS'}</p><div class="flex items-baseline space-x-2 mt-0.5"><span class="text-green-700 font-extrabold text-base">↓ ${off}%</span><span class="text-gray-400 line-through text-sm">₹${p.original_price}</span><span class="text-gray-900 font-black text-xl">₹${p.price}</span></div></div>
    <div class="mx-3.5 mt-4 rounded-2xl overflow-hidden border border-blue-200 shadow-sm"><div class="wow-blue text-white px-3 py-2 flex justify-between items-center"><div class="flex items-center space-x-2"><span class="bg-black text-white font-black italic text-[10px] px-1.5 py-0.5 rounded">WOW!</span><span class="text-xs font-semibold">Apply offers</span></div><i class="fa-solid fa-chevron-up text-xs"></i></div><div class="bg-blue-50 p-3"><p class="text-sm font-extrabold text-gray-900">Buy at ₹${wow}</p></div></div>
    <div class="px-3.5 mt-5"><h3 class="font-extrabold text-sm text-gray-900 mb-2">Delivery details</h3>
      <div onclick="openAddressModal()" class="bg-blue-50 rounded-xl p-3 flex items-center justify-between text-xs mb-2 cursor-pointer"><div class="flex items-center space-x-2 min-w-0"><i class="fa-solid fa-location-dot text-gray-700"></i><span class="font-bold text-gray-900 truncate">${address?address.name:'Location not set'}</span><span class="text-[#2874f0] font-semibold shrink-0">${address?'Change ›':'Select ›'}</span></div></div>
      <div class="bg-gray-100 rounded-xl p-3 text-xs font-medium text-gray-800 mb-2"><i class="fa-solid fa-truck-fast mr-2 text-gray-600"></i> Delivery by <b>${deliveryDate}</b></div>
      <div class="bg-gray-100 rounded-xl p-3 text-xs flex justify-between items-center"><div><p class="text-gray-800 font-medium"><i class="fa-solid fa-store mr-1.5"></i> Seller: ${p.seller||'MAGIFT'}</p><p class="text-gray-500 text-[11px] mt-0.5">3.6★ • 2 years with Flipkart</p></div><span class="text-blue-600 font-bold">See other sellers</span></div></div>
    <div class="px-3.5 mt-5"><h3 class="font-extrabold text-sm text-gray-900 mb-2">Shop with peace of mind</h3><div class="bg-gray-100 rounded-xl p-3 flex items-center space-x-3 mb-3"><div class="bg-white p-2 rounded-lg text-blue-600"><i class="fa-solid fa-file-shield text-lg"></i></div><span class="text-xs font-bold text-gray-800">${p.warranty||'No warranty'}</span></div></div>
    <div class="px-3.5 mt-6"><h3 class="font-extrabold text-sm text-gray-900 mb-2">Frequently Bought Together</h3><div class="border border-gray-200 rounded-2xl overflow-hidden"><div class="p-3 bg-gray-50 flex items-center space-x-3 border-b"><img src="${p.image_url}" class="w-12 h-12 rounded object-cover bg-white"><div class="flex-1 text-xs"><p class="font-bold text-gray-800">This product</p><p class="text-gray-600 truncate">${p.title}</p><p class="text-green-700 font-bold mt-0.5">↓ ${off}% <span class="line-through text-gray-400">₹${p.original_price}</span> ₹${p.price}</p></div><input type="checkbox" checked disabled class="w-4 h-4 accent-blue-600"></div>${others.map(o=>`<div class="p-3 flex items-center space-x-3 border-b"><img src="${o.image_url}" class="w-12 h-12 rounded object-cover"><div class="flex-1 text-xs"><p class="font-bold text-gray-800 truncate">${o.title}</p><p class="font-bold text-gray-900">₹${o.price}</p></div><input type="checkbox" class="w-4 h-4 accent-blue-600"></div>`).join('')}<button onclick="pdpAddToCart()" class="w-full bg-gray-100 py-2.5 text-xs font-bold text-gray-600">Add 1 item to cart</button></div></div>
    <div class="mt-6"><div class="px-3.5 flex justify-between items-center mb-2"><h3 class="font-extrabold text-sm text-gray-900">Similar Products</h3><span class="bg-black text-white rounded-full px-2 py-0.5 text-xs">→</span></div><div class="flex space-x-3 overflow-x-auto no-scrollbar px-3.5 pb-2">${products.filter(x=>x.id!==p.id).map(sim=>`<div onclick="openPDP(${sim.id})" class="min-w-[130px] max-w-[130px] bg-gray-50 rounded-xl p-2 border border-gray-100 cursor-pointer"><div class="relative h-28 rounded-lg overflow-hidden bg-white mb-1.5"><img src="${sim.image_url}" class="w-full h-full object-cover"><span class="absolute bottom-1 left-1 bg-white text-[10px] font-bold px-1 rounded shadow">${sim.rating} ★</span></div><p class="text-[11px] font-semibold text-gray-800 truncate">${sim.title}</p><p class="text-xs font-extrabold">₹${sim.price}</p></div>`).join('')}</div></div>
     <div class="px-3.5 mt-6"><h3 class="font-extrabold text-sm text-gray-900 mb-2">Ratings and reviews</h3><div class="flex items-center space-x-2"><span class="text-2xl font-black text-gray-900">${p.rating} ★</span><span class="bg-emerald-50 text-emerald-700 text-xs font-bold px-2 py-0.5 rounded">Very Good</span></div><p class="text-xs text-gray-500 mt-1">based on ${p.reviews_count} ratings by ✓ Verified Buyers</p><div class="flex space-x-2.5 overflow-x-auto no-scrollbar mt-3 pb-2">${(reviews.length?reviews:[{user:'Verified Buyer',rating:5,title:'Nice',desc:'Good',date:'Just now'}]).map(r=>`<div class="min-w-[200px] bg-gray-50 p-3 rounded-xl border border-gray-100"><div class="flex items-center space-x-1.5"><span class="bg-green-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">${r.rating} ★</span><span class="font-bold text-xs text-gray-900 truncate">${r.title}</span></div><p class="text-[11px] text-gray-600 mt-1.5">${r.desc}</p><p class="text-[10px] text-gray-400 mt-1">${r.user} • ${r.date}</p></div>`).join('')}</div></div>`;
}
function changePdpImg(dir){ const p=currentPdp; let imgs=parseJSON(p.images,[p.image_url]); if(!Array.isArray(imgs)||imgs.length<4) imgs=[p.image_url,p.image_url,p.image_url,p.image_url]; pdpImgIdx=(pdpImgIdx+dir+imgs.length)%imgs.length; renderPDP(); }
function setPdpImg(i){ pdpImgIdx=i; renderPDP(); }

function saveCart(){ setCookie('fk_cart',cart); localStorage.setItem('fk_cart',JSON.stringify(cart)); updateCartBadge(); }
function updateCartBadge(){ const c=cart.reduce((s,i)=>s+i.qty,0); ['cartBadge','pdpCartBadge'].forEach(id=>{const el=document.getElementById(id); if(!el) return; el.innerText=c; el.classList.toggle('hidden',c===0);}); const tab=document.getElementById('cartTabCount'); if(tab) tab.innerText=c; }
function addToCart(id,qty=1){ const ex=cart.find(i=>i.id===id); if(ex) ex.qty+=qty; else cart.push({id,qty}); saveCart(); showToast('Added to Cart'); }
function pdpAddToCart(){ if(currentPdp) addToCart(currentPdp.id); }
function pdpBuyNow(){ if(!currentPdp) return; checkoutItems=[{id:currentPdp.id,qty:1}]; startCheckout(); }
function resolveCart(){ return cart.map(c=>{ const p=products.find(x=>x.id===c.id); return p?{...p,qty:c.qty}:null; }).filter(Boolean); }

function renderCart(){
  const container=document.getElementById('cartItemsContainer'); const bottom=document.getElementById('cartBottomBar'); const items=resolveCart(); const dd=getDeliveryDateStr(7);
  if(!items.length){ container.innerHTML='<div class="text-center py-20 text-gray-400 text-sm">Your cart is empty!</div>'; bottom.innerHTML=''; return; }
  container.innerHTML=items.map((it,idx)=>{
    const off=Math.round(((it.original_price-it.price)/it.original_price)*100);
    return `<div class="border-b pb-4"><div class="flex space-x-3"><div class="w-28 shrink-0"><div class="h-28 bg-gray-50 rounded-xl overflow-hidden border flex items-center justify-center"><img src="${it.image_url}" class="w-full h-full object-contain"></div><div class="flex items-center justify-around border rounded-lg mt-1 py-1 text-sm font-bold"><button onclick="changeCartQty(${idx},-1)" class="px-2">-</button><span>${it.qty}</span><button onclick="changeCartQty(${idx},1)" class="px-2">+</button></div></div><div class="flex-1 min-w-0"><h4 class="text-sm font-medium text-gray-900 truncate">${it.title}</h4><p class="text-xs text-gray-500">${it.category}</p><div class="flex items-center space-x-2 mt-1.5"><span class="bg-gray-100 text-xs font-bold px-1.5 py-0.5 rounded">${it.rating} ★</span><span class="text-xs text-gray-500">${it.reviews_count}</span></div><div class="flex items-baseline space-x-1.5 mt-2"><span class="text-green-700 font-extrabold text-xs">↓${off}%</span><span class="text-xs text-gray-400 line-through">₹${it.original_price}</span><span class="text-base font-extrabold text-gray-900">₹${it.price}</span></div></div></div><div class="bg-gray-100 rounded-xl px-3 py-2 text-xs text-gray-700 mt-2.5"><i class="fa-solid fa-truck mr-2"></i>Delivery by <b>${dd}</b></div><div class="grid grid-cols-3 gap-2 mt-2.5 text-xs font-bold"><button onclick="removeCartItem(${idx})" class="border rounded-xl py-2">Remove</button><button onclick="moveToWishlist(${idx})" class="border rounded-xl py-2">Move to Wishlist</button><button onclick="buyCartItem(${idx})" class="border rounded-xl py-2">Buy Now</button></div></div>`;
  }).join('');
  const to=items.reduce((s,i)=>s+i.original_price*i.qty,0); const tp=items.reduce((s,i)=>s+i.price*i.qty,0);
  bottom.innerHTML=`<div class="bg-emerald-50 text-emerald-800 text-xs font-bold px-3 py-1 rounded-lg mb-1.5 inline-block">You'll save ₹${to-tp} on this order</div><div class="flex justify-between items-center"><div><p class="text-xs line-through text-gray-400">${to.toLocaleString('en-IN')}</p><p class="text-xl font-black text-gray-900 border-b border-dotted inline-block">₹${tp.toLocaleString('en-IN')}</p></div><button onclick="checkoutCart()" class="bg-[#ffc200] font-extrabold px-6 py-3 rounded-full text-sm shadow">Proceed to buy</button></div>`;
}
function changeCartQty(idx,d){ cart[idx].qty+=d; if(cart[idx].qty<=0) cart.splice(idx,1); saveCart(); renderCart(); }
function removeCartItem(idx){ cart.splice(idx,1); saveCart(); renderCart(); }
function moveToWishlist(idx){ const id=cart[idx].id; if(!wishlist.includes(id)) wishlist.push(id); setCookie('fk_wishlist',wishlist); localStorage.setItem('fk_wishlist',JSON.stringify(wishlist)); cart.splice(idx,1); saveCart(); renderCart(); showToast('Moved to Wishlist'); }
function buyCartItem(idx){ checkoutItems=[{id:cart[idx].id,qty:cart[idx].qty}]; startCheckout(); }
function checkoutCart(){ if(!cart.length) return showToast('Cart is empty'); checkoutItems=JSON.parse(JSON.stringify(cart)); startCheckout(); }

function startCheckout(){ if(!address){ openAddressModal(); return; } hideAllViews(); document.getElementById('view-checkout').classList.remove('hidden'); document.getElementById('bottomNav').classList.add('hidden'); checkoutStep=2; donation=0; renderCheckout(); window.scrollTo({top:0}); }
function openAddressModal(){ document.getElementById('addressSheet').classList.remove('hidden'); }
function closeAddressModal(){ document.getElementById('addressSheet').classList.add('hidden'); }
function selectAddrType(t){ addrType=t; document.getElementById('btnAddrHome').className=t==='Home'?'border-2 border-blue-600 text-blue-600 font-bold px-4 py-1.5 rounded-xl text-xs flex items-center space-x-1':'border border-gray-300 text-gray-700 font-bold px-4 py-1.5 rounded-xl text-xs flex items-center space-x-1'; document.getElementById('btnAddrWork').className=t==='Work'?'border-2 border-blue-600 text-blue-600 font-bold px-4 py-1.5 rounded-xl text-xs flex items-center space-x-1':'border border-gray-300 text-gray-700 font-bold px-4 py-1.5 rounded-xl text-xs flex items-center space-x-1'; }
function saveAddress(){ const flat=document.getElementById('addrFlat').value.trim(); const area=document.getElementById('addrArea').value.trim(); const name=document.getElementById('addrName').value.trim(); const phone=document.getElementById('addrPhone').value.trim(); if(!flat||!area||!name||!phone) return alert('Fill all address fields'); if(!/^\d{10}$/.test(phone)) return alert('Enter valid 10-digit mobile'); address={flat,area,name,phone,type:addrType}; setCookie('fk_address',address); localStorage.setItem('fk_address',JSON.stringify(address)); updateAddressLabels(); closeAddressModal(); showToast('Address saved'); if(!document.getElementById('view-checkout').classList.contains('hidden')) renderCheckout(); else if(!document.getElementById('view-pdp').classList.contains('hidden')) renderPDP(); }
function handleCheckoutBack(){ if(checkoutStep===3){ checkoutStep=2; renderCheckout(); } else goHome(); }
function resolveCheckoutItems(){ return checkoutItems.map(c=>{ const p=products.find(x=>x.id===c.id); return p?{...p,qty:c.qty}:null; }).filter(Boolean); }

function renderCheckout(){
  const body=document.getElementById('checkoutBody'); const bottom=document.getElementById('checkoutBottomBar'); const items=resolveCheckoutItems(); const dd=getDeliveryDateStr(7);
  const sp=items.reduce((s,i)=>s+i.price*i.qty,0); const fee=10; const disc=25; const total=Math.max(0,sp+fee-disc+donation);
  if(checkoutStep===2){
    document.getElementById('checkoutStepLabel').innerText='Step 2 of 3'; document.getElementById('checkoutTitle').innerText='Confirm details';
    body.innerHTML=`<h3 class="font-extrabold text-sm mb-2">Delivering to</h3><div class="bg-gray-100 rounded-2xl p-3.5 mb-4"><div class="flex justify-between"><p class="font-extrabold text-sm">${address.name}</p><button onclick="openAddressModal()" class="text-blue-600 text-xs font-bold">Change</button></div><p class="text-xs text-gray-700 mt-1">${address.flat}, ${address.area}</p><p class="text-xs text-gray-700 mt-1">${address.phone}</p></div>${items.map((it,idx)=>`<div class="flex space-x-3 pb-3 mb-3 border-b"><img src="${it.image_url}" class="w-20 h-20 object-cover rounded-lg border"><div class="flex-1"><h4 class="text-xs font-semibold truncate">${it.title}</h4><p class="text-xs text-green-700 font-bold mt-1">₹${it.price}</p><div class="inline-flex items-center border rounded-lg mt-2"><button onclick="changeCheckoutQty(${idx},-1)" class="px-2.5">-</button><span class="px-2.5 text-xs font-bold">${it.qty}</span><button onclick="changeCheckoutQty(${idx},1)" class="px-2.5">+</button></div></div></div>`).join('')}<div class="bg-gray-100 rounded-xl p-2.5 text-xs mb-4"><i class="fa-solid fa-truck mr-2"></i>Delivery by <b>${dd}</b></div><div class="bg-gray-100 rounded-2xl p-3.5 space-y-2 text-xs"><div class="flex justify-between"><span>Selling Price</span><span class="font-bold">₹${sp+disc}</span></div><div class="flex justify-between"><span>Platform Fee</span><span class="font-bold">₹${fee}</span></div><div class="flex justify-between text-green-700"><span>Discount</span><span class="font-bold">-₹${disc}</span></div><hr><div class="flex justify-between text-sm font-black"><span>Total Amount</span><span>₹${total}</span></div></div>`;
    bottom.innerHTML=`<div><p class="text-lg font-black">₹${total}</p></div><button onclick="goToPaymentStep()" class="bg-[#ffc200] font-extrabold px-8 py-3.5 rounded-2xl text-sm">Continue</button>`;
  } else {
    document.getElementById('checkoutStepLabel').innerText='Step 3 of 3'; document.getElementById('checkoutTitle').innerText='Payments';
    body.innerHTML=`<div class="flex justify-between bg-blue-50 rounded-xl px-3.5 py-3 mb-3"><span class="text-blue-700 font-semibold text-sm">Total Amount</span><span class="text-blue-700 font-black text-lg">₹${total}</span></div><button onclick="payNow(${total})" class="w-full bg-[#ffc200] font-extrabold py-3 rounded-xl text-sm shadow mb-3">Pay ₹${total} (UPI)</button><div class="border rounded-2xl p-3.5 text-xs">Pay by UPI: <b>${settings.upi_id||''}</b></div>`;
    bottom.innerHTML=`<div><p class="text-xs text-gray-500">Total</p><p class="text-lg font-black">₹${total}</p></div><button onclick="payNow(${total})" class="bg-[#ffc200] font-extrabold px-8 py-3.5 rounded-2xl text-sm">Pay ₹${total}</button>`;
  }
}
function changeCheckoutQty(idx,d){ checkoutItems[idx].qty+=d; if(checkoutItems[idx].qty<=0) checkoutItems[idx].qty=1; renderCheckout(); }
function setDonation(a){ donation=donation===a?0:a; renderCheckout(); }
function goToPaymentStep(){ checkoutStep=3; renderCheckout(); window.scrollTo({top:0}); }

async function payNow(total){
  const items=resolveCheckoutItems();
  let code='FK'+Date.now().toString().slice(-6);
  try {
    const r=await fetch('/api/orders',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({customer_name:address.name,customer_phone:address.phone,address:`${address.flat}, ${address.area}`,total_amount:total,payment_method:'UPI',items:items.map(i=>({id:i.id,title:i.title,price:i.price,quantity:i.qty}))})});
    if(r.ok){ const d=await r.json(); code=d.order_code||code; }
  } catch(e){ console.log(e); }
  myOrders.unshift({code,amount:total,date:getDeliveryDateStr(7)}); localStorage.setItem('fk_my_orders',JSON.stringify(myOrders));
  const upi=`upi://pay?pa=${encodeURIComponent(settings.upi_id||'')}&pn=${encodeURIComponent(settings.merchant_name||'Store')}&am=${total}&cu=INR&tn=${code}`;
  if(confirm(`Order ${code}\nAmount ₹${total}\nOpen UPI App?`)){ window.location.href=upi; cart=[]; checkoutItems=[]; saveCart(); showModal('Order Placed',`Order <b>${code}</b><br>Amount ₹${total}`,'fa-solid fa-circle-check'); goHome(); }
}

function openMyOrders(){ showModal('My Orders', myOrders.length?myOrders.map(o=>`<div class="text-left border-b pb-1 mb-1 text-xs"><b>${o.code}</b> - ₹${o.amount}<br><span class="text-green-600">Delivery by ${o.date}</span></div>`).join(''):'No orders yet','fa-solid fa-box-open'); }
function openWishlist(){ const items=wishlist.map(id=>products.find(p=>p.id===id)).filter(Boolean); showModal('Wishlist', items.length?items.map(p=>`<div class="text-left text-xs border-b pb-1 mb-1"><b>${p.title}</b> - ₹${p.price}</div>`).join(''):'Wishlist empty','fa-solid fa-heart'); }
