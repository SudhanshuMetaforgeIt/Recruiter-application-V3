import { createHash, randomBytes } from 'node:crypto';
import { isIP } from 'node:net';
import { Prisma, type PrismaClient } from '@prisma/client';
import { ConfigError } from '../../system-config/server/catalog';
import { readJsonObject } from '../../system-config/server/http';
import { sessionActor } from '../../system-config/server/auth';
import { hashPassword, validNewPassword, verifyPassword } from './password';
import { graphResetMailer, type ResetMailer } from './mail';
import { requestOrigin } from './origin';

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
const SESSION_SECONDS = 8 * 60 * 60;
const WINDOW_MS = 15 * 60 * 1000;
export const RESET_MESSAGE = 'If an active account exists for this email, a password reset link will be sent. Check your inbox and spam folder.';

type Options = { origin?: string; cookieName?: string; secureCookies?: boolean; trustProxy?: boolean; mailer?: ResetMailer | null; defer?: (task: () => Promise<void>) => void };
function json(value: unknown, status = 200, headers?: HeadersInit) {
  return new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
}
function emailAddress(value: unknown) {
  if (typeof value !== 'string' || value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) throw new ConfigError('INVALID_EMAIL', 400);
  return value.trim().toLowerCase();
}
function sessionToken(request: Request, name: string) {
  const values = request.headers.get('cookie')?.split(';').map(part => part.trim()).filter(part => part.startsWith(`${name}=`));
  if (!values || values.length !== 1) return null;
  const token = values[0].slice(name.length + 1);
  return /^[a-f0-9]{64}$/.test(token) ? token : null;
}

