const { SITE_URL, NAMA_TOKO, WA, getProduk, esc, rupiah, urlProduk } = require('../lib/data');
const { halaman } = require('../lib/layout');

module.exports = async (req, res) => {
  const id = String(req.query.id || '').trim();
  try {
    const semua = await getProduk();
    const p = semua.find((x) => x.id === id);

    if (!p) {
      res.setHeader('Cache-Control', 'public, s-maxage=60');
      res.status(404).setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(
        halaman({
          title: `Produk tidak ditemukan | ${NAMA_TOKO}`,
          desc: 'Produk tidak ditemukan.',
          path: '/',
          noindex: true,
          body: '<main class="main-content"><h1>Produk tidak ditemukan</h1><p><a href="/">Kembali ke katalog</a></p></main>',
        })
      );
    }

    const path = urlProduk(p);
    // Jika slug di URL tidak cocok, arahkan ke URL kanonik
    const slugBenar = !req.query.slug || req.query.slug === path.split('/').pop();
    if (!slugBenar) {
      res.setHeader('Location', path);
      return res.status(301).end();
    }

    const desc =
      (p.deskripsi ? p.deskripsi.replace(/\s+/g, ' ').slice(0, 150) + ' ' : '') +
      `${p.nama} ${p.kategori} ${NAMA_TOKO}, ${rupiah(p.harga)}. Pesan via WhatsApp.`;

    const pesan =
      `Halo Admin ${NAMA_TOKO}, saya mau pesan:\n\n*Nama Barang:* ${p.nama}\n*Kode SKU:* ${p.id}\n*Harga:* ${rupiah(p.harga)}\n\nBisa minta form pemesanannya?`;
    const linkWA = `https://api.whatsapp.com/send?phone=${WA}&text=${encodeURIComponent(pesan)}`;

    const jsonld = [
      {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.nama,
        sku: p.id,
        category: p.kategori,
        image: p.gambar,
        description: p.deskripsi || `${p.nama} - ${p.kategori} dari ${NAMA_TOKO}`,
        brand: { '@type': 'Brand', name: NAMA_TOKO },
        offers: {
          '@type': 'Offer',
          url: SITE_URL + path,
          priceCurrency: 'IDR',
          price: p.harga,
          availability: p.stok > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          itemCondition: 'https://schema.org/NewCondition',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Beranda', item: SITE_URL + '/' },
          { '@type': 'ListItem', position: 2, name: p.nama, item: SITE_URL + path },
        ],
      },
    ];

    const thumbs = p.gambar.length > 1
      ? `<div class="thumbs">${p.gambar
          .map((g, i) => `<img src="${esc(g)}" alt="${esc(p.nama)} foto ${i + 1}" width="70" height="70" loading="lazy" data-full="${esc(g)}">`)
          .join('')}</div>`
      : '';

    const body = `<main class="detail">
  <nav class="crumb" aria-label="Breadcrumb"><a href="/">Beranda</a> › ${esc(p.nama)}</nav>
  <div class="detail-grid">
    <div>
      <img id="foto-utama" class="foto-utama" src="${esc(p.gambar[0] || '')}" alt="${esc(p.nama)} - ${esc(p.kategori)}" width="600" height="600" fetchpriority="high">
      ${thumbs}
    </div>
    <div class="detail-info">
      <h1>${esc(p.nama)}</h1>
      <div class="modal-harga">${rupiah(p.harga)}</div>
      <div><span class="modal-badge">Kategori: ${esc(p.kategori)}</span>
      <span class="modal-badge">${p.stok > 0 ? 'Sisa Stok: ' + p.stok + ' pcs' : 'Stok habis'}</span></div>
      <h2>Deskripsi Produk</h2>
      <div class="modal-deskripsi">${esc(p.deskripsi || 'Deskripsi produk belum ditambahkan.')}</div>
      <a class="btn-pesan" href="${linkWA}" target="_blank" rel="noopener">🛒 Beli Sekarang (WhatsApp)</a>
    </div>
  </div>
</main>
<script>
document.querySelectorAll('.thumbs img').forEach(function(t){
  t.addEventListener('click',function(){document.getElementById('foto-utama').src=t.dataset.full;});
});
</script>`;

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=86400');
    res.status(200).send(
      halaman({
        title: `${p.nama} - ${p.kategori} | ${NAMA_TOKO}`,
        desc,
        path,
        ogImage: p.gambar[0],
        jsonld,
        body,
      })
    );
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).send('Halaman sedang tidak tersedia, coba lagi sebentar.');
  }
};
