# Bu Jamilah Jahit — Sistem Reservasi & Manajemen Jahit

Aplikasi web operasional responsif (**mobile-first** & **desktop**) untuk usaha jahit **Bu Jamilah Jahit**, berjalan langsung di internet secara **gratis** menggunakan **Firebase Firestore & Authentication (paket Spark)** serta siap dipublikasikan ke **GitHub Pages** tanpa biaya hosting.

## Fitur Utama

### Portal Pelanggan (Publik — Tanpa Login)
- **Beranda & 7 Layanan Jahit**: Baju, Celana, Seragam, Kebaya, Gamis, Permak Pakaian, Lainnya (tanpa tarif tetap; harga ditentukan setelah konsultasi langsung).
- **Formulir Reservasi Mobile-Friendly**: Mengirim permintaan kunjungan & rencana pengambilan beserta unggah foto referensi opsional (terkompresi otomatis), menghasilkan kode unik `BJ-YYYY-XXXXX`, dan tombol Click-to-WhatsApp.
- **Lacak Pesanan Aman**: Verifikasi menggunakan **Kode Pesanan + Nomor WhatsApp** melalui hash SHA-256 tunggal (`public_tracking`), menampilkan progres 12 tahap, jadwal terkonfirmasi, alasan perubahan jadwal, harga final, dan status pembayaran—tanpa pernah mengekspos ukuran tubuh atau catatan internal.

### Portal Pengelola (Pemilik & Staf)
- **Login Fleksibel**: Mendukung **Akun Google (1 klik)** dan **Email & Kata Sandi**.
- **Dashboard 1-Menit**: Ringkasan reservasi baru, menunggu konfirmasi, sedang dikerjakan, siap diambil, melewati tenggat, dan total pembayaran diterima bulan ini, dilengkapi tombol opsional *Muat / Hapus Data Contoh*.
- **Detail Pesanan 7 Bagian**: Informasi pelanggan (+ tombol WhatsApp), detail pesanan, jadwal dengan alasan perubahan wajib, catatan ukuran per pesanan (+ arsip riwayat ukuran pelanggan sebelumnya tanpa menimpa), penetapan **Harga Final** oleh Bu Jamilah + pencatatan pembayaran tunai/DP/pelunasan **bersifat opsional**, progres 12 tahap, dan riwayat status.
- **Kalender Harian / Mingguan / Bulanan**: Peringatan bentrok jadwal (*overlap warning*) tanpa penolakan otomatis.
- **Laporan Pendapatan Tunai & Cetak**: Dihitung dari pembayaran tunai yang benar-benar diterima, lengkap dengan pratinjau cetak **Label Paket Pakaian** dan **Kwitansi Tunai**.
- **Pengaturan & Akun Staf**: Pemilik dapat mengatur alamat, nomor WhatsApp, jam buka, serta menambah/menonaktifkan akun staf.

## Cara Publikasi Gratis ke GitHub Pages

1. Unggah seluruh proyek ini ke repositori GitHub Anda (branch `main`).
2. Di repositori GitHub, buka **Settings → Pages → Build and deployment → Source**, lalu pilih **GitHub Actions**.
3. Workflow `.github/workflows/deploy-pages.yml` akan otomatis membangun dan mempublikasikan situs Anda ke `https://<username>.github.io/<nama-repo>/`.
4. Di **Firebase Console** → **Authentication → Settings → Authorized domains**, tambahkan domain `<username>.github.io` agar login Google berjalan di GitHub Pages.

## Mengaktifkan Login Email & Kata Sandi di Firebase Console

Login Google aktif otomatis sejak awal. Untuk mengaktifkan login Email & Kata Sandi bagi staf:
1. Buka Firebase Console proyek Anda → **Authentication → Sign-in method**.
2. Klik **Add new provider** → pilih **Email/Password** → aktifkan **Enable** → klik **Save**.
3. Pemilik dapat langsung membuat akun Email & Kata Sandi staf melalui menu **Pengaturan** di dalam aplikasi.
