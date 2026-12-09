# V2 email extraction and client mapping audit

Reviewed the fork `SudhanshuMetaforgeIt/Recruiter-Application-V2` at commit `53d04ff46345f6e012616f7e86e19de8109f7fe9`. This was a read-only source/backup review. No database records, source emails, remote repository files or V3 ingestion code were changed. Offline probes exercised real pinned helper code with synthetic inputs and in-memory persistence; no mailbox, AI service or production database was called.

## Main finding

Client association is not reliably established by the current code. The detector can select a company mentioned incidentally in a JD, aliases can split the same client into separate records, and the backend creates clients from an incoming name without requiring an approved canonical client ID. At the same time, most of the questionable backup client names were inherited from V1: 110 of 112 client records have a legacy PostgreSQL ID, including all 14 entries excluded during cleanup and Sterling Toll Pvt. These facts must be separated; the fork's current extractor cannot be credited or blamed for creating every historical client record.

The V3 import verified storage types, relationships, constraints and file bytes. It did not prove that an old email was associated with the correct end client. That semantic validation remains necessary for imported requirements as well as held requirements.

## Current execution path

1. The backend mail scheduler/queue invokes requirement sync (`mail-extraction-scheduler.service.ts`).
2. `RequirementsService.runMailExtraction` uses a configured FastAPI service or launches the same `scripts/sync_to_backend.py` locally. FastAPI is a subprocess wrapper, not an independent extraction algorithm.
3. `sync_to_backend.py` retrieves Microsoft Graph inbox messages and calls `main.py` processing.
4. Intake filters check internal addresses, allowed sender domains, noise, and new versus quoted thread content. These are genuine protections: the tested Maestro sender is blocked by the current allowlist.
5. `client_detector.detect_client` resolves a company using config, subject/body text and sender domain. IDexcel uses special per-role D/P marker handling.
6. The requirement parser uses deterministic table/regex extraction plus AI for job fields. A parsed row's client name can replace the initially detected client (`main.py:693`). The field mapper emits `requirement_from` from that chosen display name (`field_mapper.py:1017`).
7. The normal NEW path performs validation/readiness checks and holds unresolved IDexcel matches for review. The API and helper probes below do not bypass or reproduce this whole pipeline.
8. The backend ingest endpoint accepts the pipeline payload behind its internal API-key guard. It picks the first supplied client name field, calls `ensureMailClient`, and then resolves/creates the requirement. `ensureMailClient` runs before the later ambiguous-requirement review decision.

## Actual configured mapping

The detector and email access filter read `src/email_extraction/config/pipeline_rules.json`. A second copy exists at project-root `config/pipeline_rules.json`; the copies are identical at the reviewed commit, but editing the root copy alone would not change those runtime readers.

| Sender domain | Configured default |
|---|---|
| ltts.com | LTTS |
| itcinfotech.com | ITC Infotech |
| kpmg.com | KPMG |
| iexcel.co.in | Accenture |
| eximietas.com | PwC |
| idexcel.com | D-Client -> Deloitte; P-Client -> PwC; otherwise unresolved |

These are fallback rules, not guaranteed final selections. For allowed non-IDexcel domains, the detector scans known company keywords in subject/body **before** applying the domain default. The first match follows the fixed `_CLIENT_SPECS` order, not an assessment that the text identifies the hiring company. Conflicting company mentions are not automatically turned into a client-identity review decision by this helper.

## Reproduced problems

| Offline input | Actual helper result | Implication |
|---|---|---|
| ITC sender; neutral Java JD | ITC Infotech | Domain default works in the neutral case |
| Same sender; subject includes ITC Infotech | ITC | Detector's keyword display name conflicts with its domain display name |
| Same sender; body says prior Deloitte project experience is desirable | Deloitte | Incidental company mention overrides sender-domain mapping |
| iExcel sender; body mentions Accenture then KPMG project experience | KPMG | Fixed spec order decides rather than first mention or explicit client evidence |
| Janani at IDexcel; neutral JD | unresolved | No contact-level Janani -> LTTS rule |
| Same sender; subject/body explicitly say LTTS but no D/P marker | unresolved | IDexcel branch only understands its supported D/P markers |
| IDexcel D-Client / P-Client | Deloitte / PwC | Supported marker examples behave as configured |
| vineeth.v@eximietas.design | Sender blocked; standalone detector returns Other | Actual confirmed contact domain differs from allowed/configured eximietas.com |
| rajmohan@levitateconsulting.tech | Sender blocked | Approved client/contact is absent from the current allowlist |
| noreply@maestrolabs.com | Sender blocked | Historical noise record is not proof current pipeline admits this sender |

These are deterministic helper counterexamples and policy mismatches. They are not an end-to-end accuracy percentage. Thread normalization, table reconciliation, per-row overrides and later readiness checks can change the final disposition.

## Backend persistence weakness

`ingestFromEmail` reads `requirement_from`, `client_name`, `client`, then `clientName` as text. It rejects empty/test-like input and internal senders, but does not resolve the chosen text through an approved company/contact registry. `ensureMailClient` looks up an active client by a case-insensitive exact name. If none exists it creates an Active/Tier-1/Information Technology client and attaches an optional POC.

Four in-memory probes against the actual helper confirmed:

- An email address supplied as the company name is accepted as a new client name.
- An arbitrary sender-display-name string is accepted as a new client name.
- `ITC` creates a new client when `ITC Infotech` already exists.
- Case-only `itc infotech` correctly reuses `ITC Infotech`.

