import type { Prisma, PrismaClient } from '@prisma/client';
import { requireSuperAdmin, type ConfigActor } from '../../system-config/server/auth';
import { ConfigError } from '../../system-config/server/catalog';
import { activeRequirementStatuses } from '../../requirements/status';

export const dashboardViews = ['overview', 'requirements', 'candidates', 'clients', 'people', 'interviews', 'activity'] as const;
export type DashboardView = typeof dashboardViews[number];
export type DashboardQuery = { view: DashboardView; days: 7 | 30 | 90; page: number; search: string };
export type DashboardRecord = { id: string; title: string; subtitle: string; status: string; detail: string; date: string; meta: string; extra: string };
export function dashboardQuery(params: URLSearchParams): DashboardQuery {
  const view = params.get('view') ?? 'overview';
  const days = Number(params.get('days') ?? 30);
  const page = Number(params.get('page') ?? 1);
  const search = (params.get('search') ?? '').trim();
  if (!dashboardViews.includes(view as DashboardView) || ![7, 30, 90].includes(days) || !Number.isSafeInteger(page) || page < 1 || page > 100000 || search.length > 100) throw new ConfigError('INVALID_DASHBOARD_FILTER', 400);
  return { view: view as DashboardView, days: days as 7 | 30 | 90, page, search };
}
const DAY = 86400000;
const OFFSET = 330 * 60000;
const activeStatuses = activeRequirementStatuses;

