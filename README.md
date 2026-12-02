# Bu Jamilah Jahit — Sistem Reservasi & Manajemen Jahit

<img width="8000" height="4500" alt="Cover Bu Jamilah Jahit" src="https://github.com/user-attachments/assets/06415622-50e6-45f1-8cfe-d7900cab42e6" />

Website **Sistem Reservasi & Manajemen Jahit Bu Jamilah Jahit** berbasis web (**mobile-first & desktop**) yang dibuat untuk mempermudah pelanggan melakukan reservasi jahit secara online tanpa membuat akun sekaligus membantu pengelola usaha jahit mencatat pesanan, ukuran pakaian, jadwal konsultasi, progres jahitan, dan pembayaran secara real-time. Data tidak lagi dicatat manual di buku tulis atau tercecer di chat WhatsApp, melainkan tersimpan permanen dan terstruktur di **Cloud Firestore (Firebase)** dengan pembaruan otomatis tanpa perlu refresh halaman.

- **Nama Usaha:** Bu Jamilah Jahit
- **Berdiri Sejak:** 2002
- **Zona Waktu Operasional:** WITA (format 24 jam)
- **Teknologi Utama:** React 19, TypeScript, Vite, Tailwind CSS v4, Firebase Authentication & Cloud Firestore

---

## 1. Deskripsi Singkat Website

**Bu Jamilah Jahit** terdiri atas dua area utama yang terhubung secara real-time: **Portal Pelanggan (Publik)** tanpa perlu login, dan **Portal Pengelola (Pemilik & Staf)** yang dilindungi autentikasi dan hak akses berjenjang.

### Fitur Portal Pelanggan (Publik)

| Menu / Halaman | Fitur | Keterangan |
|----------------|-------|------------|
| Beranda (`#/`) | Profil Usaha & Lokasi | Menampilkan profil **Bu Jamilah Jahit**, jam operasional WITA, nomor WhatsApp aktif, **alamat usaha yang dapat diklik ke Google Maps**, serta alur cara pesan |
| Layanan (`#/layanan`) | Katalog 7 Layanan Jahit | Menampilkan layanan **Baju**, **Celana**, **Seragam**, **Kebaya**, **Gamis**, **Permak Pakaian**, dan **Lainnya** beserta catatan transparansi harga setelah konsultasi |
| Reservasi Jahit (`#/reservasi`) | Formulir Reservasi Online | Pelanggan mengisi data diri, detail pakaian (minimal **1 pcs**), sumber bahan (default **Diskusi Saat Konsultasi**), foto referensi opsional, serta usulan tanggal & jam konsultasi 24 jam (maks. **21:00 WITA**) untuk mendapatkan kode pesanan format **`BJYY0001`** (contoh: `BJ260001`) |
| Lacak Pesanan (`#/lacak`) | Pemantauan Progres Live | Pelanggan melacak pesanan dengan **Kode Pesanan + Nomor WhatsApp** atau langsung melalui tautan pribadi (`#/lacak?kode=...&wa=...`) dengan tampilan **8 tahapan vertikal** yang terupdate otomatis disertai notifikasi suara |

### Fitur Portal Pengelola (Pemilik & Staf)

| Menu / Tab | Fitur | Keterangan |
|------------|-------|------------|
| Dashboard | Ringkasan & Aksi Cepat | Menampilkan statistik pesanan aktif, pembayaran bulan ini, peringatan **pesanan siap diambil > 3 hari** (tombol **`Ingatkan`** via WA), daftar **Belum Lunas — Sudah Diambil** (tombol **`Tagih`** via WA), buat pesanan *Walk-in / WA*, serta kelola data simulasi |
| Daftar Pesanan | Manajemen & Pencarian | Pencarian berdasarkan kode, nama, nomor WA, atau jenis pakaian, filter status, tombol cepat **`Tagih`** / **`Ingatkan`** WA, dan akses ke 7 bagian detail pesanan |
| Detail Pesanan | Pengelolaan 7 Bagian | Edit data pelanggan & pakaian, konfirmasi jadwal konsultasi & ambil (24 jam), catat ukuran privat + salin riwayat ukuran lama, atur harga final & bayar tunai, ubah 13 status internal, cetak label/kwitansi, serta tombol **`Kirim WA`** berisi link lacak langsung & sisa harga yang harus dibayar |
| Kalender | Penjadwalan | Tampilan **Harian**, **Mingguan**, dan **Bulanan** untuk jadwal konsultasi/pengukuran dan pengambilan, lengkap dengan deteksi jadwal bentrok |
| Riwayat | Arsip & Log Aktivitas | Melihat pesanan selesai/dibatalkan dan riwayat perubahan status beserta waktu dan nama pengubah |
| Pembayaran | Pembukuan Tunai & Tagihan | Rekap pemasukan Hari Ini, Bulan Ini, Tahun Ini, Total Tunai Diterima, daftar **Belum Lunas — Sudah Diambil** + **Sisa Tagihan** dengan tombol **`Tagih`** WA, serta cetak kwitansi |
| Pengaturan | Profil Usaha & Staf | Khusus **Pemilik**: mengatur nama usaha, tahun berdiri, WhatsApp, jam operasional, alamat, **link Google Maps**, teks beranda, serta kelola undangan & status aktif akun staf |

