# Authentication

The Next.js application uses the existing MySQL `users` and `user_sessions` tables. Imported Argon2 and bcrypt passwords are verified without rewriting accounts. Successful bcrypt logins upgrade to Argon2id when the submitted password is at most 72 bytes; longer legacy bcrypt inputs retain their original hash to avoid changing truncation semantics. New passwords use Argon2id (19 MiB memory, two iterations, one lane).

## Routes

| Method | Endpoint | Behavior |
| --- | --- | --- |
| POST | `/api/v1/auth/login` | `{email,password}`; issues a fresh eight-hour opaque session cookie and returns `/workspace` as the destination. |
| POST | `/api/v1/auth/logout` | Revokes the current session and expires its cookie. Safe to repeat. |
| GET | `/api/v1/auth/me` | Returns the authenticated user's ID, name, and current role codes; otherwise 401. |
| POST | `/api/v1/auth/forgot-password` | `{email}`; generic 202 for existing and unknown accounts when email delivery is configured. |
| POST | `/api/v1/auth/reset-password` | `{token,password}`; consumes an unexpired reset token, changes the password, and revokes every session and outstanding reset link for that account. |

Mutations require an `Origin` matching `APP_ORIGIN` (or the request origin during local development), reject cross-site fetches, and accept JSON only except logout, which has no body requirements. Responses are not cached. Passwords, session secrets, and reset tokens are never returned by identity APIs. The browser stores the session only in an HTTP-only, SameSite=Lax cookie with Path=/; production adds Secure and requires a canonical HTTPS origin. No localStorage session state is used.

`/workspace` checks the persisted session before returning account information. Super Admin accounts redirect to `/admin`; Admin accounts redirect to `/dashboard/admin`; Recruiter accounts redirect to `/dashboard/recruiter`. Login returns the same role-specific destinations, in that precedence order. Other roles retain the account landing page. The Admin dashboard and `/api/v1/management/dashboard` accept current `ADMIN` or `SUPER_ADMIN` roles; system configuration remains restricted to Super Admin. The Recruiter page and `/api/v1/recruiter/dashboard` accept `RECRUITER`, `ADMIN` or `SUPER_ADMIN`, but always scope results to the signed-in actor's own assignments, created candidates, submissions and activity. An administrator preview does not return another recruiter's data.

## Setup

1. Install dependencies and generate Prisma: `pnpm install`, `pnpm prisma:generate`.
2. Apply the additive migration: `pnpm prisma:migrate:deploy`. It adds `password_reset_tokens` and `auth_rate_limits`; no existing records are removed.
3. Keep `SESSION_COOKIE_NAME=mrap_session` consistent with the existing administration session reader.
4. Set `APP_ORIGIN` to the exact externally visible origin, such as `https://recruitment.example.com`. For local development use the actual origin and port. The origin determines reset-link destinations; request host headers cannot override it in production.
5. Configure the existing `MS_GRAPH_TENANT_ID`, `MS_GRAPH_CLIENT_ID`, `MS_GRAPH_CLIENT_SECRET`, and `MS_GRAPH_SENDER_EMAIL` server variables. The Microsoft application needs application `Mail.Send` permission/admin consent and access to the chosen mailbox. Prefer restricting application mailbox access to the sender mailbox. No emails are sent during the automated tests.

Without email settings or a canonical origin, the forgot-password endpoint returns `PASSWORD_RESET_UNAVAILABLE` (503) for every valid email, and the UI directs the user to their administrator. It does not claim that email was sent. Provider failures after a request is accepted are logged with a generic diagnostic and revoke the undelivered token. Neither provider details nor token values are logged. A successful Graph response means provider acceptance, not guaranteed inbox delivery.

Reset links expire in 30 minutes. Tokens contain 32 random bytes, are stored as SHA-256 digests, and travel in the email URL fragment rather than an HTTP query string. The browser removes the fragment after reading it into memory. Refreshing that page requires reopening the original email link. Requesting a new link invalidates the previous link. Passwords must contain 15–128 Unicode characters and at most 512 UTF-8 bytes; spaces are allowed. Reset completion does not automatically sign the user in.

## Abuse protection and deployment

Rate counters live in MySQL and survive process restarts/multiple instances. Fixed 15-minute windows allow ten login attempts per normalized email, three reset requests per email, and 100 requests per network identity per action. Expired buckets are cleaned during requests. Logout is not rate-limited so users can always end their session. Rate-limited responses use 429 with Retry-After. Upstream request limits are also appropriate for large deployments.

`AUTH_TRUST_PROXY=false` is the safe default: client-supplied forwarded headers are ignored and requests share a network bucket. Enable it only behind a proxy that strips incoming X-Forwarded-For and overwrites it with the actual client IP. Otherwise clients can forge that identity. Account limits remain enforced independently.

Password changes and session issuance lock the account row. Concurrent reset attempts cannot consume the same token twice, and a login that verified the old password cannot issue a new session after a reset has completed. Inactive, deleted, malformed-hash, and migration-disabled accounts cannot authenticate.

## Verification

From the repository root, run `pnpm --filter web auth:test` for real disposable-MySQL tests. Build first, then `pnpm --filter web auth:test:http` to include production Next HTTP checks. The harness creates a uniquely named test database, replays every migration, uses synthetic accounts and a test mailbox handler, then drops only that database and temporary compiled files. It never changes real account passwords or sends mail to real users.

References: [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html), [OWASP forgot password guidance](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html), [Microsoft Graph sendMail](https://learn.microsoft.com/en-us/graph/api/user-sendmail?view=graph-rest-1.0).
