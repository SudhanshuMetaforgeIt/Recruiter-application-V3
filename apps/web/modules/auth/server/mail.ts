export type ResetMessage = { email: string; resetUrl: string };
export type ResetMailer = (message: ResetMessage) => Promise<void>;

/** No console/file fallback: reset credentials must only reach the account mailbox. */
export function graphResetMailer(env: NodeJS.ProcessEnv = process.env): ResetMailer | undefined {
  const { MS_GRAPH_TENANT_ID: tenant, MS_GRAPH_CLIENT_ID: client, MS_GRAPH_CLIENT_SECRET: secret, MS_GRAPH_SENDER_EMAIL: sender } = env;
  if (!tenant || !client || !secret || !sender) return undefined;
  return async ({ email, resetUrl }) => {
    const tokenResponse = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000),
      body: new URLSearchParams({ grant_type: 'client_credentials', client_id: client, client_secret: secret, scope: 'https://graph.microsoft.com/.default' }),
    });
    if (!tokenResponse.ok) throw new Error('RESET_MAIL_AUTH_FAILED');
    const token = await tokenResponse.json() as { access_token?: string };
    if (!token.access_token) throw new Error('RESET_MAIL_AUTH_FAILED');
    const sent = await fetch(`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(sender)}/sendMail`, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${token.access_token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: {
        subject: 'Reset your MetaForge password',
        body: { contentType: 'Text', content: `A password reset was requested for your MetaForge account.\n\nOpen this link to choose a new password:\n${resetUrl}\n\nThis link expires in 30 minutes and can be used once. If you did not request it, ignore this message. Your password has not changed.\n\nMetaForge` },
        toRecipients: [{ emailAddress: { address: email } }],
      }, saveToSentItems: false }),
    });
    if (!sent.ok) throw new Error('RESET_MAIL_SEND_FAILED');
  };
}
