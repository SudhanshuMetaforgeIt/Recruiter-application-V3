import { refreshCandidateSearchIndex } from '../../recruiter-workspace/server/candidate-search';
import { findDuplicateCandidate, formatDuplicateMessage } from '../../candidate-entry/duplicate';
import { nextCandidateCode } from '../../candidate-entry/code';
import { Prisma, type PrismaClient } from '@prisma/client';
import { resources, type Resource } from './resources';
import { ConfigError } from '../../system-config/server/catalog';
import { hashPassword, validNewPassword } from '../../auth/server/password';
import { allow, audit, body, candidateReadScope, candidateScope, code, isLead, isManager, json, parseId, requirementScope, submissionScope, type Actor } from './common';

type Row = Record<string, unknown> & { id: bigint; updatedAt?: Date };
type Delegate = { findMany(args: object): Promise<Row[]>; findFirst(args: object): Promise<Row | null>; count(args: object): Promise<number>; create(args: object): Promise<Row>; update(args: object): Promise<Row> };
function model(db: object, resource: Resource) { return (db as Record<string, unknown>)[resource.model] as Delegate; }
export function resourceScope(name: string, actor: Actor): object {
  if (name === 'notifications') return { recipientUserId: actor.id };
  if (name === 'workflows') return isManager(actor) ? {} : { triggeredById: actor.id };
  if (isManager(actor)) return {};
  if (name === 'requirements') return requirementScope(actor);
  if (name === 'candidates') return candidateScope(actor);
  if (name === 'submissions') return submissionScope(actor);
  if (name === 'interviews' || name === 'offers') return { submission: submissionScope(actor) };
  if (name === 'clients') return { requirements: { some: requirementScope(actor) } };
  if (name === 'client-contacts') return { client: { requirements: { some: requirementScope(actor) } } };
  if (name === 'teams') return { OR: [{ leadId: actor.id }, { userTeams: { some: { userId: actor.id, endedAt: null } } }] };
  return {};
}
function precondition(request: Request, row: Row) {
  if (!row.updatedAt) return;
  const expected = request.headers.get('if-match')?.replaceAll('"', '');
  if (!expected) throw new ConfigError('IF_MATCH_REQUIRED', 428);
  if (expected !== row.updatedAt.toISOString()) throw new ConfigError('STALE_RECORD', 412);
}
export async function preserveSuperAdmin(tx: Prisma.TransactionClient, userId: bigint) {
  await tx.$queryRaw`SELECT id FROM roles WHERE code = 'SUPER_ADMIN' FOR UPDATE`;
  const superUser = await tx.userRole.findFirst({ where: { userId, endedAt: null, role: { code: 'SUPER_ADMIN' } } });
  if (superUser && await tx.user.count({ where: { isActive: true, deletedAt: null, userRoles: { some: { endedAt: null, role: { code: 'SUPER_ADMIN' } } } } }) <= 1) throw new ConfigError('LAST_SUPER_ADMIN', 409);
}

