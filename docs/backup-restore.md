# Backup, Restore, dan Update

## Backup database

```sh
scripts/backup.sh
```

Backup dibuat sebagai PostgreSQL custom dump di `backups/`. File diberi
permission `600`. Simpan salinan ke storage terpisah dan uji restore
secara berkala.

## Restore

Restore menimpa database. Jalankan hanya pada environment yang sengaja
dipulihkan dan setelah memverifikasi backup:

```sh
CONFIRM_RESTORE=YES scripts/restore.sh backups/petora-<timestamp>.dump
```

Sebelum restore:

1. Verifikasi backup dengan `pg_restore --list`.
2. Pastikan aplikasi tidak menulis data saat restore.
3. Buat backup terakhir dari database tujuan.
4. Catat waktu dan operator.

## Update

```sh
scripts/update.sh
```

Update:

1. Membuat backup database.
2. Menarik image PostgreSQL.
3. Membangun image aplikasi.
4. Menjalankan ulang container app.
5. Menunggu health check.

Volume PostgreSQL tidak dihapus. Jika update gagal, gunakan image lama
yang sudah dipin dan restore backup yang telah diverifikasi.

## QA otomatis

```sh
npm run qa:restore
npm run qa:update
```

QA menggunakan project Docker terisolasi dan cleanup otomatis:

- Restore QA memulihkan marker dari backup.
- Update QA memastikan marker dan nama volume tetap ada.
