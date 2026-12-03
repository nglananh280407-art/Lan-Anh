const PRODUCTS = [
  {
    id: 'binh-gom',
    name: 'Bình gốm hoả biến',
    category: 'Đồ gốm',
    price: 420000,
    image: 'assets/vase.png',
    desc: 'Men tro nung 1.250°C, cao 24 cm',
    badge: 'Mới'
  },
  {
    id: 'khay-go',
    name: 'Khay gỗ óc chó',
    category: 'Gỗ & mây',
    price: 680000,
    image: 'assets/tray.png',
    desc: 'Óc chó nguyên khối, dài 32 cm'
  },
  {
    id: 'khan-lanh',
    name: 'Khăn dệt lanh',
    category: 'Vải dệt',
    price: 320000,
    image: 'assets/linen.png',
    desc: 'Lanh mộc, 45 × 180 cm'
  },
  {
    id: 'am-tra',
    name: 'Bộ ấm trà đất nung',
    category: 'Đồ gốm',
    price: 850000,
    image: 'assets/teapot.png',
    desc: 'Nung thủ công, dành cho 4 người',
    badge: 'Bán chạy'
  },
  {
    id: 'gio-may',
    name: 'Giỏ mây đan tay',
    category: 'Gỗ & mây',
    price: 390000,
    image: 'assets/basket.png',
    desc: 'Mây tự nhiên, đường kính 28 cm'
  },
  {
    id: 'den-lanh',
    name: 'Đèn bàn vải lanh',
    category: 'Ánh sáng',
    price: 720000,
    image: 'assets/lamp.png',
    desc: 'Chao lanh, chân gỗ sồi, cao 38 cm'
  }
];

const state = {
  category: 'Tất cả',
  query: ''
};

const cart = new Map();

const $ = (selector, root = document) => root.querySelector(selector);

const grid = $('#productGrid');
const categoryList = $('#categoryList');
const resultInfo = $('#resultInfo');
const emptyState = $('#catalogEmpty');
const searchForm = $('#searchForm');
const searchInput = $('#searchInput');
const cartButton = $('#cartButton');
const cartCount = $('#cartCount');
const drawer = $('#cartDrawer');
const overlay = $('#drawerOverlay');
const cartItemsEl = $('#cartItems');
const cartFoot = $('#cartFoot');
const cartSubtotal = $('#cartSubtotal');
const drawerClose = $('#drawerClose');
const toastEl = $('#toast');

const money = (value) => `${value.toLocaleString('vi-VN')} ₫`;

const normalize = (text) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();

let toastTimer;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

/* ---------- Category filters ---------- */

function categoryNames() {
  return ['Tất cả', ...new Set(PRODUCTS.map((p) => p.category))];
}

function renderCategories() {
  categoryList.innerHTML = categoryNames()
    .map((name) => {
      const count =
        name === 'Tất cả'
          ? PRODUCTS.length
          : PRODUCTS.filter((p) => p.category === name).length;
      const active = name === state.category;
      return `
        <button class="cat${active ? ' is-active' : ''}" type="button" data-cat="${name}"
          aria-pressed="${active}">
          <span>${name}</span>
          <span class="cat-count">${count}</span>
        </button>`;
    })
    .join('');
}

/* ---------- Product grid ---------- */

function productCard(product, index) {
  const card = document.createElement('article');
  card.className = 'product-card reveal';
  card.style.transitionDelay = `${(index % 3) * 70}ms`;
  card.innerHTML = `
    <div class="product-media">
      ${product.badge ? `<span class="badge">${product.badge}</span>` : ''}
      <img src="${product.image}" alt="${product.name}" loading="lazy" width="1024" height="1024">
    </div>
    <div class="product-body">
      <p class="product-cat">${product.category}</p>
      <h3 class="product-name">${product.name}</h3>
      <p class="product-desc">${product.desc}</p>
      <div class="product-foot">
        <span class="price">${money(product.price)}</span>
        <button class="add-btn" type="button" data-add="${product.id}"
          aria-label="Thêm ${product.name} vào giỏ mô phỏng">
          <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M8 2v12M2 8h12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
          Thêm
        </button>
      </div>
    </div>`;
  return card;
}

function renderProducts() {
  const query = normalize(state.query);
  const filtered = PRODUCTS.filter((p) => {
    const inCategory = state.category === 'Tất cả' || p.category === state.category;
    const haystack = normalize(`${p.name} ${p.category} ${p.desc}`);
    return inCategory && (!query || haystack.includes(query));
  });

  grid.innerHTML = '';
  filtered.forEach((product, index) => grid.appendChild(productCard(product, index)));

  resultInfo.textContent = `${filtered.length} sản phẩm`;
  emptyState.hidden = filtered.length > 0;
  observeReveals(grid);
}

/* ---------- Cart ---------- */

function cartQuantity() {
  let total = 0;
  cart.forEach((qty) => (total += qty));
  return total;
}

function updateCartCount() {
  cartCount.textContent = cartQuantity();
  cartButton.setAttribute('aria-label', `Mở giỏ mô phỏng, ${cartQuantity()} sản phẩm`);
  cartCount.classList.remove('bump');
  void cartCount.offsetWidth;
  cartCount.classList.add('bump');
}

