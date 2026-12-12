# Backup dan Restore

## Backup

```sh
scripts/backup.sh
```

Backup dibuat dalam `backups/` sebagai custom PostgreSQL dump. Simpan
salinan backup ke storage terpisah dan uji restore secara berkala.

## Restore

```sh
CONFIRM_RESTORE=YES scripts/restore.sh backups/petora-<timestamp>.dump
```

Restore menimpa database. Jalankan hanya pada environment yang sengaja
dipulihkan dan setelah memverifikasi backup.

## Update

```sh
scripts/update.sh
```

`update.sh` membuat backup sebelum build/update. Database volume tidak
dihapus. Jika update gagal, pulihkan backup dan gunakan image sebelumnya
yang sudah dipin.

## QA restore dan update

```sh
npm run qa:restore
npm run qa:update
```

QA menggunakan project Docker terisolasi, database baru, dan volume baru.
Restore QA mengubah marker lalu memulihkan backup. Update QA memeriksa
marker dan nama volume setelah `scripts/update.sh`.
