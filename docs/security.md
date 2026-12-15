# Security

## Kontrol aplikasi

- Password bcrypt cost 12.
- Session JWT HS256 dengan expiry 8 jam.
- Cookie HttpOnly, SameSite=Lax, Secure pada production.
- Login rate limit lima percobaan per IP/email dalam 15 menit.
- RBAC di proxy dan Server Actions.
- Ownership check untuk pelanggan dan hewan.
- Rekam medis dibagikan hanya melalui flag eksplisit.
- CSV export dibatasi OWNER/ADMIN dan menetralkan formula spreadsheet.

## Security headers

- Content-Security-Policy.
- X-Frame-Options: DENY.
- X-Content-Type-Options: nosniff.
- Referrer-Policy.
- Permissions-Policy.
- Cross-Origin-Opener-Policy.
- Cross-Origin-Resource-Policy.

## Secret dan storage

- `.env` dikecualikan dari Git dan wajib permission `600`.
- `SESSION_SECRET` dan credential PostgreSQL tidak masuk image.
- `CRON_SECRET` hanya digunakan oleh scheduler internal dan tidak boleh
  ditampilkan pada UI atau log.
- Consent channel pelanggan disimpan per profil dan tidak boleh diubah oleh
  akun lain. Destination email/phone tidak boleh ditampilkan pada log.
- Database berada pada network internal Docker.
- Upload menggunakan named volume `/app/uploads`.
- Runtime container berjalan sebagai user non-root.

## Review operasional

- Periksa role pada setiap Server Action.
- Periksa ownership sebelum membaca atau mengubah data pelanggan.
- Periksa transaction boundary pada sale, refund, purchase order, dan rekam
  medis.
- Periksa log untuk credential, cookie, atau secret.
- Jalankan dependency audit dan release gate sebelum publish.
