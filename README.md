# PETORA INDONESIA

PETORA INDONESIA adalah aplikasi web **self-hosted, single-tenant** untuk
pengelolaan petshop dan klinik hewan. Setiap instalasi menggunakan satu
database PostgreSQL dan melayani satu bisnis.

## Portal

- **Admin / Owner**: pelanggan, staf, layanan, inventori, POS, finance,
  laporan, konfigurasi, dan audit.
- **Dokter / Staff**: appointment, rekam medis, vaksinasi, grooming,
  rawat inap, dan POS untuk petshop staff.
- **Pelanggan**: profil hewan, appointment, rekam medis yang dibagikan,
  vaksinasi, notifikasi, katalog, dan pesanan.

## Teknologi

- Next.js App Router dan TypeScript
- Tailwind CSS
- PostgreSQL dan Prisma 7
- Docker Compose
- Vitest dan ESLint

## Menjalankan development

```sh
cp .env.example .env
docker compose up -d database
npm run prisma:generate
npm run prisma:migrate
npm run dev
```

Pastikan `SESSION_SECRET` berisi minimal 32 karakter acak. Health check:
`http://localhost:3000/api/health`.

## Instalasi production

```sh
cp .env.example .env
chmod 600 .env
scripts/install.sh
```

Lihat [panduan instalasi](./docs/installation.md), [backup dan restore](./docs/backup-restore.md),
serta [indeks dokumentasi](./docs/index.md).

## Quality gates

```sh
npm run release:check
```

Gate ini menjalankan format, lint, typecheck, test, dependency audit,
Prisma validation, build, Docker image build, dan validasi Compose.

## Dokumentasi

- [Arsitektur](./docs/architecture.md)
- [Roadmap fitur operasional](./docs/operational-roadmap.md)
- [Admin / Owner](./docs/user-admin.md)
- [Dokter / Staff](./docs/user-clinical.md)
- [Pelanggan](./docs/user-customer.md)
- [Security](./docs/security.md)
- [Performance](./docs/performance.md)
- [Release](./docs/release.md)
- [Changelog](./CHANGELOG.md)
