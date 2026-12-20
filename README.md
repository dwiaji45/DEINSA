# DEINSA

Katalog busana + dashboard admin. Data di Google Sheets (lewat Google Apps Script), hosting di Vercel.

```
public/
  index.html      Beranda (hero, diskon, terbaru, cara pesan)
  koleksi.html    Katalog: cari, filter kategori, urutkan, varian, favorit, bagikan
  tentang / bantuan / kontak .html
  admin.html      Dashboard admin (/admin): produk + pesanan
  js/config.js    PENGATURAN TOKO (nomor WA, alamat, jam buka, promo, Instagram)
  js/ css/        script & style
api/
  produk.js       GET  /api/produk   daftar produk (cache 60 detik)
  pesanan.js      POST /api/pesanan  validasi keranjang (harga & stok dari Sheet), catat pesanan
  admin.js        POST /api/admin    tambah/edit/hapus produk, stok, lihat & ubah status pesanan
gas/Code.gs       Kode Google Apps Script (backend Sheets)
```

## Pasang / perbarui
1. **Apps Script**: salin isi `gas/Code.gs` ke editor Apps Script. Tambah *Script property* `ADMIN_PIN` (sama dengan di Vercel). Jalankan `siapkanSheet()` sekali. Lalu *Deploy > Manage deployments > Edit > New version*. URL `/exec` tetap sama.
2. **Vercel** > Settings > Environment Variables: `GAS_URL` dan `ADMIN_PIN`. Push ke GitHub, Vercel deploy otomatis.

## Kolom Sheet "Produk" (urutan bebas, dibaca dari nama header)
`ID_Produk | Nama_Produk | Kategori | Harga | Harga_Coret | Stok | URL_Gambar | Deskripsi | Ukuran | Warna | Label`

- `Harga_Coret` > `Harga` otomatis memunculkan badge diskon.
- `Ukuran` / `Warna`: pisahkan dengan koma. Jika diisi, pelanggan wajib memilih.
- `URL_Gambar`: boleh banyak, pisahkan koma.
- Sheet baru **"Pesanan"** dibuat otomatis oleh `siapkanSheet()`.

## Alur pesanan
Checkout mencatat pesanan berstatus **Baru** lalu membuka WhatsApp dengan nomor pesanan. Stok baru berkurang saat admin mengubah status ke **Dikonfirmasi/Selesai** (sekali saja), dan dikembalikan jika dibatalkan setelahnya.

## Teks yang perlu disesuaikan
Teks contoh (bukan fakta toko): jam buka di `config.js`, cerita brand di `tentang.html`, jawaban FAQ di `bantuan.html`.
