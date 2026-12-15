# Roadmap Fitur Operasional

Dokumen ini menetapkan prioritas implementasi operasional yang berikutnya.
Perubahan produk yang berdampak pada workflow, izin, atau data harus
dokumentasikan sebelum kode dibuat.

## Prioritas aktif: Appointment cancellation dan rescheduling

**Status:** Implementasi UI dan Server Action telah ditambahkan. Validasi
terkait policy dan timezone tersedia; integration/E2E database masih perlu
dijalankan pada environment dengan PostgreSQL.

Fitur ini menyelesaikan dua aksi operasional yang masih belum tersedia
secara lengkap:

1. Pelanggan dapat membatalkan appointment miliknya.
2. Staff dapat menjadwalkan ulang appointment yang belum memasuki proses
   klinis.

### Aturan bisnis

- Pelanggan hanya dapat membatalkan appointment miliknya.
- Pembatalan pelanggan hanya tersedia untuk status `REQUESTED` atau
  `CONFIRMED`.
- Pembatalan hanya tersedia jika jadwal masih berada di masa depan.
- Appointment `CHECKED_IN`, `IN_PROGRESS`, `COMPLETED`, atau `CANCELLED`
  tidak dapat dibatalkan oleh pelanggan.
- Staff hanya dapat menjadwalkan ulang appointment `REQUESTED` atau
  `CONFIRMED`.
- Jadwal baru harus berada di masa depan.
- Reschedule harus memeriksa konflik dokter jika appointment sudah
  ditugaskan kepada dokter.
- Status appointment tidak boleh berubah akibat reschedule.
- Setiap pembatalan dan reschedule harus membuat audit log.

### Kriteria penerimaan

- Aksi tidak tersedia atau ditolak jika ownership, status, atau waktu
  tidak memenuhi aturan.
- Perubahan status/jadwal dilakukan atomik dengan audit log.
- Concurrent update harus ditolak melalui guard status/jadwal.
- UI menampilkan success, error, dan kondisi aksi tidak tersedia.
- Unit test mencakup policy cancellation dan transition status.
- Typecheck, lint, build, dan test terkait harus lulus.

## Prioritas berikutnya: Appointment search dan filter

**Status:** Implementasi server-side telah ditambahkan untuk pencarian
appointment berdasarkan status, tanggal, dokter, nama/email pelanggan, atau
nama hewan.

### Aturan bisnis

- Veterinarian hanya melihat appointment miliknya.
- Receptionist dapat memfilter seluruh appointment dan memilih dokter.
- Filter tanggal mengikuti timezone bisnis yang dikonfigurasi.
- Pencarian menggunakan pencocokan parsial yang aman dan case-insensitive.
- Filter tidak mengubah permission atau akses data.

### Kriteria penerimaan

- Query filter dijalankan di server.
- Filter invalid menampilkan pesan yang jelas dan tidak mengubah data.
- Unit test mencakup parse filter, date range, dan query shape.
- Typecheck, lint, build, dan test terkait harus lulus.

## Prioritas aktif: Dashboard antrean harian

**Status:** Implementasi server-side dan UI telah ditambahkan. Ringkasan
menggunakan group-by appointment aktual untuk hari lokal bisnis.

### Aturan bisnis

- Ringkasan dihitung untuk hari lokal bisnis, mengikuti timezone
  `BusinessProfile`.
- Veterinarian hanya melihat antrean miliknya.
- Receptionist dan role dengan permission appointment melihat antrean
  operasional yang dapat diakses.
- Status yang ditampilkan adalah `REQUESTED`, `CONFIRMED`, `CHECKED_IN`,
  `IN_PROGRESS`, `COMPLETED`, dan `CANCELLED`.
- Ringkasan tidak boleh menggunakan data contoh atau statistik statis.
- Filter pencarian appointment tidak boleh mengubah ringkasan antrean
  harian.

### Kriteria penerimaan

- Query group-by dijalankan di server untuk hari lokal bisnis.
- Nilai kosong ditampilkan sebagai nol.
- UI menampilkan status menunggu, check-in, sedang diperiksa, dan selesai.
- Unit test mencakup agregasi status dan timezone.
- Typecheck, lint, build, dan test terkait harus lulus.

## Prioritas aktif: Pengingat appointment dan vaksin

**Status:** Implementasi UI, Server Action, `SystemSetting`, sweep manual,
dedupe, dan audit telah ditambahkan.

### Aturan bisnis

- Owner/Admin dengan permission settings dapat mengaktifkan atau
  menonaktifkan pengingat appointment dan vaksin secara terpisah.
- Appointment reminder dapat dikonfigurasi dengan lead time 1 sampai 168
  jam.
- Vaccination reminder dibuat untuk vaksin yang jatuh tempo.
- Pengingat hanya dibuat untuk pelanggan yang memiliki profil terkait.
- Dedupe key tetap digunakan agar pengingat yang sama tidak dibuat ulang.
- Sweep pengingat dapat dijalankan secara manual oleh admin.
- Sweep tidak boleh mengirim data ke layanan eksternal.

