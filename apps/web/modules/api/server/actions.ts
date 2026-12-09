import { Prisma, type PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ConfigError } from '../../system-config/server/catalog';
import { requirementStatuses } from '../../requirements/status';
import { allow, audit, body, candidateReadScope, code, isManager, json, parseId, requirementFor, submissionFor, type Actor } from './common';
import { preserveSuperAdmin } from './crud';
import { dateTime, id, money, optionalText, text } from './resources';

type Context = { db: PrismaClient; actor: Actor; ids: Record<string, bigint>; request: Request };
export type Action = { method: string; path: string; tag: string; summary: string; roles: string[]; schema: z.ZodType; status: number; execute: (ctx: Context, input: unknown) => Promise<unknown> };
const management = ['SUPER_ADMIN', 'ADMIN'];
const leads = [...management, 'TEAM_LEAD', 'LEAD'];
const internal = [...leads, 'RECRUITER'];
const empty = z.object({}).strict();
const actions: Action[] = [];
export function action<S extends z.ZodType>(method: string, path: string, tag: string, summary: string, roles: string[], schema: S, run: (ctx: Context, input: z.infer<S>) => Promise<unknown>, status = 200) {
  actions.push({ method, path, tag, summary, roles, schema, status, execute: (ctx, input) => run(ctx, schema.parse(input)) });
}
async function statusAudit(tx: Prisma.TransactionClient, actor: Actor, requirementId: bigint, fromStatus: typeof requirementStatuses[number], toStatus: typeof requirementStatuses[number], reason: string) {
  await tx.requirementStatusHistory.create({ data: { requirementId, fromStatus, toStatus, changedById: actor.id, reason } });
  await audit(tx, actor, 'REQUIREMENT_STATUS_CHANGED', 'REQUIREMENT', requirementId, { fromStatus, toStatus, reason });
}

action('PUT', '/users/{id}/roles/{roleId}', 'Users', 'Assign an existing role to a user', ['SUPER_ADMIN'], empty, async ({ db, actor, ids }) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM roles WHERE code = 'SUPER_ADMIN' FOR UPDATE`;
  if (!await tx.user.findFirst({ where: { id: ids.id, isActive: true, deletedAt: null } }) || !await tx.role.findUnique({ where: { id: ids.roleId } })) throw new ConfigError('USER_OR_ROLE_NOT_FOUND', 404);
  const existing = await tx.userRole.findFirst({ where: { userId: ids.id, roleId: ids.roleId, endedAt: null } });
  const row = existing ?? await tx.userRole.create({ data: { userId: ids.id, roleId: ids.roleId, assignedById: actor.id } });
  if (!existing) await audit(tx, actor, 'ROLE_ASSIGNED', 'USER', ids.id, { roleId: String(ids.roleId) });
  return row;
}));
action('DELETE', '/users/{id}/roles/{roleId}', 'Users', 'End a role assignment without deleting its history', ['SUPER_ADMIN'], empty, async ({ db, actor, ids }) => db.$transaction(async tx => {
  const role = await tx.role.findUnique({ where: { id: ids.roleId } });
  if (!role) throw new ConfigError('ROLE_NOT_FOUND', 404);
  if (role.code === 'SUPER_ADMIN') await preserveSuperAdmin(tx, ids.id);
  const result = await tx.userRole.updateMany({ where: { userId: ids.id, roleId: ids.roleId, endedAt: null }, data: { endedAt: new Date() } });
  await tx.session.updateMany({ where: { userId: ids.id }, data: { isValid: false } });
  await audit(tx, actor, 'ROLE_ENDED', 'USER', ids.id, { roleId: String(ids.roleId) }); return result;
}));
action('PUT', '/roles/{id}/permissions/{permissionId}', 'Users', 'Attach an existing permission to a role', ['SUPER_ADMIN'], empty, async ({ db, actor, ids }) => db.$transaction(async tx => {
  const row = await tx.rolePermission.upsert({ where: { roleId_permissionId: { roleId: ids.id, permissionId: ids.permissionId } }, create: { roleId: ids.id, permissionId: ids.permissionId }, update: {} });
  await audit(tx, actor, 'ROLE_PERMISSION_ASSIGNED', 'ROLE', ids.id, { permissionId: String(ids.permissionId) }); return row;
}));
action('DELETE', '/roles/{id}/permissions/{permissionId}', 'Users', 'Remove a permission from a role', ['SUPER_ADMIN'], empty, async ({ db, actor, ids }) => db.$transaction(async tx => {
  const row = await tx.rolePermission.deleteMany({ where: { roleId: ids.id, permissionId: ids.permissionId } });
  await audit(tx, actor, 'ROLE_PERMISSION_REMOVED', 'ROLE', ids.id, { permissionId: String(ids.permissionId) }); return row;
}));
action('PUT', '/teams/{id}/members/{userId}', 'Teams', 'Add a user to a team', management, z.object({ isPrimary: z.boolean().optional() }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM users WHERE id = ${ids.userId} FOR UPDATE`;
  if (!await tx.user.findFirst({ where: { id: ids.userId, isActive: true, deletedAt: null } }) || !await tx.team.findFirst({ where: { id: ids.id, isActive: true, deletedAt: null } })) throw new ConfigError('ACTIVE_USER_AND_TEAM_REQUIRED', 422);
  if (input.isPrimary) await tx.userTeam.updateMany({ where: { userId: ids.userId }, data: { isPrimary: false } });
  const existing = await tx.userTeam.findFirst({ where: { userId: ids.userId, teamId: ids.id, endedAt: null } });
  const row = existing ? await tx.userTeam.update({ where: { id: existing.id }, data: { isPrimary: input.isPrimary } }) : await tx.userTeam.create({ data: { userId: ids.userId, teamId: ids.id, isPrimary: input.isPrimary ?? false } });
  await audit(tx, actor, 'TEAM_MEMBER_ADDED', 'TEAM', ids.id, { userId: String(ids.userId) }); return row;
}));
action('DELETE', '/teams/{id}/members/{userId}', 'Teams', 'Remove a team membership', management, empty, async ({ db, actor, ids }) => db.$transaction(async tx => {
  const row = await tx.userTeam.updateMany({ where: { userId: ids.userId, teamId: ids.id, endedAt: null }, data: { endedAt: new Date(), isPrimary: false } }); await audit(tx, actor, 'TEAM_MEMBER_REMOVED', 'TEAM', ids.id, { userId: String(ids.userId) }); return row;
}));

