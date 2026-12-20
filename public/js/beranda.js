(function () {
  const D = window.Deinsa;
  const { esc } = D;
  const $ = (id) => document.getElementById(id);

  const bukaProduk = (id) => { window.location.href = '/koleksi?p=' + encodeURIComponent(id); };

  function isiGrid(el, list) {
    el.innerHTML = list.map(D.kartuHTML).join('');
  }

  function render(produk) {
    // Hero: tiga foto produk pertama yang punya gambar
    const foto = produk.filter((p) => p.gambar[0]).slice(0, 2);
    if (foto[0]) $('heroA').innerHTML = `<img src="${esc(foto[0].gambar[0])}" alt="${esc(foto[0].nama)}">`;
    if (foto[1]) $('heroB').innerHTML = `<img src="${esc(foto[1].gambar[0])}" alt="${esc(foto[1].nama)}">`;

    // Diskon
    const diskon = produk.filter((p) => p.hargaCoret && p.stok > 0).slice(0, 4);
    if (diskon.length) { isiGrid($('gridDiskon'), diskon); $('secDiskon').classList.remove('hidden'); }

    // Terbaru = baris paling bawah di Sheet
    isiGrid($('gridBaru'), produk.slice().reverse().slice(0, 8));

    // Kategori
    const kat = [...new Set(produk.map((p) => p.kategori).filter(Boolean))];
    if (kat.length) {
      $('chipKategori').innerHTML = kat.map((k) => `<a class="chip" href="/koleksi?kategori=${encodeURIComponent(k)}" style="text-decoration:none" aria-pressed="false">${esc(k)}</a>`).join('');
      $('secKategori').classList.remove('hidden');
    }
  }

  async function init() {
    ['gridBaru', 'gridDiskon'].forEach((id) => pasang($(id)));
    try {
      const produk = await D.ambilProduk();
      if (!produk.length) { $('gridBaru').innerHTML = '<p class="status">Produk akan segera hadir.</p>'; return; }
      render(produk);
    } catch (err) {
      console.error(err);
      $('gridBaru').innerHTML = '<p class="status">Gagal memuat produk. Coba muat ulang halaman.</p>';
    }
  }
  function pasang(el) { D.pasangKartu(el, bukaProduk); }
  init();
})();
