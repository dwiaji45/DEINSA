// Header, footer, keranjang, favorit, toast & modal: dipakai semua halaman publik
(function () {
  const D = window.Deinsa;
  const C = window.DEINSA_CONFIG;
  const { esc, rupiah, icons: I } = D;
  const $ = (id) => document.getElementById(id);
  const page = document.body.dataset.page || '';

  const CART_KEY = 'deinsa_cart_v2';
  const WISH_KEY = 'deinsa_wish_v1';
  const PROFIL_KEY = 'deinsa_profil_v1';

  const read = (k, def) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? def; } catch { return def; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* mode privat */ } };
  const emit = () => window.dispatchEvent(new Event('deinsa:update'));

  /* ---------- Toast & modal ---------- */
  let toastTimer;
  D.toast = (msg) => {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.add('hidden'), 2200);
  };

  D.openModal = (id) => {
    const m = $(id);
    if (!m) return;
    m.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    const box = m.querySelector('.modal-box');
    if (box) box.focus();
  };
  D.closeModal = (id) => {
    const m = $(id);
    if (!m || m.classList.contains('hidden')) return;
    m.classList.add('hidden');
    if (!document.querySelector('.modal:not(.hidden)')) document.body.style.overflow = '';
    window.dispatchEvent(new CustomEvent('deinsa:modalclose', { detail: id }));
  };
  document.addEventListener('click', (e) => {
    const m = e.target.closest('.modal');
    if (m && (e.target === m || e.target.closest('.modal-close'))) D.closeModal(m.id);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') document.querySelectorAll('.modal:not(.hidden)').forEach((m) => D.closeModal(m.id));
  });

  /* ---------- Favorit ---------- */
  let wish = read(WISH_KEY, []);
  if (!Array.isArray(wish)) wish = [];
  window.Wish = {
    has: (id) => wish.includes(id),
    all: () => wish.slice(),
    toggle(id) {
      const on = !wish.includes(id);
      wish = on ? wish.concat(id) : wish.filter((x) => x !== id);
      write(WISH_KEY, wish);
      badges();
      emit();
      return on;
    },
  };

  /* ---------- Keranjang ---------- */
  let cart = read(CART_KEY, []);
  cart = Array.isArray(cart) ? cart.filter((x) => x && x.id && x.qty > 0) : [];
  const keyOf = (i) => [i.id, i.ukuran || '', i.warna || ''].join('|');
  const qtyId = (id) => cart.filter((x) => x.id === id).reduce((n, x) => n + x.qty, 0);
  const varian = (i) => [i.ukuran && 'Ukuran ' + i.ukuran, i.warna && 'Warna ' + i.warna].filter(Boolean).join(', ');

  function saveCart() { write(CART_KEY, cart); badges(); emit(); }

  window.Cart = {
    count: () => cart.reduce((n, x) => n + x.qty, 0),
    total: () => cart.reduce((n, x) => n + x.harga * x.qty, 0),
    add(item) {
      if (item.stok <= 0) return { ok: false, msg: 'Stok habis' };
      if (qtyId(item.id) >= item.stok) return { ok: false, msg: 'Stok hanya ' + item.stok + ' pcs' };
      const key = keyOf(item);
      const ex = cart.find((x) => x.key === key);
      if (ex) { ex.qty++; ex.stok = item.stok; ex.harga = item.harga; }
      else cart.push({ ...item, key, qty: 1 });
      saveCart();
      return { ok: true, msg: 'Ditambahkan ke keranjang' };
    },
    open() { renderCart(); D.openModal('modalCart'); },
  };

  function changeQty(key, d) {
    const it = cart.find((x) => x.key === key);
    if (!it) return;
    if (d > 0 && qtyId(it.id) >= it.stok) return D.toast('Stok hanya ' + it.stok + ' pcs');
    it.qty += d;
    if (it.qty <= 0) cart = cart.filter((x) => x.key !== key);
    saveCart();
    renderCart();
  }

  function renderCart() {
    const body = $('cartBody');
    const foot = $('cartFoot');
    if (!cart.length) {
      body.innerHTML = '<p class="empty">Keranjang masih kosong.<br><a href="/koleksi">Lihat koleksi</a></p>';
      foot.classList.add('hidden');
      return;
    }
    body.innerHTML = '<ul class="cart-list">' + cart.map((x) => `
      <li class="cart-item">
        <img src="${esc(x.gambar || D.PLACEHOLDER)}" alt="">
        <div class="cart-info"><b>${esc(x.nama)}</b>${varian(x) ? `<small>${esc(varian(x))}</small>` : ''}<span>${rupiah(x.harga)}</span></div>
        <div class="qty">
          <button type="button" data-q="-1" data-key="${esc(x.key)}" aria-label="Kurangi">−</button>
          <span>${x.qty}</span>
          <button type="button" data-q="1" data-key="${esc(x.key)}" aria-label="Tambah">+</button>
        </div>
      </li>`).join('') + '</ul>';
    $('cartTotal').textContent = rupiah(window.Cart.total());
    foot.classList.remove('hidden');
  }

  function pesanWA(o) {
    const baris = o.items.map((x, i) =>
      `${i + 1}. ${x.nama} (${x.id})${varian(x) ? ' [' + varian(x) + ']' : ''} x${x.qty} - ${rupiah(x.harga * x.qty)}`);
    return `*PESANAN DEINSA* 🛍️${o.orderId ? ' (No. ' + o.orderId + ')' : ''}\n--------------------------------\n` +
      `Nama: ${o.nama}\n${o.hp ? 'No. HP: ' + o.hp + '\n' : ''}\n*Pesanan:*\n${baris.join('\n')}\n--------------------------------\n` +
      `*Total barang: ${rupiah(o.total)}*\n${o.catatan ? '\nCatatan: ' + o.catatan + '\n' : ''}\n` +
      'Mohon dibantu cek ongkir dan total tagihannya ya Min. Terima kasih!';
  }

  async function checkout() {
    const nama = $('cNama').value.trim();
    const hp = $('cHp').value.trim();
    const catatan = $('cCatatan').value.trim();
    if (!nama) { $('cNama').focus(); return D.toast('Isi nama dulu ya'); }
    write(PROFIL_KEY, { nama, hp });

    const btn = $('cartCheckout');
    const teks = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Memproses...';
    // Buka tab dulu (sinkron) supaya tidak diblokir popup blocker, URL diisi setelah pesanan tercatat
    const tab = window.open('', '_blank');
    const closeTab = () => { try { if (tab) tab.close(); } catch { /* abaikan */ } };

    let order = { orderId: '', nama, hp, catatan, total: window.Cart.total(), items: cart.slice() };
    try {
      const res = await fetch('/api/pesanan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nama, hp, catatan, items: cart.map((x) => ({ id: x.id, qty: x.qty, ukuran: x.ukuran || '', warna: x.warna || '' })) }),
      });
      const j = await res.json().catch(() => ({}));
      if (res.status >= 400 && res.status < 500) {   // ditolak karena data (mis. stok kurang)
        closeTab();
        btn.disabled = false;
        btn.textContent = teks;
        return D.toast(j.message || 'Pesanan tidak valid');
      }
      if (res.ok && j.status === 'Success') {
        order = { orderId: j.orderId, nama, hp, catatan, total: j.total, items: j.items.map((x) => ({ ...x, gambar: '' })) };
      }
      // jika server error: tetap lanjut ke WhatsApp tanpa nomor pesanan
    } catch { /* jaringan bermasalah: tetap lanjut ke WhatsApp */ }

    const url = D.waLink(pesanWA(order));
    if (tab) tab.location.href = url; else window.location.href = url;

    cart = [];
    saveCart();
    renderCart();
    D.closeModal('modalCart');
    $('cCatatan').value = '';
    btn.disabled = false;
    btn.textContent = teks;
    D.toast(order.orderId ? 'Pesanan ' + order.orderId + ' dikirim ke WhatsApp' : 'Pesanan dikirim ke WhatsApp');
  }

  /* ---------- Rangka halaman ---------- */
  const NAV = [['beranda', '/', 'Beranda'], ['koleksi', '/koleksi', 'Koleksi'], ['tentang', '/tentang', 'Tentang'], ['bantuan', '/bantuan', 'Bantuan'], ['kontak', '/kontak', 'Kontak']];

  const header = `
    ${C.promo ? `<div class="promo-bar">${esc(C.promo)}</div>` : ''}
    <header class="site-header"><div class="wrap bar">
      <a class="logo" href="/"><img src="${esc(C.logo)}" alt="${esc(C.nama)}"></a>
      <nav class="nav" id="nav" aria-label="Menu utama">
        ${NAV.map(([k, h, t]) => `<a href="${h}"${k === page ? ' class="active" aria-current="page"' : ''}>${t}</a>`).join('')}
      </nav>
      <div class="actions">
        <a class="icon-btn" href="/koleksi?fav=1" aria-label="Favorit">${I.heart}<span class="count hidden" id="wishCount"></span></a>
        <button class="icon-btn" id="btnCart" type="button" aria-label="Keranjang">${I.bag}<span class="count hidden" id="cartCount"></span></button>
        <button class="icon-btn menu-btn" id="btnMenu" type="button" aria-label="Menu" aria-expanded="false">${I.menu}</button>
      </div>
    </div></header>`;

  const footer = `
    <footer class="site-footer"><div class="wrap">
      <div class="foot-grid">
        <div><h4>${esc(C.nama)}</h4><p>${esc(C.tagline)}</p></div>
        <div><h4>Menu</h4>${NAV.map(([, h, t]) => `<a href="${h}">${t}</a>`).join('')}</div>
        <div><h4>Kontak</h4>
          <a href="https://wa.me/${esc(C.wa)}" target="_blank" rel="noopener">WhatsApp: ${esc(C.waTampil)}</a>
          <p>📍 ${esc(C.alamat)}</p>
          ${C.instagram ? `<a href="${esc(C.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}
        </div>
      </div>
      <p class="foot-bottom">© ${new Date().getFullYear()} ${esc(C.nama)} Official. All Rights Reserved.</p>
    </div></footer>
    <div id="modalCart" class="modal hidden" role="dialog" aria-modal="true" aria-label="Keranjang">
      <div class="modal-box narrow" tabindex="-1">
        <button class="modal-close" type="button" aria-label="Tutup">&times;</button>
        <h3>Keranjang Belanja</h3>
        <div id="cartBody"></div>
        <div id="cartFoot" class="hidden">
          <form class="cart-form" id="cartForm" novalidate>
            <label>Nama <input id="cNama" autocomplete="name" placeholder="Nama Anda" required></label>
            <label>No. WhatsApp (opsional) <input id="cHp" type="tel" autocomplete="tel" placeholder="08xxxxxxxxxx"></label>
            <label>Catatan (opsional) <input id="cCatatan" placeholder="Mis. warna cadangan, alamat pengiriman"></label>
          </form>
          <div class="cart-total"><span>Total</span><span id="cartTotal">Rp 0</span></div>
          <button class="btn btn-wa btn-block" id="cartCheckout" type="button">Pesan via WhatsApp</button>
          <p class="fine">Ongkir dan total tagihan dikonfirmasi admin lewat WhatsApp.</p>
        </div>
      </div>
    </div>
    <div id="toast" class="toast hidden" role="status" aria-live="polite"></div>`;

  document.body.insertAdjacentHTML('afterbegin', header);
  document.body.insertAdjacentHTML('beforeend', footer);

  function badges() {
    const set = (id, n) => { const el = $(id); el.textContent = n; el.classList.toggle('hidden', !n); };
    set('cartCount', window.Cart.count());
    set('wishCount', wish.length);
  }

  $('btnCart').addEventListener('click', () => window.Cart.open());
  $('btnMenu').addEventListener('click', (e) => {
    const open = $('nav').classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', open);
  });
  $('cartBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-q]');
    if (b) changeQty(b.dataset.key, Number(b.dataset.q));
  });
  $('cartCheckout').addEventListener('click', checkout);
  $('cartForm').addEventListener('submit', (e) => { e.preventDefault(); checkout(); });

  const profil = read(PROFIL_KEY, {});
  if (profil.nama) $('cNama').value = profil.nama;
  if (profil.hp) $('cHp').value = profil.hp;
  badges();
})();
