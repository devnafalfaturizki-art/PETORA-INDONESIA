# Production Readiness — 15 Desember 2026

Status: **belum siap produksi** pada beberapa titik karena E2E alur POS
dan suite integration domain lain belum dapat dijalankan penuh.

## Yang sudah berfungsi (berdasarkan kode)

- Lifecycle order/pembayaran: sale `PENDING` → `COMPLETED` hanya setelah
  payment `VERIFIED`; refund hanya untuk sale `COMPLETED` dengan
  payment `VERIFIED`; idempotency via `Payment.idempotencyKey`.
- Stock reservation untuk POS dan customer order, dengan TTL 15 menit
  dan release otomatis (quota per request via
  `releaseExpiredReservations`).
- Stock tidak berkurang sebelum pembayaran diverifikasi; konsumsi
  stok terjadi dikonfirmasi pembayaran; refund mengembalikan stok.
- SaleHistory dan PaymentHistory mencatat perubahan status.
- Privilege escalation tertutup (system role, OWNER-only, self
  protection, last-OWNER, revoke session pada perubahan akses).
- Session database (tokenHash) dengan revocation pada logout, password
  change, deaktivasi akun, dan perubahan role pengguna.
- Rate limiting PostgreSQL dengan validasi X-Forwarded-For.
- Appointment: penugasan dokter, conflict detection (overlap +
  durasi layanan), reschedule, unassign, kontrol akses dokter.
- POS multi-item, purchase order multi-item, stock adjustment, edit
  dan archive product.
- Dashboard/laporan hanya menghitung transaksi dengan payment
  `VERIFIED`.
- Production Docker image berhasil dibangun dan dijalankan dengan
  PostgreSQL 17.
- E2E setup wizard dan login owner berhasil pada production image.
- Backup/restore drill berhasil memulihkan marker database.
- Update QA berhasil mempertahankan marker dan volume database.
- Backup verification menerima prefix backup dan memverifikasi dump,
  manifest, serta checksum.

## Known limitations

- Database integration test rate limit tersedia melalui
  `npm run test:integration`; PostgreSQL lokal diperlukan.
- Scheduler reminder: sweep idempotent untuk vaccination (nextDueAt
  jatuh tempo) dan appointment (REQUESTED/CONFIRMED dalam 24 jam);
  follow-up reminder belum ada.
- Upload file: validasi MIME/ukuran (5 MB), penyimpanan di
  `STORAGE_DIR`, metadata `PetAttachment`, akses via
  `/api/attachments/[id]` dengan pemeriksaan kepemilikan.
- Module registry (`src/lib/modules.ts`) dengan `isModuleEnabled` dan
  `requireModule`; aksi server dan kontrol UI clinic, petshop, grooming,
  serta inpatient telah diberi gate modul.
- Gate permission + modul dipusatkan melalui
  `requirePermissionForModule`; portal mengambil setting modul sekali
  per request melalui `getEnabledModules`.
- BusinessProfile kini menyimpan email, operating hours, dan invoice
  settings (migrasi `20261212120000_business_profile_fields`) dengan
  aksi `updateBusinessProfileAction`.
- Column `Notification.metadata` ditambahkan (migrasi
  `20261212110000_notification_metadata`) untuk dedupe reminder.
- E2E alur POS → pembayaran → refund belum tersedia.

## Remaining risks

- Database integration tersedia untuk rate limit; suite integration
  domain lain belum tersedia.
- Tidak ada test end-to-end untuk alur POS → pembayaran → refund.