### Perubahan Sebelum vs Sesudah Ada Website

| Aspek | Sebelum Ada Website (Manual) | Sesudah Ada Website (Bu Jamilah Jahit) |
|-------|------------------------------|----------------------------------------|
| Pendaftaran & Reservasi | Pelanggan datang langsung tanpa kepastian jadwal atau menjelaskan detail pesanan berulang kali via chat | Pelanggan mengisi form reservasi dari HP tanpa akun, mengunggah foto referensi, memilih jam konsultasi (maks. 21:00 WITA), dan langsung mendapat kode `BJYY0001` |
| Informasi Usaha & Lokasi | Pelanggan sering menanyakan alamat, patokan maps, jam buka, dan jenis jahitan yang diterima | Semua profil usaha, 7 kategori layanan, jam operasional, dan **alamat yang langsung terhubung ke Google Maps** tersedia di beranda |
| Pelacakan Progres | Pelanggan bertanya manual lewat chat dan penjahit harus memeriksa buku catatan satu per satu | Pelanggan memantau sendiri di **Lacak Pesanan** lewat kode + WA atau tautan pribadi WA dengan **8 tahap vertikal** yang update live tanpa refresh |
| Pencatatan Ukuran | Ukuran ditulis di buku/kertas sehingga rentan hilang, tertukar, atau sulit dicari saat order ulang | Ukuran tercatat privat per pesanan di sistem (tidak tampil ke pelanggan) dan bisa disalin dari riwayat pesanan lama dengan 1 klik tanpa menimpa data lama |
| Pengelolaan Jadwal | Jadwal konsultasi dan pengambilan rawan bentrok atau terlupa | Kalender Harian/Mingguan/Bulanan terpusat dengan peringatan otomatis jika ada jadwal konsultasi di waktu yang sama |
| Penagihan & Pengingat Ambil | Baju selesai sering menumpuk karena lupa dihubungi, atau baju sudah diambil namun sisa bayar terlupa | Deteksi otomatis pesanan siap ambil > 3 hari (tombol **`Ingatkan`** WA) dan pesanan sudah diambil belum lunas (tombol **`Tagih`** WA) |
| Pesan Update ke Pelanggan | Pengelola mengetik pesan progres, jadwal, nominal sisa bayar, dan info ambil secara manual | Tombol **`Kirim WA`** otomatis menyusun pesan berisi progres terbaru, jadwal, **sisa harga yang harus dibayar**, dan **tautan lacak pesanan langsung** |
| Pembayaran & Bukti Cetak | Perhitungan DP, pelunasan, omzet bulanan, serta label/kwitansi dihitung dan ditulis manual | Pencatatan tunai otomatis menghitung sisa tagihan dan rekap pendapatan harian/bulanan/tahunan serta siap cetak **Label Paket** & **Kwitansi** |

---

## 2. Penjelasan Struktur Folder & File

Aplikasi disusun secara modular berdasarkan peran komponen, konteks autentikasi, dan layanan database:

