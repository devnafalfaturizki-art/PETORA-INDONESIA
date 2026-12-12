# AGENTS.md --- PETORA INDONESIA

Dokumen ini adalah instruksi utama bagi AI coding agents dan developer
agents yang mengembangkan PETORA INDONESIA. Baca seluruh dokumen ini
sebelum mengubah kode. Gunakan dokumen ini sebagai sumber keputusan
produk dan standar kerja proyek.

## 1. Misi Produk

Bangun **PETORA INDONESIA**, aplikasi web terintegrasi untuk pengelolaan
**petshop dan klinik hewan**. Produk didistribusikan sebagai aplikasi
**self-hosted, single-tenant**, sehingga setiap bisnis memasang satu
instalasi PETORA pada server/VPS miliknya sendiri dan memiliki database
operasional terpisah.

PETORA memiliki tiga portal dalam satu instalasi:

1.  **Admin / Business Owner** --- mengelola konfigurasi dan seluruh
    operasional bisnis sesuai hak akses.
2.  **Dokter / Staff** --- menjalankan pekerjaan klinik dan operasional
    yang diizinkan.
3.  **Pelanggan** --- mengelola profil hewan, membuat appointment,
    melihat riwayat kesehatan, dan menggunakan fitur pelanggan yang
    tersedia.

Selain aplikasi bisnis, PETORA memiliki **installer Docker** dan
**Installation Wizard** berbasis browser agar owner dapat memasang dan
mengonfigurasi sistem secara mandiri.

Tujuan agent adalah mengembangkan produk secara bertahap dari fondasi
proyek sampai aplikasi siap dijalankan, diuji, didokumentasikan, dan
dipasang pada server. Jangan hanya membuat mockup atau halaman statis
ketika fungsi backend diperlukan.

## 2. Keputusan Produk yang Sudah Tetap

Jangan mengubah keputusan berikut tanpa instruksi eksplisit dari pemilik
proyek.

  -----------------------------------------------------------------------
  Area                                Keputusan
  ----------------------------------- -----------------------------------
  Nama produk                         PETORA INDONESIA

  Domain produk (rencana)             petora.id / install.petora.id;
                                      jangan menganggap domain sudah
                                      aktif

  Produk                              Petshop + Veterinary Clinic
                                      Management

  Arsitektur distribusi               Single-Tenant Self-Hosted

  Isolasi data                        Satu instalasi dan database
                                      tersendiri untuk setiap bisnis

  Deployment                          VPS/server milik owner

  Container                           Docker

  Orkestrasi                          Docker Compose

  Framework                           Next.js

  Bahasa                              TypeScript

  Database                            PostgreSQL

  ORM                                 Prisma

  UI                                  Tailwind CSS + shadcn/ui

  Design direction                    Premium Veterinary, Apple-inspired,
                                      modern, minimal, profesional

  Portal                              Admin/Owner, Dokter/Staff,
                                      Pelanggan

  Installer                           Automated Docker Installer

  Setup awal                          Browser-based Installation Wizard
  -----------------------------------------------------------------------

**Penting:** Single-tenant berarti satu instalasi PETORA hanya melayani
satu bisnis/organisasi. Jangan membangun shared multi-tenant SaaS,
tenant switcher, atau model database lintas bisnis sebagai arsitektur
utama. Jika bisnis memiliki beberapa cabang, dukung sebagai
cabang/lokasi di dalam instalasi yang sama hanya jika fitur cabang
memang diimplementasikan dan diaktifkan.

## 3. Prinsip Kerja Agent

1.  Periksa repository, struktur file, package manager, dependensi, dan
    status git sebelum melakukan perubahan.
2.  Jika repository sudah berisi implementasi, pertahankan dan
    tingkatkan; jangan menimpa pekerjaan yang valid.
3.  Buat rencana kerja singkat berdasarkan kondisi repository, lalu
    kerjakan secara berurutan sampai fitur yang ditugaskan selesai.
4.  Jangan berhenti pada analisis atau rencana jika tugas implementasi
    sudah jelas.
5.  Jangan mengklaim fitur selesai sebelum kode, validasi, dan pengujian
    yang relevan benar-benar dilakukan.
6.  Jangan meninggalkan tombol, form, menu, atau aksi utama yang hanya
    berupa dekorasi. Semua kontrol yang ditampilkan harus berfungsi atau
    diberi status nonaktif dengan alasan yang jelas.
7.  Jangan menggunakan data contoh sebagai data operasional. Seed/demo
    data harus ditandai secara eksplisit dan tidak boleh masuk ke
    instalasi produksi secara default.