This does not show an unauthenticated public endpoint exploit or prove that the complete Python pipeline currently emits those bad names. It proves that the persistence boundary does not enforce canonical client identity, so an older/alternate/reviewed caller can contaminate the client registry. Client creation also precedes a later possible-duplicate requirement rejection, so accepting a requirement is not a prerequisite for creating its client.

## Historical backup evidence

- 110/112 client records carry `legacyPostgresId`; the two without it are mail-created Iexcel and Deloitte.
- All 14 excluded client entries carry a legacy PostgreSQL ID.
- Sterling Toll Pvt is legacy-linked (`CLIENT-V1-0075`), with its previously observed placeholder contact. Its presence does not establish a verified company relationship.
- The V1-to-V2 ETL copies V1 `clients.name` into `clientName` and retains the original ID. It does not reclassify sender names, email addresses or response categories into canonical companies.
- 1,798/1,950 requirement records are legacy-linked. Their client association must not be assumed to have been produced by the current fork.
- The 1,285 stored email-ingestion events are legacy-linked and contain 940 distinct Graph message IDs. Their stored `clientName` values include 170 Other and 90 Metaforge (Internal) entries; 486 are blank. These are historical payload observations, not present-pipeline behavior.
- The storage archive contains resume/document/image files, not the extraction pipeline's SQLite state. The exact deployed code revision, live environment/config and full processing ledger for each historical email have not been established. The claim that a particular current function caused every historical anomaly would therefore be unsupported.

## V3 behavior the evidence supports

1. Classify the message before treating it as a requirement: candidate response, vendor response, client JD, internal mail, status update and noise need different handling. The user's exclusions remain authoritative.
2. Separate the sender/contact identity, intermediary or vendor organization, and the end client hiring for the role. A domain can represent multiple end clients. The user's Janani -> LTTS and Vaishnavi -> Deloitte rules demonstrate why IDexcel cannot have one universal end-client mapping.
3. Resolve an approved contact-specific rule and explicit per-role client evidence to one canonical client ID. Use approved domain rules only where unambiguous. Conflicting signals must require review instead of silently selecting whichever keyword is checked first. Prefer explicit block/row evidence over an unrelated company mention in a skill or work-history statement.
4. Normalize aliases such as ITC/ITC Infotech to an approved ID, preserving raw names and the evidence used. Do not create a company from a sender display name, email address or unconstrained extracted string.
5. Keep unknown company suggestions in a review queue. Create/approve canonical clients through an authorized internal workflow. Persist the requirement, its resolved client and provenance atomically; do not create clients as a side effect of an uncertain requirement.
6. Store source mailbox/message IDs, original sender, extraction version, resolution method, matched rule, evidence quote and review state. An extracted company label alone is insufficient provenance.
7. Build a human-labelled evaluation set from representative source emails, including D/P markers, mixed-client tables, agency senders, incidental company mentions, quoted history and excluded response types. Measure end-client accuracy separately from message classification, field extraction and requirement identity/deduplication. Do not use the known-contaminated old client table as ground truth.
8. Re-audit imported requirement associations against that evidence before another semantic cleanup/import batch. Preserve the existing original-import receipt and do not rewrite data based on a new unvalidated heuristic.

This audit defines recommended behavior. No new V3 email classifier, registry schema, auto-ingest path or database correction has been implemented by this review.

## Evidence and reproduction

- `v2-email-client-source-manifest.json`: pinned remote file paths, blob SHAs and URLs.
- `v2-email-client-detector-probes.json`: 13 helper/access probes and their actual outputs.
- `v2-email-client-persistence-probes.json`: four actual-helper persistence probes using an in-memory model.
- `v2-email-client-source-provenance.json`: aggregate backup provenance.
- Source cache: `C:\Users\Sudhanshu Yadav\.codex\reviews\mra-v2-email-53d04ff`.

With that pinned source cache available, rerun from the V3 repository root:

```powershell
python infrastructure/scripts/audit-v2-client-detection.py
pnpm --filter web exec node scripts/audit-v2-client-persistence.mjs
```

Primary source references at the reviewed commit:

- [Client detector](https://github.com/SudhanshuMetaforgeIt/Recruiter-Application-V2/blob/53d04ff46345f6e012616f7e86e19de8109f7fe9/mail_extraction_fastapi/Mail%20extraction/devloper/devloper/src/email_extraction/client_detector.py#L177)
- [Runtime mapping configuration](https://github.com/SudhanshuMetaforgeIt/Recruiter-Application-V2/blob/53d04ff46345f6e012616f7e86e19de8109f7fe9/mail_extraction_fastapi/Mail%20extraction/devloper/devloper/src/email_extraction/config/pipeline_rules.json)
- [Backend client creation](https://github.com/SudhanshuMetaforgeIt/Recruiter-Application-V2/blob/53d04ff46345f6e012616f7e86e19de8109f7fe9/backend/src/modules/requirements/requirements.service.ts#L2121)
- [Backend ingest name selection](https://github.com/SudhanshuMetaforgeIt/Recruiter-Application-V2/blob/53d04ff46345f6e012616f7e86e19de8109f7fe9/backend/src/modules/requirements/requirements.service.ts#L1399)
- [V1 client-name import](https://github.com/SudhanshuMetaforgeIt/Recruiter-Application-V2/blob/53d04ff46345f6e012616f7e86e19de8109f7fe9/scripts/v1-to-v2-etl/etl.js#L229)