/** Same handler is used by Next and disposable-database HTTP tests. */
export function createAuthHttp(db: PrismaClient, options: Options = {}) {
  const cookieName = options.cookieName ?? process.env.SESSION_COOKIE_NAME ?? 'mrap_session';
  const configuredOrigin = options.origin ?? process.env.APP_ORIGIN;
  const secure = options.secureCookies ?? process.env.NODE_ENV === 'production';
  const mailer = options.mailer === null ? undefined : options.mailer ?? graphResetMailer();
  const trustProxy = options.trustProxy ?? process.env.AUTH_TRUST_PROXY === 'true';
  const cookie = (value: string, maxAge: number) => `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;

  async function limit(scope: string, identity: string, maximum: number) {
    const now = Date.now();
    const window = Math.floor(now / WINDOW_MS);
    const key = digest(`${scope}:${identity}:${window}`);
    const entry = await db.authRateLimit.upsert({ where: { key }, create: { key, attempts: 1, expiresAt: new Date((window + 1) * WINDOW_MS) }, update: { attempts: { increment: 1 } } });
    // Cleanup contains no user IDs or credentials and runs across all app instances.
    await db.authRateLimit.deleteMany({ where: { expiresAt: { lt: new Date(now - WINDOW_MS) } } });
    if (entry.attempts > maximum) throw new ConfigError('TOO_MANY_ATTEMPTS', 429);
  }

  return async function authHttp(request: Request, action: string) {
    try {
      if (!/^[A-Za-z0-9_-]{1,100}$/.test(cookieName)) throw new ConfigError('AUTH_NOT_CONFIGURED', 503);
      if (secure && !configuredOrigin) throw new ConfigError('AUTH_NOT_CONFIGURED', 503);
      const origin = requestOrigin(request, configuredOrigin, !secure && process.env.NODE_ENV !== 'production');
      if (secure && new URL(origin).protocol !== 'https:') throw new ConfigError('AUTH_NOT_CONFIGURED', 503);
      if (request.method === 'GET' && action === 'me') {
        const actor = await sessionActor(db, request, cookieName);
        if (!actor) return json({ error: { code: 'AUTHENTICATION_REQUIRED' } }, 401);
        return json({ data: { ...actor, id: String(actor.id) } });
      }
      if (request.method !== 'POST') return json({ error: { code: 'METHOD_NOT_ALLOWED' } }, 405, { Allow: action === 'me' ? 'GET' : 'POST' });
      if (request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') === 'cross-site') throw new ConfigError('INVALID_REQUEST_ORIGIN', 403);
      if (!['login', 'logout', 'forgot-password', 'reset-password'].includes(action)) throw new ConfigError('NOT_FOUND', 404);

      if (action === 'logout') {
        const token = sessionToken(request, cookieName);
        if (token) await db.session.updateMany({ where: { tokenHash: digest(token), isValid: true }, data: { isValid: false } });
        return json({ data: { message: 'Signed out.' } }, 200, { 'Set-Cookie': cookie('', 0) });
      }

      // Never trust forwarded headers unless an explicitly trusted proxy overwrites them.
      const forwarded = trustProxy ? request.headers.get('x-forwarded-for')?.split(',')[0].trim() : undefined;
      const clientKey = forwarded && isIP(forwarded) ? forwarded : 'shared-direct';
      await limit(`${action}:network`, clientKey, 100);
      const input = await readJsonObject(request);

      if (action === 'login') {
        const email = emailAddress(input.email);
        if (typeof input.password !== 'string' || !input.password || Buffer.byteLength(input.password) > 1024) throw new ConfigError('INVALID_CREDENTIALS', 401);
        await limit('login:account', email, 10);
        const user = await db.user.findUnique({ where: { email } });
        const valid = await verifyPassword(input.password, user?.passwordHash);
        if (!valid || !user || !user.isActive || user.deletedAt) throw new ConfigError('INVALID_CREDENTIALS', 401);
        const token = randomBytes(32).toString('hex');
        // Upgrade bcrypt without accidentally making a formerly ignored suffix authoritative.
        const upgraded = user.passwordHash.startsWith('$2') && Buffer.byteLength(input.password) <= 72 ? await hashPassword(input.password) : user.passwordHash;
        const dashboardPath = await db.$transaction(async tx => {
          await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
          const current = await tx.user.findUnique({ where: { id: user.id } });
          if (!current?.isActive || current.deletedAt || current.passwordHash !== user.passwordHash) throw new ConfigError('INVALID_CREDENTIALS', 401);
          const previousToken = sessionToken(request, cookieName);
          if (previousToken) await tx.session.updateMany({ where: { tokenHash: digest(previousToken) }, data: { isValid: false } });
          await tx.user.update({ where: { id: user.id }, data: { passwordHash: upgraded, lastLoginAt: new Date() } });
          await tx.session.create({ data: { userId: user.id, tokenHash: digest(token), expiresAt: new Date(Date.now() + SESSION_SECONDS * 1000), lastActivityAt: new Date() } });
          await tx.auditLog.create({ data: { action: 'AUTH_LOGIN', entityName: 'USER', entityId: user.id, actorUserId: user.id } });
          const roles = await tx.userRole.findMany({ where: { userId: user.id, endedAt: null }, select: { role: { select: { code: true } } } });
          return roles.some(r => r.role.code === 'SUPER_ADMIN') ? '/admin' : roles.some(r => r.role.code === 'ADMIN') ? '/dashboard/admin' : roles.some(r => ['LEAD','TEAM_LEAD'].includes(r.role.code)) ? '/dashboard/lead' : roles.some(r => r.role.code === 'RECRUITER') ? '/dashboard/recruiter' : '/workspace';
        });
        return json({ data: { redirectTo: dashboardPath } }, 200, { 'Set-Cookie': cookie(token, SESSION_SECONDS) });
      }

      if (action === 'forgot-password') {
        const email = emailAddress(input.email);
        await limit('forgot-password:account', email, 3);
        if (!mailer || !configuredOrigin) throw new ConfigError('PASSWORD_RESET_UNAVAILABLE', 503);
        const user = await db.user.findUnique({ where: { email } });
        if (user?.isActive && !user.deletedAt) {
          const token = randomBytes(32).toString('hex');
          const tokenHash = digest(token);
          const issued = await db.$transaction(async tx => {
            await tx.$queryRaw`SELECT id FROM users WHERE id = ${user.id} FOR UPDATE`;
            const current = await tx.user.findUnique({ where: { id: user.id } });
            if (!current?.isActive || current.deletedAt) return false;
            await tx.passwordResetToken.updateMany({ where: { userId: user.id, consumedAt: null }, data: { consumedAt: new Date() } });
            await tx.passwordResetToken.create({ data: { tokenHash, userId: user.id, expiresAt: new Date(Date.now() + 30 * 60 * 1000) } });
            return true;
          });
          if (issued) {
            const deliver = async () => {
            try {
              // Fragment keeps the credential out of HTTP URLs, access logs, and referrers.
              await mailer({ email: user.email, resetUrl: `${origin}/reset-password#token=${token}` });
            } catch {
              await db.passwordResetToken.deleteMany({ where: { tokenHash } });
              // Do not expose provider errors, recipients, or credentials in logs or responses.
              console.error('Password reset email delivery failed. Check mail provider configuration.');
            }
            };
            // Next's after() runs delivery after the generic response, avoiding mailbox enumeration
            // through provider latency. Tests can await delivery via the injected scheduler.
            if (options.defer) options.defer(deliver);
            else await deliver();
          }
        }
        return json({ data: { message: RESET_MESSAGE } }, 202);
      }

      if (typeof input.token !== 'string' || !/^[a-f0-9]{64}$/.test(input.token)) throw new ConfigError('INVALID_RESET_LINK', 400);
      if (!validNewPassword(input.password)) throw new ConfigError('PASSWORD_POLICY', 400);
      const tokenHash = digest(input.token);
      const reset = await db.passwordResetToken.findUnique({ where: { tokenHash } });
      if (!reset || reset.consumedAt || reset.expiresAt <= new Date()) throw new ConfigError('INVALID_RESET_LINK', 400);
      const newHash = await hashPassword(input.password);
      await db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM users WHERE id = ${reset.userId} FOR UPDATE`;
        const user = await tx.user.findUnique({ where: { id: reset.userId } });
        if (!user?.isActive || user.deletedAt) throw new ConfigError('INVALID_RESET_LINK', 400);
        const claimed = await tx.passwordResetToken.updateMany({ where: { tokenHash, consumedAt: null, expiresAt: { gt: new Date() } }, data: { consumedAt: new Date() } });
        if (claimed.count !== 1) throw new ConfigError('INVALID_RESET_LINK', 400);
        await tx.user.update({ where: { id: user.id }, data: { passwordHash: newHash } });
        await tx.passwordResetToken.updateMany({ where: { userId: user.id, consumedAt: null }, data: { consumedAt: new Date() } });
        await tx.session.updateMany({ where: { userId: user.id, isValid: true }, data: { isValid: false } });
        await tx.auditLog.create({ data: { action: 'AUTH_PASSWORD_RESET', entityName: 'USER', entityId: user.id, actorUserId: user.id } });
      });
      return json({ data: { message: 'Your password has been reset. Sign in with your new password.' } }, 200, { 'Set-Cookie': cookie('', 0) });
    } catch (error) {
      if (error instanceof ConfigError) return json({ error: { code: error.code } }, error.status, error.status === 429 ? { 'Retry-After': '900' } : undefined);
      if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) return json({ error: { code: 'PLEASE_RETRY' } }, 409);
      return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503);
    }
  };
}
