const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const path = require('path');

const app = express();
const JWT_SECRET = 'shopwave_secret_2024';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'static')));

// Database setup
const db = new sqlite3.Database('./shopwave.db', (err) => {
  if (err) console.error(err.message);
  else console.log('Connected to SQLite database.');
});

// Initialize tables
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    image TEXT,
    category TEXT,
    stock INTEGER DEFAULT 100,
    rating REAL DEFAULT 4.0,
    reviews INTEGER DEFAULT 0
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    total REAL NOT NULL,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    shipping_address TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id)
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL,
    product_id INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    price REAL NOT NULL,
    FOREIGN KEY (order_id) REFERENCES orders(id),
    FOREIGN KEY (product_id) REFERENCES products(id)
  )`);

  // Seed products
  db.get("SELECT COUNT(*) as count FROM products", (err, row) => {
    if (row && row.count === 0) {
      const products = [
        // ── WATCHES (6) ──
        ['Minimalist Leather Watch', 'Swiss movement, sapphire crystal glass, genuine Italian leather strap. Water resistant to 50m. Timeless elegance for every occasion.', 189.00, '⌚', 'Watches', 30, 4.6, 876],
        ['Smart Watch Pro', 'Heart rate, SpO2, GPS tracking, 7-day battery. AMOLED display, always-on mode, 50+ workout modes. Works with iOS and Android.', 249.99, '⌚', 'Watches', 55, 4.7, 3241],
        ['Chronograph Steel Watch', 'Japanese quartz movement, 316L stainless steel case and bracelet, tachymeter bezel, 100m water resistance. Classic sports look.', 129.00, '⌚', 'Watches', 40, 4.5, 654],
        ['Vintage Pocket Watch', 'Antique-style mechanical pocket watch with hand-winding movement, Roman numerals, and engraved case. Comes with chain.', 79.00, '⌚', 'Watches', 25, 4.3, 321],
        ['Diver Watch 200m', 'Professional dive watch, 200m water resistance, unidirectional bezel, luminous hands and markers, screw-down crown.', 319.00, '⌚', 'Watches', 18, 4.8, 1102],
        ['Rose Gold Ladies Watch', 'Slim rose gold case, mother-of-pearl dial, genuine leather strap, Japanese quartz. Elegant and lightweight at just 28mm.', 149.00, '⌚', 'Watches', 35, 4.6, 789],

        // ── ELECTRONICS (8) ──
        ['Wireless Noise-Cancelling Headphones', 'Premium over-ear headphones with 30-hour battery life, active noise cancellation, and Hi-Res audio support. Perfect for studio or travel use.', 299.99, '🎧', 'Electronics', 45, 4.8, 2341],
        ['Mechanical Keyboard', 'Compact TKL layout, Cherry MX switches, RGB per-key backlighting, aluminium frame. Hot-swappable switches included.', 159.99, '⌨️', 'Electronics', 67, 4.9, 3102],
        ['Desk Lamp with USB-C', 'Touch-dimming, 5 colour temperatures, wireless charging base, USB-C output port. Flexible gooseneck arm.', 79.99, '💡', 'Electronics', 38, 4.6, 1234],
        ['Wireless Earbuds', 'True wireless, active noise cancellation, 6hr playback + 24hr case, IPX5 water resistant, transparency mode.', 129.99, '🎵', 'Electronics', 90, 4.7, 4521],
        ['Portable Bluetooth Speaker', '360° sound, 20W output, 24-hour battery, IPX7 waterproof, built-in microphone. Perfect for outdoor use.', 89.99, '🔊', 'Electronics', 75, 4.5, 2103],
        ['USB-C Hub 7-in-1', 'HDMI 4K, 3x USB-A, SD card, microSD, 100W PD charging. Aluminium body, plug-and-play, compatible with all laptops.', 49.99, '💻', 'Electronics', 120, 4.4, 1876],
        ['Webcam 4K', '4K 30fps, built-in ring light, dual microphone, autofocus, privacy cover. Plug and play via USB-C.', 119.99, '📷', 'Electronics', 50, 4.6, 987],
        ['Wireless Charging Pad', '15W fast wireless charging, compatible with all Qi devices, LED indicator, non-slip surface, ultra-thin design.', 34.99, '⚡', 'Electronics', 200, 4.5, 3342],

        // ── SPORTS (6) ──
        ['Running Shoes', 'Carbon-fibre plate, adaptive foam midsole, engineered mesh upper. Suitable for road and light trail. Stack height 36mm.', 179.00, '👟', 'Sports', 54, 4.6, 2109],
        ['Yoga Mat Premium', '6mm thickness, natural rubber base, alignment lines printed. Non-slip surface, carrying strap included. 183x61cm.', 78.00, '🧘', 'Sports', 92, 4.5, 743],
        ['Stainless Steel Bottle', '750ml double-wall insulation, keeps cold 24h / hot 12h. Leak-proof lid, BPA-free, dishwasher safe.', 42.00, '🥤', 'Sports', 150, 4.7, 3456],
        ['Resistance Bands Set', 'Set of 5 bands from 10–50 lbs, natural latex, non-slip handles, door anchor and ankle straps included.', 29.99, '💪', 'Sports', 180, 4.6, 2234],
        ['Foam Roller', 'High-density EPP foam, textured surface for deep tissue massage, 33cm length, supports up to 150kg.', 24.99, '🏋️', 'Sports', 110, 4.4, 1123],
        ['Jump Rope Speed', 'Ball-bearing handles, adjustable steel cable, counter built into handle. Suitable for beginners to pros.', 19.99, '🪢', 'Sports', 200, 4.5, 876],

        // ── KITCHEN (6) ──
        ['Portable Espresso Maker', 'No electricity needed. 18-bar pressure extraction, compatible with Nespresso pods or ground coffee. Travel case included.', 89.00, '☕', 'Kitchen', 88, 4.5, 654],
        ['Cast Iron Skillet', '25cm pre-seasoned cast iron. Even heat distribution, oven safe to 260°C, compatible with all hob types including induction.', 55.00, '🍳', 'Kitchen', 75, 4.8, 987],
        ['Chef Knife 8-inch', 'German high-carbon stainless steel, full tang, ergonomic pakkawood handle. Razor sharp, hand-polished edge at 15°.', 89.99, '🔪', 'Kitchen', 60, 4.9, 2341],
        ['Digital Kitchen Scale', 'Precision to 1g, max 5kg, tare function, backlit LCD, slim design, batteries included.', 22.99, '⚖️', 'Kitchen', 140, 4.6, 1654],
        ['Blender Pro 1200W', '1200W motor, 6-blade stainless steel, 1.5L BPA-free jar, pulse function, self-cleaning mode.', 79.99, '🫙', 'Kitchen', 45, 4.5, 876],
        ['Airtight Container Set', 'Set of 6 borosilicate glass containers with bamboo lids, leak-proof, microwave and dishwasher safe.', 44.99, '🫙', 'Kitchen', 95, 4.7, 1123],

        // ── ACCESSORIES (5) ──
        ['Leather Wallet Slim', 'Full-grain leather, RFID blocking, holds 8 cards + cash, available in black, brown, and tan. Ultra-slim 6mm profile.', 49.00, '👜', 'Accessories', 100, 4.7, 1432],
        ['Sunglasses Polarised', 'UV400 polarised lenses, lightweight TR90 frame, spring hinges. Comes with hard case and cleaning cloth.', 69.00, '🕶️', 'Accessories', 80, 4.5, 987],
        ['Canvas Backpack 25L', '25L capacity, laptop sleeve fits 15.6", water-resistant canvas, USB charging port, multiple compartments.', 79.00, '🎒', 'Accessories', 65, 4.6, 1234],
        ['Silk Scarf', '100% pure silk, 90x90cm, hand-rolled edges, vibrant floral print. Versatile — wear as scarf, headband, or bag charm.', 55.00, '🧣', 'Accessories', 40, 4.4, 432],
        ['Leather Belt', 'Full-grain leather, solid brass buckle, 3.5cm width, available in black and tan, sizes 28–44.', 45.00, '👔', 'Accessories', 70, 4.5, 654],

        // ── HOME (5) ──
        ['Linen Throw Blanket', 'Stonewashed French linen, ultra-soft and breathable. 150x200cm. Available in natural, slate, and terracotta. Machine washable.', 64.00, '🛋️', 'Home', 120, 4.4, 432],
        ['Scented Candle Set', 'Set of 3 soy wax candles — cedarwood, vanilla latte, sea salt. 40-hour burn time each, hand-poured in ceramic vessels.', 48.00, '🕯️', 'Home', 90, 4.7, 876],
        ['Wall Clock Modern', 'Silent sweep movement, 30cm diameter, minimalist design, aluminium hands, available in black and white.', 39.00, '🕐', 'Home', 55, 4.5, 543],
        ['Indoor Plant Pot Set', 'Set of 3 terracotta pots with bamboo saucers, hand-painted geometric pattern, sizes 10/14/18cm.', 34.00, '🪴', 'Home', 75, 4.6, 654],
        ['Bamboo Desk Organiser', '100% natural bamboo, 6 compartments, pen holder, phone stand, cable management slot.', 29.00, '🗂️', 'Home', 110, 4.5, 789],

        // ── STATIONERY (4) ──
        ['Hardcover Notebook Set', 'Set of 3 A5 notebooks with dotted, lined, and blank pages. Lay-flat binding, acid-free paper, ribbon bookmark.', 32.00, '📓', 'Stationery', 200, 4.7, 1876],
        ['Fountain Pen Set', 'Stainless steel nib (F/M/B), converter included, comes with 5 ink cartridges in a gift box. Smooth writing experience.', 39.99, '🖊️', 'Stationery', 85, 4.6, 987],
        ['Desk Planner Pad', 'Weekly layout, 52 tear-off sheets, undated, habit tracker, priority list, notes section. A4 size.', 18.99, '📅', 'Stationery', 150, 4.5, 1234],
        ['Washi Tape Set', 'Set of 20 decorative washi tapes, various patterns and widths, repositionable, suitable for journaling and crafts.', 14.99, '🎨', 'Stationery', 300, 4.8, 2341],

        // ── FURNITURE (3) ──
        ['Ergonomic Desk Chair', 'Lumbar support, adjustable armrests, breathable mesh back. Designed for 8+ hours of comfortable sitting. Assembly required.', 449.00, '🪑', 'Furniture', 12, 4.7, 1203],
        ['Standing Desk Converter', 'Sit-stand converter, 60cm lift range, gas spring mechanism, fits desks up to 120cm wide. No assembly required.', 299.00, '🖥️', 'Furniture', 20, 4.6, 654],
        ['Bookshelf 5-Tier', 'Solid pine wood, industrial metal frame, 5 tiers, holds up to 30kg per shelf. Easy assembly, natural finish.', 189.00, '📚', 'Furniture', 15, 4.5, 432],
      ];
      const stmt = db.prepare("INSERT INTO products (name, description, price, image, category, stock, rating, reviews) VALUES (?,?,?,?,?,?,?,?)");
      products.forEach(p => stmt.run(p));
      stmt.finalize();
      console.log('Products seeded.');
    }
  });
});

// Auth middleware
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// ─── AUTH ROUTES ──────────────────────────────────────────────────────────────

app.post('/api/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: 'All fields required' });

  const hash = bcrypt.hashSync(password, 10);
  db.run('INSERT INTO users (name, email, password) VALUES (?,?,?)', [name, email, hash], function(err) {
    if (err) return res.status(400).json({ error: 'Email already exists' });
    const token = jwt.sign({ id: this.lastID, name, email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: this.lastID, name, email } });
  });
});

app.post('/api/login', (req, res) => {
  const { email, password } = req.body;
  db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
    if (!user || !bcrypt.compareSync(password, user.password))
      return res.status(401).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
  });
});

app.get('/api/me', auth, (req, res) => {
  db.get('SELECT id, name, email, created_at FROM users WHERE id = ?', [req.user.id], (err, user) => {
    res.json(user);
  });
});

// ─── PRODUCT ROUTES ───────────────────────────────────────────────────────────

app.get('/api/products', (req, res) => {
  const { search, category, sort } = req.query;
  let query = 'SELECT * FROM products WHERE 1=1';
  const params = [];

  if (search) {
    query += ' AND (name LIKE ? OR description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category && category !== 'All') {
    query += ' AND category = ?';
    params.push(category);
  }
  if (sort === 'price_asc') query += ' ORDER BY price ASC';
  else if (sort === 'price_desc') query += ' ORDER BY price DESC';
  else if (sort === 'rating') query += ' ORDER BY rating DESC';
  else query += ' ORDER BY id ASC';

  db.all(query, params, (err, rows) => res.json(rows));
});

app.get('/api/products/:id', (req, res) => {
  db.get('SELECT * FROM products WHERE id = ?', [req.params.id], (err, row) => {
    if (!row) return res.status(404).json({ error: 'Product not found' });
    res.json(row);
  });
});

app.get('/api/categories', (req, res) => {
  db.all('SELECT DISTINCT category FROM products ORDER BY category', (err, rows) => {
    res.json(['All', ...rows.map(r => r.category)]);
  });
});

// ─── ORDER ROUTES ─────────────────────────────────────────────────────────────

app.post('/api/orders', auth, (req, res) => {
  const { items, shipping_address } = req.body;
  if (!items || !items.length)
    return res.status(400).json({ error: 'No items in order' });

  // Fetch prices from DB (never trust client prices)
  const ids = items.map(i => i.product_id);
  db.all(`SELECT * FROM products WHERE id IN (${ids.map(() => '?').join(',')})`, ids, (err, products) => {
    const productMap = {};
    products.forEach(p => productMap[p.id] = p);

    let total = 0;
    const validItems = items.map(item => {
      const product = productMap[item.product_id];
      if (!product) return null;
      const lineTotal = product.price * item.quantity;
      total += lineTotal;
      return { product_id: item.product_id, quantity: item.quantity, price: product.price };
    }).filter(Boolean);

    db.run('INSERT INTO orders (user_id, total, shipping_address) VALUES (?,?,?)',
      [req.user.id, total, JSON.stringify(shipping_address)],
      function(err) {
        const orderId = this.lastID;
        const stmt = db.prepare('INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?,?,?,?)');
        validItems.forEach(item => stmt.run([orderId, item.product_id, item.quantity, item.price]));
        stmt.finalize();
        res.json({ order_id: orderId, total, status: 'confirmed' });
      }
    );
  });
});

app.get('/api/orders', auth, (req, res) => {
  db.all(`
    SELECT o.*, GROUP_CONCAT(p.name) as product_names,
           SUM(oi.quantity) as item_count
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE o.user_id = ?
    GROUP BY o.id
    ORDER BY o.created_at DESC
  `, [req.user.id], (err, rows) => res.json(rows));
});

app.get('/api/orders/:id', auth, (req, res) => {
  db.get('SELECT * FROM orders WHERE id = ? AND user_id = ?', [req.params.id, req.user.id], (err, order) => {
    if (!order) return res.status(404).json({ error: 'Order not found' });
    db.all(`
      SELECT oi.*, p.name, p.image, p.category
      FROM order_items oi
      JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `, [req.params.id], (err, items) => {
      res.json({ ...order, items });
    });
  });
});

// Serve frontend
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'static', 'index.html'));
});

app.listen(3000, () => console.log('ShopWave running on http://localhost:3000'));
