const crypto = require('crypto');
const { gasUrl, callGas } = require('./_lib/gas');

const ALLOWED = new Set([
  'verify', 'tambahProduk', 'editProduk', 'editStok', 'hapusProduk', 'getPesanan', 'ubahStatusPesanan',
]);

function samePin(input, expected) {
  const a = crypto.createHash('sha256').update(String(input ?? '')).digest();
  const b = crypto.createHash('sha256').update(String(expected)).digest();
  return crypto.timingSafeEqual(a, b);
}

// POST /api/admin -> semua aksi admin. PIN dicek di sini (ADMIN_PIN) lalu diteruskan ke GAS.
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ status: 'Error', message: 'Method not allowed' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  if (!body || !ALLOWED.has(body.action)) {
    return res.status(400).json({ status: 'Error', message: 'Aksi tidak dikenal' });
  }

  const adminPin = process.env.ADMIN_PIN;
  if (!adminPin) {
    return res.status(500).json({ status: 'Error', message: 'ADMIN_PIN belum diatur di server' });
  }
  if (!samePin(body.pin, adminPin)) {
    return res.status(401).json({ status: 'Error', message: 'PIN salah' });
  }
  if (body.action === 'verify') return res.status(200).json({ status: 'Success' });

  try {
    const hasil = await callGas(gasUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, // hindari preflight CORS di GAS
      body: JSON.stringify(body),
    });
    return res.status(200).json(hasil);
  } catch (err) {
    console.error('[api/admin]', body.action, err.message);
    return res.status(502).json({ status: 'Error', message: 'Gagal menghubungi database' });
  }
};
