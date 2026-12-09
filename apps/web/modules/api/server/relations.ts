import { refreshCandidateSearchIndex } from '../../recruiter-workspace/server/candidate-search';
import { z } from 'zod';
import { action } from './actions';
import { audit, candidateReadScope, candidateScope, isManager, parseId, requirementFor, requirementScope, submissionScope } from './common';
import { dateTime, email, id, text } from './resources';
import { ConfigError } from '../../system-config/server/catalog';
import { createVendorService } from '../../vendors/server/service';

const managers = ['SUPER_ADMIN', 'ADMIN'];
const leads = [...managers, 'TEAM_LEAD', 'LEAD'];
const internal = [...leads, 'RECRUITER'];
const empty = z.object({}).strict();

action('PUT', '/clients/{id}/users/{userId}', 'Clients', 'Associate an existing client-role account with this client', managers, z.object({ isActive: z.boolean() }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  if (!await tx.client.findFirst({ where: { id: ids.id, deletedAt: null, status: 'ACTIVE' } }) || !await tx.user.findFirst({ where: { id: ids.userId, deletedAt: null, isActive: true, userRoles: { some: { endedAt: null, role: { code: 'CLIENT' } } } } })) throw new ConfigError('ACTIVE_CLIENT_AND_CLIENT_USER_REQUIRED', 422);
  const row = await tx.clientUser.upsert({ where: { clientId_userId: { clientId: ids.id, userId: ids.userId } }, create: { clientId: ids.id, userId: ids.userId, isActive: input.isActive }, update: { isActive: input.isActive } });
  await audit(tx, actor, 'CLIENT_PORTAL_MEMBERSHIP_UPDATED', 'CLIENT', ids.id, { userId: String(ids.userId), isActive: input.isActive }); return row;
}));
const portalClient = (actorId: bigint) => ({ portalUsers: { some: { userId: actorId, isActive: true } }, status: 'ACTIVE' as const, deletedAt: null });
action('GET', '/client-portal/requirements', 'Client portal', 'Read requirements for your explicitly associated clients', ['CLIENT'], empty, async ({ db, actor, request }) => {
  const page = Number(new URL(request.url).searchParams.get('page') ?? 1); if (!Number.isSafeInteger(page) || page < 1 || page > 100000) throw new ConfigError('INVALID_PAGE', 400);
  return db.requirement.findMany({ where: { deletedAt: null, client: portalClient(actor.id) }, take: 50, skip: (page - 1) * 50, orderBy: { id: 'desc' }, select: { id: true, requirementCode: true, title: true, status: true, numberOfPositions: true, filledPositionCount: true, location: true, workMode: true } });
});
action('GET', '/client-portal/submissions', 'Client portal', 'Read only profiles explicitly submitted to your clients', ['CLIENT'], empty, async ({ db, actor, request }) => {
  const page = Number(new URL(request.url).searchParams.get('page') ?? 1); if (!Number.isSafeInteger(page) || page < 1 || page > 100000) throw new ConfigError('INVALID_PAGE', 400);
  return db.submissionProfileSnapshot.findMany({ where: { sentToClient: portalClient(actor.id), submission: { deletedAt: null, requirement: { deletedAt: null } } }, take: 50, skip: (page - 1) * 50, orderBy: { sentAt: 'desc' }, select: { id: true, submissionId: true, snapshotVersion: true, resumeVersion: true, candidateSnapshotData: true, sentAt: true, submission: { select: { status: true, requirement: { select: { title: true, requirementCode: true } } } } } });
});
action('POST', '/client-portal/submissions/{id}/reject', 'Client portal', 'Reject an explicitly delivered profile with a reason', ['CLIENT'], z.object({ reason: text(5000) }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM submissions WHERE id = ${ids.id} FOR UPDATE`;
  const row = await tx.submission.findFirst({ where: { id: ids.id, deletedAt: null, requirement: { deletedAt: null, client: portalClient(actor.id) }, snapshots: { some: { sentToClient: portalClient(actor.id) } } } });
  if (!row) throw new ConfigError('NOT_FOUND', 404); if (row.status !== 'SUBMITTED_TO_CLIENT') throw new ConfigError('PROFILE_NOT_AWAITING_CLIENT_REVIEW', 409);
  await tx.submission.update({ where: { id: row.id }, data: { status: 'CLIENT_REJECTED', clientRejectionReason: input.reason, clientRejectedAt: new Date() } });
  await tx.submissionStatusHistory.create({ data: { submissionId: row.id, fromStatus: row.status, toStatus: 'CLIENT_REJECTED', changedById: actor.id, notes: input.reason } });
  await audit(tx, actor, 'CLIENT_REJECTED_PROFILE', 'SUBMISSION', row.id); return { id: row.id, status: 'CLIENT_REJECTED' };
}));

action('GET', '/candidates/{id}/skills', 'Candidates', 'Read the skills associated with a candidate', internal, empty, async ({ db, actor, ids }) => {
  if (!await db.candidate.findFirst({ where: { AND: [{ id: ids.id }, candidateReadScope(actor)] } })) throw new ConfigError('NOT_FOUND', 404);
  return db.candidateSkill.findMany({ where: { candidateId: ids.id }, select: { skill: true } });
});
action('PUT', '/candidates/{id}/skills', 'Candidates', 'Replace a candidate skill list with existing skill IDs', internal, z.object({ skillIds: z.array(id).max(100) }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM candidate_profiles WHERE id = ${ids.id} FOR UPDATE`;
  if (!await tx.candidate.findFirst({ where: { AND: [{ id: ids.id }, candidateScope(actor)] } })) throw new ConfigError('NOT_FOUND', 404);
  const skillIds = [...new Set(input.skillIds)].map(parseId);
  if (await tx.skill.count({ where: { id: { in: skillIds } } }) !== skillIds.length) throw new ConfigError('SKILL_NOT_FOUND', 422);
  await tx.candidateSkill.deleteMany({ where: { candidateId: ids.id } });
  await tx.candidateSkill.createMany({ data: skillIds.map(skillId => ({ candidateId: ids.id, skillId })) });
  await refreshCandidateSearchIndex(tx,ids.id);
  await audit(tx, actor, 'CANDIDATE_SKILLS_UPDATED', 'CANDIDATE', ids.id); return { skillIds: skillIds.map(String) };
}));
action('GET', '/requirements/{id}/skills', 'Requirements', 'Read required and preferred skills', internal, empty, async ({ db, actor, ids }) => { await requirementFor(db, actor, ids.id); return db.requirementSkill.findMany({ where: { requirementId: ids.id }, include: { skill: true } }); });
action('PUT', '/requirements/{id}/skills', 'Requirements', 'Replace required and preferred skills', leads, z.object({ skills: z.array(z.object({ skillId: id, classification: z.enum(['MANDATORY', 'PREFERRED']) }).strict()).max(100) }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${ids.id} FOR UPDATE`; await requirementFor(tx, actor, ids.id);
  const skillIds = input.skills.map(item => parseId(item.skillId));
  if (new Set(input.skills.map(item => item.skillId)).size !== skillIds.length || await tx.skill.count({ where: { id: { in: skillIds } } }) !== skillIds.length) throw new ConfigError('INVALID_SKILL_LIST', 422);
  await tx.requirementSkill.deleteMany({ where: { requirementId: ids.id } });
  await tx.requirementSkill.createMany({ data: input.skills.map(item => ({ requirementId: ids.id, skillId: parseId(item.skillId), classification: item.classification })) });
  await audit(tx, actor, 'REQUIREMENT_SKILLS_UPDATED', 'REQUIREMENT', ids.id); return input;
}));
action('GET', '/candidates/{id}/education', 'Candidates', 'Read candidate education', internal, empty, async ({ db, actor, ids }) => { if (!await db.candidate.findFirst({ where: { AND: [{ id: ids.id }, candidateReadScope(actor)] } })) throw new ConfigError('NOT_FOUND', 404); return db.candidateEducation.findMany({ where: { candidateId: ids.id }, take: 100 }); });
action('POST', '/candidates/{id}/education', 'Candidates', 'Add an education record', internal, z.object({ qualification: text(), institution: text().optional(), startDate: dateTime.optional(), endDate: dateTime.optional() }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  if (!await tx.candidate.findFirst({ where: { AND: [{ id: ids.id }, candidateScope(actor)] } })) throw new ConfigError('NOT_FOUND', 404);
  if (input.startDate && input.endDate && new Date(input.startDate) > new Date(input.endDate)) throw new ConfigError('INVALID_DATE_RANGE', 400);
  const row = await tx.candidateEducation.create({ data: { ...input, candidateId: ids.id, startDate: input.startDate ? new Date(input.startDate) : undefined, endDate: input.endDate ? new Date(input.endDate) : undefined } }); await audit(tx, actor, 'EDUCATION_ADDED', 'CANDIDATE', ids.id); return row;
}), 201);
action('GET', '/candidates/{id}/experience', 'Candidates', 'Read candidate employment history', internal, empty, async ({ db, actor, ids }) => { if (!await db.candidate.findFirst({ where: { AND: [{ id: ids.id }, candidateReadScope(actor)] } })) throw new ConfigError('NOT_FOUND', 404); return db.candidateWorkExperience.findMany({ where: { candidateId: ids.id }, take: 100 }); });
action('POST', '/candidates/{id}/experience', 'Candidates', 'Add candidate employment history', internal, z.object({ employer: text(), designation: text(200).optional(), startDate: dateTime.optional(), endDate: dateTime.optional(), description: text(5000).optional() }).strict(), async ({ db, actor, ids }, input) => db.$transaction(async tx => {
  if (!await tx.candidate.findFirst({ where: { AND: [{ id: ids.id }, candidateScope(actor)] } })) throw new ConfigError('NOT_FOUND', 404);
  if (input.startDate && input.endDate && new Date(input.startDate) > new Date(input.endDate)) throw new ConfigError('INVALID_DATE_RANGE', 400);
  const row = await tx.candidateWorkExperience.create({ data: { ...input, candidateId: ids.id, startDate: input.startDate ? new Date(input.startDate) : undefined, endDate: input.endDate ? new Date(input.endDate) : undefined } }); await audit(tx, actor, 'EXPERIENCE_ADDED', 'CANDIDATE', ids.id); return row;
}), 201);

action('GET', '/performance-targets', 'Reports', 'List performance targets', managers, empty, async ({ db, request }) => { const page = Number(new URL(request.url).searchParams.get('page') ?? 1); if (!Number.isSafeInteger(page) || page < 1 || page > 100000) throw new ConfigError('INVALID_PAGE', 400); return db.performanceTarget.findMany({ take: 50, skip: (page - 1) * 50, orderBy: { createdAt: 'desc' } }); });
action('POST', '/performance-targets', 'Reports', 'Assign a period-based recruiter, team, or client target', managers, z.object({ scope: z.enum(['RECRUITER', 'TEAM', 'CLIENT']), userId: id.optional(), teamId: id.optional(), clientId: id.optional(), periodType: z.enum(['MONTHLY', 'QUARTERLY', 'YEARLY']), startDate: dateTime, endDate: dateTime, targetRequirementsWorked: z.number().int().min(0).optional(), targetCandidatesSourced: z.number().int().min(0).optional(), targetSubmissions: z.number().int().min(0).optional(), targetInterviews: z.number().int().min(0).optional(), targetJoinings: z.number().int().min(0).optional() }).strict(), async ({ db, actor }, input) => {
  if (new Date(input.startDate) >= new Date(input.endDate) || Object.values({ userId: input.userId, teamId: input.teamId, clientId: input.clientId }).filter(Boolean).length !== 1 || input.scope === 'RECRUITER' && !input.userId || input.scope === 'TEAM' && !input.teamId || input.scope === 'CLIENT' && !input.clientId) throw new ConfigError('INVALID_TARGET_SCOPE', 400);
  return db.$transaction(async tx => { const row = await tx.performanceTarget.create({ data: { ...input, userId: input.userId ? parseId(input.userId) : undefined, teamId: input.teamId ? parseId(input.teamId) : undefined, clientId: input.clientId ? parseId(input.clientId) : undefined, startDate: new Date(input.startDate), endDate: new Date(input.endDate), assignedById: actor.id } }); await audit(tx, actor, 'PERFORMANCE_TARGET_CREATED', 'PERFORMANCE_TARGET', row.id); return row; });
}, 201);
action('GET', '/reports/summary', 'Reports', 'Read current recruitment totals within your scope', internal, empty, async ({ db, actor }) => {
  const [requirements, candidates, submissions, interviews, placements] = await Promise.all([db.requirement.count({ where: requirementScope(actor) }), db.candidate.count({ where: candidateScope(actor) }), db.submission.count({ where: submissionScope(actor) }), db.interviewRound.count({ where: { deletedAt: null, submission: submissionScope(actor) } }), db.offer.count({ where: { deletedAt: null, isCurrent: true, status: 'JOINED', submission: submissionScope(actor) } })]);
  return { requirements, candidates, submissions, interviews, placements };
});
action('GET', '/reports/requirements.csv', 'Reports', 'Export up to 1000 scoped requirements as CSV', internal, empty, async ({ db, actor }) => {
  const rows = await db.requirement.findMany({ where: requirementScope(actor), orderBy: { id: 'asc' }, take: 1000, select: { requirementCode: true, title: true, status: true, priority: true, numberOfPositions: true } });
  const cell = (value: unknown) => { const text = String(value); return `"${(/^[=+@-]/.test(text.trimStart()) ? "'" + text : text).replaceAll('"', '""')}"`; };
  return new Response(['Code,Title,Status,Priority,Positions', ...rows.map(row => Object.values(row).map(cell).join(','))].join('\r\n'), { headers: { 'Content-Type': 'text/csv;charset=utf-8', 'Content-Disposition': 'attachment; filename="requirements.csv"', 'Cache-Control': 'private, no-store' } });
});

function vendorService(db: Parameters<typeof createVendorService>[0]['database'], actor: Parameters<typeof audit>[1]) {
  return createVendorService({ database: db, resolveActor: async () => ({ userId: actor.id, audience: 'INTERNAL' }), assertScope: async () => { if (!isManager(actor)) throw new ConfigError('FORBIDDEN', 403); }, reportingScope: async () => ({ shares: {}, responses: {}, sources: {}, submissions: {} }) });
}
action('POST', '/vendors/{id}/shares', 'Vendors', 'Share a requirement with a vendor (does not send email)', managers, z.object({ requirementId: id }).strict(), async ({ db, actor, ids }, input) => vendorService(db, actor).shareRequirement(ids.id, parseId(input.requirementId)), 201);
action('POST', '/vendor-shares/{id}/withdraw', 'Vendors', 'Withdraw a vendor share', managers, z.object({ notes: text(2000).optional() }).strict(), async ({ db, actor, ids }, input) => vendorService(db, actor).withdrawShare(ids.id, input.notes));
action('GET', '/vendors/{id}/shares', 'Vendors', 'Read requirements shared with a vendor', managers, empty, async ({ db, ids }) => db.vendorRequirementShare.findMany({ where: { vendorId: ids.id }, take: 100, orderBy: { sharedAt: 'desc' } }));
action('GET', '/vendors/{id}/responses', 'Vendors', 'Read vendor response tracking', managers, empty, async ({ db, ids }) => db.vendorResponseRecord.findMany({ where: { vendorId: ids.id }, take: 100, orderBy: { receivedAt: 'desc' }, select: { id: true, vendorId: true, matchedRequirementId: true, processingStatus: true, receivedAt: true } }));
action('POST', '/vendors/{id}/users', 'Vendors', 'Associate an existing vendor-role account with a vendor', managers, z.object({ userId: id, isPrimaryContact: z.boolean().optional() }).strict(), async ({ db, actor, ids }, input) => vendorService(db, actor).addPortalUser(ids.id, parseId(input.userId), input.isPrimaryContact), 201);
action('GET', '/vendors/{id}/performance', 'Vendors', 'Read vendor recruitment performance', managers, empty, async ({ db, actor, ids }) => vendorService(db, actor).performance(ids.id));
action('POST', '/vendor-candidates/{id}/approve-new', 'Vendors', 'Create an approved candidate from a reviewed vendor response', managers, z.object({ firstName: text(100), lastName: text(100), email, phone: text(50) }).strict(), async ({ db, actor, ids }, input) => vendorService(db, actor).approveNewCandidate(ids.id, { ...input, candidateCode: `VEN-CAND-${crypto.randomUUID().replaceAll('-', '').slice(0, 20)}` }), 201);
action('POST', '/submissions/{id}/vendor-source', 'Vendors', 'Attribute a submission to an approved matching vendor candidate source', managers, z.object({ sourceId: id }).strict(), async ({ db, actor, ids }, input) => vendorService(db, actor).attributeSubmission(ids.id, parseId(input.sourceId)));
action('GET', '/vendor-portal/shares', 'Vendor portal', 'Read shares for your own active vendor membership', ['VENDOR'], empty, async ({ db, actor }) => {
  const membership = await db.vendorUser.findFirst({ where: { userId: actor.id, isActive: true, vendor: { deletedAt: null, accountStatus: 'ACTIVE' } } });
  if (!membership) throw new ConfigError('ACTIVE_VENDOR_MEMBERSHIP_REQUIRED', 403);
  return db.vendorRequirementShare.findMany({ where: { vendorId: membership.vendorId, shareStatus: 'SHARED', requirement: { deletedAt: null, status: { notIn: ['CLOSED', 'ON_HOLD'] } } }, take: 100, select: { id: true, requirementId: true, sharedAt: true, requirement: { select: { title: true, location: true, jobDescriptionRaw: true, priority: true, workMode: true } } } });
});
action('GET', '/vendor-candidates/{id}', 'Vendors', 'Read a candidate response awaiting vendor review', managers, empty, async ({ db, ids }) => { const row = await db.vendorCandidateSource.findUnique({ where: { id: ids.id } }); if (!row) throw new ConfigError('NOT_FOUND', 404); return row; });
action('POST', '/vendor-candidates/{id}/review', 'Vendors', 'Link or reject a vendor candidate response', managers, z.object({ decision: z.enum(['LINKED_EXISTING', 'REJECTED', 'CLARIFICATION_REQUIRED']), candidateId: id.optional(), resumeVersionId: id.optional(), reason: text(2000).optional(), notes: text(5000).optional() }).strict(), async ({ db, actor, ids }, input) => vendorService(db, actor).reviewCandidate({ sourceId: ids.id, decision: input.decision, candidateId: input.candidateId ? parseId(input.candidateId) : undefined, resumeVersionId: input.resumeVersionId ? parseId(input.resumeVersionId) : undefined, reason: input.reason, notes: input.notes }));