8.  Jangan membuat keputusan produk besar secara diam-diam. Jika
    keputusan benar-benar menghalangi implementasi, ajukan satu
    pertanyaan spesifik. Untuk detail teknis yang tidak mengubah
    keputusan produk, pilih default yang aman, dokumentasikan, dan
    lanjutkan.
9.  Kerjakan fitur vertikal: UI, validasi, backend, database, otorisasi,
    dan tes harus diselesaikan bersama.
10. Perbarui dokumentasi dan daftar pekerjaan ketika struktur atau
    perilaku sistem berubah.
11. Gunakan bahasa Indonesia untuk antarmuka pengguna secara default.
    Struktur kode, nama variabel, dan dokumentasi teknis boleh
    menggunakan bahasa Inggris secara konsisten.
12. Jangan memasukkan secret, credential, private key, atau data
    pelanggan ke repository.
13. Jangan melakukan operasi destruktif pada database atau file pengguna
    tanpa backup dan persetujuan eksplisit.
14. Hindari overengineering. Bangun fondasi yang dapat dikembangkan,
    tetapi jangan menambah modul yang belum termasuk ruang lingkup.

## 4. Standar Teknologi dan Implementasi

### 4.1 Next.js

-   Gunakan Next.js dengan App Router dan TypeScript.
-   Gunakan Server Components secara default.
-   Gunakan Client Components hanya ketika diperlukan untuk interaksi
    browser/state.
-   Gunakan Route Handlers atau Server Actions secara konsisten untuk
    operasi backend; pilih pola berdasarkan kebutuhan dan
    dokumentasikan.
-   Terapkan validasi input di server. Validasi client hanya untuk
    pengalaman pengguna, bukan sebagai kontrol keamanan.
-   Jangan mengekspos secret atau akses database ke client bundle.
-   Terapkan error handling, loading state, empty state, dan not-found
    state.
-   Gunakan pagination/filtering di server untuk daftar data yang dapat
    tumbuh besar.
-   Jangan melakukan query database langsung dari komponen client.

### 4.2 TypeScript

-   Aktifkan strict type checking.
-   Hindari `any`; jika terpaksa, beri alasan dan batasi cakupannya.
-   Gunakan tipe domain yang jelas.
-   Hindari duplikasi tipe antara API, form, dan domain; gunakan
    schema/type yang dapat dipakai ulang jika tepat.

### 4.3 PostgreSQL dan Prisma

-   PostgreSQL adalah database utama.
-   Prisma adalah ORM dan migration tool.
-   Semua perubahan skema harus melalui Prisma migrations.
-   Jangan mengandalkan `prisma db push` untuk deployment produksi.
-   Tambahkan index, unique constraint, foreign key, dan aturan
    penghapusan sesuai kebutuhan domain.
-   Gunakan transaksi database untuk operasi yang harus atomik, misalnya
    penjualan yang mengurangi stok.
-   Simpan waktu secara konsisten (UTC di database bila sesuai),
    tampilkan menurut zona waktu bisnis yang dapat dikonfigurasi.
-   Gunakan `Decimal`/numeric untuk nominal uang; jangan gunakan
    floating point untuk perhitungan uang.
-   Simpan histori penting yang dibutuhkan untuk audit, bukan hanya
    menimpa data tanpa jejak.
-   Sediakan strategi backup dan restore yang terdokumentasi.

### 4.4 UI dan Design System

Arah visual PETORA:

-   Premium Veterinary, Apple-inspired, modern, elegan, profesional.
-   Layout bersih dengan whitespace memadai.
-   Navigasi dan hierarki informasi jelas.
-   Rounded corners secukupnya, border halus, shadow minimal.
-   Animasi/transisi lembut dan tidak mengganggu.
-   Hindari gradient berlebihan, ornamen ramai, dan tampilan petshop
    kekanak-kanakan.
-   Gunakan ikon Lucide secara konsisten.
-   Gunakan komponen shadcn/ui dan Tailwind CSS; jangan membangun ulang
    komponen dasar tanpa alasan.
-   Pastikan desain responsif untuk desktop, tablet, dan ponsel.
-   Pastikan aksesibilitas: label form, keyboard navigation, focus
    state, kontras warna, dan semantic HTML.

Palet awal (dapat disempurnakan melalui design tokens):

-   Forest Green: `#173B32`
-   Sage Green: `#A8B9A6`
-   Soft Gray: `#F5F6F7`
-   Charcoal: `#20252B`
-   Muted Gold: `#B9A477`
-   White: `#FFFFFF`

