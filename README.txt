SIJAGA BMN v2 – APLIKASI WEB (PWA) KANIM JAKARTA BARAT

ISI FOLDER
index.html, style.css, app.js, data.js  : aplikasi
manifest.webmanifest, sw.js             : agar bisa dipasang seperti APK & jalan offline
vendor/xlsx.full.min.js                 : pustaka Excel (tersimpan lokal, tanpa internet)
assets/                                 : logo, sampul, ikon

CARA PAKAI DI HP (SEPERTI APK)
1. Unggah SELURUH isi folder ke hosting HTTPS (mis. GitHub Pages: root repository).
2. Buka alamatnya di Chrome Android → menu ⋮ → "Pasang aplikasi" / "Tambahkan ke layar utama".
   (Tombol "Pasang Aplikasi" juga muncul di sidebar pada komputer.)
3. Untuk APK sungguhan (.apk): masukkan URL hosting ke https://www.pwabuilder.com lalu pilih Android.

CARA PAKAI DI KOMPUTER (tanpa hosting)
Buka index.html di Chrome. Semua fitur jalan, hanya mode offline/pasang aplikasi yang butuh HTTPS.

FITUR
- Login 2 akun (admin bisa hapus data; petugas tidak).
- Tambah/UBAH aset, foto otomatis dikompres, filter & pencarian.
- Input pemeliharaan & kerusakan: kode aset dipilih dari daftar, bidang terisi otomatis, kondisi aset ikut berubah.
- Kalender pemeliharaan, riwayat aktivitas.
- Menu "Excel & Data": unduh Excel semua data, impor aset massal dari Excel/CSV, cadangan & pemulihan JSON.

CATATAN
- Data tersimpan di browser perangkat (tidak tersinkron antar pengguna). Untuk multiuser perlu database/backend.
- Akun demo hanya contoh, bukan keamanan produksi. Ganti sebelum dipakai data BMN resmi.
- Bukan integrasi SIMAN. Jangan unggah data/foto internal ke repository publik tanpa izin.
- Ekspor Excel/cadangan secara berkala.
