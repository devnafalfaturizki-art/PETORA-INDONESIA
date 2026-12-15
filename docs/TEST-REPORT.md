# Test Report — 15 Desember 2026

## Perintah yang dijalankan

- `npx tsc --noEmit` (typecheck): **lulus, 0 error**
- `npx eslint .`: **lulus, 0 error (0 warning)** setelah pembersihan
- `npm run format:check`: **gagal** pada 12 file dengan deviasi format
  lama; perubahan baru selain halaman admin/customer lolos pemeriksaan
  format terarah.
- `npx prisma validate`: **lulus**
- `npm run prisma:migrate`: **13 migration, semua berhasil diterapkan**
- `docker compose up database`: **PostgreSQL 17 healthy**
- `npx vitest run`: **16 file, 49 test, semua lulus**
- `npm run test:integration`: **1 file, 1 test, lulus** dengan PostgreSQL
  17 dari Docker Compose
- `npx next build`: **sukses** (13 route; halaman dengan query DB
  menjadi dynamic)
- `npm ci`: **berjalan** (dengan peringatan install-script untuk
  `@prisma/engines` dan `prisma`)
- `sh -n scripts/backup.sh`: **lulus**

## Unit tests baru

- `src/lib/role-guards.test.ts`: perlindungan system role dan OWNER.
- `src/features/appointments/assignment.test.ts`: overlap interval,
  durasi layanan, kontrol akses dokter.
- `src/features/sales/transaction.test.ts`: parse multi-item POS,
  validasi jumlah dan metode pembayaran.
- `src/lib/rate-limiter.test.ts`: validasi XFF, block melebihi limit.
- `src/lib/modules.test.ts`: default enabled, disabled module, dan
  malformed setting, serta satu set modul untuk portal gating.
- `src/lib/rate-limiter.integration.ts`: 20 request paralel terhadap
  limit 10 menghasilkan tepat 10 request dibatasi.
- `src/lib/uploads.test.ts`: validasi MIME, ukuran, file wajib.
- `src/lib/modules.test.ts`: registry modul dan default enabled.

## Yang belum diverifikasi

- Database integration domain lain belum tersedia.
- E2E tests (perintah E2E tidak tersedia di package.json).
- Docker production image build.
- Backup/restore drill (butuh Docker).

## Hasil

Seluruh unit test yang ada di repository lulus. Typecheck, lint, Prisma
validate, dan Next production build lulus.