Gunakan token CSS/theme, jangan menanamkan warna berulang secara acak di
seluruh komponen. Gold hanya aksen, bukan warna dominan.

### 4.5 Authentication dan Authorization

-   Implementasikan autentikasi yang aman dan kompatibel dengan
    deployment self-hosted.
-   Pilih library autentikasi yang terawat dan cocok dengan versi
    Next.js yang digunakan; verifikasi dokumentasi dan kompatibilitas
    sebelum integrasi.
-   Password harus di-hash dengan algoritma yang sesuai; jangan pernah
    menyimpan password plaintext.
-   Terapkan session lifecycle, logout, reset password, dan proteksi
    brute-force/rate limiting pada endpoint sensitif.
-   Terapkan Role-Based Access Control (RBAC) di server.
-   Jangan mengandalkan penyembunyian menu di frontend sebagai
    otorisasi.
-   Periksa izin pada setiap operasi baca/tulis yang sensitif.
-   Akun pelanggan hanya boleh mengakses profil, hewan, appointment,
    pesanan, dan rekam medis miliknya sendiri.
-   Dokter/staff hanya dapat mengakses data dan tindakan sesuai role
    serta penugasan/izin.
-   Admin/Owner mengelola instalasi bisnis sesuai permission.
-   Sediakan role dan permission yang dapat dikonfigurasi secara aman;
    hindari satu role superuser untuk semua staff.

Role awal yang disarankan: `OWNER`, `ADMIN`, `VETERINARIAN`,
`RECEPTIONIST`, `PETSHOP_STAFF`, `GROOMER`, `CUSTOMER`. Sesuaikan role
bila kebutuhan implementasi menunjukkan model yang lebih tepat. Jangan
memberikan akses medis kepada staff non-medis tanpa permission yang
eksplisit.

## 5. Struktur Portal dan Ruang Lingkup Fitur

Implementasikan modul berikut secara bertahap. Jangan menganggap semua
fitur harus dibuat dalam satu tahap; prioritaskan fondasi dan alur
bisnis utama.

### 5.1 Portal Admin / Business Owner

**Dashboard** - Ringkasan pelanggan dan hewan terdaftar. - Ringkasan
penjualan, transaksi, pendapatan, dan layanan. - Jadwal appointment dan
antrean hari ini. - Peringatan stok minimum dan produk kedaluwarsa. -
Ringkasan aktivitas terbaru.

**Business Profile & Settings** - Nama bisnis, logo, alamat, kontak, jam
operasional. - Identitas petshop/klinik dan informasi publik. - Zona
waktu, mata uang, format tanggal, pajak, nomor dokumen. - Konfigurasi
modul yang digunakan. - Pengaturan printer dan notifikasi jika didukung.

**User, Role & Permission** - Membuat, mengubah, menonaktifkan akun
staff. - Mengatur role dan permission. - Reset akses akun. - Riwayat
aktivitas penting.

**Product & Inventory** - Kategori, produk, SKU/barcode, foto, harga
beli/jual. - Supplier dan purchase order. - Barang masuk/keluar,
penyesuaian, transfer bila ada cabang. - Stok minimum, stock opname,
retur, kedaluwarsa. - Riwayat pergerakan stok.

**POS & Sales** - Pencarian/scan produk, cart, diskon, pajak. -
Pembayaran dan metode pembayaran. - Cetak/unduh struk. - Riwayat
transaksi, pembatalan, retur/refund dengan audit trail. - Pengurangan
stok harus atomik dengan pencatatan penjualan.

**Customer Management** - Profil pemilik hewan dan kontak. - Daftar
hewan milik pelanggan. - Riwayat pembelian dan kunjungan. - Catatan
pelanggan yang relevan.

**Veterinary & Service Management** - Data dokter dan jadwal praktik. -
Layanan klinik, harga, durasi. - Appointment dan antrean. - Pemeriksaan,
diagnosis, tindakan, resep, vaksinasi. - Grooming dan layanan
tambahan. - Rawat inap jika modul ini diaktifkan.

**Finance & Reports** - Pendapatan dan pengeluaran. - Pembelian,
pembayaran, hutang/piutang jika diimplementasikan. - Laporan penjualan,
stok, pelanggan, kunjungan, layanan. - Ekspor PDF/Excel jika diperlukan
dan diuji. - Hindari menyebut laporan sebagai laporan akuntansi penuh
bila jurnal akuntansi belum tersedia.

### 5.2 Portal Dokter / Staff

