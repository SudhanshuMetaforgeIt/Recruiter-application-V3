# System Administration and Configuration implementation report

Date: 2026-11-23. Project: Recruiter Application V3. Installed Prisma and Client remain **6.19.3**; no new framework or package dependency was introduced.

## A. Implementation summary

Implemented the three-table final ERD, idempotent catalog seed, configuration/category/feature services, runtime access and reconciliation, existing-session authentication, Super Admin authorization, API routes, responsive administration UI and immutable history views. The opening ERD's four-table proposal is superseded by its final three-table decision and the implementation brief: no system_config_change_logs table was created. Existing audit_logs is reused.

The user explicitly approved authentication through the existing hashed user_sessions, SHA-256 token verification and a deployment-configured session cookie name, without adding login or role-assignment flows. Existing global roles and assignment permissions are unchanged.

## B. Database changes and safety

Verified target: **mra_v3**, MySQL **8.4.11**. Initial live audit: 59 tables and no drift. New migration: **20261123090000_system_config_v1** under apps/web/prisma/migrations.

| New table | Columns | Relationships |
|---|---:|---|
| system_config_categories | 8 | Category → settings and features, one-to-many |
| system_configurations | 16 | Category FK; nullable updating User FK |
| system_feature_toggles | 11 | Category FK; nullable updating User FK |

All IDs are BigInt. Unique keys protect category_key, config_key and feature_key. The three tables add 35 columns, four foreign keys, ten primary/unique/query indexes and four CHECK constraints covering positive versions, supported data types and supported application modes. FK delete actions are RESTRICT. Data-type and application-mode columns remain VARCHAR(30), as specified, rather than silently changing the ERD to MySQL enums.

Final live inventory: **62 tables, 61 Prisma models, 666 columns, 126 foreign keys, 19 enforced CHECKs and eight existing functional unique indexes**. All original constraints and relationships remain intact. All three migrations are applied and Prisma reports up to date. The post-deployment audit has zero findings and zero modeled-schema drift.

A real pre-deployment dump was created outside the repository and restored successfully into a task-owned disposable database. All 59 source tables' row counts/checksums matched the restored copy, and the source remained unchanged. Backup: `C:\Users\Sudhanshu Yadav\.codex\backups\mra-v3\before_system_config_2026-11-23T05-25-14-831Z_28fa2f06.sql` (108,763 bytes). Verification and SHA-256 are in system-config-backup-verification.json.

The guarded deployment rechecked SELECT DATABASE(), backup hash, source row counts/checksums, local/applied migration checksums and the exact approved SQL. The migration only creates the three missing tables and adds their indexes, CHECKs and child FKs. There is no DROP, TRUNCATE, RENAME, MODIFY, reset, db push, data backfill or unrelated table alteration. Existing column-value hashes and original migration records matched after deployment; evidence is in system-config-deployment-before.json and system-config-deployment-verification.json.

Subsequent seeding intentionally appended central audit events; it did not edit or delete existing audit events. Only task-created verification/restore databases were removed. No application database or existing table was dropped or reset.

## C. Backend services and API

Code is under apps/web/modules/system-config/server, using the existing server/database/prisma.ts singleton. CLI/test processes have their own short-lived clients; application routes do not create another singleton.

- catalog.ts defines vetted non-secret keys, immutable metadata, type/range validation, approved mandatory invariants, unsafe-property/credential rejection and pending-policy explanations.
- auth.ts verifies opaque cookies against SHA-256 user_sessions.token_hash, validity/expiry, active/non-deleted users and active global role assignments. It ignores client role headers and the legacy isSuperAdmin flag.
- service.ts handles category management, definition registration, value changes, feature changes, optimistic version checks, audit history and reconciliation. Mutations and their audit events commit together. Stale configuration/feature versions return HTTP 409.
- runtime.ts provides validated typed reads, post-commit notification hooks, application status, restart snapshots and reconciliation. HOT_RELOAD values and feature gates read the shared database on access; no in-memory HOT cache can silently remain stale across application instances.
- http.ts separates request parsing/validation from service operations, requires Super Admin on every request, enforces same-origin mutations, rejects unknown/read-only fields and oversized bodies, safely serializes BigInt IDs, and returns uniform non-secret errors/correlation IDs.

