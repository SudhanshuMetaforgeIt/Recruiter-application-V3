import { createHash } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { ConfigError } from './catalog';
export type ConfigActor = { id: bigint; firstName: string; lastName: string; roles: string[] };
export async function sessionActor(db: PrismaClient, request: Request, cookieName: string | undefined): Promise<ConfigActor | null> {
  if (!cookieName || !/^[A-Za-z0-9_-]{1,100}$/.test(cookieName)) return null;
  const cookie = request.headers.get('cookie')?.split(';').map(part => part.trim()).find(part => part.startsWith(`${cookieName}=`));
  if (!cookie) return null;
  let token: string;
  try { token = decodeURIComponent(cookie.slice(cookieName.length + 1)); } catch { return null; }
  if (!token || token.length > 4096) return null;
  const session = await db.session.findFirst({ where: { tokenHash: createHash('sha256').update(token).digest('hex'), isValid: true, expiresAt: { gt: new Date() }, user: { isActive: true, deletedAt: null } }, select: { user: { select: { id: true, firstName: true, lastName: true, userRoles: { where: { endedAt: null }, select: { role: { select: { code: true } } } } } } } });
  return session ? { id: session.user.id, firstName: session.user.firstName, lastName: session.user.lastName, roles: session.user.userRoles.map(item => item.role.code) } : null;
}
export function requireSuperAdmin(actor: ConfigActor | null): asserts actor is ConfigActor {
  if (!actor) throw new ConfigError('AUTHENTICATION_REQUIRED', 401);
  if (!actor.roles.includes('SUPER_ADMIN')) throw new ConfigError('SUPER_ADMIN_REQUIRED', 403);
}
