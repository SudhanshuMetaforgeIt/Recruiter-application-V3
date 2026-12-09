# Initial V3 migration execution

Date: 2026-11-19 (Asia/Calcutta). The user authorized migration with “lets do the migration then”. Destination remains the explicitly confirmed **mra_v3**; no V2 database was targeted.

## Applied migration

- Migration: `20261119123000_initial_v3`.
- File: `apps/web/prisma/migrations/20261119123000_initial_v3/migration.sql`.
- Prisma 6.19.3 `migrate deploy` applied it successfully; `migrate status` reports up to date.
- Server: MySQL 8.4.11; database/table/email collation: `utf8mb4_0900_ai_ci`.
- 51 application tables plus `_prisma_migrations` (52 total).
- 105 foreign keys, 6 conditional functional unique indexes, 10 enforced CHECK constraints and 2 full-text indexes verified from information_schema.
- Migration checksum matches `_prisma_migrations`; finished_at is populated and rolled_back_at is NULL.
- 51 application tables remain empty. No users, roles, candidates, test fixtures or other business records were seeded into mra_v3.

The pre-deployment guard queried the selected database and refused anything except MySQL mra_v3 with zero tables. Its metadata/checksum snapshot is in pre-migration-state.json. The post-deployment results are in migration-verification.json. There was no business data to back up or move. No reset, db push, V2 write, overwriting introspection or destructive recovery was executed.

## Tested before deployment

The complete migration replayed successfully in a randomly named `mra_v3_verify_<random>` disposable database. It was tested before touching mra_v3, and then the repeatable suite was expanded to include a concurrent assignment race.

23 negative database tests verify email case-insensitive uniqueness; nonnegative resume/resubmission versions; candidate/requirement submission uniqueness; required Lead rejection notes; same-candidate resume ownership; all six active/current uniqueness rules; required FAIL notes; offer dates/decline/joining rules; all target scope restrictions; delivery count/attempt bounds and attempt uniqueness; and historical FK protection against user deletion.

Positive tests preserve multiple inactive/history records, replace current offers and feedback, admit a FINAL interview without earlier rounds, accept all three target scopes and retain independent in-app/email delivery rows. A concurrency test requires two simultaneous active assignment inserts to produce exactly one winner and one unique-constraint failure.

The suite creates and drops only its own random disposable database, never user-owned schemas or target fixtures. Run it only with a development account permitted to create disposable databases:

```powershell
pnpm db:migration:verify
```

## MySQL-specific decisions

Functional unique indexes implement the approved conditional uniqueness with hidden generated columns. Unlike the earlier visible-marker design, these avoid exposing writable helper fields and avoid modeled-schema drift. Both disposable replay and deployed mra_v3 return an empty Prisma modeled-schema diff. Prisma does not represent these functional indexes/CHECKs in schema.prisma, so migration SQL and direct information_schema checks remain authoritative; an empty Prisma diff alone cannot prove these extra constraints exist.

The migration explicitly uses the destination's case-insensitive collation. PerformanceTarget's user/team/client FK relations now use `onUpdate: Restrict` as well as `onDelete: Restrict`. This permits the exactly-one-scope CHECK without conflicting with MySQL's restriction on cascading FK actions on checked columns. Existing ID values should never need mutation. See [MySQL's CHECK/FK compatibility rules](https://dev.mysql.com/worklog/task/?id=929) and [Prisma's customized migration workflow](https://www.prisma.io/docs/orm/v6/prisma-migrate/workflows/unsupported-database-features).

Do not modify an already-applied migration. Future migrations must replay this history on disposable MySQL and directly verify preservation of functional indexes and CHECK constraints. Avoid db push as a substitute for reviewed migration history.

## Application verification and remaining work

Prisma validation, Client generation, TypeScript, ESLint and Next.js production build pass after the migration changes. Service authorization, transactions, status transition workflows, immutable APIs, seven-role provisioning, audit database grants, AI review/apply workflows, file serving, notification workers and reports are still application work; SQL deployment does not implement them.

Vendor ERD and other business decisions remain tracked in unresolved-database-decisions.md. V1-to-V3 data mapping remains separate. No seed was bundled with this schema migration.

Safe inspection commands from the repository root:

```powershell
pnpm prisma:migrate:status
pnpm db:inspect
```

No additional migration command is required for the current database.
