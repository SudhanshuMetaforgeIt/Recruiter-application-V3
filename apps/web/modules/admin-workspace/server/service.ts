import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ConfigError } from '../../system-config/server/catalog';
import { allow, type Actor } from '../../api/server/common';
import { requirementStatuses } from '../../requirements/status';

export const managementViews = ['requirements', 'candidates', 'people', 'clients', 'reports', 'activity'] as const;
const metrics = ['total', 'submissions', 'unassigned', 'assigned', 'progress', 'interviews', 'selected', 'rejected'] as const;
const querySchema = z.object({ view: z.enum(managementViews).default('requirements'), metric: z.enum(metrics).default('total'), search: z.string().trim().max(100).default(''), client: z.string().regex(/^(all|[1-9]\d{0,18})$/).refine(value => value === 'all' || (/^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= BigInt('9223372036854775807')), 'Client ID is too large').default('all'), status: z.enum(['all', ...requirementStatuses]).default('all'), days: z.enum(['all', '7', '30', '90']).default('all'), page: z.coerce.number().int().min(1).max(100000).default(1) });
export const managementQuery = (params: URLSearchParams) => querySchema.parse(Object.fromEntries(params));
export type ManagementQuery = z.infer<typeof querySchema>;
export type ManagementRow = { id: string; title: string; code: string; client: string; clientId: string; email: string; subtitle: string; status: string; updatedAt: string; createdAt: string; assigned: { id: string; name: string }[]; description: string; detail: string };
const metricFilters: Record<typeof metrics[number], Prisma.RequirementWhereInput> = {
  total: {}, submissions: { submissions: { some: { deletedAt: null, status: { not: 'DRAFT' } } } }, unassigned: { status: { notIn: ['CLOSED', 'ON_HOLD'] }, assignments: { none: { status: 'ACTIVE' } } }, assigned: { assignments: { some: { status: 'ACTIVE' } } }, progress: { status: { in: ['SOURCING', 'SUBMISSION', 'INTERVIEWED'] } }, interviews: { submissions: { some: { deletedAt: null, interviews: { some: { deletedAt: null } } } } }, selected: { submissions: { some: { deletedAt: null, status: { in: ['SELECTED', 'JOINED'] } } } }, rejected: { submissions: { some: { deletedAt: null, status: { in: ['LEAD_REJECTED', 'CLIENT_REJECTED', 'CLOSED_NOT_PLACED'] } } } },
};
export async function getManagementDashboard(db: PrismaClient, actor: Actor, query: ManagementQuery) {
  allow(actor, ['ADMIN', 'SUPER_ADMIN']);
  const base: Prisma.RequirementWhereInput = { deletedAt: null, client: { deletedAt: null } };
  const [counts, clients, people, unread] = await Promise.all([
    Promise.all(metrics.map(metric => db.requirement.count({ where: { AND: [base, metricFilters[metric]] } }))),
    db.client.findMany({ where: { deletedAt: null }, orderBy: { name: 'asc' }, take: 200, select: { id: true, name: true, industry: true, status: true, createdAt: true, contacts: { where: { deletedAt: null }, orderBy: { isPrimary: 'desc' }, take: 1, select: { email: true } }, _count: { select: { requirements: { where: { deletedAt: null } } } } } }),
    db.user.findMany({ where: { deletedAt: null, isActive: true, userRoles: { some: { endedAt: null, role: { code: { in: ['ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER'] } } } } }, orderBy: { firstName: 'asc' }, take: 200, select: { id: true, firstName: true, lastName: true, email: true, createdAt: true, userRoles: { where: { endedAt: null }, select: { role: { select: { name: true } } } }, userTeams: { where: { endedAt: null, team: { deletedAt: null, isActive: true } }, select: { team: { select: { name: true } } } } } }),
    db.notification.count({ where: { recipientUserId: actor.id, isRead: false } }),
  ]);
  const where: Prisma.RequirementWhereInput = { AND: [base, metricFilters[query.metric], ...(query.status !== 'all' ? [{ status: query.status }] : []), ...(query.client !== 'all' ? [{ clientId: BigInt(query.client) }] : []), ...(query.days !== 'all' ? [{ createdAt: { gte: new Date(Date.now() - Number(query.days) * 86400000) } }] : []), ...(query.search ? [{ OR: [{ title: { contains: query.search } }, { requirementCode: { contains: query.search } }, { location: { contains: query.search } }, { client: { name: { contains: query.search } } }, { assignments: { some: { status: 'ACTIVE' as const, recruiter: { OR: [{ firstName: { contains: query.search } }, { lastName: { contains: query.search } }] } } } }] }] : [])] };
  let total = 0; let rows: ManagementRow[] = [];
  const offset = (query.page - 1) * 12;
  const blank = { client: '', clientId: '', email: '', subtitle: '', status: '', updatedAt: '', assigned: [], description: '', detail: '' };
  if (query.view === 'requirements' || query.view === 'reports') {
    const [count, records] = await Promise.all([db.requirement.count({ where }), db.requirement.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: offset, take: 12, select: { id: true, title: true, requirementCode: true, clientId: true, client: { select: { name: true } }, clientContact: { select: { email: true } }, jobDescriptionRaw: true, location: true, workMode: true, priority: true, status: true, createdAt: true, updatedAt: true, numberOfPositions: true, filledPositionCount: true, assignments: { where: { status: 'ACTIVE' }, take: 8, select: { recruiter: { select: { id: true, firstName: true, lastName: true } } } } } })]);
    total = count; rows = records.map(row => ({ id: String(row.id), title: row.title, code: row.requirementCode, clientId: String(row.clientId), client: row.client.name, email: row.clientContact?.email ?? '', subtitle: [row.location, row.workMode].filter(Boolean).join(' · '), status: row.status, createdAt: row.createdAt.toISOString(), updatedAt: row.updatedAt.toISOString(), assigned: row.assignments.map(a => ({ id: String(a.recruiter.id), name: `${a.recruiter.firstName} ${a.recruiter.lastName}` })), description: row.jobDescriptionRaw?.slice(0, 5000) ?? '', detail: `${row.priority} priority · ${row.numberOfPositions} position${row.numberOfPositions === 1 ? '' : 's'} · ${row.filledPositionCount} filled` }));
  } else if (query.view === 'candidates') {
    const filter: Prisma.CandidateWhereInput = { deletedAt: null, ...(query.search ? { OR: ['firstName', 'lastName', 'email', 'candidateCode', 'primarySkill'].map(field => ({ [field]: { contains: query.search } })) } : {}) };
    const [count, candidates] = await Promise.all([db.candidate.count({ where: filter }), db.candidate.findMany({ where: filter, orderBy: { createdAt: 'desc' }, take: 12, skip: offset, select: { id: true, candidateCode: true, firstName: true, lastName: true, email: true, primarySkill: true, currentLocation: true, status: true, createdAt: true, summary: true } })]);
    total = count; rows = candidates.map(c => ({ ...blank, id: String(c.id), title: `${c.firstName} ${c.lastName}`, code: c.candidateCode, email: c.email, subtitle: c.primarySkill ?? 'Skills not added', status: c.status, createdAt: c.createdAt.toISOString(), detail: c.currentLocation ?? '', description: c.summary ?? '' }));
  } else if (query.view === 'people') {
    const filtered = people.filter(p => `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(query.search.toLowerCase())); total = filtered.length;
    rows = filtered.slice(offset, offset + 12).map(p => ({ ...blank, id: String(p.id), title: `${p.firstName} ${p.lastName}`, code: `MEMBER-${p.id}`, email: p.email, subtitle: p.userRoles.map(r => r.role.name).join(', '), status: 'ACTIVE', createdAt: p.createdAt.toISOString(), detail: p.userTeams.map(t => t.team.name).join(', ') || 'No team assigned' }));
  } else if (query.view === 'clients') {
    const filtered = clients.filter(c => c.name.toLowerCase().includes(query.search.toLowerCase())); total = filtered.length;
    rows = filtered.slice(offset, offset + 12).map(c => ({ ...blank, id: String(c.id), title: c.name, code: `CLIENT-${c.id}`, email: c.contacts[0]?.email ?? '', subtitle: c.industry ?? 'Industry not added', status: c.status, createdAt: c.createdAt.toISOString(), detail: `${c._count.requirements} requirements` }));
  } else if (query.view === 'activity') {
    const filter = { actorUserId: actor.id, ...(query.search ? { action: { contains: query.search } } : {}) };
    const [count, logs] = await Promise.all([db.auditLog.count({ where: filter }), db.auditLog.findMany({ where: filter, take: 12, skip: offset, orderBy: { createdAt: 'desc' }, select: { id: true, action: true, entityName: true, entityId: true, createdAt: true } })]); total = count;
    rows = logs.map(l => ({ ...blank, id: String(l.id), title: l.action.replaceAll('_', ' '), code: String(l.id), subtitle: l.entityName, createdAt: l.createdAt.toISOString(), detail: l.entityId ? `Record ${l.entityId}` : '', status: 'RECORDED' }));
  } else throw new ConfigError('INVALID_VIEW', 400);
  return { actor: { firstName: actor.firstName, lastName: actor.lastName }, query, metrics: Object.fromEntries(metrics.map((m, i) => [m, counts[i]])) as Record<typeof metrics[number], number>, rows, total, pages: Math.ceil(total / 12), pageSize: 12, clients: clients.map(c => ({ id: String(c.id), name: c.name })), people: people.map(p => ({ id: String(p.id), name: `${p.firstName} ${p.lastName}` })), unread, updatedAt: new Date().toISOString() };
}
export type ManagementData = Awaited<ReturnType<typeof getManagementDashboard>>;
