import { z } from 'zod';
import { candidateProfileSchema } from '../../candidate-entry/schema';
export const id = z.string().regex(/^[1-9]\d{0,18}$/).refine(value => /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= BigInt('9223372036854775807'), 'ID is too large');
export const text = (max = 255) => z.string().trim().min(1).max(max);
export const optionalText = (max = 255) => z.string().trim().max(max).nullable().optional();
export const email = z.email().max(254).transform(value => value.toLowerCase());
export const dateTime = z.iso.datetime({ offset: true });
export const money = z.number().min(0).max(9999999999.99).multipleOf(.01);
const internal = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER'];
const managers = ['SUPER_ADMIN', 'ADMIN'];
export type Resource = { model: string; tag: string; select: Record<string, unknown>; create?: z.ZodObject; patch?: z.ZodObject; roles: string[]; writers?: string[]; search: string[]; softDelete?: boolean; creator?: string; updater?: string; ids?: string[]; dates?: string[]; sort?: string };
const named = { id: true, createdAt: true, updatedAt: true };
export const resources: Record<string, Resource> = {
  users: { model: 'user', tag: 'Users', roles: ['SUPER_ADMIN'], writers: ['SUPER_ADMIN'], search: ['email', 'firstName', 'lastName'], softDelete: true,
    select: { ...named, email: true, firstName: true, lastName: true, phone: true, isActive: true, lastLoginAt: true, userRoles: { where: { endedAt: null }, select: { role: { select: { id: true, code: true, name: true } } } } },
    create: z.object({ email, firstName: text(100), lastName: text(100), phone: optionalText(50), password: z.string().min(15).max(128) }).strict(),
    patch: z.object({ firstName: text(100).optional(), lastName: text(100).optional(), phone: optionalText(50), isActive: z.boolean().optional() }).strict() },
  roles: { model: 'role', tag: 'Users', roles: ['SUPER_ADMIN'], search: ['name', 'code'], select: { ...named, name: true, code: true, description: true, rolePermissions: { select: { permission: { select: { id: true, code: true, name: true } } } } } },
  permissions: { model: 'permission', tag: 'Users', roles: ['SUPER_ADMIN'], search: ['name', 'code', 'module'], select: { ...named, name: true, code: true, module: true, description: true } },
  teams: { model: 'team', tag: 'Teams', roles: internal, writers: managers, search: ['name', 'code'], softDelete: true, ids: ['leadId'],
    select: { ...named, name: true, code: true, description: true, leadId: true, isActive: true, userTeams: { where: { endedAt: null }, select: { userId: true, isPrimary: true } } },
    create: z.object({ name: text(100), code: optionalText(50), description: optionalText(5000), leadId: id.nullable().optional() }).strict(),
    patch: z.object({ name: text(100).optional(), description: optionalText(5000), leadId: id.nullable().optional(), isActive: z.boolean().optional() }).strict() },
  clients: { model: 'client', tag: 'Clients', roles: internal, writers: managers, search: ['name', 'code', 'industry'], softDelete: true, creator: 'createdById',
    select: { ...named, name: true, code: true, industry: true, website: true, status: true, tier: true },
    create: z.object({ name: text(150), code: optionalText(50), industry: optionalText(100), website: z.url().max(255).nullable().optional(), tier: optionalText(50) }).strict(),
    patch: z.object({ name: text(150).optional(), industry: optionalText(100), website: z.url().max(255).nullable().optional(), tier: optionalText(50), status: z.enum(['ACTIVE', 'INACTIVE', 'ON_HOLD']).optional() }).strict() },
  'client-contacts': { model: 'clientContact', tag: 'Clients', roles: internal, writers: managers, search: ['name', 'email'], softDelete: true, ids: ['clientId'],
    select: { ...named, clientId: true, name: true, email: true, phone: true, designation: true, isPrimary: true },
    create: z.object({ clientId: id, name: text(100), email, phone: optionalText(50), designation: optionalText(100), isPrimary: z.boolean().optional() }).strict(),
    patch: z.object({ name: text(100).optional(), email: email.optional(), phone: optionalText(50), designation: optionalText(100), isPrimary: z.boolean().optional() }).strict() },
  candidates: { model: 'candidate', tag: 'Candidates', roles: internal, writers: internal, search: ['firstName', 'lastName', 'email', 'candidateCode', 'primarySkill'], softDelete: true, creator: 'createdById', updater: 'updatedById',
    select: { ...named, candidateCode: true, firstName: true, lastName: true, email: true, phone: true, alternatePhone: true, source: true, currentLocation: true, preferredLocation: true, primarySkill: true, totalExperienceYears: true, currentCompany: true, currentDesignation: true, noticePeriodDays: true, summary: true, status: true, createdById: true, externalReference: true, profileDate: true, linkedinUrl: true, highestQualification: true, skillsText: true, technologies: true, relevantExperienceYears: true, currentCtc: true, expectedCtc: true, currency: true, interviewAvailability: true, offerInHand: true, reasonForChange: true },
    dates: ['profileDate'],
    create: candidateProfileSchema,
    patch: candidateProfileSchema.partial().extend({ status: z.enum(['ACTIVE', 'INACTIVE', 'BLACKLISTED', 'PLACED', 'DO_NOT_CONTACT']).optional() }).strict() },
  requirements: { model: 'requirement', tag: 'Requirements', roles: internal, writers: internal, search: ['title', 'requirementCode', 'location'], softDelete: true, creator: 'createdById', ids: ['clientId', 'clientContactId', 'leadId'], dates: ['targetClosureDate'],
    select: { ...named, requirementCode: true, title: true, clientId: true, clientContactId: true, leadId: true, department: true, jobDescriptionRaw: true, numberOfPositions: true, filledPositionCount: true, minExperienceYears: true, maxExperienceYears: true, workMode: true, location: true, priority: true, status: true, targetClosureDate: true, closedAt: true, client: { select: { name: true } } },
    create: z.object({ clientId: id, clientContactId: id.nullable().optional(), title: text(), department: optionalText(150), jobDescriptionRaw: optionalText(100000), numberOfPositions: z.number().int().min(1).max(10000).optional(), minExperienceYears: z.number().min(0).max(99).optional(), maxExperienceYears: z.number().min(0).max(99).optional(), workMode: z.enum(['ONSITE', 'REMOTE', 'HYBRID']).optional(), location: optionalText(200), priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(), leadId: id.nullable().optional(), targetClosureDate: dateTime.nullable().optional() }).strict(),
    patch: z.object({ title: text().optional(), department: optionalText(150), jobDescriptionRaw: optionalText(100000), numberOfPositions: z.number().int().min(1).max(10000).optional(), minExperienceYears: z.number().min(0).max(99).optional(), maxExperienceYears: z.number().min(0).max(99).optional(), workMode: z.enum(['ONSITE', 'REMOTE', 'HYBRID']).optional(), location: optionalText(200), priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(), leadId: id.nullable().optional(), targetClosureDate: dateTime.nullable().optional() }).strict() },
  submissions: { model: 'submission', tag: 'Submissions', roles: internal, search: [], softDelete: true, select: { ...named, origin: true, legacySourceId: true, legacyStage: true, historicalReadOnly: true, requirementId: true, candidateId: true, recruiterId: true, resumeId: true, assignmentId: true, status: true, currentRound: true, leadReviewNotes: true, leadReviewedAt: true, submittedToClientAt: true, candidate: { select: { firstName: true, lastName: true } }, requirement: { select: { title: true, clientId: true } } } },
  interviews: { model: 'interviewRound', tag: 'Interviews', roles: internal, search: [], softDelete: true, select: { ...named, submissionId: true, roundNumber: true, roundType: true, status: true, scheduledAt: true, durationMinutes: true, meetingLink: true, isActive: true } },
  offers: { model: 'offer', tag: 'Offers', roles: internal, search: ['offerCode', 'offeredDesignation'], softDelete: true, select: { ...named, submissionId: true, offerCode: true, status: true, version: true, isCurrent: true, offeredDesignation: true, offerDate: true, validityDate: true, joiningDate: true, actualJoiningDate: true } },
  skills: { model: 'skill', tag: 'Skills', roles: internal, writers: managers, search: ['name'], sort: 'id', select: { id: true, name: true }, create: z.object({ name: text(150) }).strict(), patch: z.object({ name: text(150) }).strict() },
  vendors: { model: 'vendor', tag: 'Vendors', roles: managers, writers: managers, search: ['vendorCode', 'vendorName'], softDelete: true,
    select: { ...named, vendorCode: true, vendorName: true, accountStatus: true, notes: true },
    create: z.object({ vendorName: text(200), notes: optionalText(5000) }).strict(), patch: z.object({ vendorName: text(200).optional(), accountStatus: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(), notes: optionalText(5000) }).strict() },
  'vendor-contacts': { model: 'vendorContact', tag: 'Vendors', roles: managers, writers: managers, search: ['contactName', 'email'], ids: ['vendorId'],
    select: { ...named, vendorId: true, contactName: true, email: true, phone: true, isPrimary: true, isActive: true, allowDomainMatching: true },
    create: z.object({ vendorId: id, contactName: text(200), email, phone: optionalText(30), allowDomainMatching: z.boolean().optional() }).strict(),
    patch: z.object({ contactName: text(200).optional(), email: email.optional(), phone: optionalText(30), isActive: z.boolean().optional(), allowDomainMatching: z.boolean().optional() }).strict() },
  notifications: { model: 'notification', tag: 'Notifications', roles: [...internal, 'DEV_TEAM', 'CLIENT', 'VENDOR'], search: ['title'], select: { ...named, recipientUserId: true, title: true, message: true, type: true, severity: true, isRead: true, readAt: true, actionUrl: true } },
  'audit-logs': { model: 'auditLog', tag: 'Audit', roles: ['SUPER_ADMIN'], search: ['action', 'entityName'], sort: 'createdAt', select: { id: true, action: true, entityName: true, entityId: true, actorUserId: true, createdAt: true } },
  'system-errors': { model: 'systemErrorLog', tag: 'Operations', roles: ['SUPER_ADMIN', 'DEV_TEAM'], search: ['source', 'errorCode'], select: { id: true, errorCode: true, source: true, isResolved: true, resolvedAt: true, createdAt: true } },
  workflows: { model: 'workflowExecution', tag: 'AI', roles: internal, search: ['workflowName', 'workflowType'], select: { id: true, workflowName: true, workflowType: true, status: true, triggeredById: true, startedAt: true, completedAt: true, createdAt: true } },
  communications: { model: 'communication', tag: 'Communications', roles: managers, search: ['subject', 'sender'], softDelete: true, select: { ...named, direction: true, channel: true, provider: true, subject: true, sender: true, status: true, sentAt: true, receivedAt: true, candidateId: true, requirementId: true, clientId: true } },
  documents: { model: 'documentAsset', tag: 'Files', roles: managers, search: ['originalFileName'], softDelete: true, sort: 'uploadedAt', select: { id: true, originalFileName: true, mimeType: true, fileSizeBytes: true, entityType: true, entityId: true, uploadedById: true, uploadedAt: true } },
};
