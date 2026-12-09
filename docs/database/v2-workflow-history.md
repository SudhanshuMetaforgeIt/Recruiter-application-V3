# V2 workflow history visibility

## Main-table migration completed

The `20261125170000_native_historical_workflow` migration and verified importer promoted 827 submissions, 42 interview rounds, 204 source stage transitions and 8 feedback entries into their normal V3 tables. The pre-migration backup was restore-tested; evidence is in `v2-workflow-recovery-backup-verification.json` and `v2-native-workflow-verification.json`.

Native submissions now carry `origin`, unique `legacySourceId`, source archive hash, original stage, preserved source metadata, and `historicalReadOnly`. Missing historical resumes remain NULL. A database CHECK requires a nonnull candidate-owned resume for all normal V3 submissions; only explicitly identified, read-only V2 imports can lack one. The composite resume/candidate foreign key stays enforced. Historical feedback can preserve an absent rejection explanation; new feedback retains the required explanation rule.

Statuses with no exact V3 meaning use explicit `LEGACY_SUBMITTED`, `LEGACY_REJECTED`, and `LEGACY_OFFERED` values. No approval or profile snapshot is fabricated. Unknown scheduling/feedback actors are attributed to the disabled migration account and marked unknown in provenance, rather than falsely attributed to the recruiter. Direct transactional insertion does not invoke workflow APIs, notifications or mail.

All ordinary main-table queries, including admin reports, now see these rows. The former projection is retained for provenance/fallback but excludes every source ID already promoted, preventing double counting (including soft-deleted promoted rows). Migration reruns validate identity and insert no duplicates. Historical submission, interview and offer mutations are blocked by the API; current V3 workflows retain their existing rules.

353 submissions remain deferred because their requirement records were not approved/imported (330 have missing/ambiguous work mode, 19 have unresolved client mappings, and 4 have out-of-range numeric fields). Their source records and dependent history remain intact; source IDs and missing-parent reasons are in the private exception report referenced by the execution evidence. Previously excluded client records are not reintroduced. The source backup contains no offers, so no offers were invented from an “Offered” stage.

Commands from repository root:

- `pnpm --filter web db:v2:workflow:plan` — verified dry run.
- `pnpm --filter web db:v2:workflow:migrate` — idempotent promotion, requiring the restore-tested backup and verified source staging.
- `pnpm --filter web db:v2:workflow:verify` — read-only aggregate and screenshot requirement reconciliation.

The earlier projection approach is documented below for provenance.


The original import kept 1,180 submissions and their dependent interviews in the BSON archive because V2 has no exact historical resume references. Operational submission tables therefore correctly stayed empty, but the first recruiter workspace implementation read only those tables and incorrectly presented the historical counts as zero.

The additive `20261125150000_legacy_workflow_read_model` migration provides a read-only projection in `legacy_v2_submissions`. The indexing script verifies source collection hashes, the original import plan hash, archived submission identities, and exact source-to-V3 parent mappings. It inserts only into the new projection table. It never substitutes a current resume, changes requirement states, recreates approvals, sends messages, or creates operational submissions/interviews.

827 submissions and 42 interviews have resolvable imported parents. 353 submissions remain archived because one or more parent records were deferred by the original import. No placeholder parents are created. Source BSON, files, and the original conversion ledger remain intact. See `v2-workflow-index-verification.json`.

The requirement workspace and recruiter lists merge the projection with live records, enforce recruiter ownership and nondeleted parents, paginate combined records, and mark historical rows read-only. Historical compensation and file storage paths are excluded. Requirement access still requires an active assignment. Current requirement status and missing lead/target values are not replaced with invented historical values.

Rebuild/verify from the repository root:

- `pnpm --filter web db:v2:workflow:index` — idempotent insert with equality verification on repeat; needs private verified import staging only while indexing.
- `pnpm --filter web db:v2:workflow:verify` — read-only verification of all indexed payloads and screenshot requirement counts (2 candidates, 2 submissions, 1 interview).
- `pnpm --filter web recruiter:test` — isolated database tests cover live/history merging and shared-requirement ownership isolation.

At runtime, the application reads only MySQL; private staging files and Python are not required.
