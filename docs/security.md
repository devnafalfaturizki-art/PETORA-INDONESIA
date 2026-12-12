# Security Hardening

## Application controls

- Session cookie: HttpOnly, SameSite=Lax, Secure in production.
- Passwords: bcrypt cost 12.
- Session token: signed JWT HS256 with 8-hour expiry.
- Server actions: Next.js origin validation.
- RBAC: enforced in proxy and server actions.
- Login rate limit: five attempts per IP/email in 15 minutes.
- Security headers: CSP, frame denial, no sniffing, referrer policy,
  permissions policy, and cross-origin isolation headers.
- CSV export: owner/admin only and formula values neutralized.
- Database: private on the internal Docker network.

## Secret handling

`.env` is excluded from Git and must be permission `600`. `SESSION_SECRET`
and PostgreSQL credentials are not written to image or logs.

## Security review scope

Review:

- Role checks on every server action.
- Ownership checks on customer/pet data.
- Medical record visibility flag.
- Database transaction boundaries.
- CSV formula neutralization.
- Docker runtime user and network exposure.
