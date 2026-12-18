# Cloud Upload

Aplikasi web statis untuk mengunggah foto langsung ke akun MEGA, tanpa backend.

## GitHub Pages

Workflow `.github/workflows/pages.yml` menerbitkan isi folder `www/` ke GitHub Pages setiap ada push ke branch `main`.

1. Buat repository GitHub dan push project ini ke branch `main`.
2. Di **Settings → Pages**, pilih **GitHub Actions** sebagai sumber deployment.
3. Tunggu workflow **Deploy GitHub Pages** selesai; URL situs akan muncul di halaman Pages atau pada hasil workflow.

GitHub Pages dapat meng-host aplikasi ini sepenuhnya; backend Node.js tidak diperlukan untuk unggah ke MEGA. Koneksi MEGA memakai SDK JavaScript MEGA tidak resmi (`megajs`) yang dimuat dari jsDelivr saat pengguna menghubungkan akun, sehingga koneksi internet diperlukan.

## MEGA dan privasi

Pilih **Hubungkan**, lalu masukkan email dan kata sandi akun MEGA. Kata sandi tidak disimpan. Opsi **Ingat sesi di perangkat ini** menyimpan token sesi MEGA di local storage agar akun dapat dipulihkan tanpa login ulang setiap kali aplikasi dibuka. Token ini setara kredensial login: aktifkan hanya di perangkat pribadi, jangan di komputer bersama. Foto diunggah ke root Cloud Drive MEGA.

Gunakan aplikasi melalui HTTPS. Tinjau ketentuan layanan MEGA sebelum menggunakan SDK tidak resmi; penggunaan SDK ini tidak menjamin akun bebas dari pembatasan MEGA. Akun dengan autentikasi dua faktor mungkin memerlukan alur tambahan yang belum tersedia di antarmuka.

## Menjalankan lokal

Dengan Node.js terpasang, jalankan `npm start`, lalu buka `http://127.0.0.1:3000`. Server lokal hanya menyajikan file statis dan tidak diperlukan untuk GitHub Pages.

## Android

Setelah memasang Node.js, Java, Android SDK, dan Android command-line tools:

1. `npm install`
2. `npm run android:add`
3. Buka proyek Android di Android Studio dan build APK.

MEGA SDK dimuat dari internet saat pengguna menghubungkan akun. Pastikan WebView mengizinkan koneksi jaringan HTTPS.