-   Dashboard dan jadwal kerja.
-   Daftar pasien/hewan yang dapat diakses.
-   Profil hewan dan pemilik.
-   Appointment dan antrean.
-   Pemeriksaan dan rekam medis.
-   Anamnesis, pemeriksaan fisik, berat badan, suhu tubuh.
-   Diagnosis, tindakan, catatan dokter.
-   Resep dan instruksi penggunaan obat.
-   Vaksinasi: jenis, tanggal, batch/lot bila tersedia, jadwal
    berikutnya.
-   Lampiran dokumen/foto hasil pemeriksaan.
-   Grooming dan layanan: status pekerjaan serta catatan.
-   Rawat inap: lokasi/kandang, monitoring, obat, makan, tindakan,
    status pulang.
-   Semua perubahan data medis harus memiliki pencatat dan timestamp.

### 5.3 Portal Pelanggan

-   Dashboard ringkasan hewan dan aktivitas.
-   Profil pelanggan dan pengaturan akun.
-   Tambah/kelola profil hewan: nama, foto, spesies, ras, jenis kelamin,
    tanggal lahir, berat, warna, microchip ID, alergi, dan catatan
    khusus.
-   Monitoring kesehatan berdasarkan data yang dicatat klinik: grafik
    berat badan, riwayat pemeriksaan, vaksinasi, pengobatan, dan catatan
    kesehatan.
-   Rekam medis digital yang diterbitkan/diizinkan klinik.
-   Appointment booking: layanan, dokter, tanggal, slot waktu, status,
    ubah/batal sesuai kebijakan.
-   Pengingat vaksin dan pemeriksaan.
-   Katalog produk, keranjang, checkout, dan riwayat pesanan jika fitur
    e-commerce diaktifkan.
-   Riwayat transaksi dan notifikasi.
-   Pelanggan tidak boleh mengubah diagnosis, tindakan, resep, atau data
    medis yang dibuat tenaga klinis.

**Prinsip monitoring:** tampilkan data aktual yang dicatat
petugas/dokter. Jangan membuat diagnosis otomatis, menyimpulkan kondisi
medis, atau memberi status "sehat" tanpa dasar klinis yang jelas. Label
status harus berasal dari aturan yang transparan atau penilaian tenaga
medis.

### 5.4 Super Admin PETORA

Super Admin adalah alat pengelolaan produk/distribusi PETORA, bukan
bagian dari data operasional bisnis yang di-host owner. Implementasikan
hanya jika memang ada layanan pusat PETORA yang diperlukan.

Ruang lingkup potensial: - Informasi versi/release. - Distribusi paket
update. - Dokumentasi dan dukungan instalasi. - Validasi
lisensi/aktivasi jika model lisensi telah ditentukan.

Jangan membuat sistem telemetry, remote access, atau pengiriman data
pelanggan ke PETORA secara default. Setiap komunikasi keluar harus
transparan, minimal, aman, dan dapat dikonfigurasi.

## 6. Installer Docker dan Installation Wizard

Installer adalah bagian inti produk, bukan tambahan dokumentasi saja.

### 6.1 Prinsip deployment

-   Gunakan Docker Compose.
-   Pisahkan service aplikasi Next.js dan PostgreSQL.
-   Gunakan named volumes untuk data PostgreSQL dan file persisten.
-   Gunakan health checks dan restart policy yang sesuai.
-   Gunakan image yang dipin ke versi/tag yang jelas; hindari `latest`
    untuk deployment produksi.
-   Jalankan container dengan prinsip least privilege jika memungkinkan.
-   Jangan mengekspos port database ke internet secara default.
-   Simpan secret di `.env`/secret management server, bukan di image
    atau repository.
-   Sediakan reverse proxy HTTPS (misalnya Nginx atau solusi setara) dan
    dokumentasikan konfigurasi domain/TLS.
-   Sediakan mekanisme upgrade dan rollback yang terdokumentasi.
-   Sediakan backup database dan file upload; backup harus dapat diuji
    restore-nya.

### 6.2 Alur installer

1.  Owner menyiapkan VPS/domain dan mengakses shell server.
2.  Owner memasang Docker Engine dan Docker Compose plugin, atau
    menggunakan skrip bootstrap yang didokumentasikan.
3.  Owner mengunduh paket/rilis PETORA dari sumber resmi.
4.  Owner menjalankan skrip instalasi yang telah diverifikasi.
5.  Installer memeriksa OS, Docker, resource minimum, port, disk, dan
    izin direktori.
6.  Installer membuat file konfigurasi dengan secret acak yang aman.
7.  Docker Compose membuat container aplikasi dan database.
8.  Aplikasi menjalankan database migration secara aman.
9.  Owner membuka domain/URL instalasi dan menyelesaikan Installation
    Wizard.
