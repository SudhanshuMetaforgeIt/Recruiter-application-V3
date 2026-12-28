import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { allow, parseId, type Actor } from '../../api/server/common';
import { id } from '../../api/server/resources';
import { ConfigError } from '../../system-config/server/catalog';
import { requirementStatuses } from '../../requirements/status';
const roles = ['RECRUITER', 'TEAM_LEAD', 'LEAD', 'ADMIN', 'SUPER_ADMIN'];
export const directoryQuery = (params: URLSearchParams) => z.object({ search: z.string().trim().max(100).default(''), client: z.union([z.literal('all'), id]).default('all'), status: z.enum(['all', ...requirementStatuses]).default('all'), days: z.enum(['all','7','30','90']).default('all'), page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().pipe(z.union([z.literal(5),z.literal(12),z.literal(25),z.literal(50)])).default(12) }).parse(Object.fromEntries(params));
export type DirectoryQuery = ReturnType<typeof directoryQuery>;
const base: Prisma.RequirementWhereInput = { deletedAt: null, client: { deletedAt: null } };
const select = { id: true, requirementCode: true, title: true, status: true, priority: true, createdAt: true, updatedAt: true, location: true, workMode: true, numberOfPositions: true, client: { select: { name: true, contacts: { where: { deletedAt: null }, orderBy: [{ isPrimary: 'desc' as const }, { id: 'asc' as const }], take: 1, select: { email: true } } } }, clientContact: { select: { email: true, deletedAt: true } }, assignments: { where: { status: 'ACTIVE' as const, recruiter: { deletedAt: null, isActive: true } }, select: { userId: true, recruiter: { select: { firstName: true, lastName: true } } } } } satisfies Prisma.RequirementSelect;
const row = (r: Prisma.RequirementGetPayload<{ select: typeof select }>, actor: Actor) => ({ id: String(r.id), code: r.requirementCode, title: r.title, status: r.status, priority: r.priority, client: r.client.name, email: r.clientContact && !r.clientContact.deletedAt ? r.clientContact.email : r.client.contacts[0]?.email ?? null, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString(), canUpdateStatus: actor.roles.some(role=>['SUPER_ADMIN','ADMIN'].includes(role)) || r.assignments.some(a=>a.userId===actor.id), location: r.location, workMode: r.workMode, positions: r.numberOfPositions, assigned: r.assignments.map(a => ({ id: String(a.userId), name: `${a.recruiter.firstName} ${a.recruiter.lastName}` })), assignedToMe: r.assignments.some(a => a.userId === actor.id) });
export async function getRequirementDirectory(db: PrismaClient, actor: Actor, query: DirectoryQuery) {
 allow(actor, roles);
 const search = query.search ? { OR: [{ requirementCode: { contains: query.search } }, { title: { contains: query.search } }, { location: { contains: query.search } }, { client: { name: { contains: query.search } } }, { createdBy: { OR: [{ firstName: { contains: query.search } }, { lastName: { contains: query.search } }] } }, { assignments: { some: { status: 'ACTIVE' as const, recruiter: { OR: [{ firstName: { contains: query.search } }, { lastName: { contains: query.search } }] } } } }] } : {};
 const where: Prisma.RequirementWhereInput = { AND: [base, search, ...(query.client !== 'all' ? [{ clientId: BigInt(query.client) }] : []), ...(query.status !== 'all' ? [{ status: query.status }] : []), ...(query.days !== 'all' ? [{ createdAt: { gte: new Date(Date.now() - Number(query.days) * 86400000) } }] : [])] };
 const [total, records, clients] = await Promise.all([db.requirement.count({ where }), db.requirement.findMany({ where, select, orderBy: [{ createdAt:'desc' },{ id:'desc' }], take: query.limit, skip: (query.page - 1) * query.limit }), db.client.findMany({ where: { deletedAt:null }, select: { id:true,name:true,status:true }, orderBy: { name:'asc' } })]);
 return { query, rows: records.map(r => row(r, actor)), total, pages: Math.ceil(total/query.limit), clients: clients.map(c=>({id:String(c.id),name:c.name,status:c.status})), canCreate: actor.roles.some(role=>['ADMIN','SUPER_ADMIN','LEAD','TEAM_LEAD','RECRUITER'].includes(role)) };
}
export async function getDirectoryRequirement(db: PrismaClient, actor: Actor, rawId: string) {
 allow(actor, roles);
 const requirementId = parseId(rawId);
 const r = await db.requirement.findFirst({
  where: { AND: [base, { id: requirementId }] },
  select: {
   ...select,
   jobDescriptionRaw: true,
   minExperienceYears: true,
   maxExperienceYears: true,
   department: true,
   qualification: true,
   targetClosureDate: true,
   skills: { select: { classification: true, skill: { select: { name: true } } } },
   statusHistory: { orderBy: [{ changedAt: 'desc' }, { id: 'desc' }], take: 100, select: { id: true, fromStatus: true, toStatus: true, reason: true, changedAt: true, changedById: true, changedBy: { select: { firstName: true, lastName: true, email: true } } } },
   lead: { select: { firstName: true, lastName: true } },
   createdBy: { select: { firstName: true, lastName: true } },
  },
 });
 if (!r) throw new ConfigError('REQUIREMENT_NOT_FOUND', 404);
 const subScope: Prisma.SubmissionWhereInput = { requirementId, deletedAt: null, candidate: { deletedAt: null } };
 const [groups, seenHist, subRows, roundRows, offerRows] = await Promise.all([
  db.submission.groupBy({ by: ['status'], where: subScope, _count: { _all: true } }),
  db.submissionStatusHistory.findMany({ where: { submission: subScope }, distinct: ['toStatus'], select: { toStatus: true } }),
  db.submission.findMany({
   where: subScope,
   take: 50,
   orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
   select: {
    id: true, status: true, historicalReadOnly: true, legacyStage: true, createdAt: true, leadReviewNotes: true, clientRejectionReason: true,
    candidate: { select: { candidateCode: true, firstName: true, lastName: true, totalExperienceYears: true, currentCompany: true, noticePeriodDays: true } },
    recruiter: { select: { firstName: true, lastName: true } },
    interviews: { where: { deletedAt: null }, orderBy: { roundNumber: 'desc' }, select: { roundType: true, status: true } },
   },
  }),
  db.interviewRound.findMany({
   where: { deletedAt: null, submission: subScope },
   take: 50,
   orderBy: [{ scheduledAt: 'desc' }, { id: 'desc' }],
   select: {
    id: true, legacySourceId: true, roundType: true, roundNumber: true, status: true, scheduledAt: true, durationMinutes: true, meetingLink: true,
    feedback: { where: { isCurrent: true }, take: 1, orderBy: { recordedAt: 'desc' }, select: { outcome: true, notes: true } },
    submission: { select: { candidate: { select: { firstName: true, lastName: true } } } },
   },
  }),
  db.offer.findMany({
   where: { deletedAt: null, isCurrent: true, submission: subScope },
   take: 50,
   orderBy: [{ offerDate: 'desc' }, { id: 'desc' }],
   select: {
    id: true, offerCode: true, status: true, offeredDesignation: true, offerDate: true, joiningDate: true, actualJoiningDate: true,
    submission: { select: { candidate: { select: { firstName: true, lastName: true } } } },
   },
  }),
 ]);
 const countBy = (states: string[]) => groups.filter(g => states.includes(g.status)).reduce((sum, g) => sum + g._count._all, 0);
 const totalCandidates = groups.reduce((sum, g) => sum + g._count._all, 0);
 const seen = new Set([...groups.map(g => String(g.status)), ...seenHist.map(h => String(h.toStatus))]);
 const isAssigned = r.assignments.length > 0;
 const reachedLead = [...seen].some(s => ['LEGACY_SUBMITTED', 'LEGACY_OFFERED', 'SUBMITTED_TO_LEAD', 'LEAD_REJECTED', 'APPROVED', 'SUBMITTED_TO_CLIENT', 'CLIENT_REJECTED', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL', 'SELECTED', 'JOINED'].includes(s));
 const reachedClient = [...seen].some(s => ['SUBMITTED_TO_CLIENT', 'CLIENT_REJECTED', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL', 'SELECTED', 'JOINED'].includes(s));
 const milestones = [
  { label: 'Assigned', done: isAssigned },
  { label: 'Sourcing', done: totalCandidates > 0 },
  { label: 'Submitted to Lead', done: reachedLead },
  { label: 'Submitted to Client', done: reachedClient },
  { label: 'Interview Scheduled', done: roundRows.length > 0 },
 ];
 const baseRow = row(r, actor);
 const canWork = actor.roles.some(role => ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD'].includes(role)) || baseRow.assignedToMe;
 const openDays = Math.max(0, Math.floor((Date.now() - r.createdAt.getTime()) / 86400000));
 const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();
 return {
  ...baseRow,
  canWork,
  canAssignSelf: actor.roles.includes('RECRUITER') && !r.assignments.some(a => a.userId === actor.id) && !['CLOSED', 'ON_HOLD'].includes(r.status),
  description: r.jobDescriptionRaw,
  department: r.department,
  qualification: r.qualification,
  minExperience: r.minExperienceYears?.toString() ?? null,
  maxExperience: r.maxExperienceYears?.toString() ?? null,
  target: r.targetClosureDate?.toISOString() ?? null,
  lead: r.lead ? fullName(r.lead) : null,
  owner: fullName(r.createdBy),
  skills: r.skills.map(s => ({ name: s.skill.name, classification: s.classification })),
  metrics: {
   candidates: totalCandidates,
   submitted: countBy(['LEGACY_SUBMITTED', 'LEGACY_OFFERED', 'SUBMITTED_TO_LEAD', 'APPROVED', 'SUBMITTED_TO_CLIENT', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL', 'SELECTED', 'JOINED']),
   interviewing: roundRows.length,
   selected: countBy(['SELECTED', 'JOINED']),
   rejected: countBy(['LEGACY_REJECTED', 'LEAD_REJECTED', 'CLIENT_REJECTED', 'CLOSED_NOT_PLACED']),
   offers: offerRows.length,
   openDays,
  },
  milestones,
  history: r.statusHistory.map(h => ({ id: String(h.id), from: h.fromStatus, to: h.toStatus, reason: h.reason, date: h.changedAt.toISOString(), actorId: String(h.changedById), actor: fullName(h.changedBy), email: h.changedBy.email })),
  pipeline: subRows.map(s => ({
   id: String(s.id),
   code: s.candidate.candidateCode,
   name: fullName(s.candidate),
   experience: s.candidate.totalExperienceYears?.toString() ?? null,
   company: s.candidate.currentCompany,
   notice: s.candidate.noticePeriodDays,
   recruiter: fullName(s.recruiter),
   status: s.status,
   legacy: s.historicalReadOnly,
   date: s.createdAt.toISOString(),
   note: s.clientRejectionReason || s.leadReviewNotes || null,
   rounds: ['L1', 'L2', 'FINAL'].map(t => s.interviews.find(i => i.roundType === t)?.status ?? null),
  })),
  interviews: roundRows.map(i => ({
   id: String(i.id),
   legacy: Boolean(i.legacySourceId),
   candidate: fullName(i.submission.candidate),
   round: `${i.roundType} · Round ${i.roundNumber}`,
   date: i.scheduledAt.toISOString(),
   duration: i.durationMinutes,
   status: i.status,
   outcome: i.feedback[0]?.outcome ?? null,
   notes: i.feedback[0]?.notes ?? null,
   meetingLink: i.meetingLink,
  })),
  offers: offerRows.map(o => ({
   id: String(o.id),
   code: o.offerCode,
   candidate: fullName(o.submission.candidate),
   designation: o.offeredDesignation,
   status: o.status,
   date: o.offerDate.toISOString(),
   joining: o.joiningDate.toISOString(),
   joined: o.actualJoiningDate?.toISOString() ?? null,
  })),
 };
}
export type DirectoryData = Awaited<ReturnType<typeof getRequirementDirectory>>;
export type DirectoryDetail = Awaited<ReturnType<typeof getDirectoryRequirement>>;

export const requirementStatusChange = z.object({ expectedStatus:z.enum(requirementStatuses), expectedUpdatedAt:z.iso.datetime({offset:true}), status:z.enum(requirementStatuses) }).strict();
export async function changeDirectoryStatus(db:PrismaClient,actor:Actor,rawId:string,input:z.infer<typeof requirementStatusChange>) {
 allow(actor,roles);const requirementId=parseId(rawId);
 return db.$transaction(async tx=>{
  await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${requirementId} FOR UPDATE`;
  const current=await tx.requirement.findFirst({where:{AND:[base,{id:requirementId}]}});
  if(!current)throw new ConfigError('REQUIREMENT_NOT_FOUND',404);
  const manager=actor.roles.some(role=>['ADMIN','SUPER_ADMIN'].includes(role));
  if(!manager&&!await tx.requirementAssignment.findFirst({where:{requirementId,userId:actor.id,status:'ACTIVE'}}))throw new ConfigError('ACTIVE_ASSIGNMENT_REQUIRED',403);
  if(current.status!==input.expectedStatus||current.updatedAt.toISOString()!==new Date(input.expectedUpdatedAt).toISOString())throw new ConfigError('STALE_STATUS',409);
  if(current.status===input.status)return {id:String(current.id),status:current.status,updatedAt:current.updatedAt.toISOString()};
  if(input.status==='ASSIGNED'&&!await tx.requirementAssignment.findFirst({where:{requirementId,status:'ACTIVE',recruiter:{deletedAt:null,isActive:true}}}))throw new ConfigError('RECRUITER_ASSIGNMENT_REQUIRED',409);
  const changedAt=new Date();const reason='Manual status update from requirement status dropdown';
  const row=await tx.requirement.update({where:{id:requirementId},data:{status:input.status,closedAt:input.status==='CLOSED'?changedAt:null,updatedAt:changedAt}});
  await tx.requirementStatusHistory.create({data:{requirementId,fromStatus:current.status,toStatus:row.status,changedById:actor.id,changedAt,reason}});
  await tx.auditLog.create({data:{actorUserId:actor.id,action:'REQUIREMENT_STATUS_CHANGED',entityName:'REQUIREMENT',entityId:requirementId,createdAt:changedAt,oldValues:{status:current.status},newValues:{status:row.status},details:{fromStatus:current.status,toStatus:row.status,reason,channel:'REQUIREMENT_STATUS_DROPDOWN',actorName:`${actor.firstName} ${actor.lastName}`,actorRoles:actor.roles}}});
  return {id:String(row.id),status:row.status,updatedAt:row.updatedAt.toISOString()};
 });
}
