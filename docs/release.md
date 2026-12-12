# Release dan QA

## Gate rilis

```sh
npm run release:check
```

Gate menjalankan:

- Format dan lint.
- TypeScript typecheck.
- Unit/regression test.
- Dependency audit.
- Prisma schema validation.
- Next.js production build.
- Docker image build.
- Docker Compose config validation.

## Prosedur rilis

1. Jalankan `npm run release:check`.
2. Jalankan instalasi bersih pada staging.
3. Uji setup, login/logout, customer/pet privacy, clinical flow, POS/refund,
   backup/restore, dan update.
4. Jalankan:

   ```sh
   npm run qa:restore
   npm run qa:update
   ```

5. Perbarui `CHANGELOG.md`.
6. Buat tag pinned dan release package dengan checksum.

## Rollback

Pertahankan image sebelumnya dan backup database terbaru. Rollback
memerlukan konfirmasi operator karena restore menimpa database.
