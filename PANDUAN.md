# Panduan DEINSA: Foto ke GitHub + SEO

## Cara kerja
- Admin pilih foto -> browser kecilkan (maks 1400px, JPEG) -> kirim ke GAS (cek PIN) -> GAS simpan ke repo GitHub foto -> URL jsDelivr disimpan di Google Sheet.
- Token GitHub hanya ada di Script Properties GAS, tidak pernah ada di browser.
- Katalog (`/`) dan halaman produk (`/produk/ID/nama-produk`) dirender di server Vercel dengan HTML lengkap, jadi Google langsung membaca isinya. Hasil di-cache 5 menit.
- Otomatis ada: `sitemap.xml`, `robots.txt`, judul/deskripsi unik per produk, data terstruktur Product (harga, stok), Open Graph.

## Langkah setup (urut)
1. **Repo foto**: buat repo GitHub PUBLIK terpisah, mis. `deinsa-foto` (terpisah agar setiap upload tidak memicu deploy ulang Vercel). Isi dengan README apa saja.
2. **Token**: GitHub > Settings > Developer settings > Fine-grained tokens. Repository: hanya `deinsa-foto`. Permission: Contents = Read and write.
3. **GAS**: isi Script Properties dan tempel kode dari `gas/UploadFoto.gs` (instruksi ada di komentar atas file). Deploy ulang sebagai **New version**.
4. **Repo web**: push isi folder ini (kecuali `gas/`, boleh tetap) ke repo web Anda yang tersambung ke Vercel.
   - `public/admin.html` menggantikan dashboard lama (alamat: `/admin`).
   - Katalog lama `index.html` HAPUS dari root, karena `/` sekarang dilayani `api/katalog.js`.
5. **Vercel > Settings > Environment Variables**: `SITE_URL` = alamat final, mis. `https://deinsa.com` (tanpa garis miring akhir). Redeploy.
6. **Google Search Console**: tambah properti situs, verifikasi, lalu Sitemaps > kirim `sitemap.xml`. Klik "Request indexing" untuk beranda.
7. **Google Business Profile** (gratis): daftarkan toko di Yogyakarta + link website. Ini yang paling menolong muncul di pencarian lokal / Maps.

## Tips agar mudah ditemukan
- Isi **Deskripsi** tiap produk (bahan, ukuran, warna). Halaman tanpa teks sulit naik.
- Nama produk yang dicari orang: "Kemeja Flanel Pria Lengan Panjang", bukan "Kemeja 1".
- Pakai domain sendiri (`.com` / `.id`) daripada `.vercel.app`.
- Bagikan link produk di Instagram/TikTok/WhatsApp Status; backlink membantu.
- Hasil Google butuh hitungan hari sampai minggu.

## Catatan keamanan
- PIN admin masih dicek di GAS; ganti PIN secara berkala dan jangan bagikan link `/admin`.
- URL GAS sudah tertulis di kode publik. Pastikan semua aksi tulis di GAS memeriksa PIN (aksi baca `getProduk` memang publik).
