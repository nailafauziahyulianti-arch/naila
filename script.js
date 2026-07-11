// script.js - N'Charm Store
// Logika keranjang belanja, filter produk, pencarian, akun, & stok

  // Nomor WhatsApp toko (format internasional tanpa + atau 0 di depan)
  const WA_NUMBER = '6281918272127';

  let cart = []; // {name, price, qty}

  /* =======================================================
     AKUN (ADMIN & PELANGGAN) — disimpan di localStorage
     ======================================================= */
  const USERS_KEY = 'ncharm_users';
  const SESSION_KEY = 'ncharm_session';

  function seedUsers() {
    let users = JSON.parse(localStorage.getItem(USERS_KEY) || 'null');
    if (!users) {
      users = [
        { username: 'admin', password: 'admin123', role: 'admin', name: 'Admin N\'Charm' }
      ];
      localStorage.setItem(USERS_KEY, JSON.stringify(users));
    }
    return users;
  }

  function getUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function getSession() {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
  }

  function setSession(session) {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }

  function openAuth() {
    document.getElementById('loginError').textContent = '';
    document.getElementById('regError').textContent = '';
    showAuthView('login');
    document.getElementById('authOverlay').classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeAuth() {
    document.getElementById('authOverlay').classList.remove('show');
    document.body.style.overflow = '';
  }

  function closeAuthOutside(e) {
    if (e.target.id === 'authOverlay') closeAuth();
  }

  function showAuthView(view) {
    document.getElementById('authLoginView').style.display = view === 'login' ? '' : 'none';
    document.getElementById('authRegisterView').style.display = view === 'register' ? '' : 'none';
  }

  function doLogin() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');

    if (!username || !password) {
      errorEl.textContent = 'Mohon isi username dan password.';
      return;
    }

    const users = getUsers();
    const user = users.find(u => u.username === username && u.password === password);

    if (!user) {
      errorEl.textContent = 'Username atau password salah.';
      return;
    }

    setSession({ username: user.username, role: user.role, name: user.name });
    errorEl.textContent = '';
    document.getElementById('loginUsername').value = '';
    document.getElementById('loginPassword').value = '';
    closeAuth();
    renderAccountArea();

    const toast = document.getElementById('toast');
    toast.textContent = '✓ Selamat datang, ' + user.name + '!';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function doRegister() {
    const name = document.getElementById('regName').value.trim();
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;
    const errorEl = document.getElementById('regError');

    if (!name || !username || !password) {
      errorEl.textContent = 'Semua kolom wajib diisi.';
      return;
    }
    if (password.length < 4) {
      errorEl.textContent = 'Password minimal 4 karakter.';
      return;
    }

    const users = getUsers();
    if (users.some(u => u.username === username)) {
      errorEl.textContent = 'Username sudah dipakai, coba yang lain.';
      return;
    }

    const newUser = { username, password, role: 'pelanggan', name };
    users.push(newUser);
    saveUsers(users);

    setSession({ username: newUser.username, role: newUser.role, name: newUser.name });
    errorEl.textContent = '';
    document.getElementById('regName').value = '';
    document.getElementById('regUsername').value = '';
    document.getElementById('regPassword').value = '';
    closeAuth();
    renderAccountArea();

    const toast = document.getElementById('toast');
    toast.textContent = '✓ Akun dibuat! Selamat datang, ' + newUser.name + '!';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function logout() {
    setSession(null);
    renderAccountArea();
    closeAdmin();
  }

  function renderAccountArea() {
    const area = document.getElementById('accountArea');
    const session = getSession();

    if (!session) {
      area.innerHTML = '<button class="login-btn" id="loginBtn" onclick="openAuth()">👤 Masuk</button>';
      updateCartVisibility(false);
      return;
    }

    const isAdmin = session.role === 'admin';
    updateCartVisibility(isAdmin);

    const roleLabel = isAdmin ? 'ADMIN' : 'PELANGGAN';
    const adminBtn = isAdmin
      ? '<button class="admin-panel-btn" onclick="openAdmin()">📦 Panel Stok</button>'
      : '';

    area.innerHTML = `
      <div class="user-chip">
        <span>👋 ${session.name} <span class="role-tag">${roleLabel}</span></span>
        ${adminBtn}
        <button onclick="logout()">Keluar</button>
      </div>
    `;
  }

  function updateCartVisibility(isAdmin) {
    const cartBtn = document.querySelector('.cart-btn');
    if (cartBtn) {
      if (isAdmin) {
        cartBtn.style.display = 'none';
        closeCart();
      } else {
        cartBtn.style.display = '';
      }
    }

    // Redupkan semua tombol "+ Keranjang" di seluruh halaman saat mode admin
    document.body.classList.toggle('is-admin', !!isAdmin);
  }

  /* =======================================================
     STOK PRODUK — disimpan di localStorage, bisa diubah manual
     ======================================================= */
  const STOCK_KEY = 'ncharm_stock';

  function initStock() {
    let stock = JSON.parse(localStorage.getItem(STOCK_KEY) || 'null') || {};
    document.querySelectorAll('.produk-card').forEach(card => {
      const name = card.dataset.name;
      const defaultStock = parseInt(card.dataset.stock, 10);
      if (!(name in stock) && !isNaN(defaultStock)) {
        stock[name] = defaultStock;
      }
    });
    localStorage.setItem(STOCK_KEY, JSON.stringify(stock));
    return stock;
  }

  function getAllStock() {
    return JSON.parse(localStorage.getItem(STOCK_KEY) || '{}');
  }

  function getStock(name) {
    const stock = getAllStock();
    return typeof stock[name] === 'number' ? stock[name] : 0;
  }

  function setStock(name, qty) {
    const stock = getAllStock();
    stock[name] = Math.max(0, qty);
    localStorage.setItem(STOCK_KEY, JSON.stringify(stock));
  }

  function adjustStock(name, delta) {
    setStock(name, getStock(name) + delta);
  }

  function stockLabel(qty) {
    if (qty <= 0) return { text: '❌ Stok habis', cls: 'habis' };
    if (qty <= 5) return { text: `⚠️ Sisa ${qty} stok`, cls: 'menipis' };
    return { text: `✓ Stok: ${qty}`, cls: 'tersedia' };
  }

  function renderStockUI() {
    document.querySelectorAll('.produk-card').forEach(card => {
      const name = card.dataset.name;
      const qty = getStock(name);
      const info = stockLabel(qty);

      let stokEl = card.querySelector('.stok-info');
      if (!stokEl) {
        stokEl = document.createElement('div');
        stokEl.className = 'stok-info';
        const rating = card.querySelector('.rating');
        if (rating) rating.insertAdjacentElement('afterend', stokEl);
      }
      stokEl.className = 'stok-info ' + info.cls;
      stokEl.textContent = info.text;

      const addBtn = card.querySelector('.harga-row button');
      if (addBtn) addBtn.disabled = qty <= 0;
    });
  }

  function formatRupiah(num) {
    return 'Rp ' + num.toLocaleString('id-ID');
  }

  function addCart(name, price) {
    const session = getSession();
    if (session && session.role === 'admin') {
      const toast = document.getElementById('toast');
      toast.textContent = '⚠️ Akun Admin tidak bisa berbelanja / checkout. Kelola stok lewat Panel Stok ya!';
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2600);
      return;
    }

    const stokTersedia = getStock(name);

    if (stokTersedia <= 0) {
      const toast = document.getElementById('toast');
      toast.textContent = '⚠️ Maaf, stok ' + name + ' habis.';
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2200);
      return;
    }

    // Stok langsung berkurang begitu produk masuk keranjang (reservasi)
    adjustStock(name, -1);
    renderStockUI();

    const existing = cart.find(item => item.name === name);
    if (existing) {
      existing.qty++;
    } else {
      cart.push({ name, price, qty: 1 });
    }
    updateCartCount();
    renderCart();

    const toast = document.getElementById('toast');
    toast.textContent = '✓ ' + name + ' ditambahkan ke keranjang!';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function changeQty(name, delta) {
    const item = cart.find(i => i.name === name);
    if (!item) return;

    if (delta > 0 && getStock(name) <= 0) {
      const toast = document.getElementById('toast');
      toast.textContent = '⚠️ Stok ' + name + ' tidak mencukupi.';
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2200);
      return;
    }

    // Setiap perubahan qty di keranjang langsung menyesuaikan stok (reservasi)
    adjustStock(name, -delta);
    renderStockUI();

    item.qty += delta;
    if (item.qty <= 0) {
      cart = cart.filter(i => i.name !== name);
    }
    updateCartCount();
    renderCart();
  }

  function removeItem(name) {
    const item = cart.find(i => i.name === name);
    if (item) {
      // Kembalikan stok yang sudah direservasi item ini
      adjustStock(name, item.qty);
      renderStockUI();
    }
    cart = cart.filter(i => i.name !== name);
    updateCartCount();
    renderCart();
  }

  function updateCartCount() {
    const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
    document.getElementById('cart-count').textContent = totalQty;
  }

  function renderCart() {
    const body = document.getElementById('cartBody');
    const totalEl = document.getElementById('cartTotal');
    const checkoutBtn = document.getElementById('checkoutBtn');

    if (cart.length === 0) {
      body.innerHTML = '<p class="cart-empty">Keranjang masih kosong nih, yuk belanja dulu~ 💖</p>';
      totalEl.textContent = formatRupiah(0);
      checkoutBtn.disabled = true;
      return;
    }

    checkoutBtn.disabled = false;
    let total = 0;
    body.innerHTML = cart.map(item => {
      const subtotal = item.price * item.qty;
      total += subtotal;
      return `
        <div class="cart-item">
          <div class="cart-item__info">
            <div class="cart-item__name">${item.name}</div>
            <div class="cart-item__price">${formatRupiah(item.price)} x ${item.qty} = ${formatRupiah(subtotal)}</div>
          </div>
          <div class="cart-item__actions">
            <button onclick="changeQty('${item.name}', -1)">−</button>
            <span>${item.qty}</span>
            <button onclick="changeQty('${item.name}', 1)">+</button>
            <button class="cart-item__remove" onclick="removeItem('${item.name}')">🗑️</button>
          </div>
        </div>
      `;
    }).join('');

    totalEl.textContent = formatRupiah(total);
  }

  function openCart() {
    const session = getSession();
    if (session && session.role === 'admin') return; // admin tidak berbelanja

    document.getElementById('cartSuccess').classList.remove('show');
    document.getElementById('cartQris').classList.remove('show');
    document.getElementById('cartFoot').style.display = '';
    document.getElementById('cartBody').style.display = '';
    renderCart();
    document.getElementById('cartOverlay').classList.add('show');
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    document.getElementById('cartOverlay').classList.remove('show');
    document.body.style.overflow = '';
  }

  function closeCartOutside(e) {
    if (e.target.id === 'cartOverlay') closeCart();
  }

  let pendingOrder = null; // menyimpan data pesanan sementara saat menunggu scan QRIS

  function checkout() {
    const session = getSession();
    if (session && session.role === 'admin') {
      const toast = document.getElementById('toast');
      toast.textContent = '⚠️ Akun Admin tidak bisa checkout.';
      toast.classList.add('show');
      setTimeout(() => toast.classList.remove('show'), 2200);
      return;
    }
    if (cart.length === 0) return;

    const name = document.getElementById('custName').value.trim();
    const phone = document.getElementById('custPhone').value.trim();
    const addr = document.getElementById('custAddr').value.trim();
    const paymentEl = document.querySelector('input[name="payment"]:checked');
    const payment = paymentEl ? paymentEl.value : 'QRIS';

    if (!name || !phone || !addr) {
      alert('Mohon isi nama, nomor telepon, dan alamat pengiriman terlebih dahulu ya 💌');
      return;
    }

    const phoneDigits = phone.replace(/[^0-9]/g, '');
    if (phoneDigits.length < 9) {
      alert('Nomor telepon sepertinya belum valid, mohon dicek kembali ya 📱');
      return;
    }

    let total = 0;
    let lines = cart.map(item => {
      const subtotal = item.price * item.qty;
      total += subtotal;
      return `- ${item.name} x${item.qty} = ${formatRupiah(subtotal)}`;
    }).join('\n');

    const orderId = 'NC' + Date.now().toString().slice(-8);

    pendingOrder = { name, phone, addr, payment, total, lines, orderId };

    // Metode yang butuh scan QRIS: e-wallet & transfer bank
    const perluQris = payment === 'QRIS' || payment.startsWith('Transfer Bank');

    if (perluQris) {
      const qrisTitle = document.getElementById('qrisTitle');
      qrisTitle.textContent = payment === 'QRIS'
        ? 'Scan QRIS via E-Wallet'
        : 'Scan QRIS via M-Banking';
      document.getElementById('qrisTotal').textContent = formatRupiah(total);

      document.getElementById('cartFoot').style.display = 'none';
      document.getElementById('cartBody').style.display = 'none';
      document.getElementById('cartQris').classList.add('show');
      return;
    }

    // COD tidak perlu QRIS, langsung selesaikan pesanan
    finalizeOrder();
  }

  function confirmQrisPaid() {
    document.getElementById('cartQris').classList.remove('show');
    finalizeOrder();
  }

  function backToCartForm() {
    document.getElementById('cartQris').classList.remove('show');
    document.getElementById('cartFoot').style.display = '';
    document.getElementById('cartBody').style.display = '';
    pendingOrder = null;
  }

  function finalizeOrder() {
    if (!pendingOrder) return;
    const { name, phone, addr, payment, total, lines, orderId } = pendingOrder;

    const message =
`Halo Toko N'Charm! 🌸
Saya sudah melakukan pemesanan dengan rincian berikut:

ID Pesanan: ${orderId}
${lines}

Total: ${formatRupiah(total)}
Metode Pembayaran: ${payment}

Nama: ${name}
No. Telepon: ${phone}
Alamat: ${addr}

Mohon konfirmasi pesanan saya. Terima kasih! 💖`;

    // Tampilkan layar sukses
    document.getElementById('successDetails').textContent =
`ID Pesanan: ${orderId}
${lines}

Total: ${formatRupiah(total)}
Metode Pembayaran: ${payment}

Nama: ${name}
No. Telepon: ${phone}
Alamat: ${addr}`;

    document.getElementById('cartFoot').style.display = 'none';
    document.getElementById('cartBody').style.display = 'none';
    document.getElementById('cartSuccess').classList.add('show');

    // Stok sudah berkurang otomatis sejak barang dimasukkan ke keranjang,
    // jadi di sini cukup kosongkan keranjang & data pesanan sementara.
    cart = [];
    updateCartCount();
    pendingOrder = null;
  }

  function closeSuccess() {
    document.getElementById('cartSuccess').classList.remove('show');
    document.getElementById('cartFoot').style.display = '';
    document.getElementById('cartBody').style.display = '';
    document.getElementById('custName').value = '';
    document.getElementById('custPhone').value = '';
    document.getElementById('custAddr').value = '';
    renderCart();
    closeCart();
  }

  function filterProduct(cat, el) {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    if (el.classList.contains('filter-btn')) el.classList.add('active');
    document.querySelectorAll('.produk-card').forEach(card => {
      card.style.display = (cat === 'semua' || card.dataset.cat === cat) ? 'flex' : 'none';
    });
    document.getElementById('searchInput').value = '';
    document.getElementById('noResults').style.display = 'none';
  }

  function searchProduk() {
    const keyword = document.getElementById('searchInput').value.trim().toLowerCase();
    const cards = document.querySelectorAll('.produk-card');
    let found = 0;

    // reset filter kategori aktif jadi "Semua" saat sedang mencari
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    if (keyword === '') {
      document.querySelector('.filter-btn').classList.add('active');
    }

    cards.forEach(card => {
      const nama = card.querySelector('.nama')?.textContent.toLowerCase() || '';
      const deskripsi = card.querySelector('.deskripsi')?.textContent.toLowerCase() || '';
      const kategori = card.dataset.cat?.toLowerCase() || '';
      const match = keyword === '' || nama.includes(keyword) || deskripsi.includes(keyword) || kategori.includes(keyword);

      card.style.display = match ? 'flex' : 'none';
      if (match) found++;
    });

    document.getElementById('noResults').style.display = found === 0 ? 'block' : 'none';

    // scroll ke bagian produk biar hasil pencarian langsung kelihatan
    document.getElementById('produk').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.getElementById('searchBtn').addEventListener('click', searchProduk);
  document.getElementById('searchInput').addEventListener('keyup', function(e) {
    if (e.key === 'Enter') {
      searchProduk();
    } else {
      // live search saat mengetik
      searchProduk();
    }
  });

/* ====== PRODUCT DETAIL MODAL ====== */
let currentProduct = null; // { name, price }

function openProduct(card) {
  const img = card.querySelector('.card-img-wrap img');
  const badgeEl = card.querySelector('.badge');
  const catTag = card.querySelector('.cat-tag');
  const nama = card.dataset.name || card.querySelector('.nama')?.textContent.trim();
  const deskripsi = card.querySelector('.deskripsi')?.textContent.trim() || '';
  const ratingText = card.querySelector('.rating')?.textContent.trim() || '';
  const hargaOldEl = card.querySelector('.harga-old');
  const price = parseInt(card.dataset.price, 10) || 0;

  currentProduct = { name: nama, price: price };

  document.getElementById('pdImg').src = img ? img.src : '';
  document.getElementById('pdImg').alt = nama;

  const pdBadge = document.getElementById('pdBadge');
  if (badgeEl) {
    pdBadge.textContent = badgeEl.textContent;
    pdBadge.className = 'badge ' + [...badgeEl.classList].filter(c => c !== 'badge').join(' ');
    pdBadge.style.display = '';
  } else {
    pdBadge.style.display = 'none';
  }

  document.getElementById('pdCat').textContent = catTag ? catTag.textContent : '';
  document.getElementById('pdName').textContent = nama;
  document.getElementById('pdRating').textContent = ratingText;
  document.getElementById('pdDesc').textContent = deskripsi;
  document.getElementById('pdPrice').textContent = formatRupiah(price);
  document.getElementById('pdOldPrice').textContent = hargaOldEl ? hargaOldEl.textContent : '';

  const qty = getStock(nama);
  const info = stockLabel(qty);
  const pdStockEl = document.getElementById('pdStock');
  pdStockEl.className = 'stok-info ' + info.cls;
  pdStockEl.textContent = info.text;

  const addBtn = document.getElementById('pdAddBtn');
  addBtn.disabled = qty <= 0;
  addBtn.onclick = function () {
    addCart(currentProduct.name, currentProduct.price);
    const updatedQty = getStock(currentProduct.name);
    const updatedInfo = stockLabel(updatedQty);
    pdStockEl.className = 'stok-info ' + updatedInfo.cls;
    pdStockEl.textContent = updatedInfo.text;
    addBtn.disabled = updatedQty <= 0;
  };

  document.getElementById('productOverlay').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeProductModal() {
  document.getElementById('productOverlay').classList.remove('show');
  document.body.style.overflow = '';
}

function closeProductModalOutside(e) {
  if (e.target.id === 'productOverlay') closeProductModal();
}

/* Tutup modal manapun yang sedang terbuka dengan tombol Escape (stabil di laptop/desktop) */
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape') {
    closeProductModal();
    closeCart();
  }
});

