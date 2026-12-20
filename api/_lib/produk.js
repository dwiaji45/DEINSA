// Normalisasi baris produk dari Google Sheets (versi server)
const parseList = (v) => String(v ?? '').split(',').map((s) => s.trim()).filter(Boolean);

function normalizeProduk(row) {
  return {
    id: String(row.ID_Produk ?? '').trim(),
    nama: String(row.Nama_Produk ?? '').trim(),
    harga: Number(row.Harga) || 0,
    stok: Number(row.Stok) || 0,
    ukuran: parseList(row.Ukuran),
    warna: parseList(row.Warna),
  };
}

module.exports = { normalizeProduk, parseList };
