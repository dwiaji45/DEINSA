(function () {
  const D = window.Deinsa;
  const C = window.DEINSA_CONFIG;
  const { esc } = D;
  const $ = (id) => document.getElementById(id);

  const kartu = [
    `<div class="info-card"><h3>WhatsApp</h3><p>Chat langsung dengan admin untuk tanya stok, ukuran, dan ongkir.</p>
       <p><b>${esc(C.waTampil)}</b></p>
       <a class="btn btn-wa" href="https://wa.me/${esc(C.wa)}" target="_blank" rel="noopener">Chat Sekarang</a></div>`,
    `<div class="info-card"><h3>Lokasi</h3><p>${esc(C.alamat)}</p>
       ${C.mapsUrl ? `<a class="btn btn-outline" href="${esc(C.mapsUrl)}" target="_blank" rel="noopener">Buka di Maps</a>` : ''}</div>`,
    `<div class="info-card"><h3>Jam Layanan</h3><p>${esc(C.jamBuka)}</p>
       ${C.instagram ? `<a class="btn btn-outline" href="${esc(C.instagram)}" target="_blank" rel="noopener">Instagram</a>` : ''}</div>`,
  ];
  $('kartuKontak').innerHTML = kartu.join('');

  $('formKontak').addEventListener('submit', (e) => {
    e.preventDefault();
    const nama = $('kNama').value.trim();
    const pesan = $('kPesan').value.trim();
    if (!nama || !pesan) return D.toast('Lengkapi nama dan pesan dulu ya');
    window.open(D.waLink(`Halo Admin DEINSA, saya ${nama}.\n\n${pesan}`), '_blank', 'noopener');
  });
})();
