# Remediation Changelog — 13 Desember 2026

Perubahan utama hasil audit langsung ke source code.

## Perubahan schema

- `prisma/schema.prisma`: enum `SaleStatus` menambahkan nilai `PENDING`.
- Migrasi baru: `prisma/migrations/20261212100000_sale_status_pending/migration.sql`
  (`ALTER TYPE "SaleStatus" ADD VALUE 'PENDING';`) plus pemulihan data untuk
  baris lama yang `COMPLETED` tetapi payment-nya masih `PENDING`.

## File utama yang diubah

- `src/features/sales/transaction.ts` (baru): mesin transaksi penjualan,
  idempotency, verifikasi pembayaran, refund, pembatalan, dan release
  reservation yang kadaluarsa.
- `src/features/sales/actions.ts`: dipakai ulang untuk POS multi-item,
  konfirmasi pembayaran manual, refund, pembatalan, dan customer order.
- `src/features/users/actions.ts`: proteksi privilege escalation
  (system role, OWNER-only, self-demotion, last-OWNER, revoke session).
- `src/features/appointments/actions.ts` dan `src/features/appointments/assignment.ts`
  (baru): penugasan dokter, conflict detection, reschedule, unassign,
  jadwal dokter, availability via overlap, durasi layanan.
- `src/lib/auth/session.ts`: persistensi sesi di tabel `sessions`
  (tokenHash SHA-256), revocation per token dan per user.
- `src/lib/auth/current-session.ts`: validasi sesi database (revokedAt,
  expiresAt, kepemilikan token) serta release reservation kadaluarsa.
- `src/features/auth/actions.ts`: persist sesi login/setup, revocation
  logout, `changePasswordAction`, rate limiting PostgreSQL.
- `src/lib/rate-limiter.ts`: rate limiter berbasis PostgreSQL
  (`RateLimitEntry`) dengan validasi X-Forwarded-For.
- `src/features/purchase-orders/actions.ts`: purchase order multi-item,
  penerimaan hanya sekali (guarded update).
- `src/features/inventory/actions.ts`: stock adjustment, edit product,
  archive/unarchive product.
- `src/features/reports/report-data.ts`: agregasi hanya menghitung
  transaksi dengan payment VERIFIED.
- `src/app/setup/page.tsx`: penanganan database tidak tersedia.
- `src/app/customer/page.tsx`: riwayat pesanan untuk customer.
- `src/components/staff/pos-panel.tsx`: form POS multi-item (2 baris).
- `scripts/backup.sh`: backup PostgreSQL + file upload + manifest +
  checksums + verifikasi.
- `vitest.config.mjs` (baru): alias `@` untuk unit tests, include hanya `src/**/*.test.ts`.

## Bug yang diperbaiki

1. Sale bisa `COMPLETED` sementara payment masih `PENDING`.
2. Refund tidak memverifikasi status pembayaran.
3. Customer order langsung mengurangi stok (sekarang stok di-reserve
   lewat `StockReservation`, baru berkurang saat payment diverifikasi).
4. StockReservation belum dipakai; kini dipakai untuk POS dan customer
   order, ada expiry/release.
5. SaleHistory dan PaymentHistory kini ditulis untuk semua perubahan
   status (created, payment verified, refund, cancel).
6. ADMIN bisa membuat/menugaskan role OWNER; ADMIN bisa mengubah
   permission role OWNER; system role bisa diedit; self-demotion dan
   deaktivasi diri sendiri tidak ditolak; menghapus satu-satunya OWNER
   aktif tidak ditolak.
7. Session hanya JWT cookie tanpa record DB; sekarang sesi tercatat di
   tabel `sessions` dan diblokir saat logout, password berubah,
   akun dinonaktifkan, atau hak akses berubah.
8. Rate limiter in-memory diganti PostgreSQL-backed dengan cleanup
   entry kadaluarsa dan validasi X-Forwarded-For.
9. Purchase order hanya satu item; kini multi-item dengan quantity,
   unit cost, supplier tetap.
10. Inventory: stock adjustment, edit product, archive product baru.
11. Setup wizard crash bila database tidak tersedia.
12. Backup hanya DB; kini menyertakan file upload, manifest, dan checksum.

## Keputusan teknis

- `SaleStatus.PENDING` dipakai untuk order yang belum diverifikasi
  pembayaran; `COMPLETED` kini hanya mungkin dengan payment `VERIFIED`.
- Reservation TTL 15 menit; reservation kadaluarsa di-release
  (status `RELEASED`, stok kembali dari `reservedQuantity`).
- Idempotency via `Payment.idempotencyKey` (unik) dan `Sale.reference`
  (unik).
- Refund hanya untuk sale `COMPLETED` dengan payment `VERIFIED`.
