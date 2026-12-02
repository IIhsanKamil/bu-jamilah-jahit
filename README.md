# Bu Jamilah Jahit — Sistem Reservasi & Manajemen Jahit

**Bu Jamilah Jahit** adalah aplikasi web operasional responsif (**mobile-first** & **desktop**) yang dirancang khusus untuk membantu usaha jahit rumahan mengelola reservasi kunjungan pelanggan, pelacakan progres jahitan secara real-time, pencatatan ukuran pakaian, penjadwalan konsultasi/pengambilan, hingga pembukuan pembayaran tunai dan cetak kwitansi.

Aplikasi ini berjalan langsung di browser menggunakan **React + TypeScript + Tailwind CSS**, terhubung ke **Firebase Firestore & Authentication** (real-time tanpa perlu refresh halaman), dan siap dipublikasikan secara gratis melalui **GitHub Pages**.

---

## Ringkasan Perubahan: Sebelum vs Sesudah Ada Website

| Aspek Operasional | Sebelum Ada Website (Manual) | Sesudah Ada Website (Bu Jamilah Jahit) |
| :--- | :--- | :--- |
| **Pendaftaran & Reservasi Jahit** | Pelanggan harus datang langsung tanpa kepastian jam kosong atau chat WhatsApp berulang kali untuk menjelaskan jenis baju, bahan, dan tanggal datang. | Pelanggan cukup mengisi formulir dari HP tanpa perlu daftar akun, memilih tanggal & jam kunjungan (maks. 21.00 WITA, format 24 jam), mengunggah foto referensi model, dan langsung mendapat kode pesanan unik (contoh: `BJ260001`). |
| **Informasi Lokasi & Layanan** | Pelanggan sering bertanya alamat lengkap, patokan Google Maps, jam buka, serta jenis layanan jahit yang tersedia. | Semua informasi usaha (7 kategori layanan, jam operasional WITA, WhatsApp aktif, dan **Alamat Usaha yang bisa langsung diklik ke titik Google Maps**) tampil rapi di halaman utama. |
| **Pelacakan Progres Jahitan** | Pelanggan harus mengirim chat manual menanyakan *"Baju saya sudah sampai mana?"* dan penjahit harus mengecek buku catatan satu per satu. | Pelanggan dapat memantau sendiri di menu **Lacak Pesanan** (cukup dengan Kode Pesanan + No. WA, atau langsung klik tautan pribadi yang dikirim pengelola lewat WhatsApp) dengan tampilan **8 tahap progres vertikal** yang terupdate otomatis secara live. |
| **Pencatatan Ukuran Pelanggan** | Ukuran dicatat di buku tulis/kertas yang berisiko hilang, tertukar, atau sulit dicari ulang saat pelanggan kembali menjahit di bulan berikutnya. | Ukuran tercatat rapi per pesanan di portal pengelola (bersifat **privat**, tidak tampil ke pelanggan) dan tersimpan sebagai **arsip riwayat pelanggan** sehingga bisa disalin ulang dengan 1 klik tanpa menimpa ukuran lama. |
| **Pengelolaan Jadwal & Bentrok** | Jadwal konsultasi dan tanggal selesai sering bertabrakan atau terlupa karena tidak ada tampilan kalender terpusat. | Tersedia **Kalender Harian, Mingguan, dan Bulanan** lengkap dengan peringatan otomatis jika ada jadwal konsultasi yang bersamaan. |
| **Pengingat Ambil & Penagihan** | Pakaian yang sudah selesai menumpuk berminggu-minggu karena lupa menghubungi pelanggan, atau pelanggan sudah mengambil baju tapi lupa melunasi sisa tagihan. | Sistem otomatis menampilkan peringatan untuk **pesanan siap diambil > 3 hari** dengan tombol **`Ingatkan`** ke WhatsApp pelanggan, serta daftar **Belum Lunas — Sudah Diambil** dengan tombol **`Tagih`** ke WhatsApp pelanggan. |
| **Kirim Update ke Pelanggan** | Pengelola harus mengetik pesan WhatsApp manual berisi kode order, jadwal, sisa bayar, dan progres satu per satu. | Tersedia tombol **`Kirim WA`** di detail pesanan yang otomatis menyusun format pesan rapi berisi status terbaru, jadwal, **sisa harga yang harus dibayar**, serta **tautan Lacak Pesanan langsung** milik pelanggan. |
| **Pembayaran & Bukti Cetak** | Perhitungan DP, pelunasan, dan pemasukan bulanan dihitung manual dari nota kertas; pembuatan label paket & kwitansi memakan waktu. | Pencatatan tunai/DP/pelunasan langsung menghitung sisa tagihan & laporan pendapatan harian/bulanan/tahunan secara akurat, serta bisa langsung mencetak **Label Paket Pakaian** dan **Kwitansi Tunai**. |