```
bu-jamilah-jahit/
├── README.md
├── index.html
├── package.json
├── vite.config.ts
├── firebase-applet-config.json
├── firebase-blueprint.json
├── firestore.rules
├── .github/
│   └── workflows/
│       └── deploy-pages.yml
└── src/
    ├── App.tsx
    ├── main.tsx
    ├── index.css
    ├── types.ts
    ├── contexts/
    │   └── AuthContext.tsx
    ├── lib/
    │   ├── firebase.ts
    │   ├── firestoreService.ts
    │   ├── media.ts
    │   ├── notifications.ts
    │   └── utils.ts
    └── components/
        ├── ErrorBoundary.tsx
        ├── TimeInput24.tsx
        ├── Toast.tsx
        ├── public/
        │   ├── HomePage.tsx
        │   ├── PublicNavbar.tsx
        │   ├── ReservationForm.tsx
        │   └── OrderTrackingPage.tsx
        └── admin/
            ├── AdminLoginPage.tsx
            ├── AdminLayout.tsx
            ├── AdminDashboard.tsx
            ├── OrderListPage.tsx
            ├── OrderDetailPage.tsx
            ├── CalendarPage.tsx
            ├── HistoryPage.tsx
            ├── PaymentsPage.tsx
            ├── PrintModal.tsx
            ├── SettingsPage.tsx
            └── WalkInOrderModal.tsx
```

| Folder / File | Peran |
|---------------|-------|
| `index.html` | Entry point HTML, metadata SEO/OpenGraph, dan pemuatan 3 Google Fonts (**Playfair Display**, **Plus Jakarta Sans**, **JetBrains Mono**) |
| `src/index.css` | Konfigurasi Tailwind CSS v4 (`--font-display`, `--font-sans`, `--font-mono`), variabel warna tema, serta aturan `@media print` untuk cetak label & kwitansi |
| `src/types.ts` | Definisi tipe TypeScript, enum status pesanan (13 status internal), tipe pembayaran, hak akses (`owner`/`staff`), ukuran standar, dan struktur data Firestore |
| `src/App.tsx` | Pengatur routing berbasis hash (`#/...`), sinkronisasi scroll topbar, listener notifikasi real-time standby untuk pengelola, dan penghubung antar halaman |
| `src/contexts/AuthContext.tsx` | Pengelola autentikasi Firebase (Login Google, Login Email/Sandi), pemeriksaan akun staf aktif, dan penentuan role (`owner` / `staff`) |
| `src/lib/firebase.ts` | Inisialisasi instance Firebase App, Auth, dan Firestore sesuai konfigurasi proyek |
| `src/lib/firestoreService.ts` | Layanan akses Firestore (CRUD pesanan, transaksi kode `BJYY0001`, sinkronisasi `public_tracking`, ukuran, jadwal, pembayaran, pengaturan usaha, dan data simulasi) |
| `src/lib/utils.ts` | Fungsi bantu format Rupiah, format tanggal Indonesia & waktu WITA 24 jam, pembuat tautan WhatsApp & Google Maps, dan penghitungan hash SHA-256 `trackingKey` |
| `src/lib/media.ts` | Kompresi otomatis gambar referensi pakaian di sisi klien sebelum disimpan |
| `src/lib/notifications.ts` | Pembentuk suara notifikasi (Web Audio API), notifikasi browser opsional, dan daftar notifikasi lonceng real-time |
| `src/components/TimeInput24.tsx` | Komponen pemilih jam format **24 jam** dengan dukungan batas waktu maksimal (contoh: `21:00` pada form publik) |
| `src/components/public/` | Seluruh halaman yang dapat diakses pelanggan tanpa login (`HomePage`, `PublicNavbar`, `ReservationForm`, `OrderTrackingPage`) |
| `src/components/admin/` | Seluruh halaman & modal operasional pengelola (`AdminDashboard`, `OrderListPage`, `OrderDetailPage`, `CalendarPage`, `HistoryPage`, `PaymentsPage`, `PrintModal`, `SettingsPage`, `WalkInOrderModal`, `AdminLayout`, `AdminLoginPage`) |
| `firebase-blueprint.json` | Skema entitas dan validasi struktur seluruh koleksi Firestore |
| `firestore.rules` | Aturan keamanan Firestore untuk isolasi data privat pelanggan, kontrol peran `owner`/`staff`, dan proteksi `public_tracking` |

**Alasan pemisahan:**

