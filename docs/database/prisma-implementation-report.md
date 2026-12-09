# Prisma implementation report

Date: 2026-11-19.

## Current System Administration deployment

System Administration V1.0 is implemented and migrated with exactly three new tables. Current totals are 61 Prisma models / 62 MySQL tables, 126 foreign keys and 19 CHECKs. A 59-table dump was restored and verified before deployment; original data hashes/migration history matched afterward. Eight categories, 37 settings and one disabled feature were seeded idempotently. See system-configuration-implementation-report.md.

## Vendor V1.0 deployment (historical)

Vendor V1.0 has now added seven models/tables and three nullable integration columns to existing tables, with a recoverable dump/restore-verified backup. Current totals: 58 Prisma models, 59 MySQL tables, 122 FKs, 15 enforced CHECKs and eight functional unique indexes. Both migrations are applied and up to date; original data hashes and migration history are preserved. See vendor-management-migration-report.md for the current result. The initial-phase sections below are historical.

## Initial migration status (historical)

The user subsequently authorized migration. The initial migration is now applied to mra_v3: 51 application tables, 105 FKs, six functional unique indexes, ten enforced CHECKs and two full-text indexes. Status is up to date, modeled-schema drift is empty, and all business tables remain empty. See [migration-execution-report.md](migration-execution-report.md) and migration-verification.json for current execution evidence.

The sections below record the initial schema-only phase; statements about pending migration approval or an empty database describe that earlier phase and are superseded by the migration execution report.

## Repository inspection

The repository is an existing pnpm monorepo with a Next.js web scaffold and dedicated FastAPI AI application. Most apps/ content and root package files were already untracked at task start; .env.example, .gitignore and pnpm-workspace.yaml already had changes. That work was preserved. No framework, architecture, TypeScript settings or dependency versions were replaced.

Installed versions: Node 24.19.0, pnpm 11.24.0, Prisma 6.19.3, Prisma Client 6.19.3, TypeScript 5.9.3, Next.js 16.4.6, React 19.3.0. Existing datasource is MySQL with env("DATABASE_URL"), using the Prisma 6 prisma-client-js generator. No Prisma 7 configuration was introduced.

