# Arsitektur PETORA INDONESIA

PETORA INDONESIA adalah aplikasi web self-hosted, single-tenant untuk
pengelolaan petshop dan klinik hewan. Satu instalasi menggunakan satu
database PostgreSQL dan tidak membangun tenant switcher lintas bisnis.

## Stack Phase 0

- Next.js App Router + TypeScript
- Tailwind CSS
- PostgreSQL + Prisma
- Zod untuk validasi environment
- Vitest untuk unit test
- Docker Compose untuk PostgreSQL development

## Runtime

- Server Components digunakan sebagai default.
- Route Handler `/api/health` memeriksa environment dan koneksi database.
- Database client dibuat sebagai singleton untuk development.
- Konfigurasi runtime berasal dari environment; secret tidak disimpan
  dalam source tree.

## Application shell

Phase 1 menyediakan token warna PETORA, komponen UI dasar, dan shell
responsif untuk portal Admin, Staff, dan Pelanggan. Dashboard saat ini
menampilkan empty state yang jujur dan belum memuat statistik produksi.

## Authentication and RBAC

Phase 2 menggunakan password bcrypt, signed JWT HMAC, cookie HttpOnly,
SameSite=Lax, dan Secure pada produksi. Setup owner pertama atomik dan
menutup instalasi setelah sukses. Proxy memeriksa peran sebelum akses
portal. Audit log mencatat login dan penyelesaian instalasi.

## Customer and pet foundation

Phase 3 menghubungkan satu akun pelanggan dengan satu profil pelanggan
dan banyak hewan. Setiap perubahan hewan memeriksa `customerProfileId`
sebelum menulis data. Attachment disimpan sebagai metadata privat dan
tidak menyimpan binary dalam database. Owner/admin dapat membuat akun
pelanggan; pelanggan hanya dapat mengelola hewan miliknya.

## Clinical core

Phase 4 menyediakan layanan, profil dokter, appointment, status workflow,
rekam medis, vital sign, diagnosis, tindakan, resep, dan vaksinasi.
Rekam medis hanya ditampilkan kepada pelanggan ketika dokter memilih
`visibleToCustomer`. Semua perubahan klinis dicatat melalui audit log.

## Production deployment

Phase 8 menggunakan Dockerfile multi-stage, standalone Next.js, PostgreSQL
17, migration otomatis pada startup, named volumes, health checks, dan
least-privilege runtime. Database tetap private; aplikasi dipublikasikan
melalui host port yang dapat diarahkan reverse proxy HTTPS.

Installer menghasilkan `.env`, secret acak, dan menjalankan Compose.
Backup menggunakan PostgreSQL custom dump; restore memerlukan konfirmasi
eksplisit. Update membuat backup sebelum build dan restart.

## Petshop core

Phase 5 menyediakan kategori, produk, supplier, purchase order,
inventory movement, stok atomik, POS, pembayaran, refund, dan expense
domain. Penjualan dan refund dijalankan dalam transaksi database;
pergerakan stok selalu dicatat.

## Advanced operations

Phase 6 menyediakan grooming, rawat inap, monitoring, notifikasi pelanggan,
katalog produk, dan pesanan pelanggan. Pesanan pelanggan menggunakan
transaksi atomik yang mengurangi stok dan membuat sale/payment. Semua
perubahan grooming/rawat inap dicatat melalui audit log.

## Reports and business controls

Phase 7 menyediakan dashboard agregat dari data aktual, laporan periode,
ringkasan penjualan/refund/pengeluaran, pencatatan expense, dan export
CSV. Export dibatasi untuk OWNER/ADMIN dan menetralkan formula spreadsheet.

## Data

Migrasi awal membuat tabel `installations` untuk status setup lokal.
Skema operasional akan ditambahkan per domain melalui Prisma migrations.