10. Wizard membuat akun OWNER pertama, mengatur profil bisnis, zona
    waktu, dan modul.
11. Installer mengunci setup awal setelah sukses dan mengarahkan ke
    halaman login.

Contoh perintah distribusi seperti `curl ... | bash` hanya boleh
digunakan jika sumber unduhan resmi, TLS, integritas paket/checksum, dan
proses verifikasi rilis sudah tersedia. Jangan menampilkan contoh URL
yang belum aktif seolah-olah sudah dapat digunakan.

### 6.3 Installation Wizard

Tahapan UI: 1. Welcome & license/notice. 2. System requirements check.
3. Database connection check (atau validasi database yang telah dibuat
oleh Compose). 4. Create owner account. 5. Business profile. 6. Module
selection. 7. Final review, migration, dan completion.

Wizard harus: - Memvalidasi semua input di server. - Menolak setup ulang
jika instalasi telah selesai, kecuali melalui prosedur reset
administratif yang aman. - Tidak menampilkan password/database secret
setelah disimpan. - Menggunakan token/setup lock yang aman. - Tidak
menyediakan endpoint setup terbuka setelah instalasi selesai. -
Menangani kegagalan dan memberi pesan pemulihan yang jelas. - Menjaga
agar proses retry tidak membuat akun atau data duplikat. - Memiliki
halaman status kesehatan sistem yang tidak membocorkan secret.

### 6.4 Update, Backup, dan Restore

-   Setiap release memiliki versi dan changelog.
-   Backup sebelum migration/update.
-   Jalankan migration dengan prosedur yang terkontrol.
-   Jangan menghapus volume database saat update.
-   Dokumentasikan kompatibilitas versi dan jalur rollback.
-   Backup mencakup database serta file persisten yang dibutuhkan.
-   Restore harus memvalidasi file backup dan memperingatkan sebelum
    menimpa data.
-   Uji backup dan restore di environment staging sebelum menyatakan
    fitur siap produksi.

## 7. Data Domain dan Relasi Utama

Rancang skema database yang konsisten. Nama model dapat disesuaikan,
tetapi konsep domain berikut harus tercakup ketika modul terkait
dibangun:

-   `User`
-   `Role`
-   `Permission`
-   `UserRole` / relasi role
-   `BusinessProfile`
-   `CustomerProfile`
-   `Pet`
-   `PetAttachment`
-   `Appointment`
-   `AppointmentService`
-   `VeterinarianProfile`
-   `MedicalRecord`
-   `VitalSign` / pengukuran kesehatan
-   `Diagnosis`
-   `Treatment`
-   `Prescription`
-   `PrescriptionItem`
-   `Vaccine`
-   `VaccinationRecord`
-   `Service`
-   `Product`
-   `ProductCategory`
-   `Supplier`
-   `PurchaseOrder`
-   `PurchaseOrderItem`
-   `InventoryMovement`
-   `StockAdjustment`
-   `Sale`
-   `SaleItem`
-   `Payment`
-   `Expense`
-   `Notification`
-   `AuditLog`
-   `SystemSetting`
-   `Installation` (hanya untuk status setup lokal bila dibutuhkan;
    jangan membuat tenant table lintas bisnis)

Aturan relasi penting: - Satu pelanggan dapat memiliki banyak hewan. -
Satu hewan terhubung dengan satu pemilik aktif; perubahan kepemilikan
harus memiliki prosedur/histori yang jelas. - Satu hewan dapat memiliki
banyak appointment dan rekam medis. - Rekam medis dibuat oleh tenaga
klinis yang terautentikasi. - Appointment dapat berhubungan dengan
layanan, dokter, hewan, dan pemilik. - Penjualan memiliki item dan
pembayaran. - Inventory movement menjadi sumber histori perubahan
stok. - File medis dan foto harus memiliki kontrol akses. - Soft delete
hanya digunakan bila sesuai; data medis/transaksi tidak boleh hilang
tanpa kebijakan retensi dan audit.

Jangan membuat seluruh model sekaligus tanpa memahami alur. Buat skema
per domain dan migration kecil yang dapat diuji.

## 8. Keamanan, Privasi, dan Data Medis

Keamanan adalah syarat rilis, bukan fitur opsional.

-   Terapkan validasi server-side untuk semua input.
-   Terapkan authorization pada setiap operasi data.
-   Gunakan proteksi CSRF sesuai mekanisme framework/auth yang dipilih.
-   Cegah SQL injection dengan ORM/query parameterization.
-   Cegah XSS dengan output encoding dan sanitasi untuk konten HTML yang
    diizinkan.