const nextRequirement: Record<string, readonly string[]> = {
  OPEN: ['ASSIGNED', 'ON_HOLD', 'CLOSED'], ASSIGNED: ['SOURCING', 'ON_HOLD', 'CLOSED'], SOURCING: ['SUBMISSION', 'ON_HOLD', 'CLOSED'],
  SUBMISSION: ['INTERVIEWED', 'SOURCING', 'ON_HOLD', 'CLOSED'], INTERVIEWED: ['CLOSED', 'SOURCING', 'ON_HOLD'], CLOSED: ['REOPENED'],
  REOPENED: ['OPEN', 'ASSIGNED', 'SOURCING', 'ON_HOLD', 'CLOSED'], ON_HOLD: ['OPEN', 'ASSIGNED', 'SOURCING', 'CLOSED'],
};
action('POST', '/requirements/{id}/status', 'Requirements', 'Transition a requirement with an audited reason', leads, z.object({ expectedStatus: z.enum(requirementStatuses), status: z.enum(requirementStatuses), reason: text(2000) }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${ids.id} FOR UPDATE`;
  const current = await requirementFor(tx, actor, ids.id);
  if (current.status !== input.expectedStatus) throw new ConfigError('STALE_STATUS', 409);
  if (!nextRequirement[current.status]?.includes(input.status)) throw new ConfigError('INVALID_STATUS_TRANSITION', 409);
  if (input.status === 'ASSIGNED' && !await tx.requirementAssignment.findFirst({ where: { requirementId: ids.id, status: 'ACTIVE' } })) throw new ConfigError('RECRUITER_ASSIGNMENT_REQUIRED', 409);
  if (input.status === 'SUBMISSION' && !await tx.submission.findFirst({ where: { requirementId: ids.id, deletedAt: null, status: { in: ['SUBMITTED_TO_CLIENT', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL', 'SELECTED', 'JOINED'] } } })) throw new ConfigError('CLIENT_SUBMISSION_REQUIRED', 409);
  if (input.status === 'INTERVIEWED' && !await tx.interviewRound.findFirst({ where: { submission: { requirementId: ids.id, deletedAt: null }, deletedAt: null, status: { in: ['PASS', 'FAIL', 'HOLD', 'COMPLETED_FEEDBACK_PENDING'] } } })) throw new ConfigError('COMPLETED_INTERVIEW_REQUIRED', 409);
  const row = await tx.requirement.update({ where: { id: ids.id }, data: { status: input.status, closedAt: input.status === 'CLOSED' ? new Date() : null } });
  await statusAudit(tx, actor, ids.id, current.status, row.status, input.reason); return row;
}));
action('GET', '/requirements/{id}/history', 'Requirements', 'Read requirement status history', internal, empty, async ({ db, actor, ids }) => {
  await requirementFor(db, actor, ids.id); return db.requirementStatusHistory.findMany({ where: { requirementId: ids.id }, orderBy: { changedAt: 'desc' }, take: 100 });
});
action('GET', '/requirements/{id}/assignments', 'Requirements', 'Read requirement recruiter assignments', internal, empty, async ({ db, actor, ids }) => {
  await requirementFor(db, actor, ids.id); return db.requirementAssignment.findMany({ where: { requirementId: ids.id, ...(!isManager(actor) && !actor.roles.some(role => ['TEAM_LEAD', 'LEAD'].includes(role)) ? { userId: actor.id } : {}) }, orderBy: { assignedAt: 'desc' }, take: 100 });
});
action('POST', '/requirements/{id}/assign-self', 'Requirements', 'Assign the signed-in recruiter to an active requirement', ['RECRUITER'], empty, async ({db,actor,ids})=>db.$transaction(async tx=>{
 await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${ids.id} FOR UPDATE`;
 const requirement=await tx.requirement.findFirst({where:{id:ids.id,deletedAt:null,client:{deletedAt:null,status:'ACTIVE'}}});
 if(!requirement)throw new ConfigError('REQUIREMENT_NOT_FOUND',404);
 if(['CLOSED','ON_HOLD'].includes(requirement.status))throw new ConfigError('REQUIREMENT_NOT_ACTIVE',409);
 const existing=await tx.requirementAssignment.findFirst({where:{requirementId:ids.id,userId:actor.id,status:'ACTIVE'}});
 if(existing)return existing;
 const row=await tx.requirementAssignment.create({data:{requirementId:ids.id,userId:actor.id,assignedById:actor.id,assignmentType:'SELF'}});
 if(['OPEN','REOPENED'].includes(requirement.status)){await tx.requirement.update({where:{id:ids.id},data:{status:'ASSIGNED'}});await statusAudit(tx,actor,ids.id,requirement.status,'ASSIGNED','Recruiter self-assigned');}
 await audit(tx,actor,'RECRUITER_SELF_ASSIGNED','REQUIREMENT',ids.id,{userId:String(actor.id)});return row;
}),201);
action('POST', '/requirements/{id}/assignments', 'Requirements', 'Assign a recruiter to a requirement', leads, z.object({ userId: id, notes: optionalText(2000) }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${ids.id} FOR UPDATE`;
  const requirement = await requirementFor(tx, actor, ids.id);
  if (['CLOSED', 'ON_HOLD'].includes(requirement.status)) throw new ConfigError('REQUIREMENT_NOT_ACTIVE', 409);
  const userId = parseId(input.userId);
  if (!await tx.user.findFirst({ where: { id: userId, isActive: true, deletedAt: null, userRoles: { some: { endedAt: null, role: { code: { in: internal } } } }, ...(!isManager(actor) ? { userTeams: { some: { endedAt: null, team: { leadId: actor.id, isActive: true, deletedAt: null } } } } : {}) } })) throw new ConfigError('RECRUITER_NOT_IN_SCOPE', 422);
  if (await tx.requirementAssignment.findFirst({ where: { requirementId: ids.id, userId, status: 'ACTIVE' } })) throw new ConfigError('ALREADY_ASSIGNED', 409);
  const row = await tx.requirementAssignment.create({ data: { requirementId: ids.id, userId, assignedById: actor.id, assignmentType: 'MANUAL', notes: input.notes } });
  if (['OPEN', 'REOPENED'].includes(requirement.status)) { await tx.requirement.update({ where: { id: ids.id }, data: { status: 'ASSIGNED' } }); await statusAudit(tx, actor, ids.id, requirement.status, 'ASSIGNED', 'Recruiter assigned'); }
  await audit(tx, actor, 'RECRUITER_ASSIGNED', 'REQUIREMENT', ids.id, { userId: String(userId) }); return row;
}), 201);
action('DELETE', '/requirements/{id}/assignments/{assignmentId}', 'Requirements', 'End a recruiter assignment', leads, empty, async ({ db, actor, ids }) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${ids.id} FOR UPDATE`;
  const requirement = await requirementFor(tx, actor, ids.id);
  const row = await tx.requirementAssignment.updateMany({ where: { id: ids.assignmentId, requirementId: ids.id, status: 'ACTIVE' }, data: { status: 'UNASSIGNED', unassignedAt: new Date(), unassignedById: actor.id } });
  if (!row.count) throw new ConfigError('ASSIGNMENT_NOT_FOUND', 404);
  if (requirement.status === 'ASSIGNED' && !await tx.requirementAssignment.count({ where: { requirementId: ids.id, status: 'ACTIVE' } })) { await tx.requirement.update({ where: { id: ids.id }, data: { status: 'OPEN' } }); await statusAudit(tx, actor, ids.id, 'ASSIGNED', 'OPEN', 'Last active assignment ended'); }
  await audit(tx, actor, 'RECRUITER_UNASSIGNED', 'REQUIREMENT', ids.id); return row;
}));
const draftInput = z.object({ requirementId: id, candidateId: id, resumeId: id, recruiterId: id.optional() }).strict();
async function createSubmissionDraft(tx: Prisma.TransactionClient, actor: Actor, input: z.infer<typeof draftInput>) {
  const requirementId = parseId(input.requirementId), candidateId = parseId(input.candidateId), resumeId = parseId(input.resumeId);
  await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${requirementId} FOR UPDATE`;
  const requirement = await requirementFor(tx, actor, requirementId);
  if (['CLOSED', 'ON_HOLD'].includes(requirement.status)) throw new ConfigError('REQUIREMENT_NOT_ACTIVE', 409);
  if (!await tx.candidate.findFirst({ where: { AND: [{ id: candidateId, status: { notIn: ['BLACKLISTED', 'DO_NOT_CONTACT', 'INACTIVE', 'PLACED'] } }, candidateReadScope(actor)] } })) throw new ConfigError('CANDIDATE_NOT_AVAILABLE', 422);
  if (!await tx.candidateResume.findFirst({ where: { id: resumeId, candidateId } })) throw new ConfigError('RESUME_CANDIDATE_MISMATCH', 422);
  const recruiterId = input.recruiterId && isManager(actor) ? parseId(input.recruiterId) : actor.id;
  const assignment = await tx.requirementAssignment.findFirst({ where: { requirementId, userId: recruiterId, status: 'ACTIVE' } });
  if (!assignment) throw new ConfigError('ACTIVE_ASSIGNMENT_REQUIRED', 409);
  const row = await tx.submission.create({ data: { requirementId, candidateId, resumeId, recruiterId, assignmentId: assignment.id } });
  if(['OPEN','ASSIGNED','REOPENED'].includes(requirement.status)){await tx.requirement.update({where:{id:requirementId},data:{status:'SOURCING'}});await statusAudit(tx,actor,requirementId,requirement.status,'SOURCING','Candidate sourcing started');}
  await tx.submissionStatusHistory.create({ data: { submissionId: row.id, toStatus: 'DRAFT', changedById: actor.id } }); await audit(tx, actor, 'SUBMISSION_CREATED', 'SUBMISSION', row.id); return row;
}
action('POST', '/submissions', 'Submissions', 'Create a draft using a candidate-owned resume version', internal, draftInput, async ({ db, actor }, input) => db.$transaction(tx => createSubmissionDraft(tx, actor, input)), 201);

action('POST', '/submissions/bulk', 'Submissions', 'Create multiple candidate drafts for one requirement atomically', internal,
  z.object({ requirementId: id, sendToLead: z.boolean().default(false), notes: z.string().trim().max(5000).default(''), candidates: z.array(z.object({ candidateId: id, resumeId: id }).strict()).min(1).max(50).refine(rows => new Set(rows.map(r => r.candidateId)).size === rows.length, 'Choose each candidate only once') }).strict().refine(input => !input.sendToLead || input.notes.length > 0, 'Add notes before sending profiles to your lead'),
  async ({ db, actor }, input) => db.$transaction(async tx => {
    const requirementId = parseId(input.requirementId);
    await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${requirementId} FOR UPDATE`;
    const requirement = await requirementFor(tx, actor, requirementId);
    if (['CLOSED', 'ON_HOLD'].includes(requirement.status)) throw new ConfigError('REQUIREMENT_NOT_ACTIVE', 409);
    if (!await tx.requirementAssignment.findFirst({ where: { requirementId, userId: actor.id, status: 'ACTIVE' } })) throw new ConfigError('ACTIVE_ASSIGNMENT_REQUIRED', 409);
    const created = [], skippedCandidateIds = [];
    for (const candidate of input.candidates) {
      const existing = await tx.submission.findUnique({ where: { uq_submission_requirement_candidate: { requirementId, candidateId: parseId(candidate.candidateId) } }, select: { id: true } });
      if (existing) { skippedCandidateIds.push(candidate.candidateId); continue; }
      const draft = await createSubmissionDraft(tx, actor, { requirementId: input.requirementId, ...candidate });
      if (input.sendToLead) {
        await tx.submission.update({ where: { id: draft.id }, data: { status: 'SUBMITTED_TO_LEAD' } });
        await tx.submissionStatusHistory.create({ data: { submissionId: draft.id, fromStatus: 'DRAFT', toStatus: 'SUBMITTED_TO_LEAD', changedById: actor.id, notes: input.notes } });
        await audit(tx, actor, 'SUBMISSION_STATUS_CHANGED', 'SUBMISSION', draft.id, { fromStatus: 'DRAFT', toStatus: 'SUBMITTED_TO_LEAD' });
      }
      created.push({ id: draft.id });
    }
    return { createdCount: created.length, skippedCandidateIds, submissions: created, status: input.sendToLead ? 'SUBMITTED_TO_LEAD' : 'DRAFT' };
  }, { timeout: 30000 }), 201);