---

## Fitur Lengkap Website

### 1. Portal Pelanggan (Publik — Tanpa Login)
- **Beranda & Navigasi Topbar Terintegrasi**:
  - Menampilkan profil usaha **Bu Jamilah Jahit**, alamat usaha (klik langsung ke **Google Maps**), jam operasional (WITA), dan nomor WhatsApp aktif.
  - Navigasi **Beranda**, **Layanan**, dan **Cara Pesan** terhubung halus dalam satu halaman lengkap dengan indikator menu aktif otomatis saat halaman digulir.
- **Katalog 7 Layanan Jahit**:
  - Meliputi **Baju**, **Celana**, **Seragam**, **Kebaya**, **Gamis**, **Permak Pakaian**, dan **Lainnya**.
  - Harga akhir tetap disepakati langsung setelah konsultasi & melihat bahan/model agar adil dan transparan.
- **Formulir Reservasi Jahit Online**:
  - Validasi jumlah pesanan minimal **1 pcs**.
  - Pilihan sumber bahan dengan default **Diskusi Saat Konsultasi** (*Pelanggan*, *Penjahit*, *Diskusi Saat Konsultasi*).
  - Pemilih waktu format **24 jam** untuk usulan jam konsultasi (maksimal pukul **21:00 WITA**).
  - Unggah foto referensi model opsional (dikompresi otomatis di perangkat pelanggan).
  - Menghasilkan **Kode Pesanan unik format `BJYY0001`** (contoh: `BJ260001`) beserta tombol salin kode dan konfirmasi langsung ke WhatsApp Bu Jamilah.
- **Lacak Pesanan Aman & Real-Time**:
  - Dapat diakses manual dengan **Kode Pesanan + Nomor WhatsApp**, atau terbuka otomatis melalui tautan pribadi `#/lacak?kode=...&wa=...` dari pesan WhatsApp pengelola.
  - Dilindungi verifikasi hash **SHA-256** (`public_tracking`) agar data ukuran tubuh dan catatan privat penjahit tetap terlindungi.
  - Menampilkan ringkasan pesanan, catatan progres terbaru, jadwal terkonfirmasi, alasan perubahan jadwal (jika ada), harga final, status & sisa pembayaran, **8 tahapan progres berurutan ke bawah (vertikal)**, alamat usaha ke Google Maps, dan pembaruan status **live tanpa refresh halaman** disertai notifikasi suara saat status berubah.

---

### 2. Portal Pengelola (Pemilik & Staf)
- **Autentikasi & Hak Akses Berjenjang (RBAC)**:
  - Mendukung login **Akun Google (1 klik)** dan **Email & Kata Sandi**.
  - Pemisahan hak akses **Pemilik** (akses penuh termasuk harga, pembayaran, dan pengaturan) dan **Staf Operasional** (lihat pesanan, jadwal, dan perbarui progres kerja).
- **Notifikasi Real-Time Standby**:
  - Pesanan baru dari pelanggan maupun pembaruan status antar staf langsung masuk otomatis tanpa perlu refresh halaman—dilengkapi ikon lonceng notifikasi, suara penanda (bisa dimatikan/dinyalakan), indikator angka di tab browser, dan notifikasi browser opsional.
- **Dashboard Operasional & Pengingat Otomatis**:
  - Kartu ringkasan 1-pandangan: *Reservasi Baru*, *Menunggu Konfirmasi*, *Sedang Dikerjakan*, *Siap Diambil*, *Melewati Tenggat*, dan *Pembayaran Diterima Bulan Ini*.
  - **Pengingat Ambil > 3 Hari**: Kartu khusus yang mendeteksi pesanan berstatus *Selesai / Siap Diambil* lebih dari 3 hari dengan tombol **`Ingatkan`** langsung ke WhatsApp pelanggan (lengkap dengan tautan Google Maps lokasi jahit & link lacak).
  - **Belum Lunas — Sudah Diambil**: Menampilkan total order & nominal tagihan pelanggan yang sudah mengambil pakaian tapi belum lunas, lengkap dengan tombol **`Tagih`** langsung ke WhatsApp pelanggan.
  - Dilengkapi fitur catat pesanan langsung (*Walk-in / WhatsApp*) dan muat/hapus data contoh simulasi.
