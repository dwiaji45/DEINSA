const crypto = require('crypto');
const { gasUrl, callGas } = require('./_lib/gas');
const { normalizeProduk } = require('./_lib/produk');

const bersih = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);

function buatIdPesanan() {
  const wib = new Date(Date.now() + 7 * 3600 * 1000);               // WIB
  const tgl = wib.toISOString().slice(2, 10).replace(/-/g, '');     // yymmdd
  return `DSN${tgl}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

const tolak = (res, message) => res.status(400).json({ status: 'Error', message });

// POST /api/pesanan -> validasi keranjang terhadap data Sheet (harga & stok dari server), lalu catat pesanan
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ status: 'Error', message: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || !Array.isArray(body.items)) return tolak(res, 'Data pesanan tidak valid');

  const nama = bersih(body.nama, 60);
  const hp = bersih(body.hp, 20).replace(/[^\d+\s-]/g, '');
  const catatan = bersih(body.catatan, 300);
  if (!nama) return tolak(res, 'Nama wajib diisi');
  if (body.items.length < 1 || body.items.length > 30) return tolak(res, 'Jumlah item tidak valid');

  const pin = process.env.ADMIN_PIN;
  if (!pin) return res.status(500).json({ status: 'Error', message: 'ADMIN_PIN belum diatur di server' });

  try {
    const sheet = await callGas(`${gasUrl()}?action=getProduk`);
    if (!Array.isArray(sheet)) throw new Error('Data produk tidak valid');
    const produk = new Map(sheet.map(normalizeProduk).map((p) => [p.id, p]));

    const items = [];
    const perProduk = new Map();
    for (const it of body.items) {
      const p = produk.get(String(it && it.id));
      const qty = Math.floor(Number(it && it.qty));
      if (!p) return tolak(res, 'Ada produk yang sudah tidak tersedia, muat ulang halaman');
      if (!Number.isInteger(qty) || qty < 1 || qty > 20) return tolak(res, 'Jumlah tidak valid untuk ' + p.nama);

      const ukuran = bersih(it.ukuran, 30);
      const warna = bersih(it.warna, 30);
      if (p.ukuran.length && !p.ukuran.includes(ukuran)) return tolak(res, 'Pilih ukuran untuk ' + p.nama);
      if (p.warna.length && !p.warna.includes(warna)) return tolak(res, 'Pilih warna untuk ' + p.nama);

      const total = (perProduk.get(p.id) || 0) + qty;
      perProduk.set(p.id, total);
      if (total > p.stok) return tolak(res, `Stok ${p.nama} tidak cukup (tersisa ${p.stok})`);

      items.push({
        id: p.id, nama: p.nama, harga: p.harga, qty,
        ukuran: p.ukuran.length ? ukuran : '',
        warna: p.warna.length ? warna : '',
      });
    }

    const total = items.reduce((n, x) => n + x.harga * x.qty, 0);
    const orderId = buatIdPesanan();
    const hasil = await callGas(gasUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action: 'catatPesanan', pin, orderId, nama, hp, catatan, total, items }),
    });
    if (hasil.status !== 'Success') throw new Error(hasil.message || 'GAS menolak pesanan');

    return res.status(200).json({ status: 'Success', orderId, total, items });
  } catch (err) {
    console.error('[api/pesanan]', err.message);
    return res.status(502).json({ status: 'Error', message: 'Gagal mencatat pesanan' });
  }
};