export async function crud(db: PrismaClient, request: Request, actor: Actor, segments: string[]) {
  const [name, rawId] = segments;
  const resource = resources[name];
  if (!resource || segments.length > 2) return null;
  allow(actor, resource.roles);
  const recordId = rawId ? parseId(rawId) : undefined;
  const where = { AND: [(name === 'candidates' && request.method === 'GET' ? candidateReadScope(actor) : resourceScope(name, actor)), ...(resource.softDelete ? [{ deletedAt: null }] : []), ...(recordId ? [{ id: recordId }] : [])] };
  if (request.method === 'GET') {
    if (recordId) {
      const row = await model(db, resource).findFirst({ where, select: resource.select });
      if (!row) throw new ConfigError('NOT_FOUND', 404);
      if (name === 'candidates' && !row.skillsText) { const skills = await db.candidateSkill.findMany({ where: { candidateId: recordId }, select: { skill: { select: { name: true } } }, orderBy: { skillId: 'asc' } }); return json({ data: { ...row, skillsText: skills.map(s => s.skill.name).join(', ') || null } }); }
      return json({ data: row });
    }
    const params = new URL(request.url).searchParams;
    const page = Number(params.get('page') ?? 1), limit = Number(params.get('limit') ?? 20);
    if (!Number.isSafeInteger(page) || page < 1 || page > 100000 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw new ConfigError('INVALID_PAGINATION', 400);
    const search = params.get('search')?.trim();
    if (search && (search.length > 100 || !resource.search.length)) throw new ConfigError('INVALID_SEARCH', 400);
    const conditions: object[] = [...where.AND];
    if (search) conditions.push({ OR: resource.search.map(field => ({ [field]: { contains: search } })) });
    for (const field of ['clientId', 'candidateId', 'requirementId', 'recipientUserId', 'submissionId']) {
      const value = params.get(field);
      if (value) { if (!resource.select[field]) throw new ConfigError('INVALID_FILTER', 400); conditions.push({ [field]: parseId(value) }); }
    }
    const filter = { AND: conditions };
    const [data, total] = await Promise.all([model(db, resource).findMany({ where: filter, select: resource.select, orderBy: { [resource.sort ?? (resource.select.createdAt ? 'createdAt' : 'id')]: 'desc' }, skip: (page - 1) * limit, take: limit }), model(db, resource).count({ where: filter })]);
    return json({ data, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  }
  if (request.method === 'POST' && recordId || request.method === 'PATCH' && !recordId || request.method === 'DELETE' && !recordId) throw new ConfigError('METHOD_NOT_ALLOWED', 405);
  allow(actor, resource.writers ?? []);
  if (request.method === 'POST' && !resource.create || request.method === 'PATCH' && !resource.patch || request.method === 'DELETE' && !resource.softDelete) throw new ConfigError('METHOD_NOT_ALLOWED', 405);
  if (!['POST', 'PATCH', 'DELETE'].includes(request.method)) throw new ConfigError('METHOD_NOT_ALLOWED', 405);
  const input = request.method === 'DELETE' ? {} : (request.method === 'POST' ? resource.create! : resource.patch!).parse(await body(request)) as Record<string, unknown>;
  if (request.method === 'PATCH' && !Object.keys(input).length) throw new ConfigError('EMPTY_UPDATE', 400);
  if (name === 'candidates' && input.status !== undefined && !isManager(actor)) throw new ConfigError('ADMIN_STATUS_CHANGE_REQUIRED', 403);
  const data: Record<string, unknown> = { ...input };
  for (const field of resource.ids ?? []) if (typeof data[field] === 'string') data[field] = parseId(data[field]);
  for (const field of resource.dates ?? []) if (typeof data[field] === 'string') data[field] = new Date(data[field] as string);
  if (name === 'users' && request.method === 'POST') {
    if (!validNewPassword(data.password)) throw new ConfigError('PASSWORD_POLICY', 400);
    data.passwordHash = await hashPassword(data.password); delete data.password;
  }
  if (name === 'vendor-contacts' && typeof data.email === 'string') { data.normalizedEmail = data.email; data.emailDomain = data.email.split('@')[1]; }
  if (name === 'requirements' && isLead(actor) && !isManager(actor)) data.leadId = actor.id;
  if (request.method === 'POST') {
    if (resource.creator) data[resource.creator] = actor.id;
    if (name === 'candidates') data.candidateCode = '';
    if (name === 'requirements') data.requirementCode = code('REQ');
    if (name === 'vendors') data.vendorCode = code('VEN');
  } else if (resource.updater) data[resource.updater] = actor.id;
  const result = await db.$transaction(async tx => {
    const current = recordId ? await model(tx, resource).findFirst({ where }) : null;
    if (recordId && !current) throw new ConfigError('NOT_FOUND', 404);
    if (current && name === 'submissions' && current.historicalReadOnly) throw new ConfigError('HISTORICAL_RECORD_READ_ONLY', 409);
    if (current && ['interviews', 'offers'].includes(name) && current.submissionId && await tx.submission.findFirst({ where: { id: current.submissionId as bigint, historicalReadOnly: true } })) throw new ConfigError('HISTORICAL_RECORD_READ_ONLY', 409);
    if (current) precondition(request, current);
    if (name === 'users' && current && (data.isActive === false || request.method === 'DELETE')) { if (actor.id === current.id) throw new ConfigError('CANNOT_DISABLE_SELF', 409); await preserveSuperAdmin(tx, current.id); }
    if (typeof data.clientId === 'bigint' && !await tx.client.findFirst({ where: { id: data.clientId, deletedAt: null, status: 'ACTIVE' } })) throw new ConfigError('ACTIVE_CLIENT_REQUIRED', 422);
    if (typeof data.clientContactId === 'bigint' && !await tx.clientContact.findFirst({ where: { id: data.clientContactId, clientId: data.clientId as bigint, deletedAt: null } })) throw new ConfigError('CONTACT_CLIENT_MISMATCH', 422);
    if (typeof data.vendorId === 'bigint' && !await tx.vendor.findFirst({ where: { id: data.vendorId, deletedAt: null, accountStatus: 'ACTIVE' } })) throw new ConfigError('ACTIVE_VENDOR_REQUIRED', 422);
    if (typeof data.leadId === 'bigint' && !await tx.user.findFirst({ where: { id: data.leadId, isActive: true, deletedAt: null, userRoles: { some: { endedAt: null, role: { code: { in: ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD'] } } } } } })) throw new ConfigError('ACTIVE_LEAD_REQUIRED', 422);
    if (name === 'requirements') {
      const positions = Number(data.numberOfPositions ?? current?.numberOfPositions ?? 1);
      if (positions < Number(current?.filledPositionCount ?? 0)) throw new ConfigError('POSITIONS_BELOW_PLACEMENTS', 409);
      const min = Number(data.minExperienceYears ?? current?.minExperienceYears ?? 0), max = Number(data.maxExperienceYears ?? current?.maxExperienceYears ?? 99);
      if (min > max) throw new ConfigError('INVALID_EXPERIENCE_RANGE', 400);
      if (request.method === 'DELETE' && current?.status !== 'CLOSED') throw new ConfigError('CLOSE_REQUIREMENT_FIRST', 409);
    }
    if (name === 'clients' && request.method === 'DELETE' && await tx.requirement.count({ where: { clientId: recordId, deletedAt: null, status: { not: 'CLOSED' } } })) throw new ConfigError('CLIENT_HAS_OPEN_REQUIREMENTS', 409);
    if (name === 'candidates') {
      const total = data.totalExperienceYears === undefined ? current?.totalExperienceYears : data.totalExperienceYears;
      const relevant = data.relevantExperienceYears === undefined ? current?.relevantExperienceYears : data.relevantExperienceYears;
      if (relevant != null && total != null && Number(relevant) > Number(total)) throw new ConfigError('RELEVANT_EXPERIENCE_EXCEEDS_TOTAL', 400);
      if (request.method === 'POST') {
        const dup = await findDuplicateCandidate(tx, {
          email: typeof data.email === 'string' ? data.email : null,
          phone: typeof data.phone === 'string' ? data.phone : null,
        });
        if (dup.duplicate) return { __duplicate: dup.matches };
        data.candidateCode = await nextCandidateCode(tx);
      }
    }
    const row = request.method === 'POST' ? await model(tx, resource).create({ data, select: resource.select }) : await model(tx, resource).update({ where: { id: recordId, ...(current?.updatedAt ? { updatedAt: current.updatedAt } : {}) }, data: request.method === 'DELETE' ? { deletedAt: new Date(), ...(name === 'users' ? { isActive: false } : {}) } : data, select: resource.select });
    if(name==='candidates')await refreshCandidateSearchIndex(tx,row.id);
    if (name === 'users' && (data.isActive === false || request.method === 'DELETE')) await tx.session.updateMany({ where: { userId: row.id }, data: { isValid: false } });
    if (name === 'requirements' && request.method === 'POST') await tx.requirementStatusHistory.create({ data: { requirementId: row.id, toStatus: 'OPEN', changedById: actor.id, reason: 'Requirement created' } });
    await audit(tx, actor, `${name.toUpperCase().replaceAll('-', '_')}_${request.method === 'POST' ? 'CREATED' : request.method === 'DELETE' ? 'ARCHIVED' : 'UPDATED'}`, resource.model.toUpperCase(), row.id);
    return row;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  if (result && typeof result === 'object' && '__duplicate' in result) {
    const matches = (result as { __duplicate: Parameters<typeof formatDuplicateMessage>[0] }).__duplicate;
    return json({ error: { code: 'DUPLICATE_CANDIDATE', message: formatDuplicateMessage(matches), matches } }, 409);
  }
  return json({ data: result }, request.method === 'POST' ? 201 : 200);
}
