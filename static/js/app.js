/* ── STATE ── */
const API = '/api';
let cart = JSON.parse(localStorage.getItem('cart') || '[]');
let token = localStorage.getItem('token');
let user  = JSON.parse(localStorage.getItem('user') || 'null');
let currentPage = 'home';
let allProducts = [];

/* ── INIT ── */
document.addEventListener('DOMContentLoaded', () => {
  renderAuthArea();
  renderCartBadge();
  navigate('home');
});

/* ── NAVIGATION ── */
function navigate(page, data = null) {
  currentPage = page;
  const main = document.getElementById('main');

  // Update nav active
  document.querySelectorAll('.nav-links a').forEach(a => a.classList.remove('active'));

  if (page === 'home') renderHome(main);
  else if (page === 'product') renderProductDetail(main, data);
  else if (page === 'orders') {
    if (!token) { openModal('auth'); return; }
    renderOrders(main);
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ── HOME PAGE ── */
async function renderHome(main) {
  main.innerHTML = `
    <section class="hero">
      <div class="hero-text">
        <h1>Curated goods for<br><em>modern living</em></h1>
        <p>Handpicked products from makers who care. Free shipping on orders over ₹5,000.</p>
        <div style="display:flex;gap:12px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-lg" onclick="document.querySelector('.shop-section').scrollIntoView({behavior:'smooth'})">
            Shop Now →
          </button>
          ${!token ? `<button class="btn btn-outline btn-lg" onclick="openModal('auth')">Sign In</button>` : ''}
        </div>
        <div class="hero-stats">
          <div class="stat"><div class="stat-num">12k+</div><div class="stat-label">Products</div></div>
          <div class="stat"><div class="stat-num">98%</div><div class="stat-label">Satisfaction</div></div>
          <div class="stat"><div class="stat-num">4.8★</div><div class="stat-label">Avg Rating</div></div>
        </div>
      </div>
      <div class="hero-visual" id="heroVisual"></div>
    </section>
    <section class="shop-section">
      <div class="shop-toolbar">
        <h2>All Products</h2>
        <div class="search-box">
          <span class="search-icon">🔍</span>
          <input type="text" placeholder="Search products…" id="searchInput" oninput="filterProducts()">
        </div>
        <select class="filter-select" id="categoryFilter" onchange="filterProducts()">
          <option value="All">All Categories</option>
        </select>
        <select class="sort-select" id="sortSelect" onchange="filterProducts()">
          <option value="default">Default</option>
          <option value="price_asc">Price: Low → High</option>
          <option value="price_desc">Price: High → Low</option>
          <option value="rating">Top Rated</option>
        </select>
      </div>
      <div class="product-grid" id="productGrid">
        <div class="loading"><div class="spinner"></div> Loading products…</div>
      </div>
    </section>
  `;

  const [products, categories] = await Promise.all([
    apiFetch('/products'),
    apiFetch('/categories')
  ]);

  allProducts = products;

  // Populate hero visual
  const heroVisual = document.getElementById('heroVisual');
  const featured = products.slice(0, 4);
  heroVisual.innerHTML = featured.map(p => `
    <div class="hero-card" onclick="navigate('product', ${p.id})">
      <div class="hero-emoji">${p.image}</div>
      <div class="hero-card-name">${p.name.split(' ').slice(0, 3).join(' ')}</div>
      <div class="hero-card-price">${formatPrice(p.price)}</div>
    </div>
  `).join('');

  // Populate categories
  const catFilter = document.getElementById('categoryFilter');
  categories.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c; opt.textContent = c;
    catFilter.appendChild(opt);
  });

  renderProductGrid(products);
}

function renderProductGrid(products) {
  const grid = document.getElementById('productGrid');
  if (!grid) return;
  if (!products.length) {
    grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text3)">No products found.</div>`;
    return;
  }
  grid.innerHTML = products.map(p => `
    <article class="product-card" onclick="navigate('product', ${p.id})">
      <div class="product-image">
        <span>${p.image}</span>
        ${p.rating >= 4.8 ? '<span class="product-badge">Top Rated</span>' : ''}
      </div>
      <div class="product-info">
        <div class="product-category">${p.category}</div>
        <div class="product-name">${p.name}</div>
        <div class="product-desc">${p.description}</div>
        <div class="product-meta">
          <div class="product-price">${formatPrice(p.price)}</div>
          <div class="product-rating">
            <span class="stars">${renderStars(p.rating)}</span>
            <span>${p.rating} (${p.reviews.toLocaleString()})</span>
          </div>
        </div>
        <button class="add-to-cart-btn" onclick="event.stopPropagation(); addToCart(${p.id})">
          Add to Cart
        </button>
      </div>
    </article>
  `).join('');
}

