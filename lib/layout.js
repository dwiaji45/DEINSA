const { SITE_URL, NAMA_TOKO, WA, esc } = require('./data');

const safeJson = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

function halaman({ title, desc, path, ogImage, jsonld = [], body, noindex = false }) {
  const canonical = SITE_URL + path;
  const ld = jsonld.map((o) => `<script type="application/ld+json">${safeJson(o)}</script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<meta name="robots" content="${noindex ? 'noindex,nofollow' : 'index,follow,max-image-preview:large'}">
<meta name="theme-color" content="#2c3e50">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAMA_TOKO}">
<meta property="og:locale" content="id_ID">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
${ogImage ? `<meta property="og:image" content="${esc(ogImage)}">` : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="/style.css">
${ld}
</head>
<body>
<nav class="navbar">
  <a href="/" class="nav-brand">${NAMA_TOKO}</a>
  <div class="nav-links"><a href="/#katalog">Katalog</a></div>
</nav>
${body}
<footer>
  <div class="footer-content">
    <div>
      <h3>Tentang ${NAMA_TOKO}</h3>
      <p>Toko busana online dengan koleksi pakaian trendi.</p>
    </div>
    <div>
      <h3>Kontak</h3>
      <p>WhatsApp: <a href="https://wa.me/${WA}">0816847468</a><br>📍 Yogyakarta, Indonesia</p>
    </div>
  </div>
</footer>
</body>
</html>`;
}

module.exports = { halaman, safeJson };
