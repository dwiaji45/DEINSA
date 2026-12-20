(function () {
  const { esc, rupiah, normalizeProduk, kirimAdmin } = window.Deinsa;
  const PIN_KEY = 'adminPin';
  const $ = (id) => document.getElementById(id);

  const getPin = () => sessionStorage.getItem(PIN_KEY) || '';

  function tampilLogin() {
    $('sectionDashboard').classList.add('hidden');
    $('sectionLogin').classList.remove('hidden');
    $('inputPin').value = '';
  }

  function logout(pesan) {
    sessionStorage.removeItem(PIN_KEY);
    tampilLogin();
    if (pesan) $('loginError').textContent = pesan;
  }

  function tampilDashboard() {
    $('sectionLogin').classList.add('hidden');
    $('sectionDashboard').classList.remove('hidden');
    muatDaftar();
  }

  // Semua aksi admin lewat sini: PIN salah otomatis melempar kembali ke login
  async function aksi(payload) {
    const hasil = await kirimAdmin({ ...payload, pin: getPin() });
    if (hasil.status !== 'Success') {
      const msg = hasil.message || 'Terjadi kesalahan';
      if (/pin/i.test(msg)) logout(msg);
      throw new Error(msg);
    }
    return hasil;
  }

  async function login(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    $('loginError').textContent = '';
    btn.disabled = true;
    sessionStorage.setItem(PIN_KEY, $('inputPin').value);
    try {
      await aksi({ action: 'verify' });
      tampilDashboard();
    } catch (err) {
      sessionStorage.removeItem(PIN_KEY);
      $('loginError').textContent = err.message || 'Gagal masuk';
    } finally { btn.disabled = false; }
  }

  async function muatDaftar() {
    const tbody = $('tabelBody');
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">Sedang menyinkronkan data...</td></tr>';
    try {
      // cache-bust supaya admin selalu melihat data terbaru
      const res = await fetch('/api/produk?fresh=1');
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error(data.message || 'Format data salah');
      const list = data.map(normalizeProduk).filter((p) => p.id);
      tbody.innerHTML = list.length ? list.map((p) => `
        <tr>
          <td><strong>${esc(p.id)}</strong></td>
          <td>${esc(p.nama)}<br><small>${esc(p.kategori)}</small></td>
          <td>${rupiah(p.harga)}</td>
          <td><strong>${p.stok}</strong></td>
          <td>
            <button class="btn-edit" data-act="stok" data-id="${esc(p.id)}" data-stok="${p.stok}">Edit Stok</button>
            <button class="btn-del" data-act="hapus" data-id="${esc(p.id)}">Hapus</button>
          </td>
        </tr>`).join('')
        : '<tr><td colspan="5" style="text-align:center">Belum ada produk di database.</td></tr>';
    } catch (err) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:#c0392b">Gagal memuat data. Periksa koneksi internet Anda.</td></tr>';
    }
  }

  async function tambah(e) {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    const teks = btn.textContent;
    btn.textContent = 'Menyimpan...';
    btn.disabled = true;
    try {
      await aksi({
        action: 'tambahProduk',
        id: $('idProduk').value.trim(),
        nama: $('namaProduk').value.trim(),
        kategori: $('kategoriProduk').value.trim(),
        harga: $('hargaProduk').value,
        stok: $('stokProduk').value,
        gambar: $('gambarProduk').value.trim(),
        deskripsi: $('deskripsiProduk').value.trim(),
      });
      alert('Produk berhasil ditambahkan!');
      e.target.reset();
      muatDaftar();
    } catch (err) {
      alert('Gagal: ' + err.message);
    } finally {
      btn.textContent = teks;
      btn.disabled = false;
    }
  }

  async function editStok(id, lama) {
    const input = prompt(`Berapa sisa stok baru untuk produk ${id}?`, lama);
    if (input === null || input.trim() === '') return;
    const stokBaru = parseInt(input, 10);
    if (!Number.isInteger(stokBaru) || stokBaru < 0) return alert('Stok harus berupa angka 0 atau lebih.');
    try { await aksi({ action: 'editStok', id, stokBaru }); muatDaftar(); }
    catch (err) { alert('Gagal: ' + err.message); }
  }

  async function hapus(id) {
    if (!confirm(`PERINGATAN!\nYakin ingin menghapus produk ${id} dari database?`)) return;
    try { await aksi({ action: 'hapusProduk', id }); muatDaftar(); }
    catch (err) { alert('Gagal: ' + err.message); }
  }

  $('formLogin').addEventListener('submit', login);
  $('formTambah').addEventListener('submit', tambah);
  $('btnLogout').addEventListener('click', () => logout());
  $('btnReload').addEventListener('click', muatDaftar);
  $('tabelBody').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'stok') editStok(b.dataset.id, b.dataset.stok);
    if (b.dataset.act === 'hapus') hapus(b.dataset.id);
  });

  if (getPin()) tampilDashboard();
})();