/* ====== BACA SELENGKAPNYA (deskripsi produk terpotong di card) ====== */
function initReadMore() {
  document.querySelectorAll('.produk-card').forEach(card => {
    const desk = card.querySelector('.deskripsi');
    if (!desk) return;

    // hapus label lama biar tidak dobel saat dipanggil ulang (mis. resize)
    const oldBtn = card.querySelector('.lihat-detail');
    if (oldBtn) oldBtn.remove();

    // cek apakah teks deskripsi kepotong akibat line-clamp di CSS
    const isTruncated = desk.scrollHeight > desk.clientHeight + 1;
    if (!isTruncated) return;

    const btn = document.createElement('span');
    btn.className = 'lihat-detail';
    btn.textContent = 'Baca selengkapnya';
    btn.addEventListener('click', function (e) {
      e.stopPropagation(); // jangan biarkan event dobel ke card
      openProduct(card);
    });
    desk.insertAdjacentElement('afterend', btn);
  });
}

// jalankan setelah semua elemen (termasuk font) selesai dimuat agar ukuran teks akurat
window.addEventListener('load', initReadMore);

// hitung ulang saat ukuran layar berubah (lebar card berubah = potongan teks bisa berubah)
let readMoreResizeTimer;
window.addEventListener('resize', function () {
  clearTimeout(readMoreResizeTimer);
  readMoreResizeTimer = setTimeout(initReadMore, 200);
});

