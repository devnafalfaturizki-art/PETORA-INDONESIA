# Changelog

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