- **Pemisahan Publik vs Admin (`components/public` & `components/admin`)** memastikan halaman pelanggan tetap ringan, jelas, dan tidak memuat antarmuka operasional internal.
- **Lapisan Layanan Terpusat (`lib/firestoreService.ts`)** memisahkan seluruh query dan transaksi Firestore dari komponen UI sehingga konsistensi kode pesanan, proyeksi `public_tracking`, dan riwayat status selalu terjaga.
- **Tipografi Konsisten (`index.html` & `src/index.css`)** memisahkan peran font: **Playfair Display** untuk judul brand & heading, **Plus Jakarta Sans** untuk teks UI, dan **JetBrains Mono** untuk kode pesanan, nomor WA, tanggal/jam, serta nominal angka.

---

## 3. Penjelasan Alur Website

### 3.1 Diagram Alur Pengguna

```mermaid
flowchart TD
    A([Pengunjung Buka Website]) --> B[Beranda: Profil, 7 Layanan & Cara Pesan]
    B --> C{Pilih Aksi}
    C -- Reservasi Jahit --> D[Isi Form: Data Pelanggan, Detail Pakaian, Jam <= 21:00 WITA]
    D --> E[Submit: Generate Kode BJYY0001 + trackingKey SHA-256]
    E --> F[Simpan ke orders, attachments, appointments & public_tracking]
    F --> G[Tampil Kode Pesanan & Tombol Konfirmasi WA]
    C -- Lacak Pesanan --> H[Input Kode + No. WA atau Buka Link WA #/lacak?kode=...&wa=...]
    H --> I[Lookup & Subscribe Live public_tracking]
    I --> J[Tampil 8 Tahap Vertikal, Harga, Sisa Bayar & Maps]
    C -- Portal Pengelola --> K[Login Google atau Email & Kata Sandi]
    K --> L{Role & Status Aktif?}
    L -- Pemilik / Staf Aktif --> M[Masuk Dashboard + Listener Real-Time Standby]
    M --> N[Kelola Pesanan, Ukuran, Jadwal, WA Tagih/Ingatkan & Pembayaran]
    L -- Belum Terdaftar / Nonaktif --> O[Akses Ditolak]
```

### 3.2 Alur Data antar Lapisan

```mermaid
flowchart LR
    UI[Komponen React Publik / Admin] --> Service[firestoreService.ts & AuthContext.tsx]
    Service --> Rules[Firestore Security Rules]
    Rules --> DB[(Cloud Firestore & Firebase Auth)]
```

Pelanggan tidak pernah mengakses koleksi privat `orders` secara langsung. Data reservasi baru dibuat secara atomik bersama proyeksi aman pada koleksi `public_tracking` (berdasarkan hash SHA-256 dari Kode Pesanan + Nomor WhatsApp), sehingga data nomor telepon, alamat, maupun catatan ukuran tetap terlindungi.

### 3.3 Penjelasan Alur Langkah demi Langkah

#### A. Alur Reservasi Pelanggan (`#/reservasi`)

1. Pelanggan membuka menu **Reservasi Jahit** atau memilih salah satu kartu layanan di Beranda (`HomePage.tsx`).
2. Mengisi **Data Pelanggan** (Nama Lengkap, Nomor WhatsApp, Alamat lengkap, dan sumber informasi opsional).
3. Mengisi **Detail Pakaian**: Kategori Layanan, Jenis Pakaian, Deskripsi Model, Jumlah minimal **1 pcs**, Warna Dominan, Sumber Bahan (default **Diskusi Saat Konsultasi**), dan foto referensi opsional (dikompresi oleh `media.ts`).
4. Memilih **Usulan Jadwal Konsultasi** menggunakan pemilih jam 24 jam (`TimeInput24.tsx`) dengan batas maksimal pukul **21:00 WITA**, serta rencana tanggal selesai (opsional).
5. Saat dikirim, `createPublicReservation()` di `firestoreService.ts` menjalankan transaksi counter untuk membuat kode **`BJYY0001`** (contoh: `BJ260001`), menghitung hash `trackingKey`, lalu menyimpan data ke `orders`, `appointments`, `order_status_history`, `public_tracking`, serta `attachments` (jika ada foto).
6. Pelanggan menerima layar konfirmasi berisi **Kode Pesanan**, tombol **Salin Kode**, dan tombol **Kirim Konfirmasi via WhatsApp**.