- **Daftar & Detail Pesanan (7 Bagian Lengkap)**:
  - Pencarian cepat berdasarkan kode pesanan, nama, nomor WA, atau jenis pakaian, serta filter status pesanan.
  - **01 & 02**: Edit data pelanggan & detail pakaian (+ catatan internal privat penjahit).
  - **03**: Konfirmasi jadwal konsultasi (format 24 jam), target selesai, tanggal pengambilan, dan alasan perubahan jadwal.
  - **04**: Catatan ukuran pakaian per pesanan (privat khusus penjahit) + arsip riwayat ukuran dari pesanan sebelumnya yang bisa disalin ke pesanan baru tanpa menimpa data lama.
  - **05**: Penetapan **Harga Final** dan pencatatan pembayaran tunai (**DP**, **Pembayaran Sebagian**, **Pelunasan**) secara opsional.
  - **06 & 07**: Pembaruan status progres 13 tahap internal + riwayat perubahan status lengkap beserta waktu dan nama pengubah.
  - Tombol **`Kirim WA`** di bagian atas dan di samping tombol simpan status yang otomatis mengirim rangkuman progres, jadwal, **Harga yang Harus Dibayar (sisa tagihan)**, dan **tautan lacak langsung** pelanggan.
- **Kalender & Penjadwalan**:
  - Tampilan **Harian**, **Mingguan**, dan **Bulanan** untuk memantau kunjungan konsultasi/pengukuran serta jadwal pengambilan, termasuk deteksi jadwal bersamaan (*overlap warning*).
- **Pembayaran, Laporan Pendapatan & Cetak**:
  - Rekap pendapatan **Hari Ini**, **Bulan Ini**, **Tahun Ini**, **Total Tunai Diterima**, dan **Sisa Tagihan Belum Lunas** (dihitung murni dari uang tunai yang benar-benar diterima).
  - Daftar khusus **Belum Lunas — Sudah Diambil** dan **Pesanan dengan Sisa Tagihan** dilengkapi tombol **`Tagih`** WA.
  - Pratinjau & cetak **Label Paket Pakaian** serta **Kwitansi Pembayaran Tunai** (siap cetak / simpan PDF).
- **Pengaturan Usaha & Akun Staf**:
  - Pemilik dapat mengubah Nama Usaha, Tahun Berdiri, Nomor WhatsApp, Jam Operasional, Alamat Usaha, **Link Titik Google Maps Usaha (opsional)**, serta judul/deskripsi beranda yang langsung tampil di website publik.
  - Tambah, undang (via Google atau Email/Sandi), dan aktifkan/nonaktifkan akun staf.

---

## Teknologi yang Digunakan

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Backend & Database**: Firebase Authentication & Cloud Firestore (paket Spark / Gratis)
- **Keamanan**: Firestore Security Rules (`firestore.rules`) dengan validasi skema (`firebase-blueprint.json`), kontrol peran Pemilik/Staf, dan isolasi pelacakan publik berbasis SHA-256
- **Hosting / Deployment**: GitHub Actions + GitHub Pages (`.github/workflows/deploy-pages.yml`)

---

## Menjalankan Proyek Secara Lokal (Pengembangan)

1. Pasang dependensi:
   ```bash
   npm install --legacy-peer-deps
   ```
2. Jalankan server pengembangan:
   ```bash
   npm run dev
   ```
3. Build produksi & cek TypeScript:
   ```bash
   npm run lint
   npm run build
   ```

---

## Cara Publikasi Gratis ke GitHub Pages

1. Unggah seluruh kode proyek ini ke repositori GitHub Anda pada branch `main`.
2. Di repositori GitHub, buka **Settings → Pages → Build and deployment → Source**, lalu pilih **GitHub Actions**.
3. Workflow `.github/workflows/deploy-pages.yml` akan otomatis membangun dan mempublikasikan situs ke `https://<username>.github.io/<nama-repo>/`.
4. Buka **Firebase Console** proyek Anda → **Authentication → Settings → Authorized domains**, lalu tambahkan `<username>.github.io` agar tombol Login Google dapat digunakan di link GitHub Pages.

## Mengaktifkan Login Email & Kata Sandi di Firebase Console (Opsional)

Login Google aktif otomatis sejak awal. Untuk mengaktifkan login Email & Kata Sandi bagi staf:
1. Buka **Firebase Console** → **Authentication → Sign-in method**.
2. Klik **Add new provider** → pilih **Email/Password** → aktifkan **Enable** → klik **Save**.
3. Pemilik dapat langsung membuat akun Email & Kata Sandi staf melalui menu **Pengaturan** di portal pengelola.