### Kriteria penerimaan

- Konfigurasi tervalidasi di server dan disimpan pada `SystemSetting`.
- Default mempertahankan perilaku existing: appointment 24 jam dan
  vaccination enabled.
- Sweep memakai konfigurasi aktif dan tidak membuat duplikat.
- UI menampilkan status success/error, checkbox, dan lead time.
- Unit test mencakup parse config, default, dan validation.
- Typecheck, lint, build, dan test terkait harus lulus.

## Prioritas aktif: POS multi-item dan stock reservation

**Status:** UI cart multi-item, diskon/pajak, status guard, dan
reservation stok atomik telah ditambahkan. Integration test POS tersedia
namun belum dapat dijalankan pada environment lokal tanpa PostgreSQL.

### Aturan bisnis

- POS mendukung beberapa produk dalam satu transaksi.
- Quantity harus positif dan tidak boleh melebihi stok tersedia.
- Diskon tidak boleh melebihi subtotal.
- Pajak harus bernilai non-negatif.
- Stock reservation dilakukan atomik dan hanya sekali per item.
- Payment confirmation mengurangi stok aktual dan mengurangi reservation.
- Refund mengembalikan stok aktual dan mencatat inventory movement.
- Cancel pending sale melepaskan reservation tanpa mengurangi stok aktual.
- Concurrent payment/cancel/refund harus ditolak dengan status guard.

### Kriteria penerimaan

- UI POS dapat menambah/menghapus item dan menampilkan estimasi total.
- Server tetap memvalidasi seluruh form dan stok.
- Reservation atomic menggunakan SQL condition pada stok tersedia.
- Unit test mencakup aggregate quantity, invalid form, dan status guard.
- Integration/E2E POS payment/refund dijalankan bila PostgreSQL tersedia.
- Typecheck, lint, build, dan test terkait harus lulus.

## Prioritas aktif: Scheduler pengingat

**Status:** Dokumentasi aturan dan kriteria penerimaan telah ditetapkan;
implementasi akan memakai Route Handler internal yang dilindungi secret.

### Aturan bisnis

- Scheduler hanya menjalankan reminder yang aktif pada `SystemSetting`.
- Endpoint scheduler tidak boleh dapat dipanggil tanpa secret yang valid.
- Secret disimpan pada environment dan tidak ditampilkan ke UI/log.
- Scheduler harus menggunakan method `POST`.
- Sweep concurrent harus dilindungi advisory lock PostgreSQL agar dedupe
  tetap konsisten.
- Scheduler mencatat hasil sweep pada audit log tanpa actor.
- Scheduler tidak mengirim data ke layanan eksternal.

### Kriteria penerimaan

- `CRON_SECRET` wajib tersedia untuk menjalankan endpoint.
- Request tanpa/invalid secret mengembalikan `401`.
- Request valid menjalankan sweep dan mengembalikan jumlah reminder.
- Endpoint gagal aman dengan `500` dan structured log.
- Unit test mencakup auth secret, default settings, dan dedupe policy.
- Typecheck, lint, build, dan test terkait harus lulus.

## Prioritas aktif: Consent dan notification outbox

**Status:** Schema migration, consent pelanggan, UI, Server Action, dan
outbox provider-agnostic telah ditambahkan. Provider eksternal belum
dikonfigurasi.

### Aturan bisnis

- Pelanggan dapat mengaktifkan atau menonaktifkan consent email dan
  WhatsApp secara terpisah.
- Consent default adalah tidak aktif untuk menghindari pengiriman tanpa
  persetujuan.
- Delivery hanya dibuat jika consent aktif dan destination tersedia.
- Email menggunakan alamat akun pelanggan; WhatsApp menggunakan nomor
  telepon profil pelanggan.
- Outbox memiliki status `PENDING`, `PROCESSING`, `SENT`, `FAILED`, dan
  `CANCELLED`.
- Provider eksternal belum dikonfigurasi; delivery tetap berada pada
  status `PENDING` sampai provider disediakan.
- Retry, provider key, dan secret tidak boleh ditampilkan pada UI.

### Kriteria penerimaan

- Schema migration menambahkan consent dan `NotificationDelivery`.
- Pelanggan dapat mengubah consent miliknya melalui server action.
- Reminder sweep membuat outbox hanya untuk channel yang disetujui.
- Unit test mencakup consent, destination, dan status outbox.
- Prisma validate, typecheck, lint, build, dan test terkait harus lulus.

## Setelah fitur aktif

Prioritas operasional berikutnya harus dipilih setelah fitur ini stabil:

- Provider email/WhatsApp yang dikonfigurasi dengan webhook atau API.
- Retry scheduler dan observability delivery eksternal.