function renderCart() {
  if (cart.size === 0) {
    cartItemsEl.innerHTML = `
      <div class="cart-empty">
        <svg viewBox="0 0 48 48" width="46" height="46" aria-hidden="true" focusable="false">
          <path d="M24 10c8 4 13 11 13 19 0 6-5 10-13 10s-13-4-13-10c0-8 5-15 13-19Z"
            fill="none" stroke="currentColor" stroke-width="1.6"/>
          <path d="M24 16v20M24 24l-6-5M24 29l7-6" fill="none" stroke="currentColor"
            stroke-width="1.6" stroke-linecap="round"/>
        </svg>
        <p class="cart-empty-title">Giỏ mô phỏng đang trống</p>
        <p class="cart-empty-text">Thêm vài món đồ thủ công để xem giỏ hàng hoạt động thế nào nhé.</p>
        <button class="btn btn-primary" type="button" data-close-cart>Xem sản phẩm</button>
      </div>`;
    cartFoot.hidden = true;
    return;
  }

  let subtotal = 0;
  const rows = [];

  cart.forEach((qty, id) => {
    const product = PRODUCTS.find((p) => p.id === id);
    if (!product) return;
    subtotal += product.price * qty;
    rows.push(`
      <article class="cart-item">
        <img src="${product.image}" alt="${product.name}" width="74" height="74">
        <div>
          <p class="cart-item-name">${product.name}</p>
          <p class="cart-item-meta">${product.category}</p>
          <div class="qty">
            <button type="button" data-action="dec" data-id="${id}" aria-label="Giảm số lượng ${product.name}">−</button>
            <span aria-live="polite">${qty}</span>
            <button type="button" data-action="inc" data-id="${id}" aria-label="Tăng số lượng ${product.name}">+</button>
          </div>
        </div>
        <div class="cart-item-side">
          <span class="cart-item-price">${money(product.price * qty)}</span>
          <button class="cart-remove" type="button" data-action="remove" data-id="${id}">Xoá</button>
        </div>
      </article>`);
  });

  cartItemsEl.innerHTML = rows.join('');
  cartSubtotal.textContent = money(subtotal);
  cartFoot.hidden = false;
}

function addToCart(id) {
  const product = PRODUCTS.find((p) => p.id === id);
  if (!product) return;
  cart.set(id, (cart.get(id) || 0) + 1);
  updateCartCount();
  renderCart();
  showToast(`Đã thêm “${product.name}” vào giỏ mô phỏng`);
}

function changeQuantity(id, delta) {
  const next = (cart.get(id) || 0) + delta;
  if (next <= 0) {
    cart.delete(id);
  } else {
    cart.set(id, next);
  }
  updateCartCount();
  renderCart();
}

/* ---------- Drawer ---------- */

let lastFocused = null;
let closeTimer;

function openDrawer() {
  clearTimeout(closeTimer);
  lastFocused = document.activeElement;
  drawer.hidden = false;
  overlay.hidden = false;
  requestAnimationFrame(() => {
    document.body.classList.add('cart-open');
    drawerClose.focus();
  });
}

function closeDrawer(returnFocus = true) {
  document.body.classList.remove('cart-open');
  closeTimer = setTimeout(() => {
    if (!document.body.classList.contains('cart-open')) {
      drawer.hidden = true;
      overlay.hidden = true;
    }
  }, 420);
  if (returnFocus && lastFocused) lastFocused.focus();
}

/* ---------- Events ---------- */

categoryList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-cat]');
  if (!button) return;
  state.category = button.dataset.cat;
  renderCategories();
  renderProducts();
});

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-add]');
  if (!button) return;
  addToCart(button.dataset.add);
});

searchInput.addEventListener('input', () => {
  state.query = searchInput.value;
  renderProducts();
});

searchForm.addEventListener('submit', (event) => {
  event.preventDefault();
  state.query = searchInput.value;
  renderProducts();
  document.getElementById('products').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

$('#resetFilters').addEventListener('click', () => {
  state.category = 'Tất cả';
  state.query = '';
  searchInput.value = '';
  renderCategories();
  renderProducts();
});

cartButton.addEventListener('click', openDrawer);
drawerClose.addEventListener('click', () => closeDrawer());
overlay.addEventListener('click', () => closeDrawer());

cartItemsEl.addEventListener('click', (event) => {
  const actionEl = event.target.closest('[data-action]');
  if (actionEl) {
    const { action, id } = actionEl.dataset;
    if (action === 'inc') changeQuantity(id, 1);
    if (action === 'dec') changeQuantity(id, -1);
    if (action === 'remove') {
      cart.delete(id);
      updateCartCount();
      renderCart();
    }
    return;
  }
  const closeBtn = event.target.closest('[data-close-cart]');
  if (closeBtn) {
    closeDrawer();
    document.getElementById('products').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('cart-open')) {
    closeDrawer();
  }
});

$('#checkoutBtn').addEventListener('click', () => {
  showToast('Đây là giỏ mô phỏng — chưa kết nối thanh toán thật.');
});

$('#newsForm').addEventListener('submit', (event) => {
  event.preventDefault();
  event.target.reset();
  showToast('Cảm ơn bạn! Bản mô phỏng chưa gửi email nào.');
});

/* ---------- Header + reveal ---------- */

const header = $('#siteHeader');
const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);

function observeReveals(root = document) {
  root.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => revealObserver.observe(el));
}

/* ---------- Init ---------- */

renderCategories();
renderProducts();
renderCart();
updateCartCount();
cartCount.classList.remove('bump');
observeReveals();