The existing strict TypeScript/bundler configuration and @/* alias remain. server/database/prisma.ts was already a correct globalThis singleton cached outside production. No other application PrismaClient construction sites existed. The added read-only CLI inspector deliberately owns and disconnects its own short-lived client. Raw query logging was removed from development singleton logging to avoid printing candidate/session parameters; warning/error logging remains.

The original feature folders/tests were placeholders without implemented database services or tests. The app consists of the existing Next.js welcome page/layout. Installed Next.js environment and TypeScript guides were read; the build still performs TypeScript checks.

## Schema audit and implementation

Original models: **37**. Final models: **51**. **14 added**, none removed. Existing Prisma model names and useful scalar fields were retained except JSON-only relational representations and interview feedback fields moved into separate records. Mapped table names now match approved entities.

Added models: Skill, CandidateSkill, CandidateEducation, CandidateWorkExperience, CandidateSearchIndex, RequirementSkill, RequirementSource, RequirementDocument, InterviewScheduleHistory, InterviewFeedback, OfferDocument, CommunicationRecipient, CommunicationAttachment, NotificationDelivery.

The detailed audit compares every field/relation, native type, nullability/default, enum and each model's keys/indexes. The inventory lists all 51 table mappings, keys, relations and indexes. The baseline schema is preserved for review; it contains no credentials.

| Module | Implemented schema result |
|---|---|
| IAM | Relational roles/permissions; history-capable user-role and team-membership rows; hashed session metadata; approved table mappings and soft-deleted users retained. Seven role codes need approved provisioning; RBAC remains service responsibility. |
| Candidate | Central candidate_profiles, required unique candidate code, unique email, shared relational skills, education, experience, resume versions starting at 0, reviewable extraction attempts including failures, exact resume references, full-text candidate-search and all-version resume text indexes. |
| Requirement | Exact approved statuses and SELF/MANUAL assignment types; shared relational mandatory/preferred skills, sources, multi-document metadata, source/document extraction FKs, applied-value/error payloads, filled-position count and preserved histories. |
| Submission | Exact approved 12 statuses; candidate/requirement unique pair preserved; assignment link and resubmission counter/timestamp; immutable snapshot representation and snapshot-version unique key; exact resume FK. Composite resume/candidate FKs prevent cross-candidate submissions and matches. |
| Interview | Only L1/L2/FINAL; exact approved status set; independent schedule history and feedback records; replacement linkage and current-feedback flag. |
| Offer | Exact six statuses; previous offers/status history retained; relational document metadata; unique submission/version; current-offer flag and replacement linkage. |
| Communication | Relational TO/CC/BCC recipients and attachments; full bodies, Graph message/conversation IDs and indexes, attempts with unique attempt number, soft deletion and offer link. |
| Notifications | Root retains inbox/read state; independent IN_APP/EMAIL delivery records and per-delivery attempt uniqueness; email failures no longer share root delivery state. |
| Logging | All five log entities retained with indexed correlation IDs; audit old/new values retained; no audit updatedAt or deletedAt fields. |
| Reports/performance | Nullable recruiter/team/client FKs with explicit scopes and indexes; target history; report jobs with XLSX/CSV/PDF; no report_downloads or performance snapshot tables. |

All relationship delete actions now use Restrict, deliberately preserving business history and actor provenance. Operational deletion uses approved soft-delete fields. Physical deletion is blocked while referenced history exists. DateTime columns explicitly use millisecond precision; date-only education/employment dates use MySQL DATE. BigInt IDs, Decimal salaries/scores and flexible extraction/audit/snapshot JSON remain appropriately typed.

## MySQL configuration and safety

The initial task named mra-v2. The first read-only connection failed during initialization with a database-not-found classification. The user then explicitly confirmed **mra_v3**. Existing local DATABASE_URL paths and both placeholder .env.example files were changed to mra_v3 while preserving credentials; credentials were never printed or added to documentation. The Prisma datasource still reads DATABASE_URL from the web environment. URL-encode special characters in credentials. Root .env is not automatically the web application's environment; apps/web/.env or a process-level variable is the supported source for these scripts.

The subsequent real read-only inspection succeeded: **MySQL 8.4.11**, **mra_v3**, collation **utf8mb4_0900_ai_ci**, **zero tables**. Only SELECT metadata queries were used. There was no schema/data write, reset, db push, overwriting db pull, role seed or migration execution. No migration files were created: the schema and MySQL-specific enforcement design are ready for review before migration preparation.

## Validation results

| Check | Result |
|---|---|
| pnpm prisma:validate | PASS: valid Prisma 6 schema, including relations, enums, mappings, unique and index declarations. |
| pnpm prisma:generate | PASS: Prisma Client 6.19.3 generated locally. |
| pnpm typecheck | PASS: strict tsc --noEmit. |
| pnpm build:web | PASS: optimized Next.js 16.4.6 production build with TypeScript and static generation. |
| pnpm db:inspect | PASS after database correction: MySQL metadata inspected read-only; empty mra_v3. |
| pnpm --filter web lint | PASS: zero errors or warnings after converting the inspector to ESM. |

These results validate the local schema/client and scaffold compilation, not deployed constraints, live recruitment workflows or migrated data. MySQL-specific CHECK/conditional uniqueness SQL is a review specification in constraint-enforcement-plan.md and has not been run. The existing database is still empty.

## Files changed/created

- apps/web/prisma/schema.prisma: corrected/extended schema.
- apps/web/server/database/prisma.ts: retain singleton; suppress raw query parameter logging.
- apps/web/scripts/inspect-database.mjs: guarded, read-only metadata inspection without business rows or credentials.
- package.json and apps/web/package.json: added typecheck and db:inspect scripts; existing scripts retained.
- .env.example and apps/web/.env.example: placeholder destination corrected to mra_v3; existing local .env URL paths corrected without changing credentials.
- docs/database/: this report, erd-compliance-audit.md, schema-model-inventory.md, unresolved-database-decisions.md, migration-readiness-checklist.md, constraint-enforcement-plan.md and schema-before-audit.prisma evidence.

## Outstanding work and exact next commands

Review the schema and constraint plan, settle the genuine pending decisions, then authorize migration preparation/deployment separately. Vendor ERD, client weights, reporting details and V1 PostgreSQL → V3 MySQL mapping remain separate. Business service enforcement and disposable-MySQL integration tests are required before shipping workflows; schema validation does not supply them automatically.

Safe verification commands from the repository root:

```powershell
pnpm prisma:validate
pnpm prisma:generate
pnpm typecheck
pnpm build:web
pnpm db:inspect
```

There are no required migration commands to run now. Do not run the existing migrate scripts against any shared or production database without explicit approval.
