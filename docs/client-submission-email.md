# Client submission email

After lead approval, select **Submit to client** in the recruiter pipeline or lead review queue. Review To/CC, subject, greeting, introduction, selected tracker columns and values, and the resume. Select **Send email to client** to create a durable QUEUED communication and an immutable copy of the submitted resume.

The BullMQ delivery worker uses Microsoft Graph drafts and attaches resumes, including chunked upload sessions for files of 3 MB or larger. Graph acceptance marks the communication SENT and advances the profile to SUBMITTED_TO_CLIENT with a profile snapshot and audit history. This means Graph accepted the message; it is not proof of delivery to the recipient inbox.

Start from the repository root:

```powershell
pnpm email:send-worker
```

Keep the existing `pnpm email:worker` running for inbound email extraction. These are separate queues. The outbound dispatcher recovers database QUEUED records every 30 seconds if initial enqueueing fails.

Configuration in `apps/web/.env`:
- `OUTBOUND_EMAIL_ENABLED=true`
- `ENABLE_SUBMISSION_EMAILS=true`
- `GRAPH_FROM_EMAIL` or `MAILBOX_UPN` for the sender mailbox
- `AZURE_TENANT_ID`, `AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET` (or existing MS_GRAPH aliases)
- `REDIS_URL`, `DATABASE_URL`, and the same `STORAGE_LOCAL_ROOT` used by the web application

Azure application permissions require administrator-consented Mail.Send and Mail.ReadWrite. No real emails are sent by verification scripts.

Open the email action again to inspect QUEUED/SENT/FAILED status. Known failures allow **Retry same email**; the saved message is reused. Ambiguous send outcomes require checking Outlook before resending and are blocked from automatic resend. Original draft message IDs and send-attempt markers support recovery without sending duplicates. Attachments are copied into the existing communication attachment store; originals are retained.

API (authenticated and scoped):
- GET `/api/v1/submissions/{id}/client-email` — review data and latest delivery status
- POST — queue a reviewed email for an approved submission
- PUT — retry a confirmed failed email with the same recipients, content and resume

The generic submission-status endpoint cannot bypass email delivery to mark a client submission sent.

## Client tracker layouts

The submission email includes V2 client presets for ITC Infotech, LTTS, KPMG, Deloitte, PWC, Accenture, MetaForge internal, and Eximietas. The requirement client selects the initial preset; recruiters may choose another. Supported controls include editable cells, resizable headers, custom columns at the start or end, hide/show, drag or keyboard-button reordering, header colors, reset, and Save layout. Saved layouts are per client in this browser and contain layout settings only, not candidate values. The server validates unique column IDs, up to 60 columns and a six-digit hexadecimal color. The queued HTML preserves the visible column order and values. Unknown personal, employment, document and assessment facts stay blank. Annual compensation is not silently used as a monthly rate.
