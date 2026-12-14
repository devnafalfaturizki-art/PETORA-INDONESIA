# Test Report — 13 Desember 2026

## Perintah yang dijalankan

- `npx tsc --noEmit` (typecheck): **lulus, 0 error**
- `npx eslint .`: **lulus, 0 error (0 warning)** setelah pembersihan
- `npx prisma validate`: **lulus**
- `npx vitest run`: **16 file, 46 test, semua lulus**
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
- `src/lib/uploads.test.ts`: validasi MIME, ukuran, file wajib.
- `src/lib/modules.test.ts`: registry modul dan default enabled.

## Yang tidak dapat diverifikasi di environment ini

- Database integration tests (PostgreSQL tidak tersedia di sandbox;
  Docker daemon tidak dapat diakses).
- E2E tests (perintah E2E tidak tersedia di package.json).
- Docker build / Docker Compose startup.
- Backup/restore drill (butuh Docker).
- Production build dengan database nyata (build sukses tanpa DB;
  route yang membaca DB menjadi dynamic).

## Hasil

Seluruh unit test yang ada di repository lulus. Typecheck, lint, Prisma
validate, dan Next production build lulus.
