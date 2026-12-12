# Release Checklist

## Required gates

```sh
npm run release:check
```

The release script runs formatting, lint, typecheck, tests, dependency
audit, Prisma validation, production build, Docker image build, and Compose
config validation.

## Release procedure

1. Confirm all Phase 9 review items are closed.
2. Run `npm run release:check`.
3. Run clean staging install from `docker-compose.prod.yml`.
4. Test setup wizard, login/logout, customer/pet privacy, clinical flow,
   POS/refund, backup/restore, and upgrade.
   - `npm run qa:restore`
   - `npm run qa:update`
     Both QA commands use isolated Docker projects and clean up their
     database volumes after the test.
5. Tag a pinned release and update `CHANGELOG.md`.
6. Publish image and release package with checksum.

## Rollback

Keep the previous image tag and database backup. Restore the previous image
and database backup only after confirming the target backup and warning the
operator that restore overwrites data.
