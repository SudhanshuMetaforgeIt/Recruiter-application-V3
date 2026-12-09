# Client sender registry

The registry associates an exact sender email address with an existing client ID. Sender lookups trim whitespace and lowercase the address. A match requires an enabled rule and an active client without a deletion timestamp. Use the bare sender address from the mail provider as input to `lookupApprovedSender`.

The migration seeds seven confirmed addresses when their canonical clients already exist. This includes separate rules for Janani → LTTS and Vaishnavi → Deloitte. On a fresh database, create the canonical clients first and then add their rules through the API.

Use the existing Super Admin session to manage rules at `/api/v1/admin/client-registry`.

- `GET` lists rules with client names and status. Pass `nextCursor` as `cursor` to retrieve the next page.
- `PUT` accepts JSON with `senderEmail`, `clientId` as a decimal string, and `isActive` as a boolean. Send the application origin in the `Origin` header.
- Set `isActive` to `true` to register, reactivate or reassign a sender. Use the current client ID with `isActive: false` to disable a rule.
- Each change and its previous assignment are recorded in the audit log in the same database transaction.

Email ingestion can call the server lookup when the resolver is implemented. Shared domains and company names extracted from email content need separate resolution rules.
