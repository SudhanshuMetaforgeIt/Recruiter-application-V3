# Super Admin dashboard

The `/admin` dashboard is backed by the existing MySQL data. Super Admin users are redirected here from `/workspace` after login. Both the page and `/api/v1/admin/dashboard` check the persisted session and current `SUPER_ADMIN` role. Other roles receive 403, and anonymous API requests receive 401. No schema changes are needed.

The overview includes active requirements, candidate profiles, active clients, upcoming interviews, a requirement status breakdown, recruitment activity, assignment/closure attention counts, recent audit events, and configuration indicators. Integration indicators report whether settings exist; they are not external service uptime probes.

The 7/30/90-day selector affects recruitment activity and period counts. Directory records and current overview totals are not restricted to this period. Dates and chart buckets use Asia/Kolkata. Requirement states are OPEN, ASSIGNED, SOURCING, SUBMISSION, INTERVIEWED, CLOSED, REOPENED, and ON_HOLD. CLOSED and ON_HOLD are excluded from the active count. Soft-deleted records are excluded from operational totals and directories. Placements count current, non-deleted JOINED offers.

Directories are available for requirements, candidates, clients, people, interviews, and audit activity. Each supports server-side search, 12-record pagination, a detail summary, refresh, and CSV export of the current page. Overview shows five recently updated active requirements. These are read-only directories; they do not create, edit, delete, assign, or change permissions. The configuration links open the existing administration module.

API query parameters:

- `view`: overview, requirements, candidates, clients, people, interviews, or activity.
- `days`: 7, 30, or 90.
- `page`: a positive integer, maximum 100000.
- `search`: a string of at most 100 characters.

Responses use private, no-store caching. Queries explicitly select display fields: passwords, session tokens, raw audit payloads, private document storage keys, and salary details are not returned. CSV values are quoted and potentially executable spreadsheet cell prefixes are escaped.

Run `pnpm --filter web dashboard:test` from the repository root for disposable-MySQL checks of totals, soft-deleted records, IST dates, all directories, search, validation, unauthorized access, and role revocation. Run `pnpm build:web` for the production build and TypeScript validation.
