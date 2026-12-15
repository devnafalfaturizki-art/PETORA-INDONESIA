# Panduan Dokter / Staff

## Portal staff

Portal `/staff` menampilkan fungsi sesuai role:

- **VETERINARIAN**: appointment, rekam medis, diagnosis, tindakan, resep,
  vaksinasi, rawat inap, dan monitoring.
- **RECEPTIONIST**: appointment dan status kunjungan.
- **GROOMER**: pekerjaan grooming dan status.
- **PETSHOP_STAFF**: POS, penjualan, dan refund.

POS petshop mendukung beberapa produk, diskon, pajak, pembayaran,
konfirmasi, pembatalan pending, dan refund.

## Appointment

Status appointment mengikuti workflow:

`REQUESTED -> CONFIRMED -> CHECKED_IN -> IN_PROGRESS -> COMPLETED`

Status `CANCELLED` dapat digunakan pada tahap yang masih diizinkan.

Receptionist dan role dengan permission appointment dapat menjadwalkan
ulang appointment `REQUESTED` atau `CONFIRMED`. Jadwal baru harus berada
di masa depan dan tidak boleh bertabrakan dengan jadwal dokter yang sudah
ditugaskan.

Appointment yang sudah check-in, sedang diperiksa, selesai, atau dibatalkan
tidak dapat dijadwalkan ulang.

## Pencarian appointment

Portal staff menyediakan filter server-side berdasarkan:

- Kata pencarian nama hewan, nama pelanggan, atau email pelanggan.
- Status appointment.
- Tanggal jadwal.
- Dokter untuk receptionist.

Filter mengikuti timezone bisnis dan tidak memperluas hak akses role.

## Dashboard antrean harian

Portal staff menampilkan ringkasan antrean hari ini untuk status menunggu,
check-in, sedang diperiksa, dan selesai. Ringkasan mengikuti timezone bisnis
dan dibatasi sesuai role: veterinarian hanya melihat antrean miliknya,
sedangkan receptionist melihat antrean operasional yang dapat dikelola.

## Rekam medis

Dokter dapat membuat rekam medis setelah appointment check-in atau sedang
diperiksa. Dokter mencatat keluhan, pemeriksaan, vital sign, diagnosis,
tindakan, resep, dan catatan.

Dokter dapat memilih apakah rekam medis dibagikan kepada pelanggan.

## Vaksinasi

Catat jenis vaksin, tanggal pemberian, batch/lot, jadwal berikutnya, dan
catatan. Jadwal berikutnya harus lebih lambat dari tanggal pemberian.

## Audit

Perubahan status, rekam medis, vaksinasi, grooming, rawat inap, penjualan,
dan refund dicatat dengan actor dan timestamp.
