# Performance Review

## Current controls

- Database indexes for common ownership, schedule, stock, and report filters.
- Admin lists capped to bounded server queries.
- Reports filter by date range.
- Sales export streams a generated CSV response.
- Prisma client uses a single runtime instance.

## Review checklist

- Measure `/api/health` under normal and database-degraded conditions.
- Test admin pages with 10k customers/products.
- Confirm report query duration with one year of sales.
- Confirm CSV export memory usage for large result sets.
- Run load test against login, dashboard, and health endpoints.

This repository does not claim a production capacity number without
staging measurements.