function filterProducts() {
  const search = document.getElementById('searchInput')?.value.toLowerCase() || '';
  const category = document.getElementById('categoryFilter')?.value || 'All';
  const sort = document.getElementById('sortSelect')?.value || 'default';

  let filtered = allProducts.filter(p => {
    const matchSearch = !search || p.name.toLowerCase().includes(search) || p.description.toLowerCase().includes(search);
    const matchCat = category === 'All' || p.category === category;
    return matchSearch && matchCat;
  });

  if (sort === 'price_asc') filtered.sort((a,b) => a.price - b.price);
  else if (sort === 'price_desc') filtered.sort((a,b) => b.price - a.price);
  else if (sort === 'rating') filtered.sort((a,b) => b.rating - a.rating);

  renderProductGrid(filtered);
}

/* ── PRODUCT DETAIL ── */
async function renderProductDetail(main, productId) {
  main.innerHTML = `<div class="loading"><div class="spinner"></div> Loading…</div>`;
  const p = await apiFetch(`/products/${productId}`);

  main.innerHTML = `
    <div class="product-detail">
      <button class="back-link" onclick="navigate('home')">← Back to Shop</button>
      <div class="detail-grid">
        <div class="detail-image">${p.image}</div>
        <div class="detail-info">
          <div class="detail-category">${p.category}</div>
          <h1 class="detail-name">${p.name}</h1>
          <div class="detail-rating">
            <span class="stars">${renderStars(p.rating)}</span>
            <span>${p.rating} · ${p.reviews.toLocaleString()} reviews</span>
          </div>
          <div class="detail-price">${formatPrice(p.price)}</div>
          <p class="detail-desc">${p.description}</p>
          <div class="quantity-row">
            <span class="quantity-label">Quantity</span>
            <div class="quantity-control">
              <button class="qty-btn" onclick="changeDetailQty(-1)">−</button>
              <span class="qty-val" id="detailQty">1</span>
              <button class="qty-btn" onclick="changeDetailQty(1)">+</button>
            </div>
          </div>
          <div class="detail-actions">
            <button class="btn btn-primary btn-lg" style="flex:1" onclick="addToCartDetail(${p.id})">
              Add to Cart
            </button>
            <button class="btn btn-outline btn-lg" onclick="addToCartDetail(${p.id}); toggleCart()">
              Buy Now
            </button>
          </div>
          <div class="stock-info">
            <span>✓ In Stock</span> — ${p.stock} units available
          </div>
        </div>
      </div>
    </div>
  `;
}

function changeDetailQty(delta) {
  const el = document.getElementById('detailQty');
  if (!el) return;
  const val = Math.max(1, Math.min(99, parseInt(el.textContent) + delta));
  el.textContent = val;
}

/* ── CART ── */
function addToCart(productId, qty = 1) {
  const product = allProducts.find(p => p.id === productId);
  if (!product) { showToast('Product not found', 'error'); return; }

  const existing = cart.find(i => i.product_id === productId);
  if (existing) existing.quantity += qty;
  else cart.push({ product_id: productId, quantity: qty, name: product.name, price: product.price, image: product.image });

  saveCart();
  renderCartBadge();
  renderCartItems();
  showToast(`${product.name.split(' ').slice(0,3).join(' ')} added to cart ✓`, 'success');
}

function addToCartDetail(productId) {
  const qty = parseInt(document.getElementById('detailQty')?.textContent || '1');
  const product = allProducts.find(p => p.id === productId);

  if (!product) {
    // Fetch if not in allProducts (direct URL visit)
    apiFetch(`/products/${productId}`).then(p => {
      if (!allProducts.find(x => x.id === p.id)) allProducts.push(p);
      addToCart(p.id, qty);
    });
    return;
  }
  addToCart(productId, qty);
}

function removeFromCart(productId) {
  cart = cart.filter(i => i.product_id !== productId);
  saveCart(); renderCartBadge(); renderCartItems();
}

