# Vendor Management V1.0 — implementation and migration report

Date: 2026-11-19 (Asia/Calcutta). Database: **mra_v3**, MySQL **8.4.11**. Prisma and Client: **6.19.3**; no dependency or major-version upgrade. Next.js/FastAPI architecture is preserved.

## Existing schema findings

The initial live read-only audit confirmed 52 tables, 553 columns, 105 foreign keys, ten enforced CHECKs, six conditional unique indexes, zero modeled-schema drift and a successful initial migration. None of the seven Vendor tables or equivalent submission attribution existed. Original communication tables already supported Graph IDs, full bodies, separate recipients and file attachments, but had no mailbox-scoped idempotency.

The original schema and live evidence are preserved in vendor-management-schema-before.prisma and vendor-management-pre-change.json. Existing files/worktree changes were preserved. Vendor rows and test fixtures were not inserted into the live database.

## Implemented changes

**Seven new Prisma models/tables:**

| Model | Table |
|---|---|
| Vendor | vendors |
| VendorUser | vendor_users |
| VendorContact | vendor_contacts |
| VendorRequirementShare | vendor_requirement_shares |
| VendorResponseRecord | vendor_response_records |
| VendorCandidateSource | vendor_candidate_sources |
| VendorAiExtraction | vendor_ai_extractions |

**Existing tables extended:**

- submissions: nullable vendor_candidate_source_id BIGINT, source/candidate index and composite FK to vendor_candidate_sources. Existing candidate/requirement uniqueness is unchanged.
- communication_logs: nullable graph_mailbox_id VARCHAR(255) and graph_message_dedup_key CHAR(64), unique digest index and digest consistency CHECK. Existing rows retain NULL values; original emails and metadata are not backfilled or merged.

The user explicitly approved nullable vendor matching, manual per-submission source selection, opt-in domain matching and the two mailbox identity fields. vendor_contacts.allow_domain_matching defaults to false. Match-method fields remain NULL until a match is actually known.

The additions comprise 78 columns (75 across new tables and three on existing tables), 17 foreign keys, five CHECKs and two functional unique indexes, in addition to declared primary/unique/query indexes. No vendor performance counters, separate vendor submission pipeline or duplicate candidate masters were created. New exact-resume/source ownership constraints prevent cross-candidate attribution.

## Migration and SQL review

Migration: **20261119140000_vendor_management_v1**.

SQL: apps/web/prisma/migrations/20261119140000_vendor_management_v1/migration.sql.

Generated with Prisma migrate diff from the saved original datamodel to the corrected datamodel, then reviewed and augmented with MySQL-only constraints before execution. The deployed migration checksum is recorded in vendor-management-deployment-verification.json and matches _prisma_migrations.

Reviewed operations are CREATE TABLE for exactly the seven missing tables, additive indexes/foreign keys/CHECKs, and ADD COLUMN for the three nullable existing-table fields. There is no DROP, TRUNCATE, reset, RENAME, MODIFY/CHANGE, DML backfill or unrelated alteration. Old migration SQL was never edited and migration records were never manipulated manually.

Functional unique indexes preserve unlimited inactive contact/share history while enforcing one active normalized email identity and one active vendor/requirement share. Re-registering the same contact identity for its current vendor is idempotent in the service. Existing candidate/requirement, resume-version and interview/offer constraints were retained.

## Verified backup

A real mysqldump backup was created before deployment, outside the repository:

`C:\Users\Sudhanshu Yadav\.codex\backups\mra-v3\before_vendor_2026-11-19T13-05-43-351Z_6b0421cd.sql`

Size: **93,614 bytes**. SHA-256 and full verification evidence are in vendor-management-backup-verification.json. The dump includes schema, data, routines, triggers and events and was restored successfully to a task-owned random disposable database. All 52 source tables' row counts/checksums matched the restored copy, and the live source remained unchanged during verification. The disposable restore database was removed. Passwords were passed only through child-process environment variables and were never printed or placed in command-line arguments or a credential file.

The deployment guard rechecked the backup file hash, selected database, source tables/row counts/checksums, local/applied migration history and approved SQL immediately before deployment. No assumption of an empty database was used as a safety substitute.

## Execution and independent verification

Prisma migrate deploy applied the reviewed Vendor migration to **mra_v3**. It did not reset or recreate the original tables. The final state is:

| Item | Before | After |
|---|---:|---:|
| MySQL tables including migration history | 52 | 59 |
| Prisma application models | 51 | 58 |
| Live columns including migration metadata | 553 | 631 |
| Foreign keys | 105 | 122 |
| Enforced CHECK constraints | 10 | 15 |
| Functional unique indexes | 6 | 8 |
| Applied migrations | 1 | 2 |

The post-deployment metadata audit has **zero findings** and **zero modeled-schema drift**. All original column values were hashed before and after deployment using their original column lists; hashes and row counts match. Original migration row/checksum/completion values are unchanged. All business tables remain empty; only Prisma recorded the additional migration row. No vendor company, user, role, candidate, attribution or other business data was seeded.

The first post-deployment text comparison reported MySQL's canonical rewrite of CAST AS BINARY to CAST AS CHAR CHARSET BINARY. The audit normalizer was corrected to recognize that equivalent form; no constraint or applied SQL was changed. Independent read-only verification then passed, including data preservation and checksums. No migration was reapplied and no recovery/reset was performed.

Only task-created random verification/restore databases were dropped during cleanup; no existing application database or table was dropped, truncated or overwritten.

## Tests and application validation

- Vendor suite: successful replay of both migrations; **20 negative integrity/access tests** plus positive workflow checks.
- Enforced single-vendor portal membership and VENDOR global role; active-email identity conflicts; normalization; duplicate active shares; required rejection reasons; approved-source linkage; exact resume/candidate ownership; submission/candidate attribution ownership; unique extraction versions; Graph digest integrity.
- Verified exact email priority, explicit domain opt-in, ambiguous-domain manual review, thread/code matching, retention of unmatched responses, immutable original email bodies and relational attachments.
- Concurrent Graph retries return one response; same message ID in another mailbox is independent; differently cased message IDs remain distinct.
- Vendor audience cannot access internal reviews, AI details, administration or performance. Suspended companies lose portal access. Scope failures deny access and restrictive report filters produce zero results.
- AI attempts/source captures leave the candidate master unchanged until explicit internal approval. Existing candidate sources remain preserved, with explicit attribution and six live scoped metrics.
- Original regression suite: **23 negative constraint checks and one concurrent-assignment test passed** after replaying both migrations.
- Prisma validate, Client generation, TypeScript, ESLint and Next.js production build pass. Generation briefly encountered the Windows query-engine DLL lock while a test client was running; it was rerun successfully after that process exited. No dependency/configuration workaround was added.
- Prisma migrate status: **two migrations; database schema is up to date**.

## Server implementation and integration limits

apps/web/modules/vendors/server/service.ts provides tested server entry points for vendor administration, contact/domain registration, requirement sharing/history, own-vendor portal reads, email/source intake, extraction attempts, internal review, explicit submission attribution and six transactional reporting metrics. Administration/review/attribution audit events are transactional, and row locks prevent concurrent review/attribution overwrites.

The service requires trusted resolveActor/assertScope/reportingScope adapters; no user-supplied actor ID or permissive public route is introduced. The baseline repository has no working authentication/data-scope or Graph transport implementation, so connecting these server services to authenticated Route Handlers, the mailbox worker and file APIs remains application integration. No live Graph request, outbound email or portal UI was created or claimed. Content matching needs an explicitly configured matcher; no confidence thresholds were invented. The existing shared communication sender VARCHAR(255) limit is preserved rather than silently widened.

The two ERD questions and approved technical controls are resolved. Vendor ERD is no longer pending. Other modules' remaining business decisions, service workflows and V1-to-V3 migration mapping remain separate.

## Files and evidence

- apps/web/prisma/schema.prisma and the new migration folder; existing migration history preserved.
- apps/web/modules/vendors/server/service.ts.
- Backup, deployment and repeatable Vendor verification scripts under apps/web/scripts; db:audit updated for Vendor entities/enums and MySQL canonical CHECK spelling.
- Root/web package scripts: db:vendor:verify.
- vendor-management-erd-v1.0.md: complete fields, relations, enums, indexes and access/integration boundaries.
- vendor-management-backup-verification.json, vendor-management-deployment-before.json and vendor-management-deployment-verification.json: machine-readable safety/execution evidence.
- Updated live mysql-migrated-schema-audit.md/evidence.json and schema-model-inventory.md.

No manual migration command is required. Optional read-only verification from the repository root:

```powershell
pnpm prisma:migrate:status
pnpm db:audit
```

`pnpm db:vendor:verify` runs the integration suite in its own disposable database and requires a development account with database-create permissions; it never seeds mra_v3.