action('POST', '/submissions/{id}/status', 'Submissions', 'Submit, review, or deliver a candidate profile', internal, z.object({ expectedStatus: text(50), status: z.enum(['SUBMITTED_TO_LEAD', 'APPROVED', 'LEAD_REJECTED', 'SUBMITTED_TO_CLIENT', 'CLIENT_REJECTED', 'CLOSED_NOT_PLACED']), reason: text(5000) }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM submissions WHERE id = ${ids.id} FOR UPDATE`;
  const row = await submissionFor(tx, actor, ids.id);
  if (row.status !== input.expectedStatus) throw new ConfigError('STALE_STATUS', 409);
  if(await tx.communication.findFirst({where:{submissionId:row.id,direction:'OUTBOUND',status:'QUEUED',deletedAt:null},select:{id:true}}))throw new ConfigError('CLIENT_EMAIL_PENDING',409);
  const next: Record<string, string[]> = { DRAFT: ['SUBMITTED_TO_LEAD'], LEAD_REJECTED: ['SUBMITTED_TO_LEAD'], SUBMITTED_TO_LEAD: ['APPROVED', 'LEAD_REJECTED'], APPROVED: ['SUBMITTED_TO_CLIENT'], SUBMITTED_TO_CLIENT: ['CLIENT_REJECTED', 'CLOSED_NOT_PLACED'], INTERVIEW_L1: ['CLOSED_NOT_PLACED'], INTERVIEW_L2: ['CLOSED_NOT_PLACED'], INTERVIEW_FINAL: ['CLOSED_NOT_PLACED'] };
  if (!next[row.status]?.includes(input.status)) throw new ConfigError('INVALID_STATUS_TRANSITION', 409);
  if(input.status==='SUBMITTED_TO_CLIENT'&&actor.roles.includes('RECRUITER')&&!actor.roles.some(r=>leads.includes(r))){if(row.recruiterId!==actor.id)throw new ConfigError('SUBMISSION_OWNER_REQUIRED',403);if(!await tx.requirementAssignment.findFirst({where:{requirementId:row.requirementId,userId:actor.id,status:'ACTIVE'}}))throw new ConfigError('ACTIVE_ASSIGNMENT_REQUIRED',403);}else if(input.status!=='SUBMITTED_TO_LEAD')allow(actor,leads);
  if (input.status === 'SUBMITTED_TO_LEAD' && actor.id !== row.recruiterId && !isManager(actor)) throw new ConfigError('SUBMISSION_OWNER_REQUIRED', 403);
  if (['CLOSED', 'ON_HOLD'].includes(row.requirement.status)) throw new ConfigError('REQUIREMENT_NOT_ACTIVE', 409);
  if(['SUBMITTED_TO_CLIENT'].includes(input.status))throw new ConfigError('CLIENT_EMAIL_REQUIRED',409);
  if (input.status === 'SUBMITTED_TO_CLIENT') {
    const candidate = await tx.candidate.findFirst({ where: { id: row.candidateId, deletedAt: null, status: { notIn: ['BLACKLISTED', 'DO_NOT_CONTACT'] } }, select: { firstName: true, lastName: true, email: true, phone: true, primarySkill: true, totalExperienceYears: true, summary: true } });
    if (!row.resumeId) throw new ConfigError('HISTORICAL_RESUME_UNVERIFIED', 409);
    const resume = await tx.candidateResume.findFirst({ where: { id: row.resumeId, candidateId: row.candidateId } });
    if (!candidate || !resume) throw new ConfigError('CANDIDATE_OR_RESUME_UNAVAILABLE', 409);
    const previous = await tx.submissionProfileSnapshot.aggregate({ where: { submissionId: row.id }, _max: { snapshotVersion: true } });
    await tx.submissionProfileSnapshot.create({ data: { submissionId: row.id, snapshotVersion: (previous._max.snapshotVersion ?? 0) + 1, resumeId: resume.id, resumeVersion: resume.version, sentToClientId: row.requirement.clientId, sentById: actor.id, candidateSnapshotData: JSON.parse(JSON.stringify(candidate)) as Prisma.InputJsonValue } });
  }
  const updated = await tx.submission.update({ where: { id: row.id }, data: { status: input.status, ...(['APPROVED', 'LEAD_REJECTED'].includes(input.status) ? { leadReviewedById: actor.id, leadReviewedAt: new Date(), leadReviewNotes: input.reason } : {}), ...(input.status === 'SUBMITTED_TO_CLIENT' ? { submittedToClientAt: new Date(), submittedToClientById: actor.id } : {}), ...(input.status === 'CLIENT_REJECTED' ? { clientRejectedAt: new Date(), clientRejectionReason: input.reason } : {}), ...(row.status === 'LEAD_REJECTED' ? { resubmissionCount: { increment: 1 }, lastResubmittedAt: new Date() } : {}) } });
  await tx.submissionStatusHistory.create({ data: { submissionId: row.id, fromStatus: row.status, toStatus: updated.status, changedById: actor.id, notes: input.reason } });
  if (input.status === 'SUBMITTED_TO_CLIENT' && ['ASSIGNED', 'SOURCING', 'REOPENED', 'OPEN'].includes(row.requirement.status)) { await tx.requirement.update({ where: { id: row.requirementId }, data: { status: 'SUBMISSION' } }); await statusAudit(tx, actor, row.requirementId, row.requirement.status, 'SUBMISSION', 'Candidate submitted to client'); }
  await audit(tx, actor, 'SUBMISSION_STATUS_CHANGED', 'SUBMISSION', row.id, { fromStatus: row.status, toStatus: updated.status }); return updated;
}));
action('GET', '/submissions/{id}/history', 'Submissions', 'Read submission transition history', internal, empty, async ({ db, actor, ids }) => { await submissionFor(db, actor, ids.id); return db.submissionStatusHistory.findMany({ where: { submissionId: ids.id }, orderBy: { changedAt: 'desc' }, take: 100 }); });
action('POST', '/interviews', 'Interviews', 'Schedule an interview round for a submitted candidate', leads, z.object({ submissionId: id, roundType: z.enum(['L1', 'L2', 'FINAL']), scheduledAt: dateTime, durationMinutes: z.number().int().min(5).max(480).optional(), meetingLink: z.url().max(500).optional() }).strict(), async ({ db, actor }, input) => db.$transaction(async tx => {
  const submissionId = parseId(input.submissionId); await tx.$queryRaw`SELECT id FROM submissions WHERE id = ${submissionId} FOR UPDATE`;
  const submission = await submissionFor(tx, actor, submissionId);
  if (!['SUBMITTED_TO_CLIENT', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL'].includes(submission.status) || ['CLOSED', 'ON_HOLD'].includes(submission.requirement.status)) throw new ConfigError('SUBMISSION_NOT_INTERVIEWABLE', 409);
  if (await tx.interviewRound.findFirst({ where: { submissionId, isActive: true, deletedAt: null } })) throw new ConfigError('ACTIVE_INTERVIEW_EXISTS', 409);
  const previous = await tx.interviewRound.findFirst({ where: { submissionId, deletedAt: null }, orderBy: { roundNumber: 'desc' } });
  if (previous && !['PASS', 'CANCELLED'].includes(previous.status)) throw new ConfigError('PREVIOUS_ROUND_PASS_REQUIRED', 409);
  const row = await tx.interviewRound.create({ data: { submissionId, roundType: input.roundType, roundNumber: (previous?.roundNumber ?? 0) + 1, scheduledAt: new Date(input.scheduledAt), durationMinutes: input.durationMinutes, meetingLink: input.meetingLink, scheduledById: actor.id } });
  if(submission.requirement.status!=='INTERVIEWED'){await tx.requirement.update({where:{id:submission.requirementId},data:{status:'INTERVIEWED'}});await statusAudit(tx,actor,submission.requirementId,submission.requirement.status,'INTERVIEWED','Interview scheduled');}
  const status = input.roundType === 'FINAL' ? 'INTERVIEW_FINAL' : input.roundType === 'L2' ? 'INTERVIEW_L2' : 'INTERVIEW_L1';
  await tx.submission.update({ where: { id: submissionId }, data: { status, currentRound: row.roundNumber } });
  await tx.submissionStatusHistory.create({ data: { submissionId, fromStatus: submission.status, toStatus: status, changedById: actor.id, notes: 'Interview scheduled' } });
  await audit(tx, actor, 'INTERVIEW_SCHEDULED', 'INTERVIEW', row.id); return row;
}), 201);
action('POST', '/interviews/{id}/reschedule', 'Interviews', 'Reschedule an active round and preserve schedule history', leads, z.object({ scheduledAt: dateTime, reason: text(2000) }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM interview_rounds WHERE id = ${ids.id} FOR UPDATE`;
  const row = await tx.interviewRound.findFirst({ where: { id: ids.id, deletedAt: null, isActive: true } }); if (!row) throw new ConfigError('ACTIVE_INTERVIEW_NOT_FOUND', 404);
  await submissionFor(tx, actor, row.submissionId);
  await tx.interviewScheduleHistory.create({ data: { roundId: row.id, scheduledAt: row.scheduledAt, durationMinutes: row.durationMinutes, meetingLink: row.meetingLink, status: row.status, changedById: actor.id, reason: input.reason } });
  const updated = await tx.interviewRound.update({ where: { id: row.id }, data: { scheduledAt: new Date(input.scheduledAt), status: 'RESCHEDULED' } }); await audit(tx, actor, 'INTERVIEW_RESCHEDULED', 'INTERVIEW', row.id); return updated;
}));
action('POST', '/interviews/{id}/cancel', 'Interviews', 'Cancel an active interview', leads, z.object({ reason: text(2000) }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM interview_rounds WHERE id = ${ids.id} FOR UPDATE`;
  const row = await tx.interviewRound.findFirst({ where: { id: ids.id, deletedAt: null, isActive: true } }); if (!row) throw new ConfigError('ACTIVE_INTERVIEW_NOT_FOUND', 404);
  await submissionFor(tx, actor, row.submissionId);
  const updated = await tx.interviewRound.update({ where: { id: row.id }, data: { status: 'CANCELLED', isActive: false, cancelledAt: new Date(), cancelledById: actor.id, cancelledReason: input.reason } }); await audit(tx, actor, 'INTERVIEW_CANCELLED', 'INTERVIEW', row.id); return updated;
}));
action('POST', '/interviews/{id}/feedback', 'Interviews', 'Record feedback; final-round pass selects the candidate', leads, z.object({ outcome: z.enum(['PASS', 'FAIL', 'HOLD']), notes: text(5000), score: z.number().min(0).max(99.99).optional() }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM interview_rounds WHERE id = ${ids.id} FOR UPDATE`;
  const row = await tx.interviewRound.findFirst({ where: { id: ids.id, deletedAt: null, isActive: true } }); if (!row) throw new ConfigError('ACTIVE_INTERVIEW_NOT_FOUND', 404);
  const submission = await submissionFor(tx, actor, row.submissionId);
  if (['CLOSED', 'ON_HOLD'].includes(submission.requirement.status)) throw new ConfigError('REQUIREMENT_NOT_ACTIVE', 409);
  await tx.interviewFeedback.updateMany({ where: { roundId: row.id, isCurrent: true }, data: { isCurrent: false } });
  const feedback = await tx.interviewFeedback.create({ data: { roundId: row.id, outcome: input.outcome, notes: input.notes, score: input.score, recordedById: actor.id } });
  await tx.interviewRound.update({ where: { id: row.id }, data: { status: input.outcome, isActive: input.outcome === 'HOLD' } });
  const next = input.outcome === 'FAIL' ? 'CLOSED_NOT_PLACED' : input.outcome === 'PASS' && row.roundType === 'FINAL' ? 'SELECTED' : submission.status;
  if (next !== submission.status) { await tx.submission.update({ where: { id: submission.id }, data: { status: next } }); await tx.submissionStatusHistory.create({ data: { submissionId: submission.id, fromStatus: submission.status, toStatus: next, changedById: actor.id, notes: 'Interview feedback recorded' } }); }
  if (submission.requirement.status !== 'INTERVIEWED') { await tx.requirement.update({ where: { id: submission.requirementId }, data: { status: 'INTERVIEWED' } }); await statusAudit(tx, actor, submission.requirementId, submission.requirement.status, 'INTERVIEWED', 'Interview feedback recorded'); }
  await audit(tx, actor, 'INTERVIEW_FEEDBACK_RECORDED', 'INTERVIEW', row.id); return feedback;
}), 201);
action('GET', '/interviews/{id}/feedback', 'Interviews', 'Read recorded interview feedback', internal, empty, async ({ db, actor, ids }) => {
  const row = await db.interviewRound.findFirst({ where: { id: ids.id, deletedAt: null } }); if (!row) throw new ConfigError('NOT_FOUND', 404); await submissionFor(db, actor, row.submissionId); return db.interviewFeedback.findMany({ where: { roundId: row.id }, orderBy: { recordedAt: 'desc' }, take: 100 });
});
action('POST', '/offers', 'Offers', 'Create a draft offer for a selected candidate', management, z.object({ submissionId: id, baseSalary: money, variableBonus: money.optional(), totalCtc: money, currency: z.string().regex(/^[A-Z]{3}$/).optional(), offeredDesignation: text(200), offeredLocation: optionalText(200), validityDate: dateTime, joiningDate: dateTime }).strict(), async ({ db, actor }, input) => db.$transaction(async tx => {
  const submissionId = parseId(input.submissionId); await tx.$queryRaw`SELECT id FROM submissions WHERE id = ${submissionId} FOR UPDATE`;
  const submission = await submissionFor(tx, actor, submissionId);
  if (submission.status !== 'SELECTED') throw new ConfigError('SELECTED_CANDIDATE_REQUIRED', 409);
  if (new Date(input.validityDate) > new Date(input.joiningDate) || input.totalCtc < input.baseSalary + (input.variableBonus ?? 0)) throw new ConfigError('INVALID_OFFER_TERMS', 400);
  if (await tx.offer.findFirst({ where: { submissionId, isCurrent: true, deletedAt: null } })) throw new ConfigError('CURRENT_OFFER_EXISTS', 409);
  const last = await tx.offer.aggregate({ where: { submissionId }, _max: { version: true } });
  const row = await tx.offer.create({ data: { ...input, submissionId, offerCode: code('OFF'), version: (last._max.version ?? 0) + 1, validityDate: new Date(input.validityDate), joiningDate: new Date(input.joiningDate), createdById: actor.id } }); await audit(tx, actor, 'OFFER_CREATED', 'OFFER', row.id); return row;
}), 201);
action('GET', '/offers/{id}/financials', 'Offers', 'Read offer terms (administrators only)', management, empty, async ({ db, actor, ids }) => { const row = await db.offer.findFirst({ where: { id: ids.id, deletedAt: null } }); if (!row) throw new ConfigError('NOT_FOUND', 404); await submissionFor(db, actor, row.submissionId); return row; });
action('POST', '/offers/{id}/status', 'Offers', 'Release, accept, decline or confirm joining', management, z.object({ expectedStatus: z.enum(['DRAFT', 'RELEASED', 'ACCEPTED']), status: z.enum(['RELEASED', 'ACCEPTED', 'DECLINED', 'JOINED']), reason: text(2000), actualJoiningDate: dateTime.optional() }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM offers WHERE id = ${ids.id} FOR UPDATE`;
  const row = await tx.offer.findFirst({ where: { id: ids.id, deletedAt: null, isCurrent: true } }); if (!row) throw new ConfigError('NOT_FOUND', 404);
  const submission = await submissionFor(tx, actor, row.submissionId);
  const next: Record<string, string[]> = { DRAFT: ['RELEASED'], RELEASED: ['ACCEPTED', 'DECLINED'], ACCEPTED: ['JOINED', 'DECLINED'] };
  if (row.status !== input.expectedStatus || !next[row.status]?.includes(input.status)) throw new ConfigError('INVALID_OR_STALE_STATUS', 409);
  if (input.status === 'JOINED') {
    if (!input.actualJoiningDate || new Date(input.actualJoiningDate) > new Date()) throw new ConfigError('ACTUAL_JOINING_DATE_REQUIRED', 400);
    await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${submission.requirementId} FOR UPDATE`;
    const requirement = await requirementFor(tx, actor, submission.requirementId);
    if (['CLOSED', 'ON_HOLD'].includes(requirement.status) || requirement.filledPositionCount >= requirement.numberOfPositions) throw new ConfigError('NO_OPEN_POSITIONS', 409);
    await tx.requirement.update({ where: { id: requirement.id }, data: { filledPositionCount: { increment: 1 },...(requirement.filledPositionCount+1>=requirement.numberOfPositions?{status:'CLOSED',closedAt:new Date()}:{}) } });
    if(requirement.filledPositionCount+1>=requirement.numberOfPositions)await statusAudit(tx,actor,requirement.id,requirement.status,'CLOSED','All positions filled');
    await tx.submission.update({ where: { id: submission.id }, data: { status: 'JOINED' } });
    await tx.submissionStatusHistory.create({ data: { submissionId: submission.id, fromStatus: submission.status, toStatus: 'JOINED', changedById: actor.id, notes: input.reason } });
    await tx.candidate.update({ where: { id: submission.candidateId }, data: { status: 'PLACED' } });
  }
  const updated = await tx.offer.update({ where: { id: row.id }, data: { status: input.status, updatedById: actor.id, ...(input.status === 'ACCEPTED' ? { acceptedAt: new Date() } : {}), ...(input.status === 'DECLINED' ? { declineReason: input.reason, declinedAt: new Date() } : {}), ...(input.actualJoiningDate ? { actualJoiningDate: new Date(input.actualJoiningDate) } : {}) } });
  await tx.offerOutcomeHistory.create({ data: { offerId: row.id, fromStatus: row.status, toStatus: updated.status, reason: input.reason, recordedById: actor.id } });
  await audit(tx, actor, 'OFFER_STATUS_CHANGED', 'OFFER', row.id, { fromStatus: row.status, toStatus: updated.status, reason: input.reason }); return updated;
}));
action('POST', '/notifications/{id}/read', 'Notifications', 'Mark your notification as read', [...internal, 'DEV_TEAM', 'CLIENT', 'VENDOR'], empty, async ({ db, actor, ids }) => {
  const result = await db.notification.updateMany({ where: { id: ids.id, recipientUserId: actor.id }, data: { isRead: true, readAt: new Date() } }); if (!result.count) throw new ConfigError('NOT_FOUND', 404); return { isRead: true };
});
action('POST', '/notifications/read-all', 'Notifications', 'Mark all your notifications as read', [...internal, 'DEV_TEAM', 'CLIENT', 'VENDOR'], empty, async ({ db, actor }) => db.notification.updateMany({ where: { recipientUserId: actor.id, isRead: false }, data: { isRead: true, readAt: new Date() } }));
action('POST', '/system-errors/{id}/resolve', 'Operations', 'Resolve a system error without exposing its payload', ['SUPER_ADMIN', 'DEV_TEAM'], empty, async ({ db, actor, ids }) => db.$transaction(async tx => {
  const row = await tx.systemErrorLog.update({ where: { id: ids.id }, data: { isResolved: true, resolvedAt: new Date(), resolvedById: actor.id }, select: { id: true, isResolved: true, resolvedAt: true } }); await audit(tx, actor, 'SYSTEM_ERROR_RESOLVED', 'SYSTEM_ERROR', row.id); return row;
}));