function updateCartQty(productId, delta) {
  const item = cart.find(i => i.product_id === productId);
  if (!item) return;
  item.quantity = Math.max(1, item.quantity + delta);
  saveCart(); renderCartBadge(); renderCartItems();
}

function saveCart() { localStorage.setItem('cart', JSON.stringify(cart)); }

function renderCartBadge() {
  const total = cart.reduce((s, i) => s + i.quantity, 0);
  document.getElementById('cartBadge').textContent = total;
}

function renderCartItems() {
  const container = document.getElementById('cartItems');
  const footer = document.getElementById('cartFooter');
  if (!container) return;

  if (!cart.length) {
    container.innerHTML = `
      <div class="cart-empty">
        <div class="empty-icon">🛒</div>
        <p>Your cart is empty.<br>Add some products to get started.</p>
      </div>`;
    footer.innerHTML = '';
    return;
  }

  container.innerHTML = cart.map(item => `
    <div class="cart-item">
      <div class="cart-item-img">${item.image}</div>
      <div class="cart-item-details">
        <div class="cart-item-name">${item.name}</div>
        <div class="cart-item-price">${formatPrice(item.price)} each</div>
        <div class="cart-item-controls">
          <button class="cart-qty-btn" onclick="updateCartQty(${item.product_id}, -1)">−</button>
          <span class="cart-qty">${item.quantity}</span>
          <button class="cart-qty-btn" onclick="updateCartQty(${item.product_id}, 1)">+</button>
          <button class="cart-item-remove" onclick="removeFromCart(${item.product_id})">✕ Remove</button>
        </div>
      </div>
    </div>
  `).join('');

  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal >= 5000 ? 0 : 199;
  const total = subtotal + shipping;

  footer.innerHTML = `
    <div class="cart-summary">
      <div class="cart-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
      <div class="cart-row"><span>Shipping</span><span>${shipping === 0 ? '<span style="color:var(--green)">Free</span>' : formatPrice(shipping)}</span></div>
      <div class="cart-total-row"><span>Total</span><span>${formatPrice(total)}</span></div>
    </div>
    <button class="btn btn-primary btn-full btn-lg" onclick="startCheckout()">
      Checkout — ${formatPrice(total)}
    </button>
  `;
}

function toggleCart() {
  const drawer = document.getElementById('cartDrawer');
  const overlay = document.getElementById('cartOverlay');
  const isOpen = drawer.classList.contains('open');
  if (!isOpen) renderCartItems();
  drawer.classList.toggle('open', !isOpen);
  overlay.classList.toggle('active', !isOpen);
}

/* ── CHECKOUT ── */
function startCheckout() {
  if (!token) {
    toggleCart();
    openModal('auth', () => openModal('checkout'));
    return;
  }
  toggleCart();
  openModal('checkout');
}

function renderCheckoutModal() {
  const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const shipping = subtotal >= 5000 ? 0 : 199;
  const total = subtotal + shipping;

  return `
    <h2>Checkout</h2>
    <p class="modal-subtitle">Review your order and enter shipping details</p>

    <div class="checkout-section">
      <h3>Order Summary</h3>
      <div class="order-summary-items">
        ${cart.map(i => `
          <div class="order-summary-item">
            <span>${i.image} ${i.name.split(' ').slice(0,3).join(' ')} ×${i.quantity}</span>
            <span>${formatPrice(i.price * i.quantity)}</span>
          </div>
        `).join('')}
      </div>
      <div class="cart-row"><span>Subtotal</span><span>${formatPrice(subtotal)}</span></div>
      <div class="cart-row"><span>Shipping</span><span>${shipping === 0 ? 'Free' : formatPrice(shipping)}</span></div>
      <div class="cart-total-row" style="margin-top:8px"><span>Total</span><span>${formatPrice(total)}</span></div>
    </div>

    <div class="divider"></div>

    <div class="checkout-section">
      <h3>Shipping Address</h3>
      <div class="form-group">
        <label class="form-label">Full Name</label>
        <input class="form-input" id="shipName" value="${user?.name || ''}" placeholder="Jane Smith">
      </div>
      <div class="form-group">
        <label class="form-label">Address</label>
        <input class="form-input" id="shipAddr" placeholder="123 Main St">
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
        <div class="form-group">
          <label class="form-label">City</label>
          <input class="form-input" id="shipCity" placeholder="New York">
        </div>
        <div class="form-group">
          <label class="form-label">ZIP Code</label>
          <input class="form-input" id="shipZip" placeholder="10001">
        </div>
      </div>
    </div>

    <button class="btn btn-primary btn-full btn-lg" onclick="placeOrder()">
      Place Order →
    </button>
    <div id="checkoutError" class="form-error" style="margin-top:12px;text-align:center"></div>
  `;
}

