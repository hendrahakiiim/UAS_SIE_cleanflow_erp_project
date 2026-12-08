CLEANFLOW ERP - LAUNDRY BERSIH SEJAHTERA

STRUKTUR FILE
- index.html   : halaman dan struktur tampilan
- style.css    : seluruh CSS/tampilan
- app.js       : navigasi, login demo, modul ERP, dan komunikasi API
- api.php      : endpoint untuk membaca/menyimpan data ke MySQL
- database.sql : membuat database dan tabel penyimpanan

CARA MENJALANKAN (XAMPP)
1. Salin folder cleanflow_erp_project ke C:\xampp\htdocs\
2. Jalankan Apache dan MySQL dari XAMPP.
3. Buka phpMyAdmin: http://localhost/phpmyadmin
4. Import file database.sql.
5. Jika username/password MySQL berbeda, ubah konfigurasi di bagian atas api.php.
6. Buka: http://localhost/cleanflow_erp_project/

AKUN DEMO
Owner : owner / Owner#2026
Kasir : kasir / Kasir#2026

CATATAN
Versi ini mempertahankan modul dan tampilan dari file HTML yang diberikan.
Data ERP disimpan melalui API ke tabel app_state sebagai JSON agar pemisahan
lima file tetap sederhana. Untuk produksi, autentikasi dan hak akses perlu
dipindahkan sepenuhnya ke server (password di-hash, session PHP, validasi role
di setiap endpoint, dan HTTPS). Login versi demo ini masih mengikuti alur
JavaScript asli sehingga jangan dipakai untuk data operasional sungguhan.
