# MRA V2 source assessment

Inspected 2026-11-23. Source: `mongo data backup MRA_V2/backups/full_backup_20261123_145602.tar.gz`.

## Verified source

The extracted directory contains only part of the dump. The full TAR archive contains 31 application BSON collections with 52,735 documents and a nested `storage/backend_storage.tar` of 1,393,971,200 bytes. Use the full archive as the source. Do not treat metadata-only files in the partial extraction as empty collections.

| Source | Documents | Proposed V3 destination |
|---|---:|---|
| users | 34 | users and reviewed role assignments |
| roles_permissions | 7 | roles, permissions, role_permissions after explicit capability mapping |
| clients | 112 | clients, client_contacts |
| candidates | 22,094 | candidate_profiles, candidate_skills, skills and relevant structured child tables |
| requirements | 1,950 | requirements, requirement_skills and source/document records where applicable |
| requirement_assignments | 1,032 | requirement_assignments |
| submissions | 1,180 | submissions |
| submission_histories | 371 | submission history records after stage mapping |
| interviews | 51 | interview_rounds and schedule history where supported |
| interview_feedbacks | 9 | interview_feedback |
| candidate_documents | 5,349 | candidate_resume_versions or document records after classifying each file |
| file_metadata | 5,879 | storage-backed document metadata, linked to actual archived files |
| email_ingestion_events | 1,285 | communication_logs and requirement_sources where semantics match |
| notifications | 7,298 | notifications and deliveries where evidenced |
| requirement_histories | 5,337 | audit history with original actor, timestamp and legacy identifiers |
| activity_logs | 143 | audit_logs after action/target mapping |
| user_audit_logs | 179 | audit_logs after action/target mapping |
| recruiter_login_histories | 362 | historical login/activity data; do not reactivate sessions |
| client_submit_approvals | 51 | submission approval history after workflow mapping |
| daily_attendance_reports | 10 | review for historical preservation; no automatic equivalent assumed |
| organizations | 1 | retain provenance; V3 has no organization model |
| counters | 1 | reconcile generated codes; do not copy Mongo counters into business tables |

The other nine collections are empty: teams, offers, ai_parsing_jobs, ai_match_scores, candidate_blacklist, job_locks, email_templates, recruiter_analytics, saved_searches.

## Initial quality findings

All 22,094 candidates have a nonblank email. No duplicate groups were found after trimming and Unicode case-folding candidate emails or candidate codes. This is an initial screening; MySQL collation compatibility, field lengths, required values and foreign-key integrity still need validation. Candidate source statuses are New (20,948), Parsed (1,145), Submitted (1); these must be mapped to V3 semantics rather than copied blindly.

## Migration requirements

1. Preserve the original archives and take a verified backup of the target MySQL database and file storage before writes.
2. Build a persistent collection/ObjectId-to-table/BigInt mapping. Preserve legacy PostgreSQL identifiers as provenance too. Use the map for all references and reruns.
3. Validate required fields, enum meanings, actor references, unique constraints, field lengths, decimal units, dates/timezones and document ownership. Do not invent missing actors, resumes, approvals or vendor attribution.
4. Inspect the nested file archive safely, reconcile file references and checksums, and copy files with path traversal protection. Database metadata alone does not migrate resumes.
5. Preserve unmapped fields and historical records in a controlled migration archive/staging area so they are not silently discarded. Never place passwords, tokens or personal record dumps in committed reports.
6. Treat role conversion separately from privilege assignment. Do not import Mongo administrative users, live session tokens or grant V3 super-admin rights from an unreviewed legacy role name.
7. Perform a dry run with explicit rejected-record reasons, then import parents before children with foreign keys enabled and a durable run ledger. Never deduplicate by deleting source records.
8. Reconcile every source document into an imported, preserved, explicitly excluded or rejected category; verify destination counts, reference integrity and file availability before cutover.

## Current state

The approved, unambiguous V2 batch has now been imported into MySQL and verified. See `mra-v2-import-execution-report.md` for exact counts, the nine-client consolidation, retained review records, file verification and backup evidence. The original mapping table above documents the initial proposal; actual conversion choices are defined in `mra-v2-import-runbook.md` and the approved cleanup rules. The immutable source archive is unchanged.
