const { gasUrl, callGas } = require('./_lib/gas');

// GET /api/produk -> daftar produk dari Google Sheets (di-cache di CDN Vercel)
module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ status: 'Error', message: 'Method not allowed' });
  }
  try {
    const data = await callGas(`${gasUrl()}?action=getProduk`);
    // ?fresh=1 dipakai dashboard admin agar tidak melihat data lama
    res.setHeader(
      'Cache-Control',
      req.query && req.query.fresh ? 'no-store' : 's-maxage=60, stale-while-revalidate=300'
    );
    return res.status(200).json(data);
  } catch (err) {
    console.error('[api/produk]', err.message);
    return res.status(502).json({ status: 'Error', message: 'Gagal mengambil data produk' });
  }
};
