(function () {
  const { esc, rupiah, ambilProduk } = window.Deinsa;
  const NOMOR_WA = '62816847468';
  const CART_KEY = 'deinsa_cart_v1';
  const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><rect width="100%" height="100%" fill="#EBE6D9"/><text x="50%" y="50%" fill="#7A9374" font-family="sans-serif" font-size="18" text-anchor="middle">Tanpa Gambar</text></svg>'
  );

  const $ = (id) => document.getElementById(id);
  let produk = [];
  let cart = loadCart();
  let slide = { imgs: [], i: 0 };
  let aktifId = null;

  /* ---------- Keranjang (disimpan di localStorage) ---------- */
  function loadCart() {
    try {
      const data = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(data) ? data.filter((x) => x && x.id && x.qty > 0) : [];
    } catch { return []; }
  }
  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* mode privat */ }
    $('cartCount').textContent = cart.reduce((n, x) => n + x.qty, 0);
  }
  const cari = (id) => produk.find((p) => p.id === id);

  function tambahKeCart(id) {
    const p = cari(id);
    if (!p || p.stok <= 0) return;
    const item = cart.find((x) => x.id === id);
    if (item) {
      if (item.qty >= p.stok) return toast('Stok ' + p.nama + ' hanya ' + p.stok + ' pcs');
      item.qty++;
    } else cart.push({ id, qty: 1 });
    saveCart();
    toast('Ditambahkan ke keranjang');
  }

  function ubahQty(id, delta) {
    const item = cart.find((x) => x.id === id);
    const p = cari(id);
    if (!item) return;
    item.qty += delta;
    if (p && item.qty > p.stok) item.qty = p.stok;
    if (item.qty <= 0) cart = cart.filter((x) => x.id !== id);
    saveCart();
    renderCart();
  }

  function renderCart() {
    // Buang item yang produknya sudah dihapus dari katalog
    cart = cart.filter((x) => cari(x.id));
    const box = $('cartBody');
    if (!cart.length) {
      box.innerHTML = '<p class="empty">Keranjang masih kosong.</p>';
      $('cartCheckout').disabled = true;
      $('cartTotal').textContent = rupiah(0);
      return;
    }
    let total = 0;
    box.innerHTML = '<ul class="cart-list">' + cart.map((x) => {
      const p = cari(x.id);
      total += p.harga * x.qty;
      return `<li class="cart-item">
        <img src="${esc(p.gambar[0] || PLACEHOLDER)}" alt="">
        <div class="cart-info"><b>${esc(p.nama)}</b>${rupiah(p.harga)}</div>
        <div class="qty">
          <button data-act="dec" data-id="${esc(p.id)}" aria-label="Kurangi">−</button>
          <span>${x.qty}</span>
          <button data-act="inc" data-id="${esc(p.id)}" aria-label="Tambah">+</button>
        </div></li>`;
    }).join('') + '</ul>';
    $('cartTotal').textContent = rupiah(total);
    $('cartCheckout').disabled = false;
  }

  /* ---------- WhatsApp ---------- */
  function bukaWA(teks) {
    window.open('https://wa.me/' + NOMOR_WA + '?text=' + encodeURIComponent(teks), '_blank', 'noopener');
  }

  function checkoutCart() {
    if (!cart.length) return;
    const nama = (prompt('Nama Anda untuk pesanan ini:', localStorage.getItem('deinsa_nama') || '') || '').trim();
    if (!nama) return;
    try { localStorage.setItem('deinsa_nama', nama); } catch { /* abaikan */ }
    let total = 0;
    const baris = cart.map((x, i) => {
      const p = cari(x.id);
      total += p.harga * x.qty;
      return `${i + 1}. ${p.nama} (${p.id}) x${x.qty} - ${rupiah(p.harga * x.qty)}`;
    });
    bukaWA(
      `*HALO DEINSA, SAYA MAU ORDER* 🛍️\n--------------------------------\nNama: ${nama}\n\n*Pesanan:*\n${baris.join('\n')}\n` +
      `--------------------------------\n*Total barang: ${rupiah(total)}*\n\nMohon dibantu cek ongkir dan total tagihannya ya Min. Terima kasih!`
    );
    cart = [];
    saveCart();
    renderCart();
    tutup('modalCart');
  }

  function beliSekarang(id) {
    const p = cari(id);
    if (!p) return;
    bukaWA(`Halo Admin DEINSA, saya mau pesan:\n\n*Nama Barang:* ${p.nama}\n*Kode SKU:* ${p.id}\n*Harga:* ${rupiah(p.harga)}\n\nBisa minta form pemesanannya?`);
  }

  /* ---------- Katalog ---------- */
  function tampilkan(list) {
    const el = $('katalog');
    if (!list.length) { el.innerHTML = '<p class="status">Produk tidak ditemukan.</p>'; return; }
    el.innerHTML = list.map((p) => `
      <article class="card" tabindex="0" role="button" data-id="${esc(p.id)}" aria-label="Lihat ${esc(p.nama)}">
        <img src="${esc(p.gambar[0] || PLACEHOLDER)}" alt="${esc(p.nama)}" loading="lazy">
        <div class="card-body">
          <h3 class="card-title">${esc(p.nama)}</h3>
          <p class="card-cat">${esc(p.kategori)}</p>
          <p class="card-price">${rupiah(p.harga)} ${p.stok <= 0 ? '<span class="badge-habis">Habis</span>' : ''}</p>
          <span class="btn-soft" style="text-align:center">Lihat Detail Produk</span>
        </div>
      </article>`).join('');
  }

  function filter() {
    const q = $('cari').value.trim().toLowerCase();
    tampilkan(produk.filter((p) => p.nama.toLowerCase().includes(q) || p.kategori.toLowerCase().includes(q)));
  }

  /* ---------- Modal detail & slider ---------- */
  function renderSlider() {
    const { imgs, i } = slide;
    $('slider').innerHTML = imgs.map((u, n) =>
      `<img src="${esc(u)}" class="${n === i ? 'on' : ''}" alt="Foto ${n + 1}" onerror="this.src='${PLACEHOLDER}'">`).join('');
    $('dots').innerHTML = imgs.length > 1
      ? imgs.map((_, n) => `<button class="dot ${n === i ? 'on' : ''}" data-go="${n}" aria-label="Foto ${n + 1}"></button>`).join('') : '';
    $('prev').classList.toggle('hidden', imgs.length < 2);
    $('next').classList.toggle('hidden', imgs.length < 2);
  }

  function geser(d) {
    const n = slide.imgs.length;
    slide.i = (slide.i + d + n) % n;
    renderSlider();
  }

  function bukaDetail(id) {
    const p = cari(id);
    if (!p) return;
    aktifId = id;
    slide = { imgs: p.gambar.length ? p.gambar : [PLACEHOLDER], i: 0 };
    renderSlider();
    $('dNama').textContent = p.nama;
    $('dHarga').textContent = rupiah(p.harga);
    $('dKategori').textContent = 'Kategori: ' + p.kategori;
    $('dStok').textContent = p.stok > 0 ? 'Sisa stok: ' + p.stok + ' pcs' : 'Stok habis';
    $('dDesk').textContent = p.deskripsi || 'Deskripsi produk belum ditambahkan.';
    $('dCart').disabled = $('dWA').disabled = p.stok <= 0;
    buka('modalDetail');
  }

  function buka(id) { $(id).classList.remove('hidden'); document.body.style.overflow = 'hidden'; }
  function tutup(id) { $(id).classList.add('hidden'); document.body.style.overflow = ''; }

  let toastTimer;
  function toast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2000);
  }

  /* ---------- Event ---------- */
  function pasangEvent() {
    $('cari').addEventListener('input', filter);

    const klikKartu = (e) => {
      const card = e.target.closest('.card');
      if (card) bukaDetail(card.dataset.id);
    };
    $('katalog').addEventListener('click', klikKartu);
    $('katalog').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); klikKartu(e); } });

    $('prev').onclick = () => geser(-1);
    $('next').onclick = () => geser(1);
    $('dots').addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (b) { slide.i = Number(b.dataset.go); renderSlider(); }
    });
    $('dCart').onclick = () => tambahKeCart(aktifId);
    $('dWA').onclick = () => beliSekarang(aktifId);

    $('btnCart').onclick = () => { renderCart(); buka('modalCart'); };
    $('cartCheckout').onclick = checkoutCart;
    $('cartBody').addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b) ubahQty(b.dataset.id, b.dataset.act === 'inc' ? 1 : -1);
    });

    document.querySelectorAll('.modal').forEach((m) => {
      m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('.modal-close')) tutup(m.id); });
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') document.querySelectorAll('.modal:not(.hidden)').forEach((m) => tutup(m.id));
      if (!$('modalDetail').classList.contains('hidden') && slide.imgs.length > 1) {
        if (e.key === 'ArrowLeft') geser(-1);
        if (e.key === 'ArrowRight') geser(1);
      }
    });
  }

  async function init() {
    pasangEvent();
    saveCart();
    try {
      produk = await ambilProduk();
      tampilkan(produk);
      renderCart();
    } catch (err) {
      console.error(err);
      $('katalog').innerHTML = '<p class="status">Gagal memuat katalog. Coba muat ulang halaman.</p>';
    }
  }
  init();
})();
