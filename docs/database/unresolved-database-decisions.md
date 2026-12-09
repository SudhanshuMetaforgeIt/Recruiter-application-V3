# Unresolved database decisions

The user confirmed `mra_v3` as the destination, replacing the original task's `mra-v2`. The database-name decision is resolved. Vendor Management V1.0 is now approved, implemented and migrated; see vendor-management-erd-v1.0.md and vendor-management-migration-report.md. The two Vendor matching/attribution decisions and explicitly approved technical controls are resolved.

2. Client performance composite score weights; recruiter/Lead weights are approved as 15/10/20/20/35.
3. Final UI target metrics and the meaning of retained targetRevenue/roleCode for non-recruiter scopes. These baseline fields remain optional; no new weighting or revenue rule is inferred.
4. Detailed report filters/layouts and export artifact retention periods.
5. Full requirement transition graph and any interview feedback amendment policy beyond retained records, one current feedback, and HOLD revisions. L2/FINAL do not require earlier PASS.
6. Notification retry timestamps: confirm whether 1/2/4/8 minutes are delays after each preceding failure or offsets from the initial attempt. Five total attempts and final DEAD_LETTER are settled.
7. Requirement identifier date timezone. Format and global never-reset sequence are settled; no exact candidate-code format is prescribed.
8. For the original non-Vendor entities, field-level ERDs were not supplied. Minimal descriptive columns (education qualification/institution/dates; employment employer/designation/dates/description; source type/reference; search text; recipient display name) were retained in the approved initial migration; any future refinement needs an explicit field-level decision. They do not introduce extra lifecycle values or required eligibility rules.

Operational prerequisites, such as writing service transactions and obtaining migration approval, are tracked in migration-readiness-checklist.md rather than treated as unresolved business decisions. V1 PostgreSQL → V3 MySQL mapping remains separate work.
