(function () {
  const { esc, rupiah, normalizeProduk, kirimAdmin, PLACEHOLDER } = window.Deinsa;
  const PIN_KEY = 'adminPin';
  const STATUS = ['Baru', 'Dikonfirmasi', 'Selesai', 'Batal'];
  const $ = (id) => document.getElementById(id);

  let produk = [];
  let editId = null;

  const getPin = () => sessionStorage.getItem(PIN_KEY) || '';
  const waNomor = (hp) => { let d = String(hp).replace(/\D/g, ''); if (d.startsWith('0')) d = '62' + d.slice(1); return d; };

  /* ---------- Sesi ---------- */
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
    muatProduk();
    muatPesanan();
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
    try { await aksi({ action: 'verify' }); tampilDashboard(); }
    catch (err) { sessionStorage.removeItem(PIN_KEY); $('loginError').textContent = err.message || 'Gagal masuk'; }
    finally { btn.disabled = false; }
  }

  /* ---------- Produk ---------- */
  function renderProduk() {
    const q = $('cariAdmin').value.trim().toLowerCase();
    const list = produk.filter((p) => !q || [p.id, p.nama, p.kategori].some((s) => s.toLowerCase().includes(q)));
    $('tabelProduk').innerHTML = list.length ? list.map((p) => `
      <tr>
        <td><img class="thumb-s" src="${esc(p.gambar[0] || PLACEHOLDER)}" alt=""></td>
        <td><strong>${esc(p.id)}</strong><br>${esc(p.nama)}<br><small>${esc(p.kategori)}</small>
          ${p.label ? `<span class="tagx">${esc(p.label)}</span>` : ''}
          ${p.ukuran.length ? `<br><small>Ukuran: ${esc(p.ukuran.join(', '))}</small>` : ''}
          ${p.warna.length ? `<br><small>Warna: ${esc(p.warna.join(', '))}</small>` : ''}</td>
        <td>${rupiah(p.harga)}${p.hargaCoret ? `<span class="coret">${rupiah(p.hargaCoret)}</span>` : ''}</td>
        <td><strong class="${p.stok <= 3 ? 'stok-low' : ''}">${p.stok}</strong></td>
        <td>
          <button class="btn-edit" data-act="edit" data-id="${esc(p.id)}">Edit</button>
          <button class="btn-stok" data-act="stok" data-id="${esc(p.id)}">Stok</button>
          <button class="btn-del" data-act="hapus" data-id="${esc(p.id)}">Hapus</button>
        </td>
      </tr>`).join('')
      : `<tr><td colspan="5" style="text-align:center">${produk.length ? 'Tidak ada yang cocok.' : 'Belum ada produk di database.'}</td></tr>`;
  }

  async function muatProduk() {
    $('tabelProduk').innerHTML = '<tr><td colspan="5" style="text-align:center">Sedang menyinkronkan data...</td></tr>';
    try {
      const res = await fetch('/api/produk?fresh=1');
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error(data.message || 'Format data salah');
      produk = data.map(normalizeProduk).filter((p) => p.id);
      renderProduk();
    } catch (err) {
      $('tabelProduk').innerHTML = '<tr><td colspan="5" style="text-align:center;color:#c0392b">Gagal memuat data. Periksa koneksi internet Anda.</td></tr>';
    }
  }

  function resetForm() {
    editId = null;
    $('formProduk').reset();
    $('idProduk').readOnly = false;
    $('formJudul').textContent = '+ Tambah Produk Baru';
    $('btnSimpan').textContent = 'Simpan Produk ke Database';
    $('btnBatal').classList.add('hidden');
  }

  function mulaiEdit(id) {
    const p = produk.find((x) => x.id === id);
    if (!p) return;
    editId = id;
    $('idProduk').value = p.id; $('idProduk').readOnly = true;
    $('namaProduk').value = p.nama;
    $('kategoriProduk').value = p.kategori;
    $('stokProduk').value = p.stok;
    $('hargaProduk').value = p.harga;
    $('coretProduk').value = p.hargaCoret || '';
    $('gambarProduk').value = p.gambar.join(', ');
    $('ukuranProduk').value = p.ukuran.join(', ');
    $('warnaProduk').value = p.warna.join(', ');
    $('labelProduk').value = p.label;
    $('deskripsiProduk').value = p.deskripsi;
    $('formJudul').textContent = 'Edit Produk: ' + p.id;
    $('btnSimpan').textContent = 'Simpan Perubahan';
    $('btnBatal').classList.remove('hidden');
    $('formProduk').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function simpanProduk(e) {
    e.preventDefault();
    const btn = $('btnSimpan');
    const teks = btn.textContent;
    btn.textContent = 'Menyimpan...';
    btn.disabled = true;
    try {
      await aksi({
        action: editId ? 'editProduk' : 'tambahProduk',
        id: $('idProduk').value.trim(),
        nama: $('namaProduk').value.trim(),
        kategori: $('kategoriProduk').value.trim(),
        harga: $('hargaProduk').value,
        hargaCoret: $('coretProduk').value,
        stok: $('stokProduk').value,
        gambar: $('gambarProduk').value.trim(),
        ukuran: $('ukuranProduk').value.trim(),
        warna: $('warnaProduk').value.trim(),
        label: $('labelProduk').value.trim(),
        deskripsi: $('deskripsiProduk').value.trim(),
      });
      alert(editId ? 'Perubahan tersimpan!' : 'Produk berhasil ditambahkan!');
      resetForm();
      muatProduk();
    } catch (err) {
      alert('Gagal: ' + err.message);
      btn.textContent = teks;
    } finally { btn.disabled = false; }
  }

  async function editStok(id) {
    const p = produk.find((x) => x.id === id);
    const input = prompt(`Berapa sisa stok baru untuk produk ${id}?`, p ? p.stok : '');
    if (input === null || input.trim() === '') return;
    const stokBaru = parseInt(input, 10);
    if (!Number.isInteger(stokBaru) || stokBaru < 0) return alert('Stok harus berupa angka 0 atau lebih.');
    try { await aksi({ action: 'editStok', id, stokBaru }); muatProduk(); }
    catch (err) { alert('Gagal: ' + err.message); }
  }

  async function hapus(id) {
    if (!confirm(`PERINGATAN!\nYakin ingin menghapus produk ${id} dari database?`)) return;
    try { await aksi({ action: 'hapusProduk', id }); if (editId === id) resetForm(); muatProduk(); }
    catch (err) { alert('Gagal: ' + err.message); }
  }

  /* ---------- Pesanan ---------- */
  async function muatPesanan() {
    const tb = $('tabelPesanan');
    tb.innerHTML = '<tr><td colspan="5" style="text-align:center">Memuat pesanan...</td></tr>';
    try {
      const hasil = await aksi({ action: 'getPesanan' });
      const list = Array.isArray(hasil.data) ? hasil.data : [];
      const baru = list.filter((o) => o.status === 'Baru').length;
      $('pillBaru').textContent = baru;
      $('pillBaru').classList.toggle('hidden', !baru);

      tb.innerHTML = list.length ? list.map((o) => `
        <tr>
          <td><strong>${esc(o.id)}</strong><br><small>${esc(o.waktu)}</small></td>
          <td>${esc(o.nama)}${o.hp ? `<br><a href="https://wa.me/${esc(waNomor(o.hp))}" target="_blank" rel="noopener">${esc(o.hp)}</a>` : ''}
            ${o.catatan ? `<br><small>Catatan: ${esc(o.catatan)}</small>` : ''}</td>
          <td><ul class="items-list">${(o.items || []).map((x) =>
            `<li>${esc(x.qty)}× ${esc(x.nama)}${x.ukuran || x.warna ? ` <small>(${esc([x.ukuran, x.warna].filter(Boolean).join(', '))})</small>` : ''}</li>`).join('')}</ul></td>
          <td><strong>${rupiah(o.total)}</strong></td>
          <td><select class="status-sel st-${esc(o.status)}" data-order="${esc(o.id)}" data-prev="${esc(o.status)}">
            ${STATUS.map((s) => `<option${s === o.status ? ' selected' : ''}>${s}</option>`).join('')}</select></td>
        </tr>`).join('')
        : '<tr><td colspan="5" style="text-align:center">Belum ada pesanan.</td></tr>';
    } catch (err) {
      tb.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#c0392b">Gagal memuat pesanan: ${esc(err.message)}<br><small>Pastikan kode GAS terbaru sudah dipasang.</small></td></tr>`;
    }
  }

  async function ubahStatus(sel) {
    const status = sel.value;
    const prev = sel.dataset.prev;
    const catatan = status === 'Dikonfirmasi' || status === 'Selesai' ? '\nStok produk akan dikurangi (sekali saja).'
      : status === 'Batal' ? '\nJika stok sudah dikurangi, stok akan dikembalikan.' : '';
    if (!confirm(`Ubah status pesanan ${sel.dataset.order} menjadi "${status}"?${catatan}`)) { sel.value = prev; return; }
    try { await aksi({ action: 'ubahStatusPesanan', orderId: sel.dataset.order, status }); }
    catch (err) { alert('Gagal: ' + err.message); }
    muatPesanan();
    muatProduk();
  }

  /* ---------- Event ---------- */
  function pindahTab(nama) {
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === nama));
    $('tabProduk').classList.toggle('hidden', nama !== 'produk');
    $('tabPesanan').classList.toggle('hidden', nama !== 'pesanan');
  }

  $('formLogin').addEventListener('submit', login);
  $('formProduk').addEventListener('submit', simpanProduk);
  $('btnBatal').addEventListener('click', resetForm);
  $('btnLogout').addEventListener('click', () => logout());
  $('btnReload').addEventListener('click', muatProduk);
  $('btnReloadPesanan').addEventListener('click', muatPesanan);
  $('cariAdmin').addEventListener('input', renderProduk);
  document.querySelector('.tabs').addEventListener('click', (e) => {
    const t = e.target.closest('.tab');
    if (t) pindahTab(t.dataset.tab);
  });
  $('tabelProduk').addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'edit') mulaiEdit(b.dataset.id);
    if (b.dataset.act === 'stok') editStok(b.dataset.id);
    if (b.dataset.act === 'hapus') hapus(b.dataset.id);
  });
  $('tabelPesanan').addEventListener('change', (e) => { if (e.target.matches('[data-order]')) ubahStatus(e.target); });

  if (getPin()) tampilDashboard();
})();