#### B. Alur Lacak Pesanan Pelanggan (`#/lacak`)

1. Pelanggan memasukkan **Kode Pesanan** dan **Nomor WhatsApp**, atau langsung membuka tautan pribadi `#/lacak?kode=...&wa=...` yang dikirim pengelola lewat WhatsApp (otomatis terisi dan terlacak oleh `App.tsx` & `OrderTrackingPage.tsx`).
2. Sistem menghitung hash `trackingKey = SHA-256(kode + "|" + wa)` di browser (`computeTrackingKey`) dan mengambil dokumen tunggal dari `public_tracking/{trackingKey}`.
3. Jika ditemukan, halaman menampilkan ringkasan pesanan, jadwal terkonfirmasi, alasan perubahan jadwal (jika ada), catatan progres terbaru, **harga final & sisa pembayaran**, alamat usaha menuju Google Maps, serta **8 tahapan progres yang disusun menurun (vertikal)**.
4. Halaman membuka langganan real-time (`subscribePublicTracking`), sehingga setiap kali pengelola memperbarui status pesanan, tampilan pelanggan langsung berubah tanpa refresh dan memutar suara penanda.

#### C. Alur Operasional Pengelola (`#/admin`)

1. Pengelola masuk melalui `AdminLoginPage.tsx` menggunakan **Akun Google** atau **Email & Kata Sandi**.
2. `AuthContext.tsx` memverifikasi apakah akun berstatus **Pemilik (`owner`)** atau **Staf (`staff`)** yang aktif di `staff_users` / `staff_invites`.
3. Selama halaman terbuka (*standby*), `App.tsx` mendengarkan perubahan koleksi `orders`, `appointments`, `payments`, dan `order_status_history` secara live: pesanan baru maupun pembaruan status staf langsung memicu notifikasi lonceng, suara chime, dan angka badge di judul tab browser.
4. Di **Detail Pesanan** (`OrderDetailPage.tsx`), pengelola melengkapi jadwal (format 24 jam), ukuran pakaian privat, harga final & pembayaran tunai, mengubah status kerja, mencetak label/kwitansi (`PrintModal.tsx`), serta menekan **`Kirim WA`** untuk mengirim update lengkap beserta **sisa harga yang harus dibayar** dan **tautan lacak langsung** pelanggan.

---

## 4. Sistem Status Pesanan & Pelacakan Publik

Sistem membedakan **13 status internal** bagi pengelola agar pekerjaan di bengkel jahit tercatat rinci, dan menyederhanakannya menjadi **8 tahap vertikal** pada halaman pelanggan agar mudah dipahami.

| Tahap Publik (Lacak Pesanan — Vertikal) | Status Internal yang Dipetakan |
|-----------------------------------------|--------------------------------|
| 1. `Pesanan Masuk` | `Pesanan Masuk`, `Menunggu Konfirmasi`, `Perlu Diskusi` |
| 2. `Menunggu Konsultasi / Pengukuran` | `Menunggu Konsultasi / Pengukuran`, `Jadwal Konsultasi Dikonfirmasi` |
| 3. `Pesanan Disetujui` | `Pesanan Disetujui` |
| 4. `Persiapan Bahan` | `Persiapan Bahan` |
| 5. `Pemrosesan Bahan` | `Pemrosesan Bahan`, `Penjahitan dan Pemasangan Aksesori` |
| 6. `Packing` | `Packing` |
| 7. `Selesai / Siap Diambil` | `Selesai / Siap Diambil` |
| 8. `Sudah Diambil` | `Sudah Diambil` |
| *(Status Khusus)* | `Dibatalkan` (menampilkan penanda pembatalan khusus) |

---

## 5. Fitur Unggulan Operasional