async function placeOrder() {
  const name = document.getElementById('shipName')?.value.trim();
  const addr = document.getElementById('shipAddr')?.value.trim();
  const city = document.getElementById('shipCity')?.value.trim();
  const zip  = document.getElementById('shipZip')?.value.trim();
  const errEl = document.getElementById('checkoutError');

  if (!name || !addr || !city || !zip) {
    errEl.textContent = 'Please fill in all shipping fields.';
    return;
  }

  const btn = document.querySelector('#modal .btn-primary');
  btn.textContent = 'Processing…'; btn.disabled = true;

  try {
    const result = await apiFetch('/orders', 'POST', {
      items: cart.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
      shipping_address: { name, address: addr, city, zip }
    });

    cart = []; saveCart(); renderCartBadge();
    closeModal();
    showToast(`Order #${result.order_id} confirmed! ✓`, 'success');
    navigate('orders');
  } catch (err) {
    errEl.textContent = err.message || 'Order failed. Please try again.';
    btn.textContent = 'Place Order →'; btn.disabled = false;
  }
}

/* ── ORDERS PAGE ── */
async function renderOrders(main) {
  main.innerHTML = `<div class="loading"><div class="spinner"></div> Loading orders…</div>`;
  const orders = await apiFetch('/orders');

  main.innerHTML = `<div class="orders-page">
    <h1>Your Orders</h1>
    ${!orders.length ? `
      <div class="orders-empty">
        <div class="empty-icon">📦</div>
        <p>No orders yet. Start shopping!</p>
        <button class="btn btn-primary" onclick="navigate('home')">Browse Products</button>
      </div>
    ` : orders.map(o => `
      <div class="order-card">
        <div class="order-card-header">
          <div>
            <div class="order-id">Order #${o.id}</div>
            <div class="order-date">${new Date(o.created_at).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' })}</div>
          </div>
          <div class="order-status status-${o.status}">${o.status}</div>
        </div>
        <div class="order-products">${o.product_names || 'Products'} · ${o.item_count} item${o.item_count !== 1 ? 's' : ''}</div>
        <div class="order-total">${formatPrice(o.total)}</div>
      </div>
    `).join('')}
  </div>`;
}

/* ── AUTH MODAL ── */
let authCallback = null;

function openModal(type, callback = null) {
  if (type === 'auth') authCallback = callback;
  const modal = document.getElementById('modal');
  const overlay = document.getElementById('modalOverlay');

  if (type === 'auth') {
    modal.innerHTML = renderAuthModal('login');
  } else if (type === 'checkout') {
    modal.innerHTML = renderCheckoutModal();
  }

  overlay.classList.add('active');
  modal.classList.add('active');
  setTimeout(() => modal.querySelector('input')?.focus(), 100);
}

function closeModal() {
  const modal = document.getElementById('modal');
  const overlay = document.getElementById('modalOverlay');
  overlay.classList.remove('active');
  modal.classList.remove('active');
}

function renderAuthModal(tab) {
  return `
    <h2>${tab === 'login' ? 'Welcome back' : 'Create account'}</h2>
    <p class="modal-subtitle">${tab === 'login' ? 'Sign in to your ShopWave account' : 'Join ShopWave to start shopping'}</p>
    <div class="modal-tab-switcher">
      <button class="modal-tab ${tab === 'login' ? 'active' : ''}" onclick="switchAuthTab('login')">Sign In</button>
      <button class="modal-tab ${tab === 'register' ? 'active' : ''}" onclick="switchAuthTab('register')">Register</button>
    </div>
    ${tab === 'login' ? renderLoginForm() : renderRegisterForm()}
  `;
}

function renderLoginForm() {
  return `
    <div class="form-group">
      <label class="form-label">Email</label>
      <input class="form-input" id="loginEmail" type="email" placeholder="you@example.com">
    </div>
    <div class="form-group">
      <label class="form-label">Password</label>
      <input class="form-input" id="loginPwd" type="password" placeholder="••••••••" onkeydown="if(event.key==='Enter')submitLogin()">
    </div>
    <div id="authError" class="form-error"></div>
    <button class="btn btn-primary btn-full" style="margin-top:16px" onclick="submitLogin()">Sign In →</button>
  `;
}

function renderRegisterForm() {
  return `
    <div class="form-group">
      <label class="form-label">Full Name</label>
      <input class="form-input" id="regName" placeholder="Jane Smith">
    </div>
    <div class="form-group">
      <label class="form-label">Email</label>
      <input class="form-input" id="regEmail" type="email" placeholder="you@example.com">
    </div>
    <div class="form-group">
      <label class="form-label">Password</label>
      <input class="form-input" id="regPwd" type="password" placeholder="Min. 6 characters" onkeydown="if(event.key==='Enter')submitRegister()">
    </div>
    <div id="authError" class="form-error"></div>
    <button class="btn btn-primary btn-full" style="margin-top:16px" onclick="submitRegister()">Create Account →</button>
  `;
}

function switchAuthTab(tab) {
  document.getElementById('modal').innerHTML = renderAuthModal(tab);
  setTimeout(() => document.getElementById('modal').querySelector('input')?.focus(), 50);
}

async function submitLogin() {
  const email = document.getElementById('loginEmail')?.value.trim();
  const password = document.getElementById('loginPwd')?.value;
  const errEl = document.getElementById('authError');

  if (!email || !password) { errEl.textContent = 'Please fill in all fields.'; return; }

  try {
    const data = await apiFetch('/login', 'POST', { email, password });
    onAuthSuccess(data);
  } catch (err) {
    errEl.textContent = err.message || 'Invalid credentials.';
  }
}

async function submitRegister() {
  const name  = document.getElementById('regName')?.value.trim();
  const email = document.getElementById('regEmail')?.value.trim();
  const password = document.getElementById('regPwd')?.value;
  const errEl = document.getElementById('authError');

  if (!name || !email || !password) { errEl.textContent = 'Please fill in all fields.'; return; }
  if (password.length < 6) { errEl.textContent = 'Password must be at least 6 characters.'; return; }

  try {
    const data = await apiFetch('/register', 'POST', { name, email, password });
    onAuthSuccess(data);
  } catch (err) {
    errEl.textContent = err.message || 'Registration failed.';
  }
}

function onAuthSuccess(data) {
  token = data.token; user = data.user;
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
  renderAuthArea();
  closeModal();
  showToast(`Welcome, ${user.name.split(' ')[0]}! 👋`, 'success');

  if (authCallback) {
    const cb = authCallback;
    authCallback = null;
    setTimeout(cb, 300);
  }
}

function logout() {
  token = null; user = null;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  renderAuthArea();
  navigate('home');
  showToast('Signed out successfully.');
}

function renderAuthArea() {
  const area = document.getElementById('authArea');
  const ordersLink = document.getElementById('ordersLink');
  if (!area) return;

  if (user) {
    const initials = user.name.split(' ').map(n => n[0]).join('').slice(0,2).toUpperCase();
    area.innerHTML = `
      <div class="auth-area">
        <div class="user-chip">
          <div class="user-avatar">${initials}</div>
          <span class="user-name">${user.name.split(' ')[0]}</span>
        </div>
        <button class="btn btn-ghost" onclick="logout()">Sign out</button>
      </div>`;
    if (ordersLink) ordersLink.style.display = 'inline';
  } else {
    area.innerHTML = `
      <div class="auth-area">
        <button class="btn btn-outline" onclick="openModal('auth')">Sign In</button>
      </div>`;
    if (ordersLink) ordersLink.style.display = 'none';
  }
}

/* ── UTILITIES ── */
function formatPrice(price) {
  return '₹' + Math.round(price).toLocaleString('en-IN');
}

function renderStars(rating) {
  const full = Math.floor(rating);
  const half = rating % 1 >= 0.5;
  let stars = '★'.repeat(full);
  if (half) stars += '½';
  return stars;
}

async function apiFetch(path, method = 'GET', body = null) {
  const opts = {
    method,
    headers: { 'Content-Type': 'application/json' }
  };
  if (token) opts.headers['Authorization'] = `Bearer ${token}`;
  if (body) opts.body = JSON.stringify(body);

  const res = await fetch(API + path, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

let toastTimeout;
function showToast(message, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = `toast show ${type}`;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('show'), 3000);
}
