const { SITE_URL, NAMA_TOKO, getProduk, esc, rupiah, urlProduk } = require('../lib/data');
const { halaman } = require('../lib/layout');

module.exports = async (req, res) => {
  try {
    const produk = await getProduk();
    const kategori = [...new Set(produk.map((p) => p.kategori).filter(Boolean))];

    const kartu = produk
      .map((p, i) => {
        const habis = p.stok <= 0;
        return `<a class="kartu-produk" href="${urlProduk(p)}" data-cari="${esc((p.nama + ' ' + p.kategori).toLowerCase())}">
  <img src="${esc(p.gambar[0] || '')}" alt="${esc(p.nama)} - ${esc(p.kategori)}" width="240" height="260" ${i < 4 ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">
  <h3>${esc(p.nama)}</h3>
  <p class="kat">${esc(p.kategori)}</p>
  <p class="harga">${rupiah(p.harga)}</p>
  ${habis ? '<span class="habis">Stok habis</span>' : ''}
  <span class="label-klik">Lihat Detail Produk</span>
</a>`;
      })
      .join('\n');

    const desc =
      `${NAMA_TOKO} toko busana online di Yogyakarta. Koleksi pakaian trendi` +
      (kategori.length ? ` (${kategori.slice(0, 4).join(', ')})` : '') +
      '. Pesan mudah lewat WhatsApp.';

    const jsonld = [
      {
        '@context': 'https://schema.org',
        '@type': 'ClothingStore',
        name: NAMA_TOKO,
        url: SITE_URL + '/',
        telephone: '+62816847468',
        address: { '@type': 'PostalAddress', addressLocality: 'Yogyakarta', addressCountry: 'ID' },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        itemListElement: produk.slice(0, 50).map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: SITE_URL + urlProduk(p),
          name: p.nama,
        })),
      },
    ];

    const body = `<main class="main-content">
  <h1 id="katalog">Koleksi Terbaru ${NAMA_TOKO}</h1>
  <input type="search" id="inputCari" placeholder="🔍 Cari nama pakaian atau kategori..." aria-label="Cari produk">
  <div id="katalog-busana">
${kartu || '<p>Belum ada produk.</p>'}
  </div>
  <p id="kosong" style="display:none">Produk tidak ditemukan.</p>
</main>
<script>
(function(){
  var q=document.getElementById('inputCari'),k=document.querySelectorAll('.kartu-produk'),e=document.getElementById('kosong');
  q.addEventListener('input',function(){
    var v=q.value.toLowerCase().trim(),n=0;
    k.forEach(function(c){var ok=c.dataset.cari.indexOf(v)>-1;c.style.display=ok?'':'none';if(ok)n++;});
    e.style.display=n?'none':'block';
  });
})();
</script>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    res.status(200).send(
      halaman({
        title: `${NAMA_TOKO} - Toko Busana Online Yogyakarta | Koleksi Pakaian Trendi`,
        desc,
        path: '/',
        ogImage: produk[0] && produk[0].gambar[0],
        jsonld,
        body,
      })
    );
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).send('Katalog sedang tidak tersedia, coba lagi sebentar.');
  }
};