export const apiActions = actions;
export async function runAction(db: PrismaClient, request: Request, actor: Actor, segments: string[]) {
  for (const candidate of actions) {
    if (candidate.method !== request.method) continue;
    const parts = candidate.path.slice(1).split('/');
    if (parts.length !== segments.length || parts.some((part, index) => !part.startsWith('{') && part !== segments[index])) continue;
    const ids: Record<string, bigint> = {};
    for (const [index, part] of parts.entries()) if (part.startsWith('{')) ids[part.slice(1, -1)] = parseId(segments[index]);
    allow(actor, candidate.roles);
    const input = request.method === 'GET' || request.method === 'DELETE' || request.method === 'PUT' && request.headers.get('content-length') === '0' ? {} : await body(request);
    if (request.method !== 'GET') {
      let submissionId: bigint | undefined;
      if (segments[0] === 'submissions' && ids.id) submissionId = ids.id;
      if (['interviews', 'offers'].includes(segments[0])) {
        if (ids.id) { const row = segments[0] === 'interviews' ? await db.interviewRound.findUnique({ where: { id: ids.id }, select: { submissionId: true } }) : await db.offer.findUnique({ where: { id: ids.id }, select: { submissionId: true } }); submissionId = row?.submissionId; }
        else if (input.submissionId) submissionId = parseId(input.submissionId);
      }
      if (submissionId) { const submission = await submissionFor(db, actor, submissionId); if (submission.historicalReadOnly) throw new ConfigError('HISTORICAL_RECORD_READ_ONLY', 409); }
    }
    const result = await candidate.execute({ db, request, actor, ids }, input);
    return result instanceof Response ? result : json({ data: result }, candidate.status);
  }
  return null;
}
