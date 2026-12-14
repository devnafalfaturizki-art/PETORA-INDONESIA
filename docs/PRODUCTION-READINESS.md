# Production Readiness — 13 Desember 2026

Status: **belum siap produksi** pada beberapa titik karena penverifikasian
database/E2E/Docker tidak dapat dijalankan di environment ini.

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

## Known limitations

- Tidak ada database integration test yang berjalan (PostgreSQL tidak
  tersedia di environment pengujian ini).
- Scheduler reminder: sweep idempotent untuk vaccination (nextDueAt
  jatuh tempo) dan appointment (REQUESTED/CONFIRMED dalam 24 jam);
  follow-up reminder belum ada.
- Upload file: validasi MIME/ukuran (5 MB), penyimpanan di
  `STORAGE_DIR`, metadata `PetAttachment`, akses via
  `/api/attachments/[id]` dengan pemeriksaan kepemilikan.
- Module registry (`src/lib/modules.ts`) dengan `isModuleEnabled` dan
  `requireModule` diberikan; gating route/server action penuh masih perlu.
- BusinessProfile kini menyimpan email, operating hours, dan invoice
  settings (migrasi `20261212120000_business_profile_fields`) dengan
  aksi `updateBusinessProfileAction`.
- Column `Notification.metadata` ditambahkan (migrasi
  `20261212110000_notification_metadata`) untuk dedupe reminder.
- Backup/restore file dan restore drill memerlukan Docker.
- E2E tidak tersedia.

## Remaining risks

- Race pada rate limit concurrent requests (implementasi
  increment-per-request belum transaksional penuh).
- Perubahan skema memerlukan database PostgreSQL untuk uji `migrate`.
- Tidak ada test end-to-end untuk alur POS → pembayaran → refund.
