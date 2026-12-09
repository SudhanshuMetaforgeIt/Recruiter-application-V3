# V2 follow-up review

Four held candidates have been imported with company `Unknown`; the three invalid current-CTC values are NULL, as explicitly confirmed. Candidate count is now 22,094. No additional resumes were imported; resume count remains 5,345. The recovery used a separately restored-and-verified backup of the populated database, one transaction, a separate receipt and a duplicate-safe rerun. Evidence: `mra-v2-candidate-recovery-execution.json` and `v2-candidate-recovery-backup-verification.json`. The original import plan/receipt are immutable historical evidence.

The four held resume records, 3,298 held notifications and 600 held email-ingestion events are excluded from subsequent imports as requested. The previously imported 4,000 notifications and 685 requirement-source references were not deleted. After the four candidate recoveries and these 3,902 exclusions, 2,812 source records still require decisions: 810 requirements, 340 assignments, 1,180 submissions, 371 submission histories and 111 interviews/feedback/approvals.

## Requirement fields

All these columns exist in V3. The problems are missing, invalid or unresolved source values, not missing schema columns. A complete scan of all 810 held requirements found overlapping issues that were hidden by the first-rejection-only count:

| Field | Affected held requirements | Problem |
|---|---:|---|
| work_mode | 611 | Missing or unsupported source/legacy work mode; current V3 enum is ONSITE, REMOTE, HYBRID |
| client_id | 208 | Refers to one of the explicitly excluded client entries |
| location | 5 | Source text exceeds VARCHAR(200), with values 1,931–4,833 characters long |
| title | 1 | Source text has 6,382 characters; maximum is 255 |
| min_salary | 3 | Source number exceeds DECIMAL(12,2) capacity |
| max_salary | 3 | Source number exceeds DECIMAL(12,2) capacity |
| currency | 2 | Source values `lac` / `Lacs` describe a unit rather than a defined currency; do not guess the intended conversion |

Counts overlap, so their sum is not 810. `mra-v2-held-requirement-fields.csv` lists every held requirement, its source ObjectId/code, original first rejection and all detected field problems. Complete original values are in the private `requirement-field-review.json` alongside the immutable source documents.

Optional fields not mapped by the original conversion include client_contact_id, department, job_description_storage_key, qualification, target_closure_date and closed_at. They can remain NULL and did not cause rejection. Job descriptions and lead references can also be absent. The source has no original creator field; imported requirements use the explicitly identified inactive migration actor. Position counters and other V3 defaults must not be interpreted as recovered historical placements.

## Restoring submissions and their children

No resume reference will be guessed or substituted. Currently `Submission.resumeId` and its relation are required. Importing a legacy submission with no resume therefore needs a schema change first. A suitable design is a nullable resume reference with an explicit legacy-import marker and a CHECK requiring a resume for non-legacy submissions. Keep the existing composite FK when a resume is present. This change has not been made and no submissions have been imported.

827 of the 1,180 submissions already have an imported requirement; 353 still depend on held requirements. All have an imported candidate and recruiter after recovery. Parent availability alone does not validate stage/rejection/approval semantics, so stage mapping and other V3 constraints must also be checked before a second submission batch.

- All 51 interview records refer to valid V2 submission ObjectIds. After resolving those submissions, map the old submission ObjectId to the new V3 ID, then map round/status/date/mode and check active-round uniqueness. Only five records contain a legacy recruiter reference; that is not proof of who scheduled an interview. Preserve unknown scheduler attribution explicitly instead of assigning a human without evidence.
- All nine feedback records refer to valid V2 interview ObjectIds. Restore the interview-to-round mapping first. No source feedback record identifies its original author, and two rejected outcomes have no comments while V3 requires fail notes. Preserve those gaps for an explicit legacy-data policy; do not invent feedback or an author.
- The 51 approval records identify candidates by name (54 name entries), not by submission ID. They do contain reviewer IDs. Match within the same requirement and recruiter, then use candidate identity evidence; accept only a unique, verified match. Ambiguous names must remain held. An approval must not automatically create a profile snapshot or imply a known submitted resume.
- The 371 submission histories remain held until their parent and status transitions are resolved. Retry the 338 assignments blocked by requirements after resolving those parents; two additional assignments need a decision about duplicate active rows.

The historical source and review files are preserved. This report does not authorize replacing unknown modes with HYBRID, assigning excluded-client requirements to another client, or creating missing historical approvals, resumes, feedback authors or event dates.