| Fitur | Lokasi | Penjelasan |
|-------|--------|------------|
| Tombol **`Tagih`** Belum Lunas | `AdminDashboard.tsx`, `OrderListPage.tsx`, `PaymentsPage.tsx` | Mendeteksi pesanan berstatus `Sudah Diambil` yang belum `Lunas` (termasuk status `Belum Bayar` dan `Pembayaran Sebagian / Sudah DP`) dan membuka pesan tagihan otomatis ke WhatsApp pelanggan lengkap dengan nominal sisa tagihan |
| Tombol **`Ingatkan`** Ambil > 3 Hari | `AdminDashboard.tsx`, `OrderListPage.tsx` | Mendeteksi pesanan berstatus `Selesai / Siap Diambil` yang belum diambil lebih dari 3 hari dan menyediakan tombol **`Ingatkan`** via WhatsApp beserta alamat Google Maps & tautan lacak pesanan |
| Link Lacak Otomatis di WA | `OrderDetailPage.tsx` | Pesan WA progres pesanan otomatis menyertakan **Harga yang Harus Dibayar** (sisa setelah dikurangi DP/bayar sebagian) dan tautan `#/lacak?kode=...&wa=...` agar pelanggan tinggal klik tanpa mengetik ulang |
| Alamat Klik ke Google Maps | `HomePage.tsx`, `OrderTrackingPage.tsx`, `PrintModal.tsx` | Setiap tampilan Alamat Usaha mengarah ke link titik Google Maps usaha (atau pencarian otomatis alamat jika link khusus di Pengaturan dikosongkan) |
| Arsip Ukuran Privat | `OrderDetailPage.tsx` | Ukuran pakaian hanya terlihat oleh pengelola, tersimpan per pesanan, dan ukuran dari pesanan terdahulu milik pelanggan yang sama (`customerKey`) dapat disalin ke pesanan baru tanpa menimpa arsip lama |
| Deteksi Jadwal Bentrok | `CalendarPage.tsx` | Kalender Harian, Mingguan, dan Bulanan menyorot jika ada lebih dari satu jadwal konsultasi di tanggal dan jam yang sama |

---

## 6. Penjelasan Arsitektur Database & Keamanan (Firestore)

Seluruh data aplikasi disimpan di **Cloud Firestore** dengan validasi skema pada `firebase-blueprint.json` dan aturan akses pada `firestore.rules`.

### 6.1 Struktur Koleksi Firestore

| Koleksi | Fungsi | Akses Baca |
|---------|--------|------------|
| `business_settings` | Profil usaha, teks beranda, alamat, WA, jam operasional, dan `googleMapsUrl` | Publik (`get`) |
| `counters` | Penghitung atomik tahunan untuk membuat kode pesanan unik `BJYY0001` | Publik (khusus transaksi reservasi) & Staf/Pemilik |
| `orders` | Data utama pesanan jahit, jadwal, harga, pembayaran, status, dan catatan internal | Hanya Pemilik & Staf aktif |
| `orders/{id}/attachments` | Foto referensi model pakaian yang telah dikompresi | Hanya Pemilik & Staf aktif |
| `appointments` | Jadwal konsultasi, pengukuran, dan pengambilan pakaian | Hanya Pemilik & Staf aktif |
| `order_measurements` | Ukuran pakaian per pesanan yang bersifat privat | Hanya Pemilik & Staf aktif |
| `order_status_history` | Log audit setiap perubahan status beserta waktu dan nama pengubah | Hanya Pemilik & Staf aktif |
| `payments` | Catatan pembayaran tunai (`DP`, `Pembayaran Sebagian`, `Pelunasan`) & nomor kwitansi | Hanya Pemilik & Staf aktif |
| `public_tracking` | Proyeksi aman untuk halaman Lacak Pesanan berdasarkan ID hash SHA-256 | Hanya single `get` berdasarkan `trackingKey` (dilarang `list`) |
| `staff_users` | Daftar akun Pemilik (`owner`) dan Staf (`staff`) beserta status `isActive` | Staf baca profil sendiri; Pemilik kelola semua |
| `staff_invites` | Undangan email untuk otorisasi staf baru via Google atau Email/Kata Sandi | Pemilik kelola penuh; user login cek undangan sendiri |

### 6.2 Pembagian Hak Akses (RBAC)

- **Pelanggan (Tanpa Login):** Hanya bisa membuat reservasi baru, membaca profil usaha publik, dan mengambil satu dokumen `public_tracking` menggunakan hash SHA-256 kode pesanan + WhatsApp. Tidak dapat melihat daftar pesanan pelanggan lain maupun catatan ukuran tubuh.
- **Staf (`staff`):** Dapat melihat daftar pesanan, mengelola jadwal kalender, mencatat ukuran pakaian, dan memperbarui status progres kerja. Tidak dapat mengubah harga final, menghapus pesanan, mencatat pembayaran/kwitansi, atau mengubah pengaturan usaha.
- **Pemilik (`owner`):** Memiliki akses penuh seluruh fitur operasional, penetapan harga final, pencatatan pembayaran tunai & pelunasan, penghapusan data simulasi/pesanan, pengaturan profil usaha, serta penambahan/penonaktifan akun staf.

