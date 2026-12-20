// Helper bersama: dipakai halaman publik dan admin
(function () {
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const cfg = () => window.DEINSA_CONFIG || {};

  // Semua data dari Google Sheets wajib lewat esc() sebelum masuk innerHTML (cegah XSS)
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
  const rupiah = (v) => 'Rp ' + (Number(v) || 0).toLocaleString('id-ID');
  const parseList = (v) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

  const PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="100%" height="100%" fill="#EBE6D9"/>' +
    '<text x="50%" y="50%" fill="#7A9374" font-family="Georgia,serif" font-size="28" text-anchor="middle">DEINSA</text></svg>'
  );

  const svg = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const icons = {
    heart: svg('<path d="M12 20.5s-7.5-4.7-9.5-9.3C1.2 8 3 4.9 6.3 4.7c2-.1 3.9.9 5.7 3 1.8-2.1 3.7-3.1 5.7-3 3.3.2 5.1 3.3 3.8 6.5-2 4.6-9.5 9.3-9.5 9.3z"/>'),
    bag: svg('<path d="M5.5 8h13l1 12.5h-15z"/><path d="M9 8V6.5a3 3 0 016 0V8"/>'),
    menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
    share: svg('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.6M8.2 13.2l7.6 4.6"/>'),
    chevL: svg('<path d="M15 5l-7 7 7 7"/>'),
    chevR: svg('<path d="M9 5l7 7-7 7"/>'),
  };

  function normalizeProduk(row) {
    const harga = Number(row.Harga) || 0;
    const coret = Number(row.Harga_Coret) || 0;
    return {
      id: String(row.ID_Produk ?? '').trim(),
      nama: String(row.Nama_Produk ?? '').trim(),
      kategori: String(row.Kategori ?? '').trim(),
      harga,
      hargaCoret: coret > harga ? coret : 0,
      stok: Number(row.Stok) || 0,
      deskripsi: String(row.Deskripsi ?? '').trim(),
      gambar: parseList(row.URL_Gambar).filter((u) => /^https?:\/\//i.test(u)),
      ukuran: parseList(row.Ukuran),
      warna: parseList(row.Warna),
      label: String(row.Label ?? '').trim(),
    };
  }

  const diskonPersen = (p) => (p.hargaCoret ? Math.round((1 - p.harga / p.hargaCoret) * 100) : 0);

  function badgeHTML(p) {
    if (p.stok <= 0) return '<span class="badge habis">Habis</span>';
    if (p.hargaCoret) return `<span class="badge diskon">-${diskonPersen(p)}%</span>`;
    if (p.label) return `<span class="badge info">${esc(p.label)}</span>`;
    if (p.stok <= 3) return `<span class="badge info">Sisa ${p.stok}</span>`;
    return '';
  }

  function priceHTML(p) {
    return `<span class="now">${rupiah(p.harga)}</span>` + (p.hargaCoret ? ` <s>${rupiah(p.hargaCoret)}</s>` : '');
  }

  function kartuHTML(p) {
    const fav = !!(window.Wish && window.Wish.has(p.id));
    const img2 = p.gambar[1];
    return `<article class="card${p.stok <= 0 ? ' is-habis' : ''}" tabindex="0" role="button" data-id="${esc(p.id)}" aria-label="Lihat ${esc(p.nama)}">
      <div class="card-media">
        <img class="img1" src="${esc(p.gambar[0] || PLACEHOLDER)}" alt="${esc(p.nama)}" loading="lazy">
        ${img2 ? `<img class="img2" src="${esc(img2)}" alt="" loading="lazy">` : ''}
        ${badgeHTML(p)}
        <button class="heart${fav ? ' on' : ''}" type="button" data-heart="${esc(p.id)}" aria-label="Favorit" aria-pressed="${fav}">${icons.heart}</button>
      </div>
      <div class="card-body">
        <p class="card-cat">${esc(p.kategori)}</p>
        <h3 class="card-title">${esc(p.nama)}</h3>
        <p class="card-price">${priceHTML(p)}</p>
      </div>
    </article>`;
  }

  // Pasang klik kartu + tombol hati pada sebuah kontainer
  function pasangKartu(container, onOpen) {
    container.addEventListener('click', (e) => {
      const h = e.target.closest('[data-heart]');
      if (h) {
        e.stopPropagation();
        const on = window.Wish.toggle(h.dataset.heart);
        h.classList.toggle('on', on);
        h.setAttribute('aria-pressed', on);
        return;
      }
      const c = e.target.closest('.card');
      if (c) onOpen(c.dataset.id);
    });
    container.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('card')) {
        e.preventDefault();
        onOpen(e.target.dataset.id);
      }
    });
  }

  async function fetchJSON(url, options) {
    const res = await fetch(url, options);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  async function ambilProduk() {
    const data = await fetchJSON('/api/produk');
    if (!Array.isArray(data)) throw new Error(data && data.message ? data.message : 'Format data salah');
    return data.map(normalizeProduk).filter((p) => p.id);
  }

  const kirimAdmin = (payload) => fetchJSON('/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const waLink = (text) => `https://wa.me/${cfg().wa || ''}?text=${encodeURIComponent(text)}`;

  // Gambar yang gagal dimuat diganti placeholder (sekali saja, tanpa inline handler)
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && !t.dataset.fb) { t.dataset.fb = '1'; t.src = PLACEHOLDER; }
  }, true);

  window.Deinsa = {
    esc, rupiah, parseList, PLACEHOLDER, icons, normalizeProduk, diskonPersen,
    badgeHTML, priceHTML, kartuHTML, pasangKartu, fetchJSON, ambilProduk, kirimAdmin, waLink,
  };
})();
