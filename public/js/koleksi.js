(function () {
  const D = window.Deinsa;
  const { esc, rupiah, icons: I } = D;
  const $ = (id) => document.getElementById(id);

  const state = { produk: [], q: '', kat: '', fav: false, sort: 'baru' };
  let aktif = null;                       // produk yang sedang dibuka
  let gal = { imgs: [], i: 0 };
  let pilih = { ukuran: '', warna: '' };
  let perluPilih = false;                 // tandai grup varian yang belum dipilih

  const cari = (id) => state.produk.find((p) => p.id === id);

  /* ---------- Daftar produk ---------- */
  function terfilter() {
    const q = state.q.toLowerCase();
    let list = state.produk.filter((p) =>
      (!state.kat || p.kategori === state.kat) &&
      (!state.fav || window.Wish.has(p.id)) &&
      (!q || p.nama.toLowerCase().includes(q) || p.kategori.toLowerCase().includes(q) || p.label.toLowerCase().includes(q)));
    switch (state.sort) {
      case 'murah': list.sort((a, b) => a.harga - b.harga); break;
      case 'mahal': list.sort((a, b) => b.harga - a.harga); break;
      case 'nama': list.sort((a, b) => a.nama.localeCompare(b.nama, 'id')); break;
      default: list = list.reverse();     // terbaru = baris paling bawah di Sheet
    }
    return list;
  }

  function renderChips() {
    const kat = [...new Set(state.produk.map((p) => p.kategori).filter(Boolean))];
    const chip = (label, pressed, attrs) => `<button class="chip" type="button" aria-pressed="${pressed}" ${attrs}>${label}</button>`;
    $('chips').innerHTML =
      chip('Semua', !state.kat && !state.fav, 'data-kat=""') +
      chip('♥ Favorit (' + window.Wish.all().length + ')', state.fav, 'data-fav="1"') +
      kat.map((k) => chip(esc(k), state.kat === k, `data-kat="${esc(k)}"`)).join('');
  }

  function render() {
    renderChips();
    const list = terfilter();
    $('hitung').textContent = list.length + ' produk';
    $('grid').innerHTML = list.length ? list.map(D.kartuHTML).join('')
      : `<p class="status">${state.fav ? 'Belum ada produk favorit. Tekan ikon hati pada produk untuk menyimpannya.' : 'Produk tidak ditemukan.'}</p>`;
    syncUrl();
  }

  function syncUrl(p) {
    const u = new URL(window.location.href);
    const set = (k, v) => (v ? u.searchParams.set(k, v) : u.searchParams.delete(k));
    set('kategori', state.kat);
    set('fav', state.fav ? '1' : '');
    if (p !== undefined) set('p', p);
    window.history.replaceState(null, '', u.pathname + u.search);
  }

  /* ---------- Detail produk ---------- */
  function renderDetail() {
    const p = aktif;
    const habis = p.stok <= 0;
    const imgs = gal.imgs;
    const fav = window.Wish.has(p.id);
    const grup = (key, label, list) => (list.length ? `
      <div class="opt-group${perluPilih && !pilih[key] ? ' need' : ''}">
        <div class="opt-label">${label}${pilih[key] ? ': ' + esc(pilih[key]) : ''}</div>
        <div class="chips">${list.map((v) => `<button type="button" class="chip" data-grp="${key}" data-val="${esc(v)}" aria-pressed="${pilih[key] === v}">${esc(v)}</button>`).join('')}</div>
      </div>` : '');

    $('detailBody').innerHTML = `
      <div class="detail">
        <div>
          <div class="gal-main">
            <img src="${esc(imgs[gal.i])}" alt="${esc(p.nama)} foto ${gal.i + 1}">
            ${imgs.length > 1 ? `<button class="gal-nav prev" type="button" data-nav="-1" aria-label="Foto sebelumnya">${I.chevL}</button>
            <button class="gal-nav next" type="button" data-nav="1" aria-label="Foto berikutnya">${I.chevR}</button>` : ''}
          </div>
          ${imgs.length > 1 ? `<div class="gal-thumbs">${imgs.map((u, n) => `<button class="thumb${n === gal.i ? ' on' : ''}" type="button" data-go="${n}" aria-label="Foto ${n + 1}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>` : ''}
        </div>
        <div class="info">
          <p class="eyebrow" style="margin:0">${esc(p.kategori)}</p>
          <h3>${esc(p.nama)}</h3>
          <div class="m-price">${D.priceHTML(p)}${p.hargaCoret ? `<span class="pct">-${D.diskonPersen(p)}%</span>` : ''}</div>
          <div class="tags">
            ${p.label ? `<span class="tag">${esc(p.label)}</span>` : ''}
            <span class="tag${habis ? ' warn' : ''}">${habis ? 'Stok habis' : 'Stok: ' + p.stok + ' pcs'}</span>
          </div>
          ${grup('ukuran', 'Ukuran', p.ukuran)}
          ${grup('warna', 'Warna', p.warna)}
          <div class="m-desc">${esc(p.deskripsi || 'Deskripsi produk belum ditambahkan.')}</div>
          <div class="m-actions">
            <button class="btn btn-primary" type="button" data-act="cart" ${habis ? 'disabled' : ''}>Tambah ke Keranjang</button>
            <button class="btn btn-wa" type="button" data-act="wa" ${habis ? 'disabled' : ''}>Beli via WhatsApp</button>
            <button class="tool-btn${fav ? ' on' : ''}" type="button" data-act="fav" aria-label="Favorit" aria-pressed="${fav}">${I.heart}</button>
            <button class="tool-btn" type="button" data-act="share" aria-label="Bagikan">${I.share}</button>
          </div>
        </div>
      </div>`;
  }

  function bukaDetail(id) {
    const p = cari(id);
    if (!p) return;
    aktif = p;
    gal = { imgs: p.gambar.length ? p.gambar : [D.PLACEHOLDER], i: 0 };
    perluPilih = false;
    pilih = { ukuran: p.ukuran.length === 1 ? p.ukuran[0] : '', warna: p.warna.length === 1 ? p.warna[0] : '' };
    renderDetail();
    D.openModal('modalDetail');
    syncUrl(id);
  }

  function varianLengkap() {
    if ((aktif.ukuran.length && !pilih.ukuran) || (aktif.warna.length && !pilih.warna)) {
      perluPilih = true;
      renderDetail();
      D.toast('Pilih ' + (aktif.ukuran.length && !pilih.ukuran ? 'ukuran' : 'warna') + ' dulu ya');
      return false;
    }
    return true;
  }

  function aksiDetail(act) {
    const p = aktif;
    if (act === 'fav') { window.Wish.toggle(p.id); renderDetail(); return; }
    if (act === 'share') {
      const url = window.location.origin + '/koleksi?p=' + encodeURIComponent(p.id);
      if (navigator.share) navigator.share({ title: p.nama, text: p.nama + ' di DEINSA', url }).catch(() => {});
      else window.open(D.waLink(`Lihat ${p.nama} di DEINSA: ${url}`), '_blank', 'noopener');
      return;
    }
    if (!varianLengkap()) return;
    const barisVarian = (pilih.ukuran ? `*Ukuran:* ${pilih.ukuran}\n` : '') + (pilih.warna ? `*Warna:* ${pilih.warna}\n` : '');
    if (act === 'cart') {
      const r = window.Cart.add({ id: p.id, nama: p.nama, harga: p.harga, gambar: p.gambar[0] || '', stok: p.stok, ukuran: pilih.ukuran, warna: pilih.warna });
      D.toast(r.msg);
    } else if (act === 'wa') {
      window.open(D.waLink(
        `Halo Admin DEINSA, saya mau pesan:\n\n*Nama Barang:* ${p.nama}\n*Kode SKU:* ${p.id}\n${barisVarian}` +
        `*Harga:* ${rupiah(p.harga)}\n\nBisa minta form pemesanannya?`), '_blank', 'noopener');
    }
  }

  /* ---------- Event ---------- */
  function pasang() {
    D.pasangKartu($('grid'), bukaDetail);

    $('cari').addEventListener('input', (e) => { state.q = e.target.value.trim(); render(); });
    $('urut').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
    $('chips').addEventListener('click', (e) => {
      const b = e.target.closest('.chip');
      if (!b) return;
      if (b.dataset.fav) { state.fav = !state.fav; state.kat = ''; }
      else { state.kat = b.dataset.kat; state.fav = false; }
      render();
    });

    $('detailBody').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-grp]');
      if (chip) { pilih[chip.dataset.grp] = pilih[chip.dataset.grp] === chip.dataset.val ? '' : chip.dataset.val; renderDetail(); return; }
      const go = e.target.closest('[data-go]');
      if (go) { gal.i = Number(go.dataset.go); renderDetail(); return; }
      const nav = e.target.closest('[data-nav]');
      if (nav) { gal.i = (gal.i + Number(nav.dataset.nav) + gal.imgs.length) % gal.imgs.length; renderDetail(); return; }
      const act = e.target.closest('[data-act]');
      if (act) aksiDetail(act.dataset.act);
    });

    document.addEventListener('keydown', (e) => {
      if ($('modalDetail').classList.contains('hidden') || gal.imgs.length < 2) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        gal.i = (gal.i + (e.key === 'ArrowRight' ? 1 : -1) + gal.imgs.length) % gal.imgs.length;
        renderDetail();
      }
    });

    window.addEventListener('deinsa:modalclose', (e) => { if (e.detail === 'modalDetail') { aktif = null; syncUrl(''); } });
    window.addEventListener('deinsa:update', () => {
      if (!state.produk.length) return;
      if (state.fav) render(); else renderChips();
    });
  }

  async function init() {
    pasang();
    const params = new URLSearchParams(window.location.search);
    state.fav = params.get('fav') === '1';
    state.kat = params.get('kategori') || '';
    $('grid').innerHTML = '<div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div>';
    try {
      state.produk = await D.ambilProduk();
      if (state.kat && !state.produk.some((p) => p.kategori === state.kat)) state.kat = '';
      render();
      const p = params.get('p');
      if (p) bukaDetail(p);
    } catch (err) {
      console.error(err);
      $('grid').innerHTML = '<p class="status">Gagal memuat katalog. Coba muat ulang halaman.</p>';
    }
  }
  init();
})();
