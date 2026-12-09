# Migration readiness checklist

## Latest status: Vendor migration applied after verified backup

The Vendor V1.0 migration is now deployed and independently verified. A real 52-table SQL backup was restored and checked before deployment. See vendor-management-migration-report.md and its verification artifacts. Future releases still require a fresh appropriate backup and reviewed migration SQL.

## Initial migration status (historical)

On 2026-11-19 the user authorized migration. Disposable replay and constraint tests passed; the guarded deployment created 51 V3 tables plus migration history. Status is up to date. Functional unique indexes replace the originally proposed visible generated markers and produce no modeled-schema drift. See migration-execution-report.md and migration-verification.json. All application tables remain empty. No V2 database was changed.

The original checklist below is retained as historical preparation evidence. Its approval/deployment prerequisites are resolved for this initial migration. Service implementation, role provisioning, pending business decisions and legacy data mapping remain separate work.

## Verified on 2026-11-19

- [x] Existing Next.js/TypeScript/FastAPI architecture retained; no backend framework added.
- [x] Inspected initial schema and saved immutable audit evidence in schema-before-audit.prisma.
- [x] Installed Prisma and Prisma Client both 6.19.3; no major upgrade.
- [x] User corrected destination to mra_v3; local environment URL paths and placeholder examples updated without printing credentials.
- [x] Read-only SELECT inspection succeeded: MySQL 8.4.11, mra_v3, utf8mb4_0900_ai_ci; no tables, columns, indexes or foreign keys exist.
- [x] Schema validates; Client generates; TypeScript and Next.js production build pass (see implementation report).
- [x] No migration files created, no migrations applied, no database data modified.

## Required before generating/applying a migration

- [ ] User review and approval of the corrected schema, minimal field representations and constraint-enforcement-plan.md.
- [ ] Resolve migration-blocking decisions in unresolved-database-decisions.md; Vendor approval is not required for the approved ten modules.
- [ ] Reconfirm host and database immediately before deployment; keep mra-v2/V2 isolated. The read-only snapshot is a point-in-time observation.
- [ ] Back up any databases that may contain existing data; document restore procedure and verify backup.
- [ ] Create/review a migration using a separate disposable development database after approval. Do not point migrate dev at shared/production databases.
- [ ] Add required generated-column unique keys, CHECK constraints and explicit email column collation from the constraint plan; decide ownership of generated columns and verify Prisma schema drift behavior in disposable MySQL.
- [ ] Review all renames (candidates → candidate_profiles, candidate_resumes → candidate_resume_versions, user_teams → team_members, sessions → user_sessions, communications → communication_logs, offer_outcome_history → offer_status_history) if any nonempty database is later selected. Never accept drop/recreate without an explicit preservation plan.
- [ ] Confirm shared Skill normalization and backfill any JSON skills/recipients/attachments before removing legacy columns in a nonempty database. The current mra_v3 is empty; no backfill has been attempted.
- [ ] Test foreign keys, case-insensitive email collisions, same-candidate resume FKs, pair uniqueness, active/current uniqueness under concurrent writes, mandatory reasons, five-attempt limit and target scope CHECKs in disposable MySQL.
- [ ] Implement service transactions/authorization, exact source ownership checks, immutable data APIs, audit grants, idempotent jobs and authenticated file storage described in the constraint plan.
- [ ] Plan seven-role provisioning without granting elevated flags independently of RBAC.
- [ ] Complete V1-to-V3 migration mapping separately; confirm whether any legacy V2 migration is actually required.
- [ ] Obtain explicit approval for the exact SQL, destination and deployment environment before applying it. No destructive db push/reset/pull-overwrite is needed.

## Safe current commands (repository root)

```powershell
pnpm prisma:validate
pnpm prisma:generate
pnpm typecheck
pnpm build:web
pnpm db:inspect
```

No deployment command is prescribed while migration approval and SQL review are pending. Existing migrate/db-pull scripts were retained for compatibility; their presence is not authorization to execute them.
