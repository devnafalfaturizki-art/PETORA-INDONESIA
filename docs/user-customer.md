# Panduan Pelanggan

## Masuk

Pelanggan masuk melalui `/login` dan mengelola data miliknya di `/customer`.

## Profil hewan

Pelanggan dapat menambah, mengubah, atau menonaktifkan profil hewan miliknya.
Data mencakup nama, spesies, ras, jenis kelamin, tanggal lahir, berat,
warna, microchip, alergi, dan catatan khusus.

## Appointment

Pelanggan dapat memilih hewan, layanan, dan jadwal. Appointment dibuat
sebagai `REQUESTED` dan menunggu konfirmasi staff.

## Rekam medis dan vaksinasi

Pelanggan dapat melihat rekam medis yang dibagikan klinik serta riwayat
vaksinasi. Pelanggan tidak dapat mengubah diagnosis, tindakan, resep,
atau data medis klinis.

## Notifikasi dan katalog

Pelanggan dapat membaca notifikasi, menandai sebagai dibaca, melihat
katalog produk, dan membuat pesanan. Pesanan mengurangi stok secara atomik.

## Batas akses

Pelanggan hanya dapat mengakses profil, hewan, appointment, rekam medis,
vaksinasi, notifikasi, dan pesanan miliknya.
