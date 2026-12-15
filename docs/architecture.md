# Arsitektur PETORA INDONESIA

PETORA INDONESIA adalah aplikasi web self-hosted, single-tenant. Satu
instalasi melayani satu bisnis dan memiliki satu database PostgreSQL.

## Komponen utama

- **Next.js App Router**: Server Components, Server Actions, Route Handler,
  proxy RBAC, dan standalone production output.
- **PostgreSQL**: data operasional, transaksi, audit, dan status instalasi.
- **Prisma 7**: schema, migration, typed query, dan PostgreSQL adapter.
- **Docker Compose**: aplikasi, PostgreSQL, named volumes, health checks,
  dan network internal.
- **Tailwind CSS**: design tokens dan UI responsif.
- **Design system PETORA**: token warna semantik, primitive form, alert,
  badge, empty state, page header, card, dan button yang dipakai lintas
  portal.
- **Vitest**: unit dan regression test.

## Batas sistem

- Tidak menggunakan tenant switcher atau data lintas bisnis.
- Database tidak dipublikasikan ke host atau internet.
- Secret dibaca dari environment dan tidak disimpan dalam image.
- Upload persisten disimpan pada named volume `/app/uploads`.
- Komunikasi keluar tidak aktif secara default.

## Alur runtime

1. Browser mengakses aplikasi melalui reverse proxy atau host port.
2. Proxy memeriksa cookie session dan role portal.
3. Server Action memvalidasi input, memeriksa role/ownership, lalu menjalankan
   query atau transaksi Prisma.
4. Prisma mengakses PostgreSQL melalui adapter.
5. Response menggunakan security headers dan cookie aman.

## Design system

- Token warna utama: forest, sage, gold, paper, background, foreground,
  muted, border, danger, success, warning, dan info.
- Primitive UI berada di `src/components/ui` dan menggunakan `cn()` untuk
  merge class Tailwind yang aman.
- Form control memakai `Input`, `Select`, `Textarea`, dan `FormField`
  dengan label, helper/error, focus, disabled, dan required state.
- `Alert`, `Badge`, `EmptyState`, `PageHeader`, `Card`, dan `Button`
  menyediakan state semantik yang konsisten.
- `Checkbox` menyediakan control pilihan biner dengan focus dan accent
  yang konsisten.
- Kontras teks sekunder memakai token `muted`; `text-forest/60` tidak
  digunakan untuk teks kecil karena gagal WCAG AA pada latar putih.
- Form admin, laporan, user/role, setup, login, POS, dan profil hewan
  menggunakan primitive yang sama.
- Form appointment, rekam medis, vaksinasi, grooming, rawat inap, dan
  katalog customer menggunakan primitive yang sama.
- `PortalShell` menyediakan sidebar desktop dan navigasi horizontal mobile
  berdasarkan role serta permission.

## Domain data

Skema dibagi per domain:

- **Identitas**: User, Role, Permission, CustomerProfile, BusinessProfile.
- **Hewan**: Pet, PetAttachment, ownership pelanggan.
- **Klinik**: Service, Appointment, MedicalRecord, VitalSign, Diagnosis,
  Treatment, Prescription, Vaccine, VaccinationRecord.
- **Petshop**: Product, Category, Supplier, PurchaseOrder, InventoryMovement,
  StockAdjustment, Sale, SaleItem, Payment, Expense.
- **Operasional**: GroomingJob, InpatientStay, Notification.
- **Kontrol**: Installation, SystemSetting, AuditLog.

## Transaksi kritis

- Setup owner: transaksi atomik dengan lock status instalasi.
- Penjualan: guard stok, decrement atomik, sale/item/payment/movement.
- Refund: status sale dan pengembalian stok dalam transaksi.
- Purchase order: penerimaan barang dan stok dalam transaksi.
- Rekam medis: record, vital, diagnosis, tindakan, resep, status appointment,
  dan audit dalam transaksi.
- Pesanan pelanggan: sale/payment/movement dalam transaksi.

POS menggunakan reservation stok atomik, status guard untuk
payment/cancel/refund, dan inventory movement untuk perubahan stok.

## Roadmap operasional aktif

Prioritas berikutnya adalah appointment cancellation/rescheduling:

- Pelanggan dapat membatalkan appointment miliknya jika status masih
  `REQUESTED` atau `CONFIRMED` dan jadwal berada di masa depan.
- Staff dapat menjadwalkan ulang appointment `REQUESTED` atau `CONFIRMED`
  ke waktu masa depan.
- Reschedule mempertahankan status appointment dan memeriksa konflik
  jadwal dokter.
- Pembatalan dan reschedule dijalankan atomik dengan audit log.

Detail aturan dan kriteria penerimaan tersedia di
[Roadmap Fitur Operasional](./operational-roadmap.md).

Appointment search/filter dijalankan di server dengan Prisma
`AppointmentWhereInput`, mengikuti timezone bisnis dan pembatasan role.

Dashboard antrean harian menggunakan `groupBy` Prisma untuk hari lokal
bisnis, dengan status count dan pembatasan role.

Pengingat appointment/vaksin memakai `SystemSetting` untuk konfigurasi,
dedupe key pada `Notification`, dan sweep manual yang dapat dijalankan
dengan permission settings.

Scheduler internal menggunakan `POST /api/internal/reminders`, membandingkan
`Authorization: Bearer` dengan `CRON_SECRET`, dan menjalankan sweep dengan
PostgreSQL advisory lock.

Notification outbox bersifat provider-agnostic. Consent pelanggan
menentukan channel email/WhatsApp, dan delivery dibuat sebagai `PENDING`
hingga provider eksternal dikonfigurasi.

## Keamanan

- Password bcrypt cost 12.
- Signed JWT HS256, cookie HttpOnly, SameSite=Lax, Secure pada production.
- Login rate limit per IP/email.
- RBAC di proxy dan Server Actions.
- Ownership check untuk data pelanggan/hewan.
- Rekam medis hanya dibagikan jika `visibleToCustomer=true`.
- CSP, frame denial, no-sniff, referrer policy, permissions policy, dan
  cross-origin isolation.

## Deployment

Dockerfile production menggunakan multi-stage build dan runtime non-root.
Container app menjalankan migration pada startup. PostgreSQL dan app berada
pada network internal; app memiliki network publik untuk host port/reverse
proxy. Named volumes mempertahankan database dan upload.
