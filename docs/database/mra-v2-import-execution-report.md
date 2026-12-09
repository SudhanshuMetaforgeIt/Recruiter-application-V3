# V2 data import execution report

Final checks passed: a second import invocation verified the existing completion receipt and wrote no duplicate rows; the independent schema audit reported zero issues (62 tables, 666 columns, 126 foreign keys, 19 CHECKs and eight functional unique indexes). No temporary import databases remain. TypeScript checking and ESLint for the import tools passed. See `mra-v2-import-reverification.json` and `mra-v2-import-final-verification.json`.

Completed: 2026-11-23T11:26:36.784Z. Destination: `mra_v3`. The approved batch was committed and its explicitly planned field values, destination counts and resume checksums were verified.

## Imported business data

| Data | Destination rows |
|---|---:|
| Canonical clients | 9 |
| Client contacts | 103 |
| Users (34 V2 accounts and one inactive migration actor) | 35 |
| Candidates | 22,090 |
| Resume versions and verified files | 5,345 |
| Requirements | 1,140 |
| Requirement assignments | 692 |
| Notifications | 4,000 |
| Canonical skills | 52,622 |
| Candidate-skill links | 343,426 |
| Requirement-skill links | 15,341 |
| Candidate education rows | 4,915 |
| Candidate search rows | 22,090 |
| Legacy audit references | 6,031 |
| Email source references | 685 |

The batch inserted **478,702 planned rows**, plus one completion receipt. Existing rows were preserved. The full schema remains 62 tables; no schema migration was performed.

## Client cleanup

98 source client records consolidated into the following nine clients; 14 entries were excluded from the client import. No source backup records were deleted. iExcel/Iexcel maps to Accenture; IDexcel/Janani maps to LTTS. Vaishnavi Gosai remains under Deloitte as directed.

| Canonical client | Source client records |
|---|---:|
| Accenture | 7 |
| Deloitte | 8 |
| El-Shaddai Technologies | 1 |
| Eximietas Design | 2 |
| ITC Infotech | 36 |
| KPMG | 9 |
| LTTS | 24 |
| Levitate Consulting | 2 |
| MetaForge (Internal) | 9 |

## Records retained for review

**6,718 complete source records** were retained in the private review file, as approved. They were not forced into operational tables with invented values. Dependent records may also be held when their parent is unresolved.

| Collection | Review records |
|---|---:|
| candidates | 4 |
| candidate_documents | 4 |
| requirements | 810 |
| requirement_assignments | 340 |
| submissions | 1,180 |
| submission_histories | 371 |
| interviews | 51 |
| interview_feedbacks | 9 |
| client_submit_approvals | 51 |
| notifications | 3,298 |
| email_ingestion_events | 600 |

Main issues: four candidates have an overlong company value or overflowing CTC; 595 requirements have no unambiguous supported work mode; 208 requirements point to excluded client entries; additional requirements have oversize/out-of-range fields. All 1,180 submissions lack an exact historical resume reference. Submission/interview/approval history is therefore preserved for review. Two duplicate active assignments are held. Remaining dependent notifications and email-ingestion events are retained when their parent was not imported.

Another 89 child-field issues (such as unsupported field lengths) are recorded separately even where the parent was imported. Every one of the 52,735 application source documents has an explicit import, exclusion, review or preservation decision. All 5,879 file-metadata entries match original archived bytes and SHA-256; unused/unlinked original files remain in private staging.

## Evidence and recovery

- Restore-tested pre-import backup: `C:\Users\Sudhanshu Yadav\.codex\backups\mra-v3\before_v2_import_2026-11-23T11-16-38-691Z_4d8285b4.sql`.
- Backup SHA-256: `82f98b6234e3a586752dd7f516fd052a9e8a822cf3fa5201fc47a50f9eba6f9b`.
- Source archive SHA-256: `fe828e6123aa041eb0689e55e85a7a00461c5a9faf2f7ca9c11c58ab7c7f4fdd`.
- Plan SHA-256: `d976de6040b26c7f608d32c9d0d1d127e3f3d5d71ac9e44d021cb0d861c9bdc0`.
- Full evidence: `v2-import-backup-verification.json`, `mra-v2-import-dry-run.json`, `mra-v2-import-execution.json` and `mra-v2-import-plan-summary.json`.
- Private review records: `C:\Users\Sudhanshu Yadav\.codex\backups\mra-v3\v2-import-source\review-records.json`.
- Private source-to-V3 mapping and conversion ledger: `C:\Users\Sudhanshu Yadav\.codex\backups\mra-v3\v2-import-source\import-plan.json`.
- Imported resume storage root: `C:\Users\Sudhanshu Yadav\Desktop\mra-v3\apps\web\storage\uploads` (keys begin `mra-v2/resumes/`).
- See `mra-v2-import-runbook.md` for conversion choices, commands and verification behavior.

The receipt and all imported rows were written in one transaction with foreign keys, CHECKs and uniqueness enabled. The passing isolated-database dry run used the same plan and backup. The source archive and original files were not modified. Password hashes were retained in their original algorithms; no login/session issuer was added and no old sessions/OTP tokens were imported.
