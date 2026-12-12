# Panduan Dokter / Staff

## Portal staff

Portal `/staff` menampilkan fungsi sesuai role:

- **VETERINARIAN**: appointment, rekam medis, diagnosis, tindakan, resep,
  vaksinasi, rawat inap, dan monitoring.
- **RECEPTIONIST**: appointment dan status kunjungan.
- **GROOMER**: pekerjaan grooming dan status.
- **PETSHOP_STAFF**: POS, penjualan, dan refund.

## Appointment

Status appointment mengikuti workflow:

`REQUESTED -> CONFIRMED -> CHECKED_IN -> IN_PROGRESS -> COMPLETED`

Status `CANCELLED` dapat digunakan pada tahap yang masih diizinkan.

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
