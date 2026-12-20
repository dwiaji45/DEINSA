// Helper bersama untuk katalog & admin
(function () {
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  // Cegah XSS: semua data dari Google Sheets harus lewat sini sebelum masuk innerHTML
  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c]);
  }

  function rupiah(value) {
    return 'Rp ' + (Number(value) || 0).toLocaleString('id-ID');
  }

  // Rapikan 1 baris data dari Sheet agar field-nya selalu aman dipakai
  function normalizeProduk(row) {
    return {
      id: String(row.ID_Produk ?? '').trim(),
      nama: String(row.Nama_Produk ?? '').trim(),
      kategori: String(row.Kategori ?? '').trim(),
      harga: Number(row.Harga) || 0,
      stok: Number(row.Stok) || 0,
      deskripsi: String(row.Deskripsi ?? '').trim(),
      gambar: String(row.URL_Gambar ?? '')
        .split(',')
        .map((u) => u.trim())
        .filter((u) => /^https?:\/\//i.test(u)),
    };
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

  async function kirimAdmin(payload) {
    return fetchJSON('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  }

  window.Deinsa = { esc, rupiah, normalizeProduk, ambilProduk, kirimAdmin };
})();