-   Batasi ukuran dan tipe file upload; validasi MIME/content, jangan
    hanya ekstensi.
-   Simpan upload di lokasi privat; gunakan route terproteksi untuk
    mengakses dokumen sensitif.
-   Terapkan rate limiting pada login, reset password, dan endpoint
    publik.
-   Gunakan secure cookie, HttpOnly, SameSite, dan Secure pada HTTPS.
-   Jangan mencatat password, token, session cookie, atau secret di log.
-   Buat audit log untuk aktivitas penting: login sensitif, perubahan
    role, perubahan rekam medis, transaksi, refund, pengaturan sistem,
    backup/restore.
-   Batasi akses pelanggan hanya pada data miliknya.
-   Jangan gunakan data kesehatan hewan atau data pelanggan untuk
    analytics eksternal tanpa persetujuan dan kebutuhan yang sah.
-   Dokumentasikan retensi data dan proses ekspor/penghapusan sesuai
    kebijakan bisnis dan hukum yang berlaku.
-   Sediakan kebijakan backup yang aman dan enkripsi backup bila
    memungkinkan.

## 9. Testing dan Quality Gates

Jangan menyatakan milestone selesai sebelum pemeriksaan relevan lulus.

### 9.1 Pemeriksaan minimum

-   Formatting/lint.
-   TypeScript type check.
-   Unit tests untuk business logic.
-   Integration tests untuk database dan API.
-   End-to-end tests untuk alur kritis.
-   Prisma migration check.
-   Docker image build.
-   Docker Compose startup dan health check.
-   Security checks dasar dan dependency audit sesuai tool yang
    tersedia.

### 9.2 Alur kritis yang wajib diuji

1.  Instalasi baru sampai wizard selesai.
2.  Login/logout setiap jenis role.
3.  Owner membuat staff dan mengatur permission.
4.  Owner membuat pelanggan.
5.  Pelanggan membuat dan mengelola profil hewan.
6.  Pelanggan hanya melihat hewan dan data miliknya.
7.  Staff membuat appointment.
8.  Dokter membuat rekam medis.
9.  Pelanggan melihat rekam medis yang diizinkan.
10. Dokter mencatat vaksin dan jadwal berikutnya.
11. POS membuat penjualan dan stok berkurang secara benar.
12. Pembatalan/refund mengembalikan stok dan mencatat audit sesuai
    aturan.
13. Backup dan restore memulihkan database serta file.
14. Upgrade mempertahankan data dan volume.

### 9.3 Definition of Done

Sebuah fitur dianggap selesai jika: - Alur pengguna dan permission
berfungsi. - UI memiliki loading, empty, error, dan success states. -
Validasi client dan server tersedia. - Database migration tersedia jika
skema berubah. - Audit trail tersedia untuk operasi sensitif. - Tes yang
relevan lulus. - Tidak ada secret atau data sensitif di
repository/log. - Dokumentasi penggunaan/konfigurasi diperbarui. - Tidak
ada tombol/tautan palsu atau placeholder yang tampak seperti fitur
aktif.

## 10. Tahapan Pengembangan End-to-End

Laksanakan urutan berikut. Setiap tahap harus menghasilkan kode yang
dapat dijalankan dan diverifikasi.

### Phase 0 --- Repository Discovery & Project Foundation

-   Inspeksi repository dan toolchain.
-   Tetapkan struktur folder dan package manager.
-   Setup Next.js App Router, TypeScript, Tailwind, shadcn/ui.
-   Setup lint, formatter, environment validation.
-   Setup Docker Compose development.
-   Setup PostgreSQL dan Prisma.
-   Buat health endpoint dan README awal.

**Hasil:** aplikasi dapat dijalankan secara lokal dan melalui Docker
Compose.

### Phase 1 --- Design System & Application Shell

-   Buat design tokens PETORA.
-   Buat layout responsif.
-   Buat komponen form, table, dialog, dropdown, badge, toast,
    pagination.
-   Buat sidebar/top navigation sesuai portal.
-   Buat halaman login dan error states.
-   Buat navigasi yang hanya menampilkan menu sesuai permission.

**Hasil:** shell tiga portal konsisten dan siap diisi fitur.

### Phase 2 --- Authentication, RBAC & Business Setup

-   Implementasi autentikasi.
-   Implementasi role/permission.
-   Setup owner pertama.
-   Business profile dan system settings.
-   Proteksi route dan server actions/handlers.
-   Audit log dasar.

