# Instalasi Production

PETORA menggunakan Docker Compose dengan satu container aplikasi dan satu
PostgreSQL. Database tidak dipublikasikan ke host.

## Persyaratan

- Docker Engine dengan Docker Compose plugin.
- Port aplikasi yang tersedia.
- Domain atau reverse proxy HTTPS untuk produksi.
- Backup storage terpisah dari VPS.

## Instalasi lokal dari paket rilis

```sh
cp .env.example .env
chmod 600 .env
scripts/install.sh
```

`install.sh` membuat secret acak bila masih memakai nilai contoh, mengatur
permission `.env`, dan menjalankan Compose production.

## Konfigurasi

Edit `.env`:

- `APP_ORIGIN`: origin publik, misalnya `https://petora.example`.
- `APP_BIND_ADDRESS`: default `127.0.0.1` untuk reverse proxy.
- `APP_PORT`: port host aplikasi.
- `POSTGRES_*`: credential database.
- `SESSION_SECRET`: secret acak minimal 32 karakter.

Jangan commit `.env`.

## Reverse proxy HTTPS

Proxy `/` ke `http://127.0.0.1:3000` dan teruskan header:

```nginx
proxy_set_header Host $host;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
```

Gunakan TLS dari CA yang valid. Jangan membuka port PostgreSQL ke internet.
