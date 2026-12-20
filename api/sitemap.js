const { SITE_URL, getProduk, esc, urlProduk } = require('../lib/data');

module.exports = async (req, res) => {
  try {
    const produk = await getProduk();
    const hari = new Date().toISOString().slice(0, 10);
    const item = (loc, prio) =>
      `  <url><loc>${esc(SITE_URL + loc)}</loc><lastmod>${hari}</lastmod><priority>${prio}</priority></url>`;
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      [item('/', '1.0'), ...produk.map((p) => item(urlProduk(p), '0.8'))].join('\n') +
      `\n</urlset>`;
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(xml);
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(503).send('Sitemap belum tersedia');
  }
};
