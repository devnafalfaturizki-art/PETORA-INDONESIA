# Changelog

## Belum dirilis

### Operasional

- Pelanggan dapat membatalkan appointment miliknya jika masih
  `REQUESTED`/`CONFIRMED` dan jadwal belum berlangsung.
- Staff dapat menjadwalkan ulang appointment `REQUESTED`/`CONFIRMED`
  dengan pemeriksaan konflik jadwal dokter.
- Pembatalan dan reschedule memiliki audit log serta guard concurrent
  update.
- Staff dapat memfilter appointment berdasarkan pencarian, status,
  tanggal, dan dokter.
- Staff dapat melihat ringkasan antrean harian berdasarkan status
  appointment aktual.
- Admin dapat mengonfigurasi pengingat appointment/vaksin dan menjalankan
  sweep manual untuk membuat notifikasi pelanggan.
- Scheduler internal pengingat dilindungi `CRON_SECRET` dan menjalankan
  sweep dengan advisory lock.
- Pelanggan dapat mengatur consent email/WhatsApp; reminder membuat
  notification outbox provider-agnostic untuk channel yang disetujui.
- POS mendukung cart multi-item, diskon, pajak, dan reservation stok
  atomik untuk menghindari overselling.

## 0.1.0

Rilis awal PETORA INDONESIA.

### Fitur

- Portal Admin / Owner, Dokter / Staff, dan Pelanggan.
- Authentication, RBAC, setup owner, dan audit log.
- Customer, profil hewan, ownership, dan privacy check.
- Appointment, rekam medis, diagnosis, treatment, prescription, dan vaksin.
- Produk, kategori, supplier, purchase order, stok, POS, payment, dan refund.
- Grooming, rawat inap, notifikasi, katalog, dan pesanan pelanggan.
- Dashboard, laporan periode, CSV export, dan pengeluaran.
- Installation Wizard, Docker production, backup, restore, update, dan QA.

### Hardening

- Prisma 7 PostgreSQL adapter.
- Security headers dan login rate limit.
- Session/token dan RBAC regression test.
- Bounded query untuk daftar admin.
- Dependency audit dan release gate.
