# DEINSA

Katalog busana + dashboard admin. Data tetap di Google Sheets (lewat Google Apps Script), hosting di Vercel.

```
public/
  index.html      katalog, detail produk, keranjang
  admin.html      dashboard admin (/admin)
  css/ js/        style & script bersama
api/
  produk.js       GET  /api/produk  -> daftar produk (cache 60 detik)
  admin.js        POST /api/admin   -> tambah / edit stok / hapus
  _lib/gas.js     pemanggil Google Apps Script
```

## Deploy ke Vercel
1. Upload folder ini ke GitHub, lalu *Import Project* di Vercel (Framework: Other, tanpa build command).
2. Settings > Environment Variables, isi:
   - `GAS_URL` = URL Web App Apps Script (yang berakhiran `/exec`)
   - `ADMIN_PIN` = PIN admin
3. Deploy. Katalog di `/`, admin di `/admin`.

Lokal: `npm i -g vercel`, salin `.env.example` ke `.env.local`, jalankan `vercel dev`.

## Skema kolom Google Sheet
`ID_Produk | Nama_Produk | Kategori | Harga | Stok | URL_Gambar | Deskripsi`
(`URL_Gambar` boleh banyak, pisahkan koma. `Deskripsi` opsional.)

## Catatan Apps Script
- Aksi `tambahProduk` sekarang juga mengirim field `deskripsi`; tambahkan kolom Deskripsi di `appendRow` jika ingin tersimpan.
- Jika GAS masih memeriksa PIN sendiri, nilainya harus sama dengan `ADMIN_PIN`.
