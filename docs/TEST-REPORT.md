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
- `npm run qa:e2e`: **1 test, lulus** pada production Docker image;
  setup wizard, setup lock, dan login owner terverifikasi.
- `npm run qa:restore`: **lulus**; marker database pulih setelah restore.
- `npm run qa:update`: **lulus**; marker dan volume database tetap ada
  setelah update.
- `PLAYWRIGHT_BASE_URL=... npx playwright test`: **1 test, lulus** pada
  Next.js development server; setup wizard dan login divalidasi setelah
  perubahan UI.
- `npx playwright test e2e/design-system.spec.ts`: **2 snapshot test,
  lulus** untuk login desktop dan mobile.
- `npx playwright test e2e/design-system.spec.ts`: **3 test, lulus**
  setelah audit Axe; tidak ada pelanggaran serious/critical.
- `npm run qa:e2e`: **4 test, lulus**; setup/login, visual admin
  desktop/mobile, visual login, dan accessibility terverifikasi.
- `npm run docker:prod:build`: **lulus**; image
  `petora-indonesia:local` berhasil dibangun.
- `npx next build`: **sukses** (13 route; halaman dengan query DB
  menjadi dynamic)
- `npm ci`: **berjalan** (dengan peringatan install-script untuk
  `@prisma/engines` dan `prisma`)
- `sh -n scripts/backup.sh`: **lulus** setelah perbaikan verifikasi prefix
  backup.
- `sh -n scripts/qa-e2e.sh`: **lulus**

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
- `e2e/setup-login.spec.ts`: setup owner, setup lock, dan login.
- `src/components/ui/*`: primitive design system divalidasi melalui
  typecheck, lint, build, dan E2E.
- `e2e/design-system.spec.ts`: snapshot login desktop/mobile dan
  pemeriksaan token warna primary.
- `e2e/setup-login.spec.ts`: snapshot admin desktop/mobile pada
  instalasi bersih.
- Portal admin, staff, dan customer: form visible, alert, empty state,
  serta control pilihan dimigrasikan ke primitive design system.

## Yang belum diverifikasi

- Database integration domain lain belum tersedia.
- E2E alur POS → pembayaran → refund belum tersedia.

## Hasil

Seluruh unit test yang ada di repository lulus. Typecheck, lint, Prisma
validate, dan Next production build lulus.
