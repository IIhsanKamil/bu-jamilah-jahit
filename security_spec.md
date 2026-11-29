# Security Specification — Bu Jamilah Jahit Firestore Rules

## 1. Data Invariants
1. Pelanggan publik TIDAK boleh membaca (`get` atau `list`) koleksi `orders`, `order_measurements`, `appointments`, `order_status_history`, `payments`, `staff_users`, atau `staff_invites`.
2. Pelanggan publik hanya boleh melakukan `get` tunggal pada `/public_tracking/{trackingKey}` dengan `trackingKey` berupa hash SHA-256 64-karakter heksadesimal dari `KodePesanan:NomorWA`. Operasi `list` pada `public_tracking` wajib ditolak (`false`).
3. Reservasi publik pada `/orders/{orderId}` hanya boleh dibuat dengan `orderStatus == 'Pesanan Masuk'`, `finalPrice == null`, `totalPaid == 0`, `paymentStatus == 'Belum Bayar'`, `isSample == false`, dan timestamp server `request.time`.
4. Staf aktif (`staff_users/{uid}.role == 'staff'` dan `isActive == true`) hanya boleh memperbarui kolom progres yang diizinkan (`orderStatus`, `latestProgressNote`, `updatedAt`) pada pesanan yang belum mencapai status terminal (`Sudah Diambil`, `Dibatalkan`), serta menyinkronkan status pada `public_tracking`. Staf tidak boleh mengubah harga, pembayaran, pengaturan usaha, atau akun pengguna.
5. Hanya Pemilik (`owner` terverifikasi atau email bootstrap `ihsankamil332@gmail.com` dengan `email_verified == true`) yang boleh mengelola harga final, catatan pembayaran tunai, pengaturan usaha, akun staf, dan penghapusan data contoh.
6. Field `createdAt`, `orderCode`, dan `orderId` bersifat immutable setelah dibuat.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Order Scrape**: `list /orders` tanpa login -> DENIED.
2. **Unauthenticated Public Tracking Scrape**: `list /public_tracking` tanpa login -> DENIED.
3. **Public Self-Pricing**: `create /orders/{id}` oleh publik dengan `finalPrice: 10000` -> DENIED.
4. **Public Status Skipping**: `create /orders/{id}` oleh publik dengan `orderStatus: 'Selesai / Siap Diambil'` -> DENIED.
5. **Shadow Field Injection**: `create /orders/{id}` dengan field ekstra `isAdminOverride: true` -> DENIED.
6. **Email Spoofing**: Akses owner menggunakan email `ihsankamil332@gmail.com` namun `email_verified: false` -> DENIED.
7. **Staff Self-Escalation**: Staf mencoba `update /staff_users/{selfUid}` dengan `role: 'owner'` -> DENIED.
8. **Staff Price Tampering**: Staf mencoba `update /orders/{id}` mengubah `finalPrice` -> DENIED.
9. **Terminal State Mutation by Staff**: Staf mencoba mengubah `orderStatus` pesanan yang sudah `'Sudah Diambil'` -> DENIED.
10. **Orphan Payment**: `create /payments/{id}` dengan `orderId` yang tidak ada di `/orders` -> DENIED.
11. **Counter Tampering**: Publik mencoba mengubah `/counters/orders_2026` dengan `lastSeq: 999999` (bukan `+1`) -> DENIED.
12. **Resource Poisoning**: `create /orders/{id}` dengan `modelDescription` > 1000 karakter atau ID tidak valid -> DENIED.