Routes follow the project's versioned API convention:

| Method | Path suffix under /api/v1/admin/system-config | Behavior |
|---|---|---|
| GET | /categories | Eight categories with counts |
| PATCH | /categories/[id] | Name, description, order and active state; stale timestamps rejected |
| GET | / | Settings, with category/active filters |
| GET | /[id] | One vetted setting |
| POST | / | Register a missing reviewed catalog definition |
| PATCH | /[id] | Typed value/active update with expectedVersion |
| GET | /features and /features/[id] | Vetted feature definitions and application states |
| POST | /features | Register a missing reviewed feature definition |
| PATCH | /features/[id] | Audited versioned enable/disable |
| GET | /history | Paginated key/category/actor/action/date/outcome filters |
| POST | /runtime/refresh | Reconcile active hot settings/features after application failures |
| GET | /export | Non-secret CSV configuration report, guarded by REPORT_EXPORT_ENABLED |
| GET | /catalog | Reviewed definition metadata and propagation capabilities |

No history update/delete API exists. Arbitrary configuration keys, credential definitions and mandatory-security feature flags cannot be created. Future definition expansion requires a reviewed server catalog addition, not client-supplied metadata. Read requests and export downloads are also audited.

The export flag controls a real backend path, not just a hidden button. Other future report workers must use the same server runtime gate. Failed runtime application leaves persisted desired state visible but does not report it active; reconciliation can retry it. Application failure is recorded as a new audit event after commit, never by modifying the original event.

## D. Frontend implementation

The protected page is **/admin/system-config**. **/admin** displays its navigation link only to Super Admin. A route-scoped Next.js Proxy returns an actual HTTP 403 before the PPR shell can stream; the page and API independently recheck authorization.

The UI includes eight-category navigation, settings/active/feature/pending statistics, search, typed edit dialogs, explicit active-state management, restart/policy warnings, feature switches with confirmation dialogs, category management, reviewed-definition registration, scoped history filters and pagination, full change details and runtime reconciliation. Protected settings are view-only. Feature status distinguishes persisted enabled intent from a successfully active state.

Native dialogs support keyboard cancellation/focus handling, fields have labels, notices use accessible live/error roles, and controls have focus states. Mobile navigation scrolls horizontally and data tables scroll within their own containers. A 390px viewport check found no document-level horizontal overflow. The existing Tailwind wildcard loader was narrowly changed to exclude CSS modules, fixing missing module classes without replacing global CSS or the existing design setup.

The saved system-config-ui-preview.jpg is from a disposable test database. Its temporary values and enabled feature do not represent production policy changes. No live setting or feature was changed through browser QA.

## E. Audit and security guarantees

The existing columns actor_user_id, action, entity_name, entity_id, old_values, new_values, correlation_id, details and created_at are reused. Outcome, category/key/version and application result live in details; no replacement audit schema was introduced.

Successful value/toggle/category operations are logged transactionally. Validation, unauthorized requests, failed persistence and runtime application failures append sanitized failure events. Raw invalid payloads, cookies, API keys, signing material and credential values are not copied into failure logs. Persisted setting reads mask recognizable credential payloads if an external writer bypassed the service. Application APIs never edit/delete audit events and retention settings do not trigger deletion jobs. This does not remove a database administrator's existing emergency privileges or change global database grants.

The catalog enforces the supplied minimum password length of 8 and hash-cost floor of 12. Mandatory configuration auditing, resume versioning and the established notification retry/dead-letter policy cannot be disabled or weakened. Categories containing mandatory controls cannot be disabled to bypass them. Workflow override JSON remains protected pending approved contracts. Critical authentication/authorization/audit/integrity controls are never feature flags.

