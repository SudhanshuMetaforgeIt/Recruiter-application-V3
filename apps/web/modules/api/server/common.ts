import { Prisma, type PrismaClient } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { sessionActor, type ConfigActor } from '../../system-config/server/auth';
import { ConfigError } from '../../system-config/server/catalog';
import { readJsonObject } from '../../system-config/server/http';
import { id } from './resources';
import { requestOrigin } from '../../auth/server/origin';
export type Actor = ConfigActor;
export type Db = PrismaClient | Prisma.TransactionClient;
export const parseId = (value: unknown) => BigInt(id.parse(value));
export const isManager = (actor: Actor) => actor.roles.some(role => ['SUPER_ADMIN', 'ADMIN'].includes(role));
export const isLead = (actor: Actor) => actor.roles.some(role => ['TEAM_LEAD', 'LEAD'].includes(role));
export function allow(actor: Actor, roles: readonly string[]) { if (!actor.roles.some(role => roles.includes(role))) throw new ConfigError('FORBIDDEN', 403); }
export async function actorFor(db: PrismaClient, request: Request) {
  const actor = await sessionActor(db, request, process.env.SESSION_COOKIE_NAME ?? 'mrap_session');
  if (!actor) throw new ConfigError('AUTHENTICATION_REQUIRED', 401);
  return actor;
}
export function assertOrigin(request: Request) {
  if (process.env.NODE_ENV === 'production' && !process.env.APP_ORIGIN) throw new ConfigError('APP_ORIGIN_REQUIRED', 503);
  const origin = requestOrigin(request, process.env.APP_ORIGIN, process.env.NODE_ENV !== 'production');
  if (request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') === 'cross-site') throw new ConfigError('INVALID_REQUEST_ORIGIN', 403);
}
export const body = (request: Request) => readJsonObject(request);
export const json = (data: unknown, status = 200) => new Response(JSON.stringify(data, (key, value) => /(?:passwordHash|tokenHash|storageKey)$/i.test(key) ? undefined : typeof value === 'bigint' ? value.toString() : value), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
export function failure(error: unknown) {
  if (error instanceof ConfigError) return json({ error: { code: error.code } }, error.status);
  if (error instanceof z.ZodError) return json({ error: { code: 'VALIDATION_ERROR', issues: error.issues.map(issue => ({ path: issue.path, message: issue.message })) } }, 400);
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') return json({ error: { code: 'DUPLICATE_RECORD' } }, 409);
    if (error.code === 'P2003' || error.code === 'P2025') return json({ error: { code: 'RELATED_RECORD_NOT_FOUND' } }, 422);
    if (error.code === 'P2034') return json({ error: { code: 'CONCURRENT_CHANGE_RETRY' } }, 409);
  }
  return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503);
}
export const code = (prefix: string) => `${prefix}-${randomUUID().replaceAll('-', '').slice(0, 20)}`;
export function requirementScope(actor: Actor): Prisma.RequirementWhereInput {
  if (isManager(actor)) return { deletedAt: null };
  return { deletedAt: null, OR: [{ createdById: actor.id }, { leadId: actor.id }, { assignments: { some: { userId: actor.id, status: 'ACTIVE' } } }, ...(isLead(actor) ? [{ assignments: { some: { status: 'ACTIVE' as const, recruiter: { isActive:true, deletedAt:null, userTeams: { some: { endedAt:null, team: { leadId:actor.id, isActive:true, deletedAt:null } } } } } } }] : [])] };
}
export function candidateReadScope(actor: Actor): Prisma.CandidateWhereInput {
  // The talent directory is shared: creator ownership must never limit an
  // internal recruiter's ability to discover, inspect or source a candidate.
  // Use candidateScope separately for profile mutations.
  if (actor.roles.some(role => ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER'].includes(role))) return { deletedAt: null };
  return candidateScope(actor);
}
export function candidateScope(actor: Actor): Prisma.CandidateWhereInput {
  if (isManager(actor)) return { deletedAt: null };
  return { deletedAt: null, OR: [{ createdById: actor.id }, ...(isLead(actor) ? [{ createdBy: { userTeams: { some: { endedAt: null, team: { leadId: actor.id, deletedAt: null, isActive: true } } } } }] : []), { submissions: { some: { deletedAt: null, requirement: requirementScope(actor) } } }] };
}
export function submissionScope(actor: Actor): Prisma.SubmissionWhereInput { return { deletedAt: null, requirement: requirementScope(actor) }; }
export async function requirementFor(db: Db, actor: Actor, requirementId: bigint) {
  const row = await db.requirement.findFirst({ where: { AND: [{ id: requirementId }, requirementScope(actor)] } });
  if (!row) throw new ConfigError('REQUIREMENT_NOT_FOUND', 404); return row;
}
export async function submissionFor(db: Db, actor: Actor, submissionId: bigint) {
  const row = await db.submission.findFirst({ where: { AND: [{ id: submissionId }, submissionScope(actor)] }, include: { requirement: true } });
  if (!row) throw new ConfigError('SUBMISSION_NOT_FOUND', 404); return row;
}
export async function audit(tx: Prisma.TransactionClient, actor: Actor, action: string, entityName: string, entityId: bigint, details?: Prisma.InputJsonValue) {
  await tx.auditLog.create({ data: { action, entityName, entityId, actorUserId: actor.id, details } });
}
