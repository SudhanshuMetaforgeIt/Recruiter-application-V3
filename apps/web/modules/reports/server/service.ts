import { z } from 'zod';
import type { Prisma, PrismaClient } from '@prisma/client';
import { allow, isManager, type Actor } from '../../api/server/common';
import { ConfigError } from '../../system-config/server/catalog';
import { id } from '../../api/server/resources';

export const reportQuery = (params: URLSearchParams) => z.object({
  tab: z.enum(['submissions', 'interviews', 'analytics']).default('submissions'),
  search: z.string().trim().max(100).default(''), clientId: id.optional(), requirementId: id.optional(), recruiterId: id.optional(),
  from: z.iso.date().optional(), to: z.iso.date().optional(),
  status: z.string().max(50).default('all'), round: z.enum(['all', 'L1', 'L2', 'FINAL']).default('all'),
  page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().int().min(5).max(100).default(20),
}).refine(q => !q.from || !q.to || q.from <= q.to, 'Start date must precede end date').parse(Object.fromEntries(params));
export type ReportQuery = ReturnType<typeof reportQuery>;
const person = (user: { firstName: string; lastName: string }) => `${user.firstName} ${user.lastName}`.trim();
export function elapsedMinutes(start: Date | null | undefined, end: Date | null | undefined) {
  return start && end && end >= start ? Math.round((end.getTime() - start.getTime()) / 60000) : null;
}
const sentSelect = { id: true, recruiterId: true, assignmentId: true, origin: true, historicalReadOnly: true, createdAt: true, submittedToClientAt: true,
  recruiter: { select: { firstName: true, lastName: true } },
  statusHistory: { where: { toStatus: { in: ['SUBMITTED_TO_LEAD', 'SUBMITTED_TO_CLIENT'] as ('SUBMITTED_TO_LEAD' | 'SUBMITTED_TO_CLIENT')[] } }, orderBy: [{ changedAt: 'asc' as const }, { id: 'asc' as const }], take: 1, select: { changedAt: true } },
} satisfies Prisma.SubmissionSelect;
type SentRecord = Prisma.SubmissionGetPayload<{ select: typeof sentSelect }>;
export function sentTime(submission: SentRecord): Date | null {
  const times = [submission.statusHistory[0]?.changedAt, submission.submittedToClientAt,
    submission.origin === 'V2' && submission.historicalReadOnly ? submission.createdAt : null].filter((x): x is Date => !!x);
  return times.sort((a, b) => a.getTime() - b.getTime())[0] ?? null;
}

export function reportScopes(actor: Actor, query: ReportQuery) {
  allow(actor, ['RECRUITER', 'ADMIN', 'SUPER_ADMIN']);
  const manager = isManager(actor);
  if (!manager && query.recruiterId && BigInt(query.recruiterId) !== actor.id) throw new ConfigError('FORBIDDEN', 403);
  const recruiterId = query.recruiterId ? BigInt(query.recruiterId) : manager ? undefined : actor.id;
  const scope: Prisma.RequirementWhereInput = { deletedAt: null, client: { deletedAt: null }, ...(recruiterId ? { assignments: { some: { userId: recruiterId } } } : {}) };
  const arrival = { ...(query.from ? { gte: new Date(query.from + 'T00:00:00+05:30') } : {}), ...(query.to ? { lt: new Date(new Date(query.to + 'T00:00:00+05:30').getTime() + 86400000) } : {}) };
  const requirement: Prisma.RequirementWhereInput = { AND: [scope, {
    ...(query.clientId ? { clientId: BigInt(query.clientId) } : {}), ...(query.requirementId ? { id: BigInt(query.requirementId) } : {}),
    ...(query.from || query.to ? { createdAt: arrival } : {}),
  }] };
  const submissions: Prisma.SubmissionWhereInput = { deletedAt: null, candidate: { deletedAt: null }, requirement, ...(recruiterId ? { recruiterId } : {}) };
  const interviews: Prisma.InterviewRoundWhereInput = { deletedAt: null, submission: submissions };
  return { manager, recruiterId, scope, requirement, submissions, interviews };
}

