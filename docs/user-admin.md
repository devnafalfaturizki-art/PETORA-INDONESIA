# Panduan Admin / Owner

## Setup awal

1. Buka `/setup`.
2. Pastikan status database tersedia.
3. Buat akun OWNER dan profil bisnis.
4. Pilih modul aktif.
5. Selesaikan setup dan masuk melalui `/login`.

## Dashboard

`/admin` menampilkan ringkasan pelanggan, hewan, appointment, rekam medis,
stok minimum, pendapatan, refund, dan pengeluaran.

## Operasional

Admin / Owner dapat mengelola:

- Pelanggan dan akun pelanggan.
- Layanan, dokter, groomer, dan vaksin.
- Kategori, supplier, produk, stok, purchase order.
- POS, pembayaran, refund, dan inventory movement.
- POS mendukung cart multi-item, diskon, pajak, dan kontrol stok tersedia.
- Konfirmasi pembayaran mengurangi stok aktual; refund mengembalikan stok.
- Notifikasi pelanggan.
- Pengeluaran dan laporan periode.
- Mengaktifkan/menonaktifkan pengingat appointment dan vaksin, serta
  mengatur lead time appointment.
- Menjalankan pengingat secara manual untuk membuat notifikasi pelanggan
  yang belum tersedia.
- Menjadwalkan ulang appointment yang masih berstatus `REQUESTED` atau
  `CONFIRMED`; jadwal baru harus berada di masa depan dan tidak boleh
  bertabrakan dengan jadwal dokter.

Laporan tersedia di `/admin/reports` dengan export CSV.

## Peran

- **OWNER**: akses penuh instalasi.
- **ADMIN**: akses operasional sesuai permission.
- **PETSHOP_STAFF**: portal POS terpisah, bukan portal admin.

## Tanggung jawab

- Gunakan password awal yang kuat dan rotasi password secara berkala.
- Verifikasi perubahan refund, role, dan pengaturan sensitif.
- Periksa audit log untuk pembatalan dan reschedule appointment.
- Periksa konfigurasi pengingat sebelum menjalankan sweep manual.
- Jalankan backup sebelum update atau restore.