/* =======================================================
   PANEL ADMIN — kelola stok manual (tambah / kurang)
   ======================================================= */
function openAdmin() {
  const session = getSession();
  if (!session || session.role !== 'admin') {
    const toast = document.getElementById('toast');
    toast.textContent = '⚠️ Khusus untuk akun Admin.';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
    return;
  }
  renderAdminBody();
  document.getElementById('adminOverlay').classList.add('show');
  document.body.style.overflow = 'hidden';
}

function closeAdmin() {
  document.getElementById('adminOverlay').classList.remove('show');
  document.body.style.overflow = '';
}

function closeAdminOutside(e) {
  if (e.target.id === 'adminOverlay') closeAdmin();
}

function renderAdminBody() {
  const body = document.getElementById('adminBody');
  const cards = document.querySelectorAll('.produk-card');

  body.innerHTML = Array.from(cards).map(card => {
    const name = card.dataset.name;
    const cat = card.querySelector('.cat-tag')?.textContent || '';
    const qty = getStock(name);
    const info = stockLabel(qty);
    const badgeCls = qty <= 0 ? 'out' : (qty <= 5 ? 'low' : 'ok');
    const safeName = name.replace(/'/g, "\\'");

    return `
      <div class="admin-row">
        <div class="admin-row__info">
          <div class="nm">${name}</div>
          <div class="cat">${cat}</div>
        </div>
        <span class="admin-row__badge ${badgeCls}">${info.text}</span>
        <div class="admin-row__stock">
          <button onclick="adminQuickAdjust('${safeName}', -1)">−</button>
          <input type="number" min="0" id="stockInput-${cssEscape(name)}" value="${qty}" />
          <button onclick="adminQuickAdjust('${safeName}', 1)">+</button>
          <button class="save-stock" onclick="adminSaveStock('${safeName}')">Simpan</button>
        </div>
      </div>
    `;
  }).join('');
}

function cssEscape(str) {
  return str.replace(/[^a-zA-Z0-9]/g, '_');
}

function adminQuickAdjust(name, delta) {
  adjustStock(name, delta);
  renderStockUI();
  renderAdminBody();
}

function adminSaveStock(name) {
  const input = document.getElementById('stockInput-' + cssEscape(name));
  if (!input) return;
  const newQty = parseInt(input.value, 10);
  if (isNaN(newQty) || newQty < 0) {
    const toast = document.getElementById('toast');
    toast.textContent = '⚠️ Masukkan angka stok yang valid.';
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2200);
    return;
  }
  setStock(name, newQty);
  renderStockUI();
  renderAdminBody();

  const toast = document.getElementById('toast');
  toast.textContent = '✓ Stok ' + name + ' diperbarui ke ' + newQty + '.';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2200);
}

/* =======================================================
   INISIALISASI SAAT HALAMAN DIMUAT
   ======================================================= */
document.addEventListener('DOMContentLoaded', function () {
  seedUsers();
  initStock();
  renderStockUI();
  renderAccountArea();
});

// Jika halaman ditutup/refresh saat masih ada barang di keranjang yang
// belum checkout, kembalikan reservasi stoknya agar tidak hilang percuma.
window.addEventListener('beforeunload', function () {
  if (cart.length > 0) {
    cart.forEach(item => adjustStock(item.name, item.qty));
  }
});