export async function getReports(db: PrismaClient | Prisma.TransactionClient, actor: Actor, query: ReportQuery) {
  const { manager, recruiterId, scope, requirement, submissions, interviews } = reportScopes(actor, query);
  const [groups, interviewGroups, requirements, assignments, offers, clients, requirementOptions, recruiters, sentProfiles, clientSentProfiles] = await Promise.all([
    db.submission.groupBy({ by: ['status'], where: submissions, _count: { _all: true } }),
    db.interviewRound.groupBy({ by: ['roundType', 'status'], where: interviews, _count: { _all: true } }),
    db.requirement.count({ where: requirement }),
    db.requirementAssignment.count({ where: { requirement, ...(recruiterId ? { userId: recruiterId } : {}), status: 'ACTIVE' } }),
    db.offer.groupBy({ by: ['status'], where: { deletedAt: null, isCurrent: true, submission: submissions }, _count: { _all: true } }),
    db.client.findMany({ where: { deletedAt: null, requirements: { some: scope } }, select: { id: true, name: true }, orderBy: { name: 'asc' } }),
    db.requirement.findMany({ where: scope, select: { id: true, requirementCode: true, title: true }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
    manager ? db.user.findMany({ where: { deletedAt: null, userRoles: { some: { endedAt: null, role: { code: 'RECRUITER' } } } }, select: { id: true, firstName: true, lastName: true }, orderBy: { firstName: 'asc' } }) : Promise.resolve([]),
    db.submission.count({ where: { AND: [submissions, { OR: [{ statusHistory: { some: { toStatus: { in: ['SUBMITTED_TO_LEAD', 'SUBMITTED_TO_CLIENT'] } } } }, { submittedToClientAt: { not: null } }, { origin: 'V2', historicalReadOnly: true }] }] } }),
    db.submission.count({ where: { AND: [submissions, { OR: [{ submittedToClientAt: { not: null } }, { statusHistory: { some: { toStatus: 'SUBMITTED_TO_CLIENT' } } }] }] } }),
  ]);
  const count = (states: string[]) => groups.filter(g => states.includes(g.status)).reduce((sum, g) => sum + g._count._all, 0);
  const totalSubmissions = groups.reduce((sum, g) => sum + g._count._all, 0);
  const summary = { requirements, assignments, profiles: totalSubmissions, drafts: count(['DRAFT', 'LEAD_REJECTED']),
    submitted: sentProfiles, clientSubmitted: clientSentProfiles,
    interviews: interviewGroups.reduce((sum, g) => sum + g._count._all, 0), selected: count(['SELECTED', 'JOINED']), rejected: count(['CLIENT_REJECTED', 'LEGACY_REJECTED', 'CLOSED_NOT_PLACED']),
    offers: offers.reduce((sum, g) => sum + g._count._all, 0), joined: offers.filter(o => o.status === 'JOINED').reduce((sum, o) => sum + o._count._all, 0) };
  const skip = (query.page - 1) * query.limit;
  const text: Prisma.SubmissionWhereInput = query.search ? { OR: [{ candidate: { firstName: { contains: query.search } } }, { candidate: { lastName: { contains: query.search } } }, { candidate: { email: { contains: query.search } } }, { requirement: { title: { contains: query.search } } }, { requirement: { requirementCode: { contains: query.search } } }, { requirement: { client: { name: { contains: query.search } } } }] } : {};
  let total = 0;
  let submissionRows: { id: string; candidateId: string; candidate: string; email: string; phone: string; company: string | null; experience: string | null; requirementId: string; requirement: string; code: string; client: string; recruiter: string; createdAt: string; sentAt: string | null; clientSentAt: string | null; status: string; reason: string | null; historical: boolean }[] = [];
  let interviewRows: { id: string; candidate: string; requirement: string; requirementId: string; code: string; client: string; recruiter: string; round: string; scheduledAt: string; status: string; notes: string | null; historical: boolean }[] = [];
  let timelineRows: { id: string; code: string; title: string; client: string; arrivedAt: string; workers: string[]; assignments: { id: string; recruiter: string; assignedAt: string; status: string; toAssignMinutes: number | null; firstSentAt: string | null; toFirstMinutes: number | null }[]; assignedAt: string | null; firstSentAt: string | null; firstBy: string | null; sentCount: number; toAssignMinutes: number | null; toFirstMinutes: number | null; chronologyWarning: boolean }[] = [];
  if (query.tab === 'submissions') {
    const statuses = PrismaSubmissionStatuses;
    if (query.status !== 'all' && !statuses.includes(query.status)) throw new ConfigError('INVALID_REPORT_STATUS', 400);
    const where: Prisma.SubmissionWhereInput = { AND: [submissions, text, ...(query.status !== 'all' ? [{ status: query.status as Prisma.EnumSubmissionStatusFilter['equals'] }] : [])] };
    const [count, rows] = await Promise.all([db.submission.count({ where }), db.submission.findMany({ where, skip, take: query.limit, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { ...sentSelect, candidateId: true, requirementId: true, status: true, clientRejectionReason: true, leadReviewNotes: true, candidate: { select: { firstName: true, lastName: true, email: true, phone: true, currentCompany: true, totalExperienceYears: true } }, requirement: { select: { title: true, requirementCode: true, client: { select: { name: true } } } } } })]);
    total = count;
    submissionRows = rows.map(s => ({ id: String(s.id), candidateId: String(s.candidateId), candidate: person(s.candidate), email: s.candidate.email, phone: s.candidate.phone, company: s.candidate.currentCompany, experience: s.candidate.totalExperienceYears === null ? null : String(s.candidate.totalExperienceYears), requirementId: String(s.requirementId), requirement: s.requirement.title, code: s.requirement.requirementCode, client: s.requirement.client.name, recruiter: person(s.recruiter), createdAt: s.createdAt.toISOString(), sentAt: sentTime(s)?.toISOString() ?? null, clientSentAt: s.submittedToClientAt?.toISOString() ?? null, status: s.status, reason: s.clientRejectionReason ?? s.leadReviewNotes, historical: s.historicalReadOnly }));
  } else if (query.tab === 'interviews') {
    if (query.status !== 'all' && !['SCHEDULED', 'RESCHEDULED', 'COMPLETED_FEEDBACK_PENDING', 'PASS', 'FAIL', 'HOLD', 'CANCELLED'].includes(query.status)) throw new ConfigError('INVALID_REPORT_STATUS', 400);
    const where: Prisma.InterviewRoundWhereInput = { ...interviews, submission: { AND: [submissions, text] }, ...(query.round !== 'all' ? { roundType: query.round } : {}), ...(query.status !== 'all' ? { status: query.status as Prisma.EnumInterviewStatusFilter['equals'] } : {}) };
    const [count, rows] = await Promise.all([db.interviewRound.count({ where }), db.interviewRound.findMany({ where, skip, take: query.limit, orderBy: [{ scheduledAt: 'desc' }, { id: 'desc' }], select: { id: true, roundType: true, status: true, scheduledAt: true, cancelledReason: true, feedback: { where: { isCurrent: true }, take: 1, orderBy: { recordedAt: 'desc' }, select: { notes: true } }, submission: { select: { historicalReadOnly: true, requirementId: true, candidate: { select: { firstName: true, lastName: true } }, recruiter: { select: { firstName: true, lastName: true } }, requirement: { select: { title: true, requirementCode: true, client: { select: { name: true } } } } } } } })]);
    total = count; interviewRows = rows.map(r => ({ id: String(r.id), candidate: person(r.submission.candidate), requirement: r.submission.requirement.title, requirementId: String(r.submission.requirementId), code: r.submission.requirement.requirementCode, client: r.submission.requirement.client.name, recruiter: person(r.submission.recruiter), round: r.roundType, scheduledAt: r.scheduledAt.toISOString(), status: r.status, notes: r.feedback[0]?.notes ?? r.cancelledReason, historical: r.submission.historicalReadOnly }));
  } else {
    const where: Prisma.RequirementWhereInput = { AND: [requirement, ...(query.search ? [{ OR: [{ title: { contains: query.search } }, { requirementCode: { contains: query.search } }, { client: { name: { contains: query.search } } }] }] : [])] };
    const [count, rows] = await Promise.all([db.requirement.count({ where }), db.requirement.findMany({ where, skip, take: query.limit, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: { id: true, requirementCode: true, title: true, createdAt: true, client: { select: { name: true } }, assignments: { orderBy: [{ assignedAt: 'asc' }, { id: 'asc' }], select: { id: true, userId: true, assignedAt: true, status: true, recruiter: { select: { firstName: true, lastName: true } } } }, submissions: { where: { deletedAt: null, candidate: { deletedAt: null } }, select: sentSelect } } })]);
    total = count;
    timelineRows = rows.map(r => {
      const sent = r.submissions.map(s => ({ ...s, at: sentTime(s) })).filter((s): s is typeof s & { at: Date } => s.at !== null).sort((a, b) => a.at.getTime() - b.at.getTime() || (a.id < b.id ? -1 : 1));
      const first = sent[0];
      const firstAssignment = first ? r.assignments.find(a => a.id === first.assignmentId) ?? r.assignments.filter(a => a.userId === first.recruiterId && a.assignedAt <= first.at).at(-1) : null;
      return { id: String(r.id), code: r.requirementCode, title: r.title, client: r.client.name, arrivedAt: r.createdAt.toISOString(), workers: [...new Set(r.assignments.filter(a => a.status === 'ACTIVE').map(a => person(a.recruiter)))],
        assignments: r.assignments.map(a => { const firstFor = sent.find(s => s.recruiterId === a.userId && (s.assignmentId ? s.assignmentId === a.id : s.at >= a.assignedAt && !r.assignments.some(next => next.userId === a.userId && next.assignedAt > a.assignedAt && next.assignedAt <= s.at))); return { id: String(a.id), recruiter: person(a.recruiter), assignedAt: a.assignedAt.toISOString(), status: a.status, toAssignMinutes: elapsedMinutes(r.createdAt, a.assignedAt), firstSentAt: firstFor?.at.toISOString() ?? null, toFirstMinutes: elapsedMinutes(a.assignedAt, firstFor?.at) }; }),
        assignedAt: r.assignments[0]?.assignedAt.toISOString() ?? null, firstSentAt: first?.at.toISOString() ?? null, firstBy: first ? person(first.recruiter) : null, sentCount: sent.length, toAssignMinutes: elapsedMinutes(r.createdAt, r.assignments[0]?.assignedAt), toFirstMinutes: elapsedMinutes(firstAssignment?.assignedAt, first?.at), chronologyWarning: r.assignments.some(a => a.assignedAt < r.createdAt) || !!(first && first.at < r.createdAt) || !!(first && firstAssignment && first.at < firstAssignment.assignedAt) };
    });
  }
  return { query, summary, total, pages: Math.ceil(total / query.limit), submissionRows, interviewRows, timelineRows, groups: groups.map(g => ({ status: g.status, count: g._count._all })), interviewGroups: interviewGroups.map(g => ({ round: g.roundType, status: g.status, count: g._count._all })), clients: clients.map(c => ({ id: String(c.id), name: c.name })), requirements: requirementOptions.map(r => ({ id: String(r.id), code: r.requirementCode, title: r.title })), recruiters: recruiters.map(r => ({ id: String(r.id), name: person(r) })), manager };
}
const PrismaSubmissionStatuses = ['DRAFT', 'SUBMITTED_TO_LEAD', 'APPROVED', 'LEAD_REJECTED', 'SUBMITTED_TO_CLIENT', 'CLIENT_REJECTED', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL', 'SELECTED', 'CLOSED_NOT_PLACED', 'JOINED', 'LEGACY_SUBMITTED', 'LEGACY_REJECTED', 'LEGACY_OFFERED'];
export type ReportData = Awaited<ReturnType<typeof getReports>>;
