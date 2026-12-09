# V2 MongoDB snapshot import

For the coordinated CLI and AI operating instructions, start with [v2-to-v3-etl.md](v2-to-v3-etl.md). This document describes the initial snapshot; later native historical workflow promotion is covered in [v2-workflow-history.md](v2-workflow-history.md).

This imports the approved, unambiguous projection of the V2 snapshot into the existing MySQL schema. It does not change the Prisma schema. The completion status and counts are recorded in `mra-v2-import-execution.json`; the conversion decisions are summarized in `mra-v2-import-plan-summary.json`.

## Approved client consolidation

98 legacy client records map to nine canonical clients: ITC Infotech, LTTS, KPMG, Deloitte, Accenture, MetaForge (Internal), Levitate Consulting, Eximietas Design and El-Shaddai Technologies. The other 14 client entries are excluded from the client import. iExcel/Iexcel and the listed contacts belong to Accenture; IDexcel/Janani and the listed contacts belong to LTTS. Vaishnavi Gosai and her IDexcel-domain email remain associated with Deloitte as explicitly directed.

Exact rules are in `mra-v2-client-cleanup-rules.json`. No domain-based inference overrides them. Requirements linked to excluded client entries are retained for review, rather than reassigned or deleted. Deleted contacts are not reactivated. Duplicate contact emails within a canonical client and the same deletion state are consolidated. Placeholder contacts using `default.client@metaforgeit.com` are not imported as verified contacts. Names without a valid email do not result in fabricated contact emails.

## Private migration artifacts

Source documents, the deterministic conversion plan, source-to-destination ID mappings, the full review records, and the verified original storage files live outside the repository:

```text
C:\Users\Sudhanshu Yadav\.codex\backups\mra-v3\v2-import-source\
  manifest.json
  import-plan.json
  import-plan.sha256
  review-records.json
  skill-collation-keys.json
  storage\
```

`review-records.json` contains each held source document with its collection, original ObjectId, reason and affected field. `import-plan.json` also records source-document decisions, child-field review issues and mappings to explicit V3 BigInt IDs. Preserve these private artifacts and the immutable source archive. They contain personal data and, in the original users/plan files, password hashes. Do not commit them or paste them into logs. Public repository reports contain aggregate import evidence.

The backup SQL file is also outside the repository. Its path, hash and verified restoration evidence are in `v2-import-backup-verification.json`. Restoration verifies real MySQL table checksums and counts; the importer accepts neither missing checksums nor an altered backup.

## Conversion choices

- Candidate New/Parsed/Submitted states map to V3 ACTIVE; those source values represent V2 processing stages. Original fields remain in the source archive. Names split at the first whitespace; names with one component have an empty surname. No surname is fabricated.
- Numeric salary/CTC values retain their source units and currency; no lakh-to-rupee conversion is guessed. Out-of-range values are held for review. Decimal values are checked against the actual stored result.
- Requirements use an explicit V2 work mode or their legacy work-mode field. Missing/ambiguous work modes are held for review rather than invented as HYBRID. Unsupported currencies/units, oversize fields and unresolved parents are also held.
- Every imported resume matches an original file's size and SHA-256 hash. Versions follow source document creation order, and the source primary-resume flag controls current status. Final keys are under `mra-v2/resumes/` within `STORAGE_LOCAL_ROOT`, resolved from `apps/web` (default `apps/web/storage/uploads`). Unused original files remain in private staging.
- No V2 submission identifies the exact historical resume version used. All submissions and dependent interview/approval history are held for review; the current resume is not substituted. No synthetic snapshots, approval events, offers or vendor attribution are generated.
- Role names map explicitly: superadmin to SUPER_ADMIN, admin to ADMIN, lead to TEAM_LEAD, recruiter to RECRUITER, devteam to DEV_TEAM and client to CLIENT. Other role codes are namespaced LEGACY_V2. Original password hashes are retained; the future login implementation must support their original hash algorithms. Legacy capability codes are namespaced LEGACY_V2 rather than assumed equivalent to a V3 permission. No login OTP or session token is imported.
- An inactive migration account records the import creator for clients/requirements that have no source creator. It does not pretend that a human created those records. Source attribution remains available in the private archive.
- Legacy audit/history/attendance/login events become audit references to their original collection/ObjectId and archive hash. Their complete payloads remain in private source staging. They are not reinterpreted as V3 state changes or active sessions.
- Email-ingestion events for imported requirements become requirement-source references. Full original payloads remain preserved; no mailbox identity or delivery event is invented.
- Skills are consolidated using actual MySQL `utf8mb4_0900_ai_ci` comparison keys. Accents/case normalization alone is not sufficient to predict MySQL uniqueness. Secondary child-field issues remain in the review artifacts even when a valid candidate/requirement was imported.

## Commands

Run from the repository root. Preparation requires Python with pymongo's `bson` module (available on the migration machine); do not install the unrelated standalone `bson` package. MySQL command-line tools must be available, and `apps/web/.env` must target `mra_v3` with local storage configured.

```powershell
pnpm db:v2:prepare
pnpm db:v2:backup
pnpm db:v2:collation
pnpm db:v2:plan
pnpm db:v2:dry-run
pnpm db:v2:import
pnpm db:v2:verify
```

Preparation reads the full TAR archive, exports application BSON collections privately and extracts regular storage files with traversal/link/collision checks. Mongo administrative collections are never restored. Backup creation restores into a randomly named temporary database and compares counts/checksums before removing only that temporary database.

The dry run restores that backup into another isolated database, imports all planned rows with foreign keys and unique/CHECK constraints enabled, compares every explicitly planned field with its stored value and verifies counts. It then removes the temporary database. The real import requires a passing dry-run receipt for exactly the same plan and backup and an unchanged target baseline. Files are copied with no overwrite; existing files must have identical checksums. Rows and the completion receipt are written in a single Serializable transaction with an advisory lock. Insert collisions abort the transaction; `skipDuplicates` is not used. A failed transaction may leave checksum-verified immutable files on disk, which the next run can reuse.

After completion, `db:v2:import` recognizes the existing receipt and verifies it instead of inserting duplicates. Use `db:v2:verify` for normal verification. Do not regenerate the initial backup evidence after completion or edit a completed plan to append records. A later reviewed batch needs its own versioned plan, backup and receipt; it must not replay this initial batch.

Verification checks initial-snapshot counts and exact imported values. Once the application begins making legitimate edits or adding records, these initial-import comparisons may fail; do not overwrite user changes to make the comparisons pass. Keep the receipt and original evidence as the baseline.
