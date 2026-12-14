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
- Scheduler reminder belum diimplementasikan.
- Upload file (storage abstraction, validasi MIME, akses privat)
  belum ada.
- Module registry/gating belum ada (modul masih disimpan sebagai
  system setting `enabled_modules` tanpa pemeriksaan akses route).
- Backup/restore file dan restore drill memerlukan Docker.
- E2E tidak tersedia.

## Remaining risks

- Race pada rate limit concurrent requests (implementasi
  increment-per-request belum transaksional penuh).
- Perubahan skema memerlukan database PostgreSQL untuk uji `migrate`.
- Tidak ada test end-to-end untuk alur POS → pembayaran → refund.
