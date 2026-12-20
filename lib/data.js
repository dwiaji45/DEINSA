// Data & helper bersama (dipakai semua fungsi di /api)
const GAS_URL =
  process.env.GAS_URL ||
  'https://script.google.com/macros/s/AKfycbzVUGRXk3b-JEBc86Gu_BZ4oep1CR6dMcISknFtSYrNJCMadYvGenMq-ZJPAlqFa73fLQ/exec';

// Set SITE_URL di Vercel (mis. https://deinsa.com). Jika kosong, pakai domain produksi Vercel.
const SITE_URL = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? 'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL
    : 'http://localhost:3000')
).replace(/\/$/, '');

const WA = '62816847468';
const NAMA_TOKO = 'DEINSA';

function normalize(p) {
  return {
    id: String(p.ID_Produk || '').trim(),
    nama: String(p.Nama_Produk || '').trim(),
    kategori: String(p.Kategori || '').trim(),
    harga: Number(p.Harga) || 0,
    stok: Number(p.Stok) || 0,
    gambar: String(p.URL_Gambar || '').split(',').map((s) => s.trim()).filter(Boolean),
    deskripsi: String(p.Deskripsi || '').trim(),
  };
}

async function getProduk() {
  const r = await fetch(`${GAS_URL}?action=getProduk`, { redirect: 'follow' });
  if (!r.ok) throw new Error('GAS ' + r.status);
  const data = await r.json();
  if (!Array.isArray(data)) throw new Error('Format data tidak valid');
  return data.map(normalize).filter((p) => p.id && p.nama);
}

const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const rupiah = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');

const slug = (s) =>
  String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);

const urlProduk = (p) => `/produk/${encodeURIComponent(p.id)}/${slug(p.nama)}`;

module.exports = { GAS_URL, SITE_URL, WA, NAMA_TOKO, getProduk, esc, rupiah, slug, urlProduk };
