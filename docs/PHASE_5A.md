# Phase 5a: Vaccination tracking

Indonesia routine infant/baduta schedule only. Source: https://jdih.kemkes.go.id/storage/documents/pdfs/2024kepmenkes1098.pdf (pages 6–7); amendment https://jdih.kemkes.go.id/storage/documents/pdfs/2025kepmenkes035.pdf changes school-age HPV/catch-up provisions, outside this feature. JE, school vaccines, clinical catch-up rules, certificates, AEFI and reminders are excluded.

HB-0 is represented at birth (<24h); first b-OPV uses the end of the national 0–1 month window. Other dates use calendar months, clamped at month end. Dates/status use Asia/Jakarta. Completion is parent-recorded, not clinically verified. Progress includes future doses. Changing DOB recalculates displayed schedules without changing administrations.

## Deployment

Historical migration SQL exists. Drizzle metadata is gitignored; the local journal records only 0000 and 0001, although growth tables already exist. Do not replay old migrations on an existing database. The dedicated additive runner applies only vaccination tables/index in a transaction and is safe to repeat. Confirm existing users/children tables exist first. For a fresh database, establish the historical baseline separately before this migration.

From repository root:

```sh
bun run --cwd apps/api db:vaccinations:migrate
bun run --cwd apps/api db:vaccinations:seed
bun run --cwd apps/api db:vaccinations:backfill
```

Run these against the intended database before starting the updated API. Child creation for Indonesia requires seeded schedules and rolls back if unavailable. Backfill active Indonesian children, including older children, before enabling the page. Seed versions are immutable; updates need a new version and explicit reconciliation. Re-running seed/backfill preserves administered dates and avoids duplicate records.

## Validation

```sh
bun test packages/shared/test/vaccinations.test.ts
# Dedicated PostgreSQL test database with historical schema + vaccination migration + seed:
bun test apps/api/test/vaccinations.test.ts
bun run build:api
bun run build:web
bun run typecheck
```

Never point integration tests at production. Check mobile and desktop: child profile link, grouped timeline, recording, correcting, cancellation confirmation, retry/error/loading feedback, modal keyboard focus, and progress refresh.

## Local verification (15 November 2026)

Migration, seed and backfill have been executed on local `golden_age` and repeated successfully. Verified 20 schedule definitions, no duplicate child/schedule pairs, and complete scheduling for the active Indonesian child. `golden_age_test` is a separate local integration database. Backend/frontend builds and API typecheck passed; vaccination integration (5) and shared tests (17) passed. Frontend typecheck has three existing growth/profile errors; global lint has existing errors outside this feature. Visual/keyboard browser checks remain manual.

Vaccination scripts explicitly load the root `.env` even with `--cwd apps/api`. For tests, override `DATABASE_URL` with the dedicated test database; never run fixture tests against the application database.

Final regression result: all 34 API tests across 5 files passed against dedicated local `golden_age_test`; all 17 shared tests passed (51 total, 0 failures). Existing auth, hash, children and growth coverage passed alongside vaccination coverage. Targeted Biome checks passed for all changed TypeScript/TSX files and the API package manifest.