---

## 7. Validasi Input & Penanganan Kesalahan

| Bentuk Validasi | Lokasi | Penjelasan |
|-----------------|--------|------------|
| Jumlah pakaian minimal 1 pcs | `ReservationForm.tsx`, `WalkInOrderModal.tsx` | Input jumlah dipaksa bernilai minimal `1` (`min={1}` dan sanitasi nilai `< 1`), sehingga tidak bisa mengirim pesanan 0 atau negatif |
| Sumber bahan default | `ReservationForm.tsx`, `WalkInOrderModal.tsx` | Pilihan awal otomatis diset ke **`Diskusi Saat Konsultasi`** agar memudahkan pelanggan yang belum menentukan penyedia bahan |
| Batas jam konsultasi 24 jam | `TimeInput24.tsx`, `ReservationForm.tsx` | Pemilih waktu memakai format **24 jam** (bukan AM/PM); pada form reservasi publik dibatasi maksimal pukul **`21:00` WITA** (`maxTime="21:00"`), jam di atas 21:00 dinonaktifkan |
| Validasi kode & WhatsApp lacak | `OrderTrackingPage.tsx` | Dilengkapi pembatasan percobaan gagal (*cooldown* sementara setelah beberapa kali salah input) agar halaman lacak aman dari tebakan beruntun |
| Kompresi & batas lampiran foto | `media.ts`, `ReservationForm.tsx` | Foto referensi dikompresi otomatis sebelum dikirim agar memenuhi batas aman ukuran dokumen Firestore |
| Normalisasi link Google Maps | `SettingsPage.tsx`, `firestoreService.ts`, `firestore.rules` | Mendukung tautan pendek (`maps.app.goo.gl`) maupun URL panjang Google Maps desktop hingga **2.000 karakter**, mengekstrak URL otomatis jika tercampur teks, dan memvalidasi panjang serta format string |
| Penangkapan error UI & form | `ErrorBoundary.tsx`, `Toast.tsx`, `SettingsPage.tsx` | Kesalahan jaringan, izin akses, atau input kosong ditampilkan melalui pesan inline dan toast yang informatif tanpa menyebabkan layar putih |

---

## 8. Cara Menjalankan & Publikasi Website

### 8.1 Menjalankan Secara Lokal

1. Pasang seluruh dependensi:
   ```bash
   npm install --legacy-peer-deps
   ```
2. Jalankan server pengembangan (`http://localhost:3000`):
   ```bash
   npm run dev
   ```
3. Cek TypeScript dan buat build produksi:
   ```bash
   npm run lint
   npm run build
   ```

### 8.2 Publikasi Gratis ke GitHub Pages

1. Unggah seluruh kode proyek ini ke repositori GitHub Anda pada branch `main`.
2. Di repositori GitHub, buka **Settings → Pages → Build and deployment → Source**, lalu pilih **GitHub Actions**.
3. Workflow `.github/workflows/deploy-pages.yml` otomatis membangun aplikasi dan mempublikasikannya ke `https://<username>.github.io/<nama-repo>/`.
4. Buka **Firebase Console** proyek Anda → **Authentication → Settings → Authorized domains**, lalu tambahkan `<username>.github.io` agar login Google berjalan di domain GitHub Pages.

### 8.3 Mengaktifkan Login Email & Kata Sandi Staf (Opsional)

Login Google aktif secara bawaan. Jika ingin menambahkan opsi login Email & Kata Sandi untuk staf:
1. Buka **Firebase Console → Authentication → Sign-in method**.
2. Klik **Add new provider → Email/Password → Enable → Save**.
3. Pemilik dapat langsung membuat akun Email & Kata Sandi staf baru dari menu **Pengaturan** di dalam aplikasi.

---

<p align="center"><b>Bu Jamilah Jahit</b> — Sistem Reservasi & Manajemen Jahit Rumahan (Sejak 2002)</p>
