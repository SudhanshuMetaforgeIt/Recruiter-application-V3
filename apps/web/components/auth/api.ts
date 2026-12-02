export const authMessages: Record<string, string> = {
  INVALID_CREDENTIALS: 'The email or password is incorrect.',
  INVALID_EMAIL: 'Enter a valid work email address.',
  TOO_MANY_ATTEMPTS: 'Too many attempts. Please wait 15 minutes before trying again.',
  INVALID_RESET_LINK: 'This reset link is invalid, expired, or already used. Request a new link.',
  PASSWORD_POLICY: 'Use a password between 15 and 128 characters.',
  PASSWORD_RESET_UNAVAILABLE: 'Password reset email is not available yet. Please contact your administrator.',
  AUTH_NOT_CONFIGURED: 'Sign-in is temporarily unavailable. Please contact your administrator.',
  INVALID_REQUEST_ORIGIN: 'This request could not be verified. Refresh the page and try again.',
  PLEASE_RETRY: 'Another account update was in progress. Please try again.',
};

export async function authRequest(action: string, body: Record<string, unknown> = {}) {
  const response = await fetch(`/api/v1/auth/${action}`, {
    method: 'POST', credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(authMessages[result.error?.code] ?? 'We could not complete your request. Please try again.');
  return result.data as { redirectTo?: string; message?: string };
}
