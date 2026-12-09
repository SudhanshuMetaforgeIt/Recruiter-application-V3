# V3 API and Swagger

Run `pnpm --filter web dev`, sign in as a Super Admin, and open
[Swagger UI](http://localhost:3000/api-docs). The UI and its assets are self-hosted.
[OpenAPI JSON](http://localhost:3000/api/openapi) is also Super Admin protected.
Swagger uses the current application's HttpOnly session cookie. Browser code cannot
read that cookie or set it through Swagger's Authorize dialog; sign in through `/sign-in`.
The internal AI service has separate Swagger documentation at `http://localhost:8000/docs`.

## Application API

The base path is `/api/v1`. Swagger is generated from the same Zod schemas and action
registry used by the HTTP handlers. It also documents existing authentication,
dashboard, sender-registry and system-configuration endpoints.

| Area | Implemented behavior |
| --- | --- |
| Authentication | Login, current user, logout, forgot-password and single-use password reset |
| Admin dashboard | `/management/dashboard`: live summary cards, requirement filters and pagination, candidate/client/team directories, own activity and notification count; Admin or Super Admin |
| Recruiter dashboard | `/recruiter/dashboard`: four personal summary cards, active assignments, owned candidates, own submissions/interviews, pipeline, upcoming schedule and own activity; no organization-wide totals |
| Users and access | User CRUD, deactivate/revoke sessions, existing role assignment, permission assignment; preserve the last Super Admin |
| Teams | Team CRUD, current membership, add/end memberships |
| Clients | Client/contact CRUD, explicit client-account memberships, approved sender registry |
| Candidates | Profile CRUD, skills, education, experience, immutable resume versions and scoped downloads |
| Complete candidate entry | `/candidate-entry`: one-request profile and optional resume creation; `/candidate-entry/parse`: extraction for review; `/candidate-entry/drafts`: incomplete, owner-scoped drafts with retained resumes |
| Requirements | CRUD, skill classifications, assignment/unassignment, validated state transitions and history |
| Submissions | Draft creation with candidate-owned resume, lead review, client delivery snapshots, rejection and transition history |
| Interviews | Schedule, reschedule with history, cancel, feedback, final-round selection |
| Offers | Draft terms, restricted financials, release, acceptance, decline, joining and placement counts |
| Vendors | Vendor/contact CRUD, portal membership, sharing/withdrawal, response review, candidate approval, submission attribution, performance |
| Client portal | Company-scoped requirements, delivered profile snapshots, profile rejection |
| Vendor portal | Active shares for the signed-in vendor membership |
| Files | PDF/DOCX/TXT uploads, metadata and authorized attachment downloads |
| Reporting | Scoped current totals, bounded CSV requirement export, performance targets |
| Operations | Own notifications/read actions, audit metadata, error resolution, workflow status, communication metadata |
| System configuration | Existing configuration catalog, settings/features/categories, history, export and runtime refresh |
| AI | Text JD/resume extraction, explicit skill/experience matching, Redis/Celery queued jobs with owned polling |
| Email | Queued Graph inbox sync, approved-sender ingestion, message deduplication |

Super Admin/Admin manage organization records. Leads see led requirements and active
team-owned candidates; recruiters see assigned requirements and owned/relevant candidates.
Review and scheduling actions require a lead or administrator. Offer terms require
an administrator. User/role/permission administration, the dashboard, audit logs,
system configuration and Swagger require Super Admin. Dev Team can inspect/resolve
system error metadata. Client/Vendor roles use their portal routes, never internal
directories. A client role alone grants no access to any company: an administrator
must associate the account through `PUT /clients/{id}/users/{userId}`.

Collections use `page` and `limit` (maximum 100), with resource-specific search and ID
filters shown in Swagger. The response includes `data` and `pagination` with `page`,
`limit`, `total`, `pages`. Some relationship/history endpoints return the newest 100
entries; client portal and target lists use 50-row pages. CSV export is capped at
1000 requirements. Large exports/background report generation are not implemented.

IDs and exact database decimals are returned as strings. Dates use ISO 8601.
JSON bodies are bounded at 16 KiB. Unknown write fields are rejected. Generic record
PATCH/DELETE require `If-Match` containing the exact `updatedAt` ISO string returned
by the last GET. Missing version returns 428; a stale version returns 412. State
actions instead use `expectedStatus` and reject stale/invalid transitions with 409.
Mutations require `Origin` equal to `APP_ORIGIN`, including curl/server clients using
session authentication. Service-only ingestion uses `X-Ingestion-Key` instead.

Requirements support `OPEN`, `ASSIGNED`, `SOURCING`, `SUBMISSION`, `INTERVIEWED`,
`CLOSED`, `REOPENED`, `ON_HOLD`. Assignment advances an open requirement to Assigned;
client delivery advances it to Submission; recorded interview feedback advances it
to Interviewed. Closed/On Hold requirements reject active recruitment actions.
Closing and reopening require explicit, audited actions. Joining increments filled
positions once and prevents overfilling. Joining does not automatically close a role.

Client delivery records a snapshot; it does not send an email. Vendor sharing also
records a share without sending email. The only outbound email adapter currently
implemented is authentication password-reset delivery.

Uploads accept a `file` multipart field, max 10 MiB, and PDF/DOCX/TXT signatures.
`POST /files` also takes `entityType` and `entityId`. Files remain outside `public`,
have server-generated storage keys, and are served as authorized attachments.
PDFs requiring OCR are not supported by the text extractor.

The full-page candidate form at `/candidates/new` collects contact details, external
reference, profile date, company/designation, LinkedIn, highest qualification,
skills and technologies, total/relevant experience, annual CTC/currency, notice
period, location preferences, interview availability, offer status, change reason
and notes. First name, last name, email and phone are required only when creating
a candidate; incomplete profiles can be saved as drafts. Skills/technologies are
retained as entered; the first comma-separated skill becomes the primary skill.
They do not automatically create normalized master skill records.

Candidate entry POSTs use multipart `profile` (a JSON string), optional `file`,
and optional `draftId` plus `expectedUpdatedAt`. Draft updates reject stale versions
with 409. A draft and its resume remain private to the creating account, including
when the caller is an administrator. Finalizing a draft creates the candidate and
resume together and removes the draft. File replacement cleans up the superseded
draft attachment. Extraction fills only empty fields in the browser and never
creates a candidate automatically. The initial form supports one candidate at a
time; bulk resume import is not implemented.

## Configuration ownership

Use `apps/web/.env` for MySQL, session origin/cookie, local storage, reset-mail Graph
sender, `AI_SERVICE_URL`, `AI_SERVICE_API_KEY`, `INGESTION_API_KEY` and
`INTEGRATION_ACTOR_EMAIL`. Use `apps/ai/.env` for the private AI key, optional Gemini,
Graph reader/mailbox, Redis, web URL and the ingestion key. Both templates contain
blank secrets. No secrets belong in `NEXT_PUBLIC_*` variables. V3 uses same-origin
API calls; it does not need V2's frontend proxy configuration.

`INGESTION_API_KEY` must match between services. `INTEGRATION_ACTOR_EMAIL` must be an
existing active Admin/Super Admin account. Approve client senders through the sender
registry before syncing. Duplicate mailbox/message IDs return 200; new messages 201.
Unapproved senders return 422. Concurrent duplicate requests can return 409 and are
safe to retry. The database owns deduplication; the old SQLite processed-message DB
and duplicated V2 parser wrappers are no longer needed.

## Run the internal AI service

From `apps/ai`, using Python 3.11 or later:

```powershell
python -m venv .venv
.venv/Scripts/python.exe -m pip install -e ".[test]"
# Copy .env.example to .env and configure private keys before connecting services.
.venv/Scripts/python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

In another terminal in `apps/ai` (Redis on port 6379):

```powershell
.venv/Scripts/python.exe -m celery -A app.worker:celery worker --pool=solo --loglevel=WARNING
```

On Windows use the solo pool. Run Celery beat separately only if periodic inbox
reading is intended and `MAIL_POLL_ENABLED=true`:

```powershell
.venv/Scripts/python.exe -m celery -A app.worker:celery beat --loglevel=WARNING
```

All AI processing routes require `X-API-Key`; a blank configured key disables them.
`/health/live` is public; `/health/ready` checks Redis and requires authentication.
Queued jobs require a running worker; Redis alone does not execute jobs. Jobs
use the dedicated `metaforge_v3` queue, separate from V2's default Celery queue. Results
expire in Redis after 24 hours. The web app persists results once polled. Unknown
expired Redis task IDs appear pending; application records restrict which IDs can
be polled. Queue delivery and database job recording are not one atomic transaction.

Local mode extracts explicit email/phone/years and a known skill vocabulary; unknown
names remain null. Matching is 80% exact normalized required-skill coverage plus
20% minimum-experience coverage. It is a transparent heuristic, not semantic matching.
`AI_PROVIDER=gemini` requires a current supported model configured in `GEMINI_MODEL`
and a private API key; it sends extraction text to Gemini. Matching remains local.

Graph sync reads the latest 100 Inbox messages from the last seven days, at most
one requirement per message, retaining the subject and body text. It does not send,
delete, mark messages read, process attachments, classify multiple JDs, or ingest
vendor-response emails automatically. It skips unapproved senders. Graph needs
application `Mail.Read` consent. Background polling is off by default.

## Verification

From the repository root:

```powershell
pnpm --filter web typecheck
pnpm --filter web api:test
pnpm --filter web auth:test
pnpm --filter web dashboard:test
pnpm --filter web requirements:test:states
apps/ai/.venv/Scripts/python.exe -m unittest discover -s apps/ai/tests -v
pnpm --filter web build
```

The API integration suite creates a uniquely named disposable MySQL database,
replays migrations, exercises the full placement lifecycle, scoping, uploads,
client snapshots, notifications, email idempotency and validates OpenAPI 3.1.
It removes only its own database/files. It does not mutate imported production data
or send mail. Graph/Gemini live delivery requires configuration and is not part of
these offline checks. Apply migrations with `pnpm --filter web prisma:migrate:deploy`.