**Hasil:** instalasi memiliki owner yang aman dan akses berbasis peran.

### Phase 3 --- Customer & Pet Foundation

-   Customer management.
-   Pet profile dan attachment.
-   Relasi owner-pet.
-   Portal pelanggan dasar.
-   Ownership checks dan privacy tests.

**Hasil:** pelanggan dapat mengelola hewan dan hanya melihat data
miliknya.

### Phase 4 --- Appointment & Clinical Core

-   Master layanan.
-   Dokter dan jadwal.
-   Appointment dan antrean.
-   Medical records.
-   Vital signs.
-   Diagnosis, treatment, prescription.
-   Vaccination records dan reminders.
-   Clinical audit trail.

**Hasil:** alur klinik dari appointment sampai rekam medis berjalan.

### Phase 5 --- Petshop Core

-   Kategori dan produk.
-   Supplier dan pembelian.
-   Inventory movement.
-   POS dan pembayaran.
-   Retur/refund.
-   Struk dan laporan dasar.

**Hasil:** alur pembelian stok dan penjualan berjalan dengan konsistensi
stok.

### Phase 6 --- Services & Advanced Operations

-   Grooming dan layanan lain.
-   Pet boarding/inpatient jika diprioritaskan.
-   Monitoring kesehatan berbasis data.
-   Notifikasi pelanggan.
-   Katalog/online ordering jika diaktifkan.

**Hasil:** fitur tambahan terintegrasi tanpa mengganggu alur inti.

### Phase 7 --- Reports & Business Controls

-   Dashboard dengan data aktual.
-   Laporan operasional.
-   Export.
-   Finance sederhana sesuai ruang lingkup.
-   Settings dan audit log yang lebih lengkap.

**Hasil:** owner dapat memantau operasional bisnis.

### Phase 8 --- Production Docker Installer

-   Production Dockerfile.
-   Docker Compose production.
-   Health checks.
-   Reverse proxy/HTTPS guide.
-   Installer bootstrap.
-   Environment generation.
-   First-run wizard.
-   Migration dan setup lock.
-   Backup, restore, update, rollback.

**Hasil:** owner dapat memasang PETORA pada VPS sesuai panduan.

### Phase 9 --- Hardening, QA & Release

-   Regression tests.
-   Security review.
-   Performance review.
-   Test instalasi bersih pada VPS/staging.
-   Test upgrade dan restore.
-   Dokumentasi owner, staff, dan deployment.
-   Changelog dan release package.

**Hasil:** release PETORA yang dapat dipasang, digunakan, dan
dipelihara.

## 11. Struktur Repository yang Disarankan

Sesuaikan dengan kondisi repository, tetapi jaga pemisahan domain dan
tanggung jawab.

``` text
petora/
├── AGENTS.md
├── README.md
├── CHANGELOG.md
├── package.json
├── next.config.ts
├── tsconfig.json
├── Dockerfile
├── docker-compose.yml
├── prisma/
│   ├── schema.prisma
│   ├── migrations/
│   └── seed.ts
├── public/
├── docs/
│   ├── architecture.md
│   ├── installation.md
│   ├── backup-restore.md
│   ├── user-admin.md
│   ├── user-clinical.md
│   └── user-customer.md
├── scripts/
│   ├── install.sh
│   ├── update.sh
│   ├── backup.sh
│   └── restore.sh
└── src/
    ├── app/
    │   ├── (public)/
    │   ├── (auth)/
    │   ├── admin/
    │   ├── staff/
    │   ├── customer/
    │   ├── setup/
    │   └── api/
    ├── components/
    │   ├── ui/
    │   ├── layout/
    │   └── shared/
    ├── features/
    │   ├── auth/
    │   ├── users/
    │   ├── business/
    │   ├── customers/
    │   ├── pets/
    │   ├── appointments/
    │   ├── clinical/
    │   ├── inventory/
    │   ├── products/
    │   ├── sales/
    │   ├── services/
    │   ├── reports/
    │   └── notifications/
    ├── lib/
    │   ├── auth/
    │   ├── db/
    │   ├── env/
    │   ├── permissions/
    │   ├── storage/
    │   └── utils/
    └── styles/
```

Jangan memaksakan struktur ini jika repository yang ada sudah memiliki
struktur yang lebih baik. Hindari membuat satu file raksasa untuk semua
logika.

## 12. Standar UX dan Konten

-   Bahasa UI default: Bahasa Indonesia.
-   Format tanggal dan angka mengikuti locale yang dikonfigurasi;
    default awal dapat menggunakan `id-ID`.
