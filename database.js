const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const db = new sqlite3.Database(path.join(__dirname, 'ecommerce.db'));

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    original_price REAL,
    wow_price REAL,
    image_url TEXT,
    images TEXT,
    category TEXT,
    rating REAL DEFAULT 4.2,
    reviews_count INTEGER DEFAULT 0,
    warranty TEXT DEFAULT 'No warranty',
    seller TEXT DEFAULT 'MAGIFT',
    tag TEXT DEFAULT 'SUPER DEALS',
    reviews TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT, sub TEXT, badge TEXT, bg TEXT, image_url TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS grab_cards (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT, price_text TEXT, target_category TEXT, image_url TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_code TEXT UNIQUE,
    customer_name TEXT, customer_phone TEXT, address TEXT,
    total_amount REAL NOT NULL,
    status TEXT DEFAULT 'Confirmed',
    payment_method TEXT DEFAULT 'UPI',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER, product_id INTEGER,
    title TEXT, price REAL, quantity INTEGER
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT,
    email TEXT,
    address TEXT,
    status TEXT DEFAULT 'Active',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT)`);

  // Default settings
  [
    ['upi_id', 'paytm.s2wlg7s@pty'],
    ['merchant_name', 'Online Shopping'],
    ['zyndx_api_url', 'https://zyndx.site/api/pay'],
    ['zyndx_api_key', 'demo_key'],
    ['admin_password', 'admin123']
  ].forEach(s => db.run(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`, s));

  // Seed products
  db.get(`SELECT COUNT(*) as c FROM products`, (err, row) => {
    if (row && row.c === 0) {
      const products = [
        { title: 'HIMALAYA Purifying Neem Face Wash (200 ml)', desc: 'Neem face wash', price: 268, orig: 330, wow: 255, img: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500&q=80', imgs: ['https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500&q=80','https://images.unsplash.com/photo-1608248597359-0e6d526a6c18?w=500&q=80','https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500&q=80','https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500&q=80'], cat: 'Beauty', rating: 3.9, rc: 249, warranty: 'No warranty', seller: 'Himalaya Store', tag: 'Assured', reviews: [{ user: 'Verified Buyer', rating: 4, title: 'Fresh and nice', desc: 'Good neem face wash.', date: '2 weeks ago' }] },
        { title: 'HIMALAYA Neem Purifying Face Wash With Turmeric (200 g)', desc: 'Neem + turmeric', price: 300, orig: 325, wow: 285, img: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500&q=80', imgs: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500&q=80','https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500&q=80','https://images.unsplash.com/photo-1608248597359-0e6d526a6c18?w=500&q=80','https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=500&q=80'], cat: 'Beauty', rating: 4.7, rc: 3, warranty: 'No warranty', seller: 'Himalaya Ayurveda', tag: 'Super Deals', reviews: [{ user: 'Verified Buyer', rating: 5, title: 'Very good', desc: 'Fresh fragrance.', date: '5 days ago' }] },
        { title: 'CAPLIC Apple iPhone 15 Back Cover (Orange)', desc: 'Waterproof back cover', price: 267, orig: 1642, wow: 253, img: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500&q=80', imgs: ['https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=500&q=80','https://images.unsplash.com/photo-1592750475338-74b7b21085ab?w=500&q=80','https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&q=80','https://images.unsplash.com/photo-1580910051074-3eb694886505?w=500&q=80'], cat: 'Mobiles', rating: 4.2, rc: 789, warranty: 'No warranty', seller: 'MAGIFT', tag: 'SUPER DEALS', reviews: [{ user: 'Verified Buyer', rating: 5, title: 'Mind-blowing', desc: 'Perfect fit.', date: '3 months ago' }] },
        { title: 'Samsung Galaxy S25 Ultra 5G (256GB)', desc: 'Flagship phone', price: 2999, orig: 87999, wow: 2850, img: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500&q=80', imgs: ['https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=500&q=80','https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=500&q=80','https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=500&q=80','https://images.unsplash.com/photo-1580910051074-3eb694886505?w=500&q=80'], cat: 'Mobiles', rating: 4.6, rc: 2300, warranty: '12 Months Warranty', seller: 'SuperComNet', tag: 'Assured', reviews: [{ user: 'Verified Buyer', rating: 5, title: 'Beast', desc: 'Great camera.', date: '1 week ago' }] },
        { title: 'DestinyHome Rubber Bathroom Mat (Pack of 2)', desc: 'Soft bath mat', price: 214, orig: 248, wow: 199, img: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500&q=80', imgs: ['https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500&q=80','https://images.unsplash.com/photo-1584622781564-1d987f7333c1?w=500&q=80','https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=500&q=80','https://images.unsplash.com/photo-1584622781564-1d987f7333c1?w=500&q=80'], cat: 'Home', rating: 4.3, rc: 854, warranty: 'No warranty', seller: 'DestinyHome', tag: 'Value 365', reviews: [{ user: 'Verified Buyer', rating: 4, title: 'Soft', desc: 'Easy to clean.', date: '2 weeks ago' }] },
        { title: "Men's Casual Strap Sandals (Black)", desc: 'Daily wear sandals', price: 170, orig: 240, wow: 155, img: 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=500&q=80', imgs: ['https://images.unsplash.com/photo-1603487742131-4160ec999306?w=500&q=80','https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&q=80','https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=500&q=80','https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?w=500&q=80'], cat: 'Fashion', rating: 4.1, rc: 640, warranty: 'No warranty', seller: 'FootTrend', tag: 'Value 365', reviews: [] },
        { title: 'boAt Nirvana Eutopia ANC Headphones', desc: 'ANC headphones', price: 1499, orig: 12999, wow: 1399, img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80', imgs: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&q=80','https://images.unsplash.com/photo-1583394838336-acd977736f90?w=500&q=80','https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=500&q=80','https://images.unsplash.com/photo-1484704849700-f032a568e944?w=500&q=80'], cat: 'Electronics', rating: 4.5, rc: 3100, warranty: '12 Months Warranty', seller: 'Appario Retail', tag: 'Assured', reviews: [] },
        { title: 'Inalsa 1400W Mixer Grinder Juicer', desc: 'Mixer grinder', price: 1049, orig: 3999, wow: 980, img: 'https://images.unsplash.com/photo-1585515320310-259814833e62?w=500&q=80', imgs: ['https://images.unsplash.com/photo-1585515320310-259814833e62?w=500&q=80','https://images.unsplash.com/photo-1594385208974-2e75f8d7bb48?w=500&q=80','https://images.unsplash.com/photo-1585515320310-259814833e62?w=500&q=80','https://images.unsplash.com/photo-1594385208974-2e75f8d7bb48?w=500&q=80'], cat: 'Appliances', rating: 4.4, rc: 920, warranty: '24 Months Warranty', seller: 'Inalsa', tag: 'Value 365', reviews: [] }
      ];
      const stmt = db.prepare(`INSERT INTO products (title, description, price, original_price, wow_price, image_url, images, category, rating, reviews_count, warranty, seller, tag, reviews) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
      products.forEach(p => stmt.run([p.title, p.desc, p.price, p.orig, p.wow, p.img, JSON.stringify(p.imgs), p.cat, p.rating, p.rc, p.warranty, p.seller, p.tag, JSON.stringify(p.reviews)]));
      stmt.finalize();
    }
  });

  // Banners seed
  db.get(`SELECT COUNT(*) as c FROM banners`, (err, row) => {
    if (row && row.c === 0) {
      const arr = [
        ['GRWM SALE IS LIVE!', '60-90% OFF | Sale is Live', 'GRWM SALE', 'from-blue-900 via-blue-800 to-indigo-900', 'https://images.unsplash.com/photo-1483985988355-763728e1935b?w=600&q=80'],
        ['HMD RISE | Sale is live', 'From ₹9,999* | 6.517" Display', 'HMD RISE', 'from-emerald-800 via-teal-700 to-green-900', 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&q=80'],
        ['GRAND HOME APPLIANCES SALE', 'UP TO 75% OFF | Live Sale', 'HOME SALE', 'from-sky-600 via-blue-500 to-indigo-600', 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&q=80'],
        ['BEAUTY & NEEM FEST', 'Face Wash & Skincare from ₹99', 'BEAUTY', 'from-green-800 via-emerald-700 to-teal-800', 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600&q=80'],
        ['FOOTWEAR MANIA', 'Sneakers, Sandals & Floaters', 'FASHION', 'from-rose-700 via-pink-600 to-red-700', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80']
      ];
      const st = db.prepare(`INSERT INTO banners (title, sub, badge, bg, image_url) VALUES (?,?,?,?,?)`);
      arr.forEach(b => st.run(b)); st.finalize();
    }
  });

  // Grab cards seed
  db.get(`SELECT COUNT(*) as c FROM grab_cards`, (err, row) => {
    if (row && row.c === 0) {
      const arr = [
        ['Sporty shoes From ₹199', 'From ₹199', 'Fashion', 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=400&q=80'],
        ['Best Deal', 'Under ₹389', 'Fashion', 'https://images.unsplash.com/photo-1600269452121-4f2416e55c28?w=400&q=80'],
        ["Men's Sandals & Floaters", 'Under ₹199', 'Fashion', 'https://images.unsplash.com/photo-1603487742131-4160ec999306?w=400&q=80'],
        ['iPhone Back Cover', 'Just ₹267', 'Mobiles', 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=400&q=80']
      ];
      const st = db.prepare(`INSERT INTO grab_cards (title, price_text, target_category, image_url) VALUES (?,?,?,?)`);
      arr.forEach(c => st.run(c)); st.finalize();
    }
  });

  // Users seed (generic)
  db.get(`SELECT COUNT(*) as c FROM users`, (err, row) => {
    if (row && row.c === 0) {
      const users = [
        ['Demo Customer', '9999999999', 'demo@example.com', '123 Sample Street, Mumbai 400001', 'Active'],
        ['Sample Buyer', '8888888888', 'buyer@example.com', '456 Demo Road, Delhi 110001', 'Active'],
        ['Test User', '7777777777', 'test@example.com', '789 Test Nagar, Patna 800001', 'Blocked']
      ];
      const st = db.prepare(`INSERT INTO users (name, phone, email, address, status) VALUES (?,?,?,?,?)`);
      users.forEach(u => st.run(u)); st.finalize();
    }
  });

  // Demo orders seed
  db.get(`SELECT COUNT(*) as c FROM orders`, (err, row) => {
    if (row && row.c === 0) {
      db.run(`INSERT INTO orders (order_code, customer_name, customer_phone, address, total_amount, status, payment_method, created_at)
              VALUES ('FK100001','Demo Customer','9999999999','123 Sample Street, Mumbai 400001',268,'Confirmed','UPI',datetime('now'))`);
      db.run(`INSERT INTO orders (order_code, customer_name, customer_phone, address, total_amount, status, payment_method, created_at)
              VALUES ('FK100002','Sample Buyer','8888888888','456 Demo Road, Delhi 110001',300,'Delivered','UPI',datetime('now','-1 day'))`);
    }
  });
});

module.exports = db;
