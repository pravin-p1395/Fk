const express = require('express');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// Serve admin at /admin
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// ---------- PRODUCTS ----------
app.get('/api/products', (req, res) => {
  db.all(`SELECT * FROM products ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/products', (req, res) => {
  const { title, description, price, original_price, wow_price, image_url, images, category, rating, reviews_count, warranty, seller, tag, reviews } = req.body;
  const imgs = Array.isArray(images) && images.length ? images : [image_url || 'https://via.placeholder.com/400'];
  const revs = Array.isArray(reviews) && reviews.length ? reviews : [{ user: 'Verified Buyer', rating: 5, title: 'Nice product', desc: 'Value for money', date: 'Just now' }];

  db.run(`INSERT INTO products (title, description, price, original_price, wow_price, image_url, images, category, rating, reviews_count, warranty, seller, tag, reviews)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [title, description || '', price, original_price || price * 2, wow_price || Math.round(price * 0.95),
      imgs[0], JSON.stringify(imgs), category || 'General', rating || 4.2, reviews_count || 0,
      warranty || 'No warranty', seller || 'MAGIFT', tag || 'SUPER DEALS', JSON.stringify(revs)],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Product added' });
    });
});

app.delete('/api/products/:id', (req, res) => {
  db.run(`DELETE FROM products WHERE id = ?`, [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Deleted' });
  });
});

// ---------- BANNERS ----------
app.get('/api/banners', (req, res) => {
  db.all(`SELECT * FROM banners ORDER BY id ASC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/banners', (req, res) => {
  const { title, sub, badge, bg, image_url } = req.body;
  db.run(`INSERT INTO banners (title, sub, badge, bg, image_url) VALUES (?,?,?,?,?)`,
    [title, sub || 'Sale Live', badge || 'SALE', bg || 'from-blue-900 to-indigo-800', image_url || 'https://via.placeholder.com/600'],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID });
    });
});

app.delete('/api/banners/:id', (req, res) => {
  db.run(`DELETE FROM banners WHERE id = ?`, [req.params.id], function (err) {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Deleted' });
  });
});

// ---------- GRAB CARDS ----------
app.get('/api/grab-cards', (req, res) => {
  db.all(`SELECT * FROM grab_cards ORDER BY id ASC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/grab-cards', (req, res) => {
  const cards = req.body.cards || [];
  db.run(`DELETE FROM grab_cards`, [], (err) => {
    if (err) return res.status(500).json({ error: err.message });
    const stmt = db.prepare(`INSERT INTO grab_cards (title, price_text, target_category, image_url) VALUES (?,?,?,?)`);
    cards.forEach(c => stmt.run([c.title, c.price_text, c.target_category, c.image_url]));
    stmt.finalize(() => res.json({ message: 'Saved' }));
  });
});

// ---------- SETTINGS ----------
app.get('/api/settings', (req, res) => {
  db.all(`SELECT * FROM settings`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    const obj = {};
    rows.forEach(r => obj[r.key] = r.value);
    res.json(obj);
  });
});

app.post('/api/settings', (req, res) => {
  const updates = req.body;
  const stmt = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`);
  Object.keys(updates).forEach(k => stmt.run([k, updates[k]]));
  stmt.finalize(() => res.json({ message: 'Settings saved' }));
});

// ---------- ORDERS ----------
app.post('/api/orders', (req, res) => {
  const { customer_name, customer_phone, address, total_amount, payment_method, items } = req.body;
  const orderCode = 'FK' + Date.now().toString().slice(-6);

  db.run(`INSERT INTO orders (order_code, customer_name, customer_phone, address, total_amount, payment_method)
          VALUES (?,?,?,?,?,?)`,
    [orderCode, customer_name, customer_phone, address, total_amount, payment_method || 'UPI'],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      const orderId = this.lastID;
      const stmt = db.prepare(`INSERT INTO order_items (order_id, product_id, title, price, quantity) VALUES (?,?,?,?,?)`);
      (items || []).forEach(it => stmt.run([orderId, it.id, it.title, it.price, it.quantity || 1]));
      stmt.finalize();
      res.json({ order_id: orderId, order_code: orderCode, message: 'Order placed' });
    });
});

// ---------- ADMIN APIS ----------
app.get('/api/admin/analytics', (req, res) => {
  const result = {};
  const qToday = `SELECT COUNT(*) as orders, IFNULL(SUM(total_amount),0) as revenue FROM orders WHERE date(created_at) = date('now')`;
  const qYest = `SELECT COUNT(*) as orders, IFNULL(SUM(total_amount),0) as revenue FROM orders WHERE date(created_at) = date('now','-1 day')`;
  const qLife = `SELECT COUNT(*) as orders, IFNULL(SUM(total_amount),0) as revenue FROM orders`;
  const qProd = `SELECT COUNT(*) as count FROM products`;

  let done = 0;
  const finish = () => { if (++done === 4) res.json(result); };

  db.get(qToday, [], (e, r) => { result.today = r || { orders: 0, revenue: 0 }; finish(); });
  db.get(qYest, [], (e, r) => { result.yesterday = r || { orders: 0, revenue: 0 }; finish(); });
  db.get(qLife, [], (e, r) => { result.lifetime = r || { orders: 0, revenue: 0 }; finish(); });
  db.get(qProd, [], (e, r) => { result.products = r ? r.count : 0; finish(); });
});

app.get('/api/admin/orders', (req, res) => {
  db.all(`SELECT * FROM orders ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.get('/api/admin/orders/:id/items', (req, res) => {
  db.all(`SELECT * FROM order_items WHERE order_id = ?`, [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.listen(PORT, () => {
  console.log(`User Panel:  http://localhost:${PORT}`);
  console.log(`Admin Panel: http://localhost:${PORT}/admin  (Password: admin123)`);
});
