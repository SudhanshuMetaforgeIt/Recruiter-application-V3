# Automatic email requirement extraction

Run the web application and AI API, then start the worker from `apps/web`:

```powershell
pnpm email:check
pnpm email:worker
```

Redis is required at `REDIS_URL`. Microsoft Graph uses application credentials (`AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`) and `MAILBOX_UPN`. The Azure application needs administrator-consented `Mail.Read` application permission and access to this mailbox. No Mail.Send operation is implemented.

The worker polls every 120 seconds by default, reads the last seven days and follows pagination with a Redis cursor. It queues message identifiers in BullMQ; message bodies and attachment content are fetched only while processing. Approved client sender rules are checked before extraction and again during application ingestion. Unknown senders are skipped; manage the client sender registry to approve them.

Gemini 3.5 Flash Lite classifies demand versus candidate/status mail and extracts up to 25 distinct roles. PDF/DOCX attachments up to 10 MB each are read with the existing document extractor. Oversized combined documents and unreadable attachments fail visibly for review instead of creating incomplete requirements. Multiple roles create separate requirements with client linkage, experience, work location/mode, qualification, priority, positions, salary when unambiguous, skills and source-email provenance. Additional extracted details remain in the job description.

`INGESTION_API_KEY` must match the application configuration. `INTEGRATION_ACTOR_EMAIL` must identify an existing active admin for audit attribution. The worker always targets `/api/v1/requirements/ingest-email` on `WEB_API_URL`; this is the V3 database ingestion path, not the sandbox SQLite backend. Gemini credentials remain in the AI service's environment. `METAFORGE_MODE`, Celery, file-drop listener and outbound alert settings from the sandbox are not used by this worker.

BullMQ retries failed jobs five times with exponential backoff. Import deduplication is enforced by the unique database mailbox/message hash in the same transaction as requirement creation. Completed classification results are retained in Redis for 30 days; database import deduplication remains permanent. Retained failed jobs are available for operator review; they are not silently discarded. Keep Redis persistent with `maxmemory-policy noeviction`.

Admin endpoints:
- `POST /api/v1/integrations/email/sync` queues an immediate poll (session and same-origin request required).
- `GET /api/v1/integrations/email/status` returns queue counts and scheduler presence.

The worker writes `data/scheduler_heartbeat.json` every 30 seconds and logs job IDs, outcomes and sanitized failure codes without email bodies or credentials. Stop with Ctrl+C; it finishes active work before closing connections. Restarting uses the existing scheduler and message deduplication.
