# PETORA INDONESIA

PETORA INDONESIA adalah aplikasi self-hosted, single-tenant untuk
pengelolaan petshop dan klinik hewan. Repository ini sedang dikembangkan
secara bertahap sesuai `AGENTS.md`.

## Phase 0

Phase 0 menyediakan fondasi Next.js App Router, TypeScript, Tailwind,
Prisma/PostgreSQL, validasi environment, test, health endpoint, dan
Docker Compose development.

## Menjalankan lokal

1. Salin environment:

   ```bash
   cp .env.example .env
   ```

2. Jalankan PostgreSQL:

   ```bash
   docker compose up -d database
   ```

3. Generate client dan jalankan migration:

   ```bash
   npm run prisma:generate
   npm run prisma:migrate
   ```

   Pastikan `SESSION_SECRET` di `.env` berisi minimal 32 karakter acak.

4. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

Health check tersedia di `http://localhost:3000/api/health`.

Setelah setup owner selesai, owner/admin dapat membuat akun pelanggan
melalui `/admin`. Pelanggan dapat masuk melalui `/login` dan mengelola
profil hewan melalui `/customer`.

Owner/admin dapat membuat layanan, akun dokter, dan vaksin melalui
`/admin`. Pelanggan dapat membuat appointment melalui `/customer`.
Dokter melalui `/staff` dapat mengubah status appointment, membuat
rekam medis/prescription, dan mencatat vaksinasi.

Owner/admin melalui `/admin` dapat mengelola kategori, supplier,
produk, stok, purchase order, POS, pembayaran, dan refund. Setiap
penjualan/refund memperbarui stok secara atomik dan mencatat movement.

Groomer dapat mengelola pekerjaan grooming melalui `/staff`.
Veterinarian dapat mengelola rawat inap dan monitoring. Owner/admin dapat
mengirim notifikasi pelanggan. Pelanggan dapat melihat katalog, membuat
pesanan, dan menandai notifikasi sebagai dibaca melalui `/customer`.

Owner/admin dapat membuka `/admin/reports` untuk melihat laporan periode,
mencatat pengeluaran, dan mengunduh laporan penjualan CSV.

## Production

```sh
cp .env.example .env
chmod 600 .env
scripts/install.sh
```

Dokumentasi lengkap tersedia di `docs/installation.md` dan
`docs/backup-restore.md`.

Panduan pengguna tersedia di `docs/user-admin.md`,
`docs/user-clinical.md`, dan `docs/user-customer.md`.

## Quality gates

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npm run build
npm run prisma:validate
docker compose config
```

Detail arsitektur dan status fase tersedia di `docs/architecture.md` dan
`docs/roadmap.md`.