-   Mata uang awal dapat menggunakan IDR, tetapi harus dapat
    dikonfigurasi.
-   Gunakan istilah yang konsisten: Pelanggan, Hewan/Pasien, Dokter,
    Appointment/Kunjungan, Rekam Medis, Vaksinasi, Produk, Stok,
    Penjualan.
-   Setiap form harus memiliki label, helper text bila perlu, validasi,
    dan pesan error yang jelas.
-   Konfirmasi tindakan destruktif.
-   Tampilkan status dengan label yang mudah dipahami.
-   Jangan menampilkan informasi medis yang tidak tersedia.
-   Hindari angka statistik palsu pada dashboard produksi.

## 13. Aturan File, Upload, dan Storage

-   Gunakan storage abstraction agar local volume dapat digunakan pada
    self-hosted.
-   Simpan metadata file di database, bukan konten binary besar.
-   Pisahkan file publik dan privat.
-   Foto hewan dapat diakses sesuai kebijakan privasi; dokumen medis
    harus privat.
-   Validasi ukuran, MIME type, ekstensi, dan konten file.
-   Buat nama file acak; jangan memakai nama file pengguna secara
    langsung sebagai path.
-   Backup file upload bersama database.
-   Jangan menyimpan file upload hanya di filesystem container yang
    ephemeral.

## 14. Operasi dan Observability

-   Sediakan `/api/health` atau endpoint health yang tidak mengungkap
    secret.
-   Gunakan structured logging dan redaksi data sensitif.
-   Tangani shutdown dengan baik.
-   Gunakan health checks untuk database dan aplikasi.
-   Sediakan log instalasi yang dapat membantu owner, tanpa menyimpan
    credential.
-   Dokumentasikan kebutuhan resource minimum berdasarkan hasil
    pengujian, jangan mengarang angka kapasitas.
-   Jangan mengaktifkan akses remote ke database atau Docker socket
    untuk aplikasi web.

## 15. Aturan Git dan Release

-   Gunakan commit kecil dengan pesan deskriptif.
-   Jangan menghapus perubahan pengguna yang belum di-commit.
-   Jangan force-push atau mengubah history bersama tanpa instruksi.
-   Jangan commit `.env`, dump database, upload pelanggan, credential,
    atau file build.
-   Gunakan migration dan changelog untuk perubahan yang berdampak.
-   Pin dependency dan image produksi pada versi yang teruji.
-   Catat breaking changes dan langkah upgrade.
-   Buat release hanya setelah quality gates lulus.

## 16. Format Laporan Agent

Pada akhir setiap sesi/tahap, laporkan secara ringkas:

1.  **Selesai:** fitur atau perubahan yang benar-benar dibuat.
2.  **File penting:** daftar file utama yang dibuat/diubah.
3.  **Validasi:** perintah test/lint/typecheck/build yang dijalankan dan
    hasilnya.
4.  **Belum selesai:** pekerjaan tersisa atau blocker nyata.
5.  **Cara menjalankan:** perintah yang diperlukan untuk
    menjalankan/menguji perubahan.
6.  **Keputusan:** asumsi teknis baru yang diambil dan alasan
    singkatnya.

Jangan menyatakan semua proyek selesai jika baru satu fase yang
dikerjakan.

## 17. Instruksi Mulai

Saat mulai bekerja pada repository PETORA:

1.  Baca `AGENTS.md` ini.
2.  Inspeksi repository dan status git.
3.  Identifikasi implementasi yang sudah ada.
4.  Jalankan aplikasi/test yang tersedia untuk mengetahui kondisi awal.
5.  Buat `docs/architecture.md` dan roadmap/checklist fase jika belum
    ada.
6.  Mulai dari Phase 0, lalu lanjutkan fase secara berurutan.
7.  Setelah setiap fase, jalankan quality gates dan perbarui
    dokumentasi.
8.  Teruskan implementasi tanpa meminta konfirmasi untuk detail teknis
    rutin.
9.  Minta keputusan pemilik proyek hanya jika ada konflik requirement,
    keputusan produk yang belum ditetapkan, risiko data/destruktif, atau
    blocker yang tidak dapat diselesaikan secara aman.

**Hasil akhir yang diharapkan:** PETORA INDONESIA menjadi aplikasi
Next.js yang benar-benar berfungsi untuk petshop dan klinik hewan,
memiliki tiga portal dengan RBAC, database PostgreSQL terpisah per
instalasi, Docker Installer, Installation Wizard, backup/restore/update
yang aman, pengujian, dan dokumentasi penggunaan serta deployment.
