// Pemanggil Google Apps Script (GAS) dari sisi server.
// URL GAS disimpan di environment variable, tidak pernah dikirim ke browser.
const TIMEOUT_MS = 15000;

function gasUrl() {
  const url = process.env.GAS_URL;
  if (!url) throw new Error('GAS_URL belum diatur di Environment Variables Vercel');
  return url;
}

async function callGas(url, options = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { redirect: 'follow', signal: ctrl.signal, ...options });
    const text = await res.text();
    try {
      return JSON.parse(text);
    } catch {
      throw new Error('Respons GAS bukan JSON (cek deploy "Anyone" dan URL /exec)');
    }
  } finally {
    clearTimeout(timer);
  }
}

module.exports = { gasUrl, callGas };
