# Migrated-schema completion task: validation and outcome

Date: 2026-11-19 (Asia/Calcutta).

This follow-up task independently inspected the active `mra_v3` database. The requested approved tables and structures are already present. No Prisma models, live tables, columns, foreign keys or indexes needed correction; no migration was fabricated or applied.

## Validation performed

| Check | Result |
|---|---|
| Connected identity | PASS: SELECT DATABASE() returned mra_v3, MySQL 8.4.11. |
| Live table inventory | PASS: 52 before / 52 after; all 50 expected approved entities, retained document_assets and _prisma_migrations. |
| Native columns | PASS: all 553 live columns inventoried; mapped field types/nullability compared against Prisma; defaults covered by live-schema diff. |
| Relationship audit | PASS: 105 foreign keys, including ordered composite keys and delete/update actions. |
| Keys and indexes | PASS: all declared primary, unique, composite, ordinary and full-text indexes checked against applied SQL; six functional unique indexes independently checked. |
| CHECK constraints | PASS: ten definitions and ENFORCED flags independently checked. |
| ERD vocabulary | PASS: ten approved lifecycle/classification/scope enums independently checked; live native enums match Prisma. |
| Migration history | PASS: local/applied migration names, finished/rollback state and SHA-256 checksums match. |
| Prisma migration status | PASS: database schema is up to date. |
| Live-to-Prisma diff | PASS: no modeled-schema differences. |
| SQL review | PASS: only “This is an empty migration”; no executable statements or destructive operations. |
| Prisma validate | PASS using installed Prisma 6.19.3. |
| Prisma generate | PASS: Client 6.19.3 generated. |
| TypeScript | PASS: tsc --noEmit. |
| Next.js production build | PASS: compilation, TypeScript and static generation. |
| ESLint | PASS. |
| Data preservation | Before/after observed row counts match. No database write statements were issued by this audit. |

## Implementation delivered

- `apps/web/scripts/audit-migrated-schema.mjs`: guarded SELECT/SHOW-only live audit; does not display credentials or business records, mutate the database, or overwrite Prisma/migration files.
- Root and web `db:audit` scripts: repeatable audit command.
- `mysql-migrated-schema-audit.md`: all required audit sections, 52-table module inventory, expected-vs-actual matrix, every column, relationships, indexes, checks and remaining runtime boundaries.
- `mysql-migrated-schema-evidence.json`: machine-readable observations, before/after row counts, exact native definitions, migration checksums and findings.
- `mysql-migrated-schema-diff.sql`: reviewed empty-diff evidence, outside Prisma's migrations directory; not a migration.

Models/tables/columns/foreign keys/indexes added: **0**. Existing tables modified: **0**. Additional migration name/location/application: **not applicable**. Existing initial migration `20261119123000_initial_v3` was neither edited nor reapplied.

## Backup and remaining work

No recoverable backup was established or claimed during this read-only task. No migration required execution, so there was no backup-gated database write. A future migration must establish a recoverable backup first; an inventory JSON is not a data backup.

Vendor Management ERD, V1-to-V3 data mapping and genuine pending business decisions remain separate. Service-level enforcement still needs application implementation as described in the audit. Their absence does not authorize speculative tables or migration changes.

No manual command is required. To repeat this read-only audit from the repository root, use `pnpm db:audit`.
