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

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/admin', (req, res) => res.sendFile(path.join(__dirname, 'public', 'admin.html')));

// -------- ADMIN LOGIN / PASSWORD --------
app.post('/api/admin/login', (req, res) => {
  const pass = (req.body.password || '').toString();
  db.get(`SELECT value FROM settings WHERE key='admin_password'`, [], (err, row) => {
    const stored = row ? row.value : 'admin123';
    if (pass === stored) res.json({ ok: true });
    else res.status(401).json({ error: 'Wrong password' });
  });
});

app.post('/api/admin/change-password', (req, res) => {
  const newPass = (req.body.newPassword || '').toString();
  if (!newPass || newPass.length < 4) return res.status(400).json({ error: 'Password too short' });
  db.run(`INSERT OR REPLACE INTO settings (key, value) VALUES ('admin_password', ?)`, [newPass], err => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Password changed' });
  });
});

// -------- PRODUCTS --------
app.get('/api/products', (req, res) => {
  db.all(`SELECT * FROM products ORDER BY id DESC`, [], (err, rows) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(rows);
  });
});

app.post('/api/products', (req, res) => {
  const p = req.body;
  const imgs = Array.isArray(p.images) && p.images.length ? p.images : [p.image_url || 'https://via.placeholder.com/400'];
  const revs = Array.isArray(p.reviews) ? p.reviews : [];
  db.run(`INSERT INTO products (title, description, price, original_price, wow_price, image_url, images, category, rating, reviews_count, warranty, seller, tag, reviews)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [p.title, p.description || '', p.price, p.original_price || p.price * 2, p.wow_price || Math.round(p.price * 0.95),
     imgs[0], JSON.stringify(imgs), p.category || 'General', p.rating || 4.2, p.reviews_count || 0,
     p.warranty || 'No warranty', p.seller || 'MAGIFT', p.tag || 'SUPER DEALS', JSON.stringify(revs)],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ id: this.lastID, message: 'Product added' });
    });
});

app.put('/api/products/:id', (req, res) => {
  const p = req.body;
  const id = req.params.id;
  db.get(`SELECT * FROM products WHERE id=?`, [id], (err, old) => {
    if (err || !old) return res.status(404).json({ error: 'Product not found' });
    let imgs = p.images;
    if (typeof imgs === 'string') { try { imgs = JSON.parse(imgs); } catch { imgs = [old.image_url]; } }
    if (!Array.isArray(imgs) || !imgs.length) imgs = JSON.parse(old.images || '[]');
    let revs = p.reviews;
    if (typeof revs === 'string') { try { revs = JSON.parse(revs); } catch { revs = JSON.parse(old.reviews || '[]'); } }
    if (!Array.isArray(revs)) revs = JSON.parse(old.reviews || '[]');

    db.run(`UPDATE products SET title=?, description=?, price=?, original_price=?, wow_price=?, image_url=?, images=?, category=?, rating=?, reviews_count=?, warranty=?, seller=?, tag=?, reviews=? WHERE id=?`,
      [p.title ?? old.title, p.description ?? old.description, p.price ?? old.price, p.original_price ?? old.original_price,
       p.wow_price ?? old.wow_price, p.image_url ?? old.image_url, JSON.stringify(imgs), p.category ?? old.category,
       p.rating ?? old.rating, p.reviews_count ?? old.reviews_count, p.warranty ?? old.warranty,
       p.seller ?? old.seller, p.tag ?? old.tag, JSON.stringify(revs), id],
      e => { if (e) return res.status(500).json({ error: e.message }); res.json({ message: 'Updated' }); });
  });
});

app.delete('/api/products/:id', (req, res) => {
  db.run(`DELETE FROM products WHERE id=?`, [req.params.id], err => {
    if (err) return res.status(500).json({ error: err.message });
    res.json({ message: 'Deleted' });
  });
});

// -------- ADD REVIEW / RATING --------
app.post('/api/products/:id/reviews', (req, res) => {
  const id = req.params.id;
  const { user, rating, title, desc } = req.body;
  if (!rating) return res.status(400).json({ error: 'Rating required' });
  db.get(`SELECT * FROM products WHERE id=?`, [id], (err, row) => {
    if (err || !row) return res.status(404).json({ error: 'Product not found' });
    let revs = [];
    try { revs = JSON.parse(row.reviews || '[]'); } catch {}
    if (!Array.isArray(revs)) revs = [];
    revs.unshift({ user: user || 'Verified Buyer', rating: Number(rating), title: title || 'Nice product', desc: desc || '', date: 'Just now' });

    const oldCount = Number(row.reviews_count) || 0;
    const oldRating = Number(row.rating) || 0;
    const newCount = oldCount + 1;
    const newRating = Math.round(((oldRating * oldCount + Number(rating)) / newCount) * 10) / 10;

    db.run(`UPDATE products SET reviews=?, reviews_count=?, rating=? WHERE id=?`, [JSON.stringify(revs), newCount, newRating, id], e => {
      if (e) return res.status(500).json({ error: e.message });
      res.json({ message: 'Review added', rating: newRating, reviews_count: newCount });
    });
  });
});

// -------- BANNERS / GRAB / SETTINGS --------
app.get('/api/banners', (req, res) => db.all(`SELECT * FROM banners ORDER BY id ASC`, [], (e, r) => res.json(r || [])));
app.post('/api/banners', (req, res) => {
  const b = req.body;
  db.run(`INSERT INTO banners (title, sub, badge, bg, image_url) VALUES (?,?,?,?,?)`,
    [b.title, b.sub || 'Sale Live', b.badge || 'SALE', b.bg || 'from-blue-900 to-indigo-800', b.image_url || 'https://via.placeholder.com/600'],
    function (e) { if (e) return res.status(500).json({ error: e.message }); res.json({ id: this.lastID }); });
});
app.delete('/api/banners/:id', (req, res) => db.run(`DELETE FROM banners WHERE id=?`, [req.params.id], e => res.json({ ok: !e })));

app.get('/api/grab-cards', (req, res) => db.all(`SELECT * FROM grab_cards ORDER BY id ASC`, [], (e, r) => res.json(r || [])));
app.post('/api/grab-cards', (req, res) => {
  const cards = req.body.cards || [];
  db.run(`DELETE FROM grab_cards`, [], () => {
    const st = db.prepare(`INSERT INTO grab_cards (title, price_text, target_category, image_url) VALUES (?,?,?,?)`);
    cards.forEach(c => st.run([c.title, c.price_text, c.target_category, c.image_url]));
    st.finalize(() => res.json({ message: 'Saved' }));
  });
});

app.get('/api/settings', (req, res) => db.all(`SELECT * FROM settings`, [], (e, rows) => {
  const o = {}; (rows || []).forEach(r => o[r.key] = r.value); res.json(o);
}));
app.post('/api/settings', (req, res) => {
  const updates = req.body || {};
  const st = db.prepare(`INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)`);
  Object.keys(updates).forEach(k => st.run([k, updates[k]]));
  st.finalize(() => res.json({ message: 'Settings saved' }));
});

// -------- ORDERS --------
app.post('/api/orders', (req, res) => {
  const { customer_name, customer_phone, address, total_amount, payment_method, items } = req.body;
  const code = 'FK' + Date.now().toString().slice(-6);
  db.run(`INSERT INTO orders (order_code, customer_name, customer_phone, address, total_amount, payment_method) VALUES (?,?,?,?,?,?)`,
    [code, customer_name, customer_phone, address, total_amount, payment_method || 'UPI'],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      const oid = this.lastID;
      const st = db.prepare(`INSERT INTO order_items (order_id, product_id, title, price, quantity) VALUES (?,?,?,?,?)`);
      (items || []).forEach(it => st.run([oid, it.id, it.title, it.price, it.quantity || 1]));
      st.finalize();
      res.json({ order_id: oid, order_code: code, message: 'Order placed' });
    });
});

app.get('/api/admin/orders', (req, res) => db.all(`SELECT * FROM orders ORDER BY id DESC`, [], (e, r) => res.json(r || [])));
app.get('/api/admin/orders/:id/items', (req, res) => db.all(`SELECT * FROM order_items WHERE order_id=?`, [req.params.id], (e, r) => res.json(r || [])));
app.put('/api/orders/:id', (req, res) => {
  db.run(`UPDATE orders SET status=? WHERE id=?`, [req.body.status, req.params.id], e => {
    if (e) return res.status(500).json({ error: e.message }); res.json({ message: 'Updated' });
  });
});
app.delete('/api/orders/:id', (req, res) => {
  db.run(`DELETE FROM order_items WHERE order_id=?`, [req.params.id], () => {
    db.run(`DELETE FROM orders WHERE id=?`, [req.params.id], e => res.json({ ok: !e }));
  });
});

// -------- USERS --------
app.get('/api/users', (req, res) => db.all(`SELECT * FROM users ORDER BY id DESC`, [], (e, r) => res.json(r || [])));
app.post('/api/users', (req, res) => {
  const u = req.body;
  if (!u.name) return res.status(400).json({ error: 'Name required' });
  db.run(`INSERT INTO users (name, phone, email, address, status) VALUES (?,?,?,?,?)`,
    [u.name, u.phone || '', u.email || '', u.address || '', u.status || 'Active'],
    function (e) { if (e) return res.status(500).json({ error: e.message }); res.json({ id: this.lastID }); });
});
app.put('/api/users/:id', (req, res) => {
  const u = req.body;
  db.run(`UPDATE users SET name=?, phone=?, email=?, address=?, status=? WHERE id=?`,
    [u.name, u.phone, u.email, u.address, u.status, req.params.id],
    e => { if (e) return res.status(500).json({ error: e.message }); res.json({ message: 'Updated' }); });
});
app.delete('/api/users/:id', (req, res) => db.run(`DELETE FROM users WHERE id=?`, [req.params.id], e => res.json({ ok: !e })));

// -------- ANALYTICS --------
app.get('/api/admin/analytics', (req, res) => {
  const out = {}; let done = 0;
  const fin = () => { if (++done === 5) res.json(out); };
  db.get(`SELECT COUNT(*) as orders, IFNULL(SUM(total_amount),0) as revenue FROM orders WHERE date(created_at)=date('now')`, [], (e, r) => { out.today = r || { orders: 0, revenue: 0 }; fin(); });
  db.get(`SELECT COUNT(*) as orders, IFNULL(SUM(total_amount),0) as revenue FROM orders WHERE date(created_at)=date('now','-1 day')`, [], (e, r) => { out.yesterday = r || { orders: 0, revenue: 0 }; fin(); });
  db.get(`SELECT COUNT(*) as orders, IFNULL(SUM(total_amount),0) as revenue FROM orders`, [], (e, r) => { out.lifetime = r || { orders: 0, revenue: 0 }; fin(); });
  db.get(`SELECT COUNT(*) as c FROM products`, [], (e, r) => { out.products = r ? r.c : 0; fin(); });
  db.get(`SELECT COUNT(*) as c FROM users`, [], (e, r) => { out.users = r ? r.c : 0; fin(); });
});

app.listen(PORT, () => console.log(`User: http://localhost:${PORT} | Admin: http://localhost:${PORT}/admin`));
