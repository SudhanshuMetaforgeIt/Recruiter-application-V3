# Database constraint and service enforcement plan

Current status: the user authorized migration on 2026-11-19. All ten CHECK constraints and six functional unique indexes are now applied to mra_v3 and verified. The executable source of truth is apps/web/prisma/migrations/20261119123000_initial_v3/migration.sql; see migration-execution-report.md. Functional indexes provide nullable-marker behavior using hidden generated columns, preserve Prisma Client APIs, and yield no modeled-schema drift. PerformanceTarget scope FKs use ON UPDATE RESTRICT for CHECK compatibility.

Prisma 6 cannot express MySQL CHECK constraints or conditional unique indexes. These requirements must accompany a reviewed first migration. Sources: [Prisma 6 unsupported database features](https://docs.prisma.io/docs/orm/v6/prisma-schema/data-model/unsupported-database-features), [Prisma indexes and MySQL limitations](https://docs.prisma.io/docs/orm/prisma-schema/data-model/indexes). Adding a Boolean to a composite unique key would incorrectly restrict historical inactive records to one; it is deliberately avoided.

## Conditional uniqueness

The deployed functional unique indexes return NULL for historical rows and 1 for current/active rows. MySQL permits multiple NULLs in unique indexes, so retained history is unlimited. Hidden generated columns are managed by MySQL, never written by Prisma. Disposable and live modeled-schema drift checks both passed; direct metadata queries additionally verified all six expression indexes.

```sql
CREATE UNIQUE INDEX uq_requirement_active_assignment ON requirement_assignments
  (requirement_id, user_id, (CASE WHEN status = 'ACTIVE' THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_submission_active_interview ON interview_rounds
  (submission_id, (CASE WHEN is_active THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_round_current_feedback ON interview_feedback
  (round_id, (CASE WHEN is_current THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_submission_current_offer ON offers
  (submission_id, (CASE WHEN is_current THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_user_active_role ON user_roles
  (user_id, role_id, (CASE WHEN ended_at IS NULL THEN 1 ELSE NULL END));
CREATE UNIQUE INDEX uq_user_active_team ON team_members
  (user_id, team_id, (CASE WHEN ended_at IS NULL THEN 1 ELSE NULL END));
```

Use transactions and parent-row locks for replacement operations: close the previous current/active row before inserting its replacement. A unique index alone supplies at-most-one, not guaranteed existence. Parent locks protect feedback updates and current-offer replacements against concurrent requests.

## Row constraints

```sql
ALTER TABLE performance_targets ADD CONSTRAINT ck_target_scope CHECK (
  (scope = 'RECRUITER' AND user_id IS NOT NULL AND team_id IS NULL AND client_id IS NULL) OR
  (scope = 'TEAM' AND user_id IS NULL AND team_id IS NOT NULL AND client_id IS NULL) OR
  (scope = 'CLIENT' AND user_id IS NULL AND team_id IS NULL AND client_id IS NOT NULL)
);
ALTER TABLE candidate_resume_versions ADD CONSTRAINT ck_resume_version CHECK (version >= 0);
ALTER TABLE submissions ADD CONSTRAINT ck_resubmission_count CHECK (resubmission_count >= 0),
  ADD CONSTRAINT ck_lead_rejection CHECK
    (status <> 'LEAD_REJECTED' OR (lead_review_notes IS NOT NULL AND CHAR_LENGTH(TRIM(lead_review_notes)) > 0));
ALTER TABLE interview_feedback ADD CONSTRAINT ck_fail_notes CHECK
  (outcome <> 'FAIL' OR (notes IS NOT NULL AND CHAR_LENGTH(TRIM(notes)) > 0));
ALTER TABLE offers ADD CONSTRAINT ck_offer_dates CHECK (validity_date <= joining_date),
  ADD CONSTRAINT ck_offer_decline CHECK
    (status <> 'DECLINED' OR (decline_reason IS NOT NULL AND CHAR_LENGTH(TRIM(decline_reason)) > 0)),
  ADD CONSTRAINT ck_joined_date CHECK (status <> 'JOINED' OR actual_joining_date IS NOT NULL);
ALTER TABLE notification_deliveries ADD CONSTRAINT ck_delivery_attempts CHECK (attempts_count BETWEEN 0 AND 5);
ALTER TABLE notification_delivery_attempts ADD CONSTRAINT ck_attempt_number CHECK (attempt_number BETWEEN 1 AND 5);
```

Candidate email has a Prisma unique index. The inspected database's case-insensitive collation satisfies case-insensitive uniqueness **if the migration preserves it on the email column**. Verify column collation after deployment; Prisma validation cannot guarantee it. Accent handling and normalization beyond case sensitivity are not newly specified here. Do not add a lowercased parallel email column with a default that could bypass uniqueness.

## Cross-record rules and runtime implementation

| Rule | Enforcement required |
|---|---|
| Seven roles | Provision SUPER_ADMIN, ADMIN, CLIENT, LEAD, RECRUITER, VENDOR, CANDIDATE; do not seed live data without authorization. Treat role junctions as authoritative; legacy isSuperAdmin must not bypass RBAC. |
| Team/role history | End existing row through endedAt; insert a new membership/assignment on rejoin. Never delete history. |
| Session security | Hash cryptographically generated session tokens before inserts. Never log raw tokens. |
| Requirement identification | Use globally auto-incrementing Requirement.id, format REQ-YYYY-DD-MM-NNNNNN, minimum six sequence digits, never reset sequence. Generate code in the same creation transaction; confirm timezone before implementing date formatting. |
| Assignment | Validate actor scope; lock requirement; insert SELF/MANUAL assignment, then change NEW to ASSIGNED and append status/audit history atomically. Any requirement may be self-assigned; do not require a recruiter-only target role. |
| Status transitions | Exact enums restrict values but not transitions. Invalid transitions must be blocked and logged outside the rolled-back transaction. No full transition graph was supplied. |
| Resume immutability | Parent lock for next version; first version 0. Insert new metadata; never update existing file/version content. isCurrent is a mutable selection flag retained from baseline; exact version FKs are authoritative. |
| Resume ownership | Composite FK from Submission and SubmissionAiMatch to resume [id, candidateId] prevents cross-candidate matches/submissions. CandidateAiExtraction's optional candidateId must match its resume when linked; service validation is required. |
| Candidate extraction | Insert every attempt, allow failed raw result to be NULL; require human review before approved profile writes; never let FastAPI write approved candidate data. |
| Requirement extraction | Validate source/document belongs to requirement; preserve failed attempts; apply permitted values and audit old/new values transactionally. No mandatory review workflow. |
| Candidate search | Maintain search_text from name/email/phone/code, shared skills, experience, employer/designation/location, education and recruitment history. Query all resume texts with createdAt/version descending; full-text plus exact/prefix lookup for identifiers. No recruiter-local candidate copies. |
| Submission reuse | Upsert only by candidate/requirement pair; reuse rejected record, increment resubmissionCount, append status history. Optional assignment must refer to the same requirement/recruiter. |
| Snapshots | Insert immutable payload per send; reference exact resumeId and preserve numeric resumeVersion consistently. Unique submission/snapshotVersion; do not expose update/delete endpoints. |
| Interview | Allow L2/FINAL directly. Cancel retains row; replacement inserts new row. Append schedule history for all schedule changes. FAIL requires notes and closes submission transactionally. HOLD revisions append feedback and switch current flag under lock. |
| Offer | Actor must be LEAD/ADMIN/SUPER_ADMIN. Preserve replaced record/status history. JOINED sets actual date, submission JOINED and increments filledPositionCount exactly once in one transaction; lock submission/requirement and reject repeated joining events. Candidate/requirement are reached through submission, avoiding redundant inconsistent FKs. |
| Communication | Full bodies and Graph IDs retained; TO/CC/BCC and attachments are relational. ADMIN/SUPER_ADMIN alone may soft-delete/restore; append audit event in the same transaction. |
| Notifications | Separate IN_APP and EMAIL deliveries; Graph email provider. Attempt schedule offsets are immediate, 1, 2, 4 and 8 minutes, five total attempts; timing relative to prior attempt vs initial send needs confirmation. Fifth failure atomically sets DEAD_LETTER and creates an Admin in-app alert; email failures never remove inbox availability. Use unique delivery/attemptNumber and worker locking for idempotency. Read/all-read actions update read flags without deleting notifications. |
| Audit/retention | Restrict FKs preserve history. Database grants/service APIs must prohibit audit UPDATE/DELETE; Prisma-generated update/delete methods still exist. Correlation IDs propagate Next.js → FastAPI → logs. Only technical error retention is configurable. |
| Targets/reports | Recruiter target overrides team; otherwise Not Configured. Preserve target history transactionally. Weights: 15/10/20/20/35; approval rate excluded. No client weights invented. Calculate from transactional tables, cache with Redis, enqueue XLSX/CSV/PDF exports, audit downloads. No snapshots/download tables. |
| Storage | File bytes stay outside MySQL; storageKey metadata supports local files and future object storage. Authenticate file APIs; never serve uploads from public/. |

These service behaviors are required integration work, not falsely claimed to be implemented by a declarative schema. No API/module implementation existed at baseline, and this schema task does not invent a complete service layer or missing business policies.
