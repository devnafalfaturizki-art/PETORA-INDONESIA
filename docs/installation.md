# Instalasi Production

PETORA menggunakan Docker Compose dengan satu container aplikasi dan satu
PostgreSQL. Database tidak dipublikasikan ke host.

## Prasyarat

- Docker Engine dengan Docker Compose plugin.
- Port aplikasi yang tersedia.
- Domain atau reverse proxy HTTPS.
- Storage backup terpisah dari VPS.

## Instalasi

```sh
cp .env.example .env
chmod 600 .env
scripts/install.sh
```

Installer:

1. Memeriksa Docker dan Docker Compose.
2. Membuat `.env` bila belum tersedia.
3. Mengganti secret contoh dengan nilai acak.
4. Mengatur permission `.env` menjadi `600`.
5. Membangun dan menjalankan Compose production.

## Environment

Edit `.env` sebelum menjalankan installer:

- `APP_ORIGIN`: origin publik, misalnya `https://petora.example`.
- `APP_BIND_ADDRESS`: default `127.0.0.1` untuk reverse proxy.
- `APP_PORT`: port host aplikasi.
- `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD`: credential database.
- `SESSION_SECRET`: secret acak minimal 32 karakter.
- `CRON_SECRET`: secret acak untuk mengautentikasi scheduler pengingat
  internal. Wajib jika scheduler digunakan.
- `PETORA_VERSION`: tag image yang digunakan.

Jangan commit `.env` atau tampilkan credential pada log.

## Setup awal

Setelah container healthy, buka `APP_ORIGIN` dan selesaikan Installation
Wizard:

1. Verifikasi database.
2. Buat akun OWNER.
3. Isi profil bisnis.
4. Pilih modul aktif.
5. Selesaikan setup.

Setup hanya dapat dijalankan sekali. Setelah selesai, endpoint setup
mengarahkan ke login.

## Reverse proxy HTTPS

Proxy `/` ke `http://127.0.0.1:3000` dan teruskan header:

```nginx
proxy_set_header Host $host;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
```

Gunakan sertifikat TLS dari CA yang valid. Jangan membuka port PostgreSQL
ke internet.

## Verifikasi

```sh
curl -f http://127.0.0.1:3000/api/health
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs app
```

Health endpoint harus mengembalikan status `ok` dan database `ok`.