export async function getDashboard(db: PrismaClient, actor: ConfigActor | null, query: DashboardQuery, now = new Date()) {
  requireSuperAdmin(actor);
  const today = Math.floor((now.getTime() + OFFSET) / DAY) * DAY - OFFSET;
  const since = new Date(today - (query.days - 1) * DAY);
  const until = new Date(today + DAY);
  const period = { gte: since, lt: until };
  const open: Prisma.RequirementWhereInput = { deletedAt: null, client: { deletedAt: null }, status: { in: [...activeStatuses] } };
  const [users, clients, candidates, requirements, activeRequirements, priorityRequirements, unassigned, overdue, submissions, interviews, placements, sessions, teams, unresolvedErrors, settings, features, pipeline, recentActivity, dailyRequirements, dailyCandidates, periodSubmissions, periodOffers] = await Promise.all([
    db.user.count({ where: { deletedAt: null, isActive: true } }),
    db.client.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
    db.candidate.count({ where: { deletedAt: null } }),
    db.requirement.count({ where: { deletedAt: null, client: { deletedAt: null } } }),
    db.requirement.count({ where: open }),
    db.requirement.count({ where: { ...open, priority: { in: ['HIGH', 'URGENT'] } } }),
    db.requirement.count({ where: { ...open, assignments: { none: { status: 'ACTIVE' } } } }),
    db.requirement.count({ where: { ...open, targetClosureDate: { lt: now } } }),
    db.submission.count({ where: { deletedAt: null, candidate: { deletedAt: null }, requirement: { deletedAt: null } } }),
    db.interviewRound.count({ where: { deletedAt: null, isActive: true, status: 'SCHEDULED', scheduledAt: { gte: now }, submission: { deletedAt: null, candidate: { deletedAt: null }, requirement: { deletedAt: null } } } }),
    db.offer.count({ where: { deletedAt: null, isCurrent: true, status: 'JOINED', submission: { deletedAt: null, candidate: { deletedAt: null }, requirement: { deletedAt: null } } } }),
    db.session.count({ where: { isValid: true, expiresAt: { gt: now }, user: { isActive: true, deletedAt: null } } }),
    db.team.count({ where: { isActive: true, deletedAt: null } }),
    db.systemErrorLog.count({ where: { isResolved: false } }),
    db.systemConfiguration.count({ where: { isActive: true } }),
    db.systemFeatureToggle.count({ where: { isEnabled: true } }),
    db.requirement.groupBy({ by: ['status'], where: { deletedAt: null, client: { deletedAt: null } }, _count: { _all: true } }),
    db.auditLog.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: 5, select: { id: true, action: true, entityName: true, createdAt: true, actor: { select: { firstName: true, lastName: true } } } }),
    db.$queryRaw<{ day: string; total: bigint }[]>`SELECT DATE_FORMAT(DATE_ADD(r.created_at, INTERVAL 330 MINUTE), '%Y-%m-%d') AS day, COUNT(*) AS total FROM requirements r INNER JOIN clients c ON c.id = r.client_id WHERE r.deleted_at IS NULL AND c.deleted_at IS NULL AND r.created_at >= ${since} AND r.created_at < ${until} GROUP BY day ORDER BY day`,
    db.$queryRaw<{ day: string; total: bigint }[]>`SELECT DATE_FORMAT(DATE_ADD(created_at, INTERVAL 330 MINUTE), '%Y-%m-%d') AS day, COUNT(*) AS total FROM candidate_profiles WHERE deleted_at IS NULL AND created_at >= ${since} AND created_at < ${until} GROUP BY day ORDER BY day`,
    db.submission.count({ where: { deletedAt: null, createdAt: period, candidate: { deletedAt: null }, requirement: { deletedAt: null } } }),
    db.offer.count({ where: { deletedAt: null, isCurrent: true, status: 'JOINED', actualJoiningDate: period, submission: { deletedAt: null, candidate: { deletedAt: null }, requirement: { deletedAt: null } } } }),
  ]);

  const step = query.days === 7 ? 1 : query.days === 30 ? 5 : 15;
  const buckets = Array.from({ length: Math.ceil(query.days / step) }, (_, index) => ({ date: new Date(since.getTime() + index * step * DAY + OFFSET).toISOString().slice(0, 10), requirements: 0, candidates: 0 }));
  for (const [key, rows] of [['requirements', dailyRequirements], ['candidates', dailyCandidates]] as const) {
    for (const row of rows) {
      const index = Math.floor((Date.parse(`${row.day}T00:00:00.000Z`) - since.getTime() - OFFSET) / (step * DAY));
      if (buckets[index]) buckets[index][key] += Number(row.total);
    }
  }
  const recordsView = query.view === 'overview' ? 'requirements' : query.view;
  const pageSize = query.view === 'overview' ? 5 : 12;
  const skip = (query.page - 1) * pageSize;
  const contains = query.search ? { contains: query.search } : undefined;
  let total = 0;
  let records: DashboardRecord[] = [];
  if (recordsView === 'requirements') {
    const where: Prisma.RequirementWhereInput = { deletedAt: null, client: { deletedAt: null }, ...(query.view === 'overview' ? { status: { in: [...activeStatuses] } } : {}), ...(contains ? { OR: [{ title: contains }, { requirementCode: contains }, { client: { name: contains } }] } : {}) };
    const [count, rows] = await Promise.all([db.requirement.count({ where }), db.requirement.findMany({ where, orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }], take: pageSize, skip, select: { id: true, title: true, requirementCode: true, status: true, priority: true, location: true, numberOfPositions: true, filledPositionCount: true, targetClosureDate: true, createdAt: true, lead: { select: { firstName: true, lastName: true } }, client: { select: { name: true } } } })]);
    total = count;
    records = rows.map(row => ({ id: String(row.id), title: row.title, subtitle: row.requirementCode, status: row.status, detail: row.client.name, date: row.createdAt.toISOString(), meta: row.priority, extra: `${Math.max(0, row.numberOfPositions - row.filledPositionCount)} open positions · ${row.location ?? 'Location not specified'} · ${row.lead ? `${row.lead.firstName} ${row.lead.lastName}` : 'No lead assigned'}${row.targetClosureDate ? ` · Target: ${row.targetClosureDate.toISOString().slice(0, 10)}` : ''}` }));
  } else if (recordsView === 'candidates') {
    const where: Prisma.CandidateWhereInput = { deletedAt: null, ...(contains ? { OR: [{ firstName: contains }, { lastName: contains }, { candidateCode: contains }, { primarySkill: contains }, { email: contains }] } : {}) };
    const [count, rows] = await Promise.all([db.candidate.count({ where }), db.candidate.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: pageSize, skip, select: { id: true, firstName: true, lastName: true, candidateCode: true, primarySkill: true, currentLocation: true, currentDesignation: true, status: true, totalExperienceYears: true, createdAt: true } })]);
    total = count; records = rows.map(row => ({ id: String(row.id), title: `${row.firstName} ${row.lastName}`, subtitle: row.candidateCode, status: row.status, detail: row.primarySkill ?? 'Skill not specified', date: row.createdAt.toISOString(), meta: row.currentLocation ?? 'Not specified', extra: `${row.currentDesignation ?? 'Designation not specified'} · ${row.totalExperienceYears === null ? 'Experience not specified' : `${row.totalExperienceYears} years of experience`}` }));
  } else if (recordsView === 'clients') {
    const where: Prisma.ClientWhereInput = { deletedAt: null, ...(contains ? { OR: [{ name: contains }, { industry: contains }, { code: contains }] } : {}) };
    const [count, rows] = await Promise.all([db.client.count({ where }), db.client.findMany({ where, orderBy: { name: 'asc' }, take: pageSize, skip, select: { id: true, name: true, code: true, industry: true, status: true, createdAt: true, _count: { select: { requirements: { where: { deletedAt: null } } } } } })]);
    total = count; records = rows.map(row => ({ id: String(row.id), title: row.name, subtitle: row.code ?? 'Client account', status: row.status, detail: row.industry ?? 'Industry not specified', date: row.createdAt.toISOString(), meta: `${row._count.requirements} requirements`, extra: 'Client account overview' }));
  } else if (recordsView === 'people') {
    const where: Prisma.UserWhereInput = { deletedAt: null, ...(contains ? { OR: [{ firstName: contains }, { lastName: contains }, { email: contains }] } : {}) };
    const [count, rows] = await Promise.all([db.user.count({ where }), db.user.findMany({ where, orderBy: [{ firstName: 'asc' }, { id: 'asc' }], take: pageSize, skip, select: { id: true, firstName: true, lastName: true, email: true, isActive: true, lastLoginAt: true, createdAt: true, userRoles: { where: { endedAt: null }, select: { role: { select: { code: true } } } }, userTeams: { where: { team: { deletedAt: null, isActive: true } }, select: { team: { select: { name: true } } } } } })]);
    total = count; records = rows.map(row => ({ id: String(row.id), title: `${row.firstName} ${row.lastName}`, subtitle: row.email, status: row.isActive ? 'ACTIVE' : 'INACTIVE', detail: row.userRoles.map(role => role.role.code).join(', ') || 'No role assigned', date: row.createdAt.toISOString(), meta: row.userTeams.map(item => item.team.name).join(', ') || 'No team assigned', extra: row.lastLoginAt ? `Last sign-in: ${row.lastLoginAt.toISOString()}` : 'No recorded sign-in' }));
  } else if (recordsView === 'interviews') {
    const where: Prisma.InterviewRoundWhereInput = { deletedAt: null, submission: { deletedAt: null, candidate: { deletedAt: null }, requirement: { deletedAt: null } }, ...(contains ? { OR: [{ submission: { candidate: { firstName: contains } } }, { submission: { candidate: { lastName: contains } } }, { submission: { requirement: { title: contains } } }] } : {}) };
    const [count, rows] = await Promise.all([db.interviewRound.count({ where }), db.interviewRound.findMany({ where, orderBy: [{ scheduledAt: 'desc' }, { id: 'desc' }], take: pageSize, skip, select: { id: true, status: true, roundType: true, scheduledAt: true, durationMinutes: true, submission: { select: { candidate: { select: { firstName: true, lastName: true } }, requirement: { select: { title: true, client: { select: { name: true } } } } } } } })]);
    total = count; records = rows.map(row => ({ id: String(row.id), title: `${row.submission.candidate.firstName} ${row.submission.candidate.lastName}`, subtitle: row.submission.requirement.title, status: row.status, detail: row.submission.requirement.client.name, date: row.scheduledAt.toISOString(), meta: row.roundType, extra: `${row.durationMinutes ?? 60} minute interview` }));
  } else {
    const where: Prisma.AuditLogWhereInput = contains ? { OR: [{ action: contains }, { entityName: contains }, { actor: { firstName: contains } }, { actor: { lastName: contains } }] } : {};
    const [count, rows] = await Promise.all([db.auditLog.count({ where }), db.auditLog.findMany({ where, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: pageSize, skip, select: { id: true, action: true, entityName: true, createdAt: true, actor: { select: { firstName: true, lastName: true } } } })]);
    total = count; records = rows.map(row => ({ id: String(row.id), title: row.action, subtitle: row.entityName, status: 'RECORDED', detail: row.actor ? `${row.actor.firstName} ${row.actor.lastName}` : 'System', date: row.createdAt.toISOString(), meta: `#${row.id}`, extra: 'Recorded audit event' }));
  }
  return {
    actor: { firstName: actor.firstName, lastName: actor.lastName }, query, generatedAt: now.toISOString(),
    totals: { users, clients, candidates, requirements, activeRequirements, priorityRequirements, unassigned, overdue, submissions, interviews, placements, sessions, teams, unresolvedErrors, settings, features },
    period: { requirements: dailyRequirements.reduce((sum, row) => sum + Number(row.total), 0), candidates: dailyCandidates.reduce((sum, row) => sum + Number(row.total), 0), submissions: periodSubmissions, placements: periodOffers },
    trend: buckets, pipeline: pipeline.map(row => ({ status: row.status, count: row._count._all })),
    activity: recentActivity.map(row => ({ id: String(row.id), action: row.action, entity: row.entityName, at: row.createdAt.toISOString(), actor: row.actor ? `${row.actor.firstName} ${row.actor.lastName}` : 'System' })),
    integrations: { resetEmailConfigured: Boolean(process.env.APP_ORIGIN && process.env.MS_GRAPH_TENANT_ID && process.env.MS_GRAPH_CLIENT_ID && process.env.MS_GRAPH_CLIENT_SECRET && process.env.MS_GRAPH_SENDER_EMAIL), aiConfigured: Boolean(process.env.AI_SERVICE_URL && process.env.AI_SERVICE_API_KEY) },
    records, total, pageSize,
  };
}
export type DashboardData = Awaited<ReturnType<typeof getDashboard>>;