Secrets remain deployment-managed. This module does not change process environment values, database credentials, JWT signing keys, Graph client secrets, AI keys or access/refresh tokens.

## F. Actual verification results

| Check | Result |
|---|---|
| Prisma validation / Client generation | PASS, version 6.19.3 |
| Prisma migration status | PASS, three migrations, up to date |
| Live schema/constraint audit | PASS, zero findings / zero modeled drift |
| TypeScript / ESLint | PASS |
| Next.js production build | PASS, existing Next.js 16.4.6 / cache-components setup retained |
| Validation/catalog unit suite | PASS, 34 checks, no database queries |
| Configuration integration suite | PASS, 26 checks on disposable MySQL |
| Real Next.js UI/API HTTP suite | PASS, 21 checks; all six non-Super-Admin roles denied on page/read/write paths |
| Vendor regression suite | PASS, 20 negative integrity/access checks plus positive workflows |
| Original database regression suite | PASS, 23 negative checks and concurrent-assignment test |
| Seed idempotency | PASS, first run 8 categories / 37 settings / 1 feature; second run 0 / 0 / 0 |
| Browser verification | PASS, styled desktop/mobile, typed hot save, immutable history and confirmed feature toggle in disposable DB |

Integration tests cover revoked/expired sessions, inactive users and revoked roles; ignored legacy privilege flags; direct API authorization; invalid data/JSON/mass assignment/origin; concurrency; mandatory controls; secret redaction; audit-failure rollback; two runtime instances; runtime failure visibility/fail-closed gating and reconciliation; explicit restart behavior; and preservation of administrator changes during reseeding.

All temporary database fixtures and compiled test directories were removed. Source databases were not seeded with test users, sessions or role grants.

## G. Pending decisions and deployment boundaries

The seed registers 37 settings, but leaves **29 values NULL and inactive** rather than inventing policy. Seeded active defaults are the two explicit security floors, Graph provider, notification retry count/intervals/dead-letter, resume versioning and mandatory configuration logging. REPORT_EXPORT_ENABLED starts disabled, following the feature-table default. Undecided policy contracts remain protected or clearly marked pending.

Production access requires the existing login/session issuer to set the configured SESSION_COOKIE_NAME (mrap_session in the local environment) and persist only its SHA-256 token digest in user_sessions. The issuer remains responsible for secure HttpOnly/SameSite cookie attributes and session issuance; no login, account bootstrap or role assignment was added, as explicitly approved by the user.

No Redis/shared broadcast service exists in this scaffold. The implementation reports DATABASE_READ_ON_ACCESS and fleetBroadcast NOT_CONFIGURED. New reads are consistent with MySQL; no claim is made that all in-flight workers or existing processes have acknowledged a broadcast. Reconciliation and per-access reads are the safe refresh mechanism. Runtime subscribers must be idempotent for a key/version.

RESTART_REQUIRED values do not mutate a running process's deployment settings. AI, Graph, notification, upload and large-report workers that do not yet exist in this scaffold must adopt the configuration consumer contract when implemented. The module does not silently retrofit unimplemented workflows or claim live integration credentials have been tested.

## H. Current operation and commands

The migration is already applied and the seed is complete. No additional migration command is needed. Start the existing web app from the repository root:

```powershell
pnpm dev:web
```

Then use /admin/system-config with a legitimate Super Admin database session. Safe inspection commands are pnpm prisma:migrate:status and pnpm db:audit. Repeatable test commands are pnpm system-config:test:unit, pnpm system-config:test, and pnpm system-config:test:http (the last uses the current production build). Database integration tests create/remove only their own disposable databases and require a development account with those permissions. pnpm system-config:seed is idempotent and never overwrites existing values or toggle states.
