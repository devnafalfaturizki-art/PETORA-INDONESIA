# Performance

## Kontrol yang tersedia

- Index untuk ownership, jadwal, stok, dan report.
- Daftar admin dibatasi pada jumlah server query yang aman.
- Report dan CSV menggunakan rentang tanggal.
- Prisma client menggunakan satu instance runtime.
- Health endpoint memeriksa database tanpa membocorkan secret.

## Pengukuran staging

Sebelum menyatakan kapasitas production:

1. Ukur `/api/health` saat database normal dan degraded.
2. Uji admin dengan 10.000 pelanggan dan produk.
3. Ukur report satu tahun penjualan.
4. Ukur memory CSV export dengan dataset besar.
5. Jalankan load test login, dashboard, dan health.

Tidak ada angka kapasitas yang dijanjikan tanpa pengukuran staging.
