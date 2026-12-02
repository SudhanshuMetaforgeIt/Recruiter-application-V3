// Server entry point only: bind these callbacks to trusted authentication and
// existing data scopes. No HTTP endpoint accepts actor IDs or scope predicates.
import { createHash } from 'node:crypto';
import { Prisma, type PrismaClient, type VendorAccountStatus, type VendorCandidateReviewStatus, type VendorExtractionStatus } from '@prisma/client';

export type VendorActor = { userId: bigint; audience: 'INTERNAL' | 'VENDOR' };
type ScopeRequest = { actor: VendorActor; action: string; vendorId?: bigint; requirementId?: bigint; sourceId?: bigint; responseId?: bigint; submissionId?: bigint };
export type VendorServiceDependencies = {
  database: PrismaClient;
  resolveActor: () => Promise<VendorActor>;
  assertScope: (request: ScopeRequest) => Promise<void>;
  reportingScope: (actor: VendorActor) => Promise<{
    shares: Prisma.VendorRequirementShareWhereInput;
    responses: Prisma.VendorResponseRecordWhereInput;
    sources: Prisma.VendorCandidateSourceWhereInput;
    submissions: Prisma.SubmissionWhereInput;
  }>;
  // Optional configured content matcher. No confidence threshold is invented.
  contentRequirementMatcher?: (email: { subject: string; bodyText?: string }) => Promise<bigint[]>;
};
const internalRoles = ['RECRUITER', 'LEAD', 'ADMIN', 'SUPER_ADMIN'];
const json = (value: unknown): Prisma.InputJsonValue => JSON.parse(JSON.stringify(value, (_, item) => typeof item === 'bigint' ? item.toString() : item));
export function normalizeVendorEmail(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const at = normalizedEmail.lastIndexOf('@');
  if (at <= 0 || at === normalizedEmail.length - 1 || normalizedEmail.includes('\0') || normalizedEmail.length > 320) throw new Error('Invalid vendor email.');
  return { normalizedEmail, emailDomain: normalizedEmail.slice(at + 1) };
}
export function graphMessageDedupKey(mailboxId: string, messageId: string) {
  if (!mailboxId || !messageId || mailboxId.includes('\0') || messageId.includes('\0')) throw new Error('Mailbox and exact Graph message identity are required.');
  return createHash('sha256').update(['MICROSOFT_GRAPH', mailboxId, messageId].join('\0')).digest('hex');
}
export function createVendorService(deps: VendorServiceDependencies) {
  const db = deps.database;
  async function actor(internal = true, administratorsOnly = false) {
    const current = await deps.resolveActor();
    const user = await db.user.findFirst({ where: { id: current.userId, isActive: true, deletedAt: null }, select: { userRoles: { where: { endedAt: null }, select: { role: { select: { code: true } } } } } });
    const roles = user?.userRoles.map(item => item.role.code) || [];
    const allowed = internal ? (administratorsOnly ? ['ADMIN', 'SUPER_ADMIN'] : internalRoles) : ['VENDOR'];
    if (current.audience !== (internal ? 'INTERNAL' : 'VENDOR') || !roles.some(role => allowed.includes(role))) throw new Error('Vendor operation forbidden.');
    return current;
  }
  async function audit(tx: Prisma.TransactionClient, who: VendorActor, action: string, entity: string, id: bigint, before: unknown, after: unknown) {
    await tx.auditLog.create({ data: { actorUserId: who.userId, action, entityName: entity, entityId: id, oldValues: before == null ? undefined : json(before), newValues: after == null ? undefined : json(after) } });
  }
  async function matchVendor(sender: string) {
    const email = normalizeVendorEmail(sender);
    const exact = await db.vendorContact.findMany({ where: { normalizedEmail: email.normalizedEmail, isActive: true, vendor: { deletedAt: null } }, select: { vendorId: true } });
    const exactIds = [...new Set(exact.map(contact => contact.vendorId))];
    if (exactIds.length === 1) return { vendorId: exactIds[0], method: 'EXACT_EMAIL' as const };
    if (exactIds.length > 1) return null;
    const domain = await db.vendorContact.findMany({ where: { emailDomain: email.emailDomain, isActive: true, allowDomainMatching: true, vendor: { deletedAt: null } }, select: { vendorId: true } });
    const ids = [...new Set(domain.map(contact => contact.vendorId))];
    return ids.length === 1 ? { vendorId: ids[0], method: 'DOMAIN' as const } : null;
  }
  async function matchRequirement(email: { mailboxId: string; conversationId?: string; subject: string; bodyText?: string }, vendorId?: bigint) {
    if (!vendorId) return null;
    let ids: bigint[] = []; let method: 'THREAD' | 'REQUIREMENT_CODE' | 'CONTENT' = 'THREAD';
    if (email.conversationId) {
      const rows = await db.$queryRaw<{ requirementId: bigint }[]>`SELECT DISTINCT requirement_id AS requirementId FROM communication_logs WHERE provider = 'MICROSOFT_GRAPH' AND CAST(graph_mailbox_id AS BINARY) = CAST(${email.mailboxId} AS BINARY) AND CAST(conversation_id AS BINARY) = CAST(${email.conversationId} AS BINARY) AND requirement_id IS NOT NULL`;
      ids = rows.map(row => row.requirementId);
      if (ids.length > 1) return null; // Ambiguous threads require manual review.
    }
    if (!ids.length) {
      method = 'REQUIREMENT_CODE';
      const codes = [...new Set(`${email.subject}\n${email.bodyText || ''}`.toUpperCase().match(/\bREQ-\d{4}-\d{2}-\d{2}-\d{6,}\b/g) || [])];
      if (codes.length > 1) return null;
      if (codes.length) ids = (await db.requirement.findMany({ where: { requirementCode: { in: codes }, deletedAt: null }, select: { id: true } })).map(row => row.id);
    }
    if (!ids.length && deps.contentRequirementMatcher) { method = 'CONTENT'; ids = [...new Set(await deps.contentRequirementMatcher(email))]; }
    if (ids.length !== 1) return null;
    const shares = await db.vendorRequirementShare.findMany({ where: { vendorId, requirementId: ids[0], shareStatus: 'SHARED' }, select: { id: true } });
    return { requirementId: ids[0], method, shareId: shares.length === 1 ? shares[0].id : null };
  }
  return {
    async createVendor(input: { vendorCode: string; vendorName: string; notes?: string }) {
      const who = await actor(true, true); await deps.assertScope({ actor: who, action: 'VENDOR_CREATE' });
      return db.$transaction(async tx => { const vendor = await tx.vendor.create({ data: { vendorCode: input.vendorCode, vendorName: input.vendorName, notes: input.notes } }); await audit(tx, who, 'VENDOR_CREATE', 'vendors', vendor.id, null, vendor); return vendor; });
    },
    async setAccountStatus(vendorId: bigint, accountStatus: VendorAccountStatus) {
      const who = await actor(true, true); await deps.assertScope({ actor: who, action: 'VENDOR_STATUS', vendorId });
      return db.$transaction(async tx => { const old = await tx.vendor.findUniqueOrThrow({ where: { id: vendorId } }); const vendor = await tx.vendor.update({ where: { id: vendorId }, data: { accountStatus } }); await audit(tx, who, 'VENDOR_STATUS', 'vendors', vendorId, old, vendor); return vendor; });
    },
    async softDeleteVendor(vendorId: bigint) {
      const who = await actor(true, true); await deps.assertScope({ actor: who, action: 'VENDOR_DELETE', vendorId });
      return db.$transaction(async tx => { const old = await tx.vendor.findUniqueOrThrow({ where: { id: vendorId } }); const vendor = await tx.vendor.update({ where: { id: vendorId }, data: { deletedAt: new Date() } }); await audit(tx, who, 'VENDOR_DELETE', 'vendors', vendorId, old, vendor); return vendor; });
    },
    async addPortalUser(vendorId: bigint, userId: bigint, isPrimaryContact = false) {
      const who = await actor(true, true); await deps.assertScope({ actor: who, action: 'VENDOR_USER_ADD', vendorId });
      return db.$transaction(async tx => {
        const user = await tx.user.findFirst({ where: { id: userId, deletedAt: null, isActive: true, userRoles: { some: { endedAt: null, role: { code: 'VENDOR' } } } } });
        if (!user) throw new Error('Portal user must have an active global VENDOR role.');
        const mapping = await tx.vendorUser.create({ data: { vendorId, userId, isPrimaryContact } });
        await audit(tx, who, 'VENDOR_USER_ADD', 'vendor_users', mapping.id, null, mapping); return mapping;
      });
    },
    async registerContact(input: { vendorId: bigint; contactName: string; email: string; phone?: string; isPrimary?: boolean; allowDomainMatching?: boolean }) {
      const who = await actor(true, true); await deps.assertScope({ actor: who, action: 'VENDOR_CONTACT_REGISTER', vendorId: input.vendorId });
      const normalized = normalizeVendorEmail(input.email);
      return db.$transaction(async tx => {
        const existing = await tx.vendorContact.findFirst({ where: { normalizedEmail: normalized.normalizedEmail, isActive: true } });
        if (existing) { if (existing.vendorId !== input.vendorId) throw new Error('Email already belongs to another active vendor contact.'); return existing; }
        const contact = await tx.vendorContact.create({ data: { vendorId: input.vendorId, contactName: input.contactName, email: input.email.trim(), phone: input.phone, isPrimary: input.isPrimary, allowDomainMatching: input.allowDomainMatching, ...normalized } });
        await audit(tx, who, 'VENDOR_CONTACT_REGISTER', 'vendor_contacts', contact.id, null, contact); return contact;
      });
    },
    async configureContact(contactId: bigint, options: { isActive?: boolean; allowDomainMatching?: boolean }) {
      const who = await actor(true, true); const contact = await db.vendorContact.findUniqueOrThrow({ where: { id: contactId } });
      await deps.assertScope({ actor: who, action: 'VENDOR_CONTACT_CONFIGURE', vendorId: contact.vendorId });
      return db.$transaction(async tx => { const updated = await tx.vendorContact.update({ where: { id: contactId }, data: { isActive: options.isActive, allowDomainMatching: options.allowDomainMatching } }); await audit(tx, who, 'VENDOR_CONTACT_CONFIGURE', 'vendor_contacts', contactId, contact, updated); return updated; });
    },
    async shareRequirement(vendorId: bigint, requirementId: bigint) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_REQUIREMENT_SHARE', vendorId, requirementId });
      return db.$transaction(async tx => {
        const vendor = await tx.vendor.findFirst({ where: { id: vendorId, accountStatus: 'ACTIVE', deletedAt: null } });
        if (!vendor) throw new Error('Vendor is unavailable for new sharing.');
        const share = await tx.vendorRequirementShare.create({ data: { vendorId, requirementId, sharedById: who.userId } });
        await audit(tx, who, 'VENDOR_REQUIREMENT_SHARE', 'vendor_requirement_shares', share.id, null, share); return share;
      });
    },
    async withdrawShare(shareId: bigint, notes?: string) {
      const who = await actor(); const share = await db.vendorRequirementShare.findUniqueOrThrow({ where: { id: shareId } });
      await deps.assertScope({ actor: who, action: 'VENDOR_SHARE_WITHDRAW', vendorId: share.vendorId, requirementId: share.requirementId });
      return db.$transaction(async tx => { const changed = await tx.vendorRequirementShare.update({ where: { id: shareId, shareStatus: 'SHARED' }, data: { shareStatus: 'WITHDRAWN', withdrawnById: who.userId, withdrawnAt: new Date(), notes } }); await audit(tx, who, 'VENDOR_SHARE_WITHDRAW', 'vendor_requirement_shares', shareId, share, changed); return changed; });
    },
    async getOwnSharedRequirements() {
      const who = await actor(false);
      const mapping = await db.vendorUser.findFirst({ where: { userId: who.userId, isActive: true, vendor: { accountStatus: 'ACTIVE', deletedAt: null } }, select: { vendorId: true } });
      if (!mapping) throw new Error('Vendor portal is disabled.');
      return db.vendorRequirementShare.findMany({ where: { vendorId: mapping.vendorId, shareStatus: 'SHARED', requirement: { deletedAt: null } }, select: { id: true, sharedAt: true, requirement: { select: { id: true, requirementCode: true, title: true, jobDescriptionRaw: true, location: true, workMode: true, minExperienceYears: true, maxExperienceYears: true, skills: { select: { classification: true, skill: { select: { name: true } } } } } } }, orderBy: { sharedAt: 'desc' } });
    },
    async identifyVendor(sender: string) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_EMAIL_MATCH' }); return matchVendor(sender);
    },
    // Graph transport remains an adapter: callers pass the original message and
    // storage metadata. Legacy communication rows are never backfilled or merged.
    async recordIncomingEmail(input: { mailboxId: string; messageId: string; conversationId?: string; sender: string; subject: string; receivedAt: Date; bodyText?: string; bodyHtml?: string; attachments?: { fileName: string; storageKey: string; mimeType: string; fileSizeBytes: bigint }[] }) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_EMAIL_INGEST' });
      const key = graphMessageDedupKey(input.mailboxId, input.messageId);
      const vendor = await matchVendor(input.sender);
      const requirement = await matchRequirement(input, vendor?.vendorId);
      try { return await db.$transaction(async tx => {
        // Native upsert + response unique key makes Graph retries idempotent.
        const communication = await tx.communication.upsert({ where: { graphMessageDedupKey: key }, update: {}, create: {
          direction: 'INBOUND', channel: 'EMAIL', provider: 'MICROSOFT_GRAPH', graphMailboxId: input.mailboxId, graphMessageDedupKey: key,
          messageId: input.messageId, conversationId: input.conversationId, sender: input.sender, subject: input.subject, receivedAt: input.receivedAt,
          bodyText: input.bodyText, bodyHtml: input.bodyHtml, hasAttachments: !!input.attachments?.length,
          attachments: input.attachments ? { create: input.attachments.map(file => ({ fileName: file.fileName, storageKey: file.storageKey, mimeType: file.mimeType, fileSizeBytes: file.fileSizeBytes, uploadedById: who.userId })) } : undefined,
        } });
        return tx.vendorResponseRecord.upsert({ where: { communicationLogId: communication.id }, update: {}, create: { communicationLogId: communication.id, vendorId: vendor?.vendorId, vendorMatchMethod: vendor?.method, matchedRequirementId: requirement?.requirementId, requirementMatchMethod: requirement?.method, vendorRequirementShareId: requirement?.shareId, senderEmail: input.sender, emailSubject: input.subject, receivedAt: input.receivedAt, processingStatus: vendor && requirement?.shareId ? 'RECEIVED' : 'REVIEW_REQUIRED' } });
      }); } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          const existing = await db.communication.findUnique({ where: { graphMessageDedupKey: key }, select: { vendorResponse: true } });
          if (existing?.vendorResponse) return existing.vendorResponse;
        }
        throw error;
      }
    },
    async resolveResponse(input: { responseId: bigint; vendorId: bigint; requirementId: bigint; shareId?: bigint }) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_RESPONSE_RESOLVE', responseId: input.responseId, vendorId: input.vendorId, requirementId: input.requirementId });
      return db.$transaction(async tx => {
        if (input.shareId) { const share = await tx.vendorRequirementShare.findUniqueOrThrow({ where: { id: input.shareId } }); if (share.vendorId !== input.vendorId || share.requirementId !== input.requirementId) throw new Error('Share does not match the vendor and requirement.'); }
        const old = await tx.vendorResponseRecord.findUniqueOrThrow({ where: { id: input.responseId } });
        const response = await tx.vendorResponseRecord.update({ where: { id: input.responseId }, data: { vendorId: input.vendorId, matchedRequirementId: input.requirementId, vendorRequirementShareId: input.shareId ?? null, vendorMatchMethod: 'MANUAL', requirementMatchMethod: 'MANUAL', processingStatus: 'RECEIVED' } });
        await audit(tx, who, 'VENDOR_RESPONSE_RESOLVE', 'vendor_response_records', response.id, old, response); return response;
      });
    },
    async appendExtraction(input: { responseId: bigint; version: number; extractedData: Prisma.InputJsonValue; status: VendorExtractionStatus; aiModel?: string; promptVersion?: string }) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_AI_APPEND', responseId: input.responseId });
      return db.vendorAiExtraction.create({ data: { vendorResponseRecordId: input.responseId, extractionVersion: input.version, extractedData: input.extractedData, processingStatus: input.status, aiModel: input.aiModel, promptVersion: input.promptVersion, processedAt: input.status === 'PENDING' ? null : new Date() } });
    },
    async addCandidateSource(input: { responseId: bigint; name?: string; email?: string; phone?: string }) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_SOURCE_CAPTURE', responseId: input.responseId });
      // Deliberately no approved profile/resume/submission writes from extraction.
      return db.vendorCandidateSource.create({ data: { vendorResponseRecordId: input.responseId, candidateNameExtracted: input.name, candidateEmailExtracted: input.email, candidatePhoneExtracted: input.phone } });
    },
    async listCandidateSources(responseId: bigint) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_SOURCE_REVIEW', responseId });
      return db.vendorCandidateSource.findMany({ where: { vendorResponseRecordId: responseId }, orderBy: { createdAt: 'asc' } });
    },
    async getResponseDetails(responseId: bigint) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_RESPONSE_READ', responseId });
      return db.vendorResponseRecord.findUniqueOrThrow({ where: { id: responseId }, include: { candidateSources: true, extractions: { orderBy: { extractionVersion: 'desc' } }, communication: { include: { attachments: true, recipients: true } } } });
    },
    async reviewCandidate(input: { sourceId: bigint; decision: Exclude<VendorCandidateReviewStatus, 'PENDING' | 'APPROVED_NEW'>; candidateId?: bigint; resumeVersionId?: bigint; reason?: string; notes?: string }) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_SOURCE_REVIEW', sourceId: input.sourceId });
      if (input.decision === 'REJECTED' && !input.reason?.trim()) throw new Error('Rejection reason is required.');
      if (input.decision === 'LINKED_EXISTING' && !input.candidateId) throw new Error('Select the existing candidate explicitly.');
      if (input.decision !== 'LINKED_EXISTING' && (input.candidateId || input.resumeVersionId)) throw new Error('Candidate linking requires explicit approval.');
      return db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM vendor_candidate_sources WHERE id = ${input.sourceId} FOR UPDATE`;
        const old = await tx.vendorCandidateSource.findUniqueOrThrow({ where: { id: input.sourceId } });
        if (input.resumeVersionId && !await tx.candidateResume.findFirst({ where: { id: input.resumeVersionId, candidateId: input.candidateId } })) throw new Error('Resume does not belong to selected candidate.');
        const source = await tx.vendorCandidateSource.update({ where: { id: input.sourceId }, data: { reviewStatus: input.decision, candidateId: input.candidateId, resumeVersionId: input.resumeVersionId, rejectionReason: input.reason, reviewNotes: input.notes, reviewedById: who.userId, reviewedAt: new Date() } });
        await audit(tx, who, 'VENDOR_SOURCE_REVIEW', 'vendor_candidate_sources', source.id, old, source); return source;
      });
    },
    async approveNewCandidate(sourceId: bigint, profile: { candidateCode: string; firstName: string; lastName: string; email: string; phone: string }) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_SOURCE_APPROVE_NEW', sourceId });
      return db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM vendor_candidate_sources WHERE id = ${sourceId} FOR UPDATE`;
        const source = await tx.vendorCandidateSource.findUniqueOrThrow({ where: { id: sourceId } });
        if (source.candidateId) throw new Error('A candidate is already linked; review explicitly instead of creating another.');
        const candidate = await tx.candidate.create({ data: { candidateCode: profile.candidateCode, firstName: profile.firstName, lastName: profile.lastName, email: profile.email, phone: profile.phone, createdById: who.userId } });
        const approved = await tx.vendorCandidateSource.update({ where: { id: sourceId }, data: { candidateId: candidate.id, reviewStatus: 'APPROVED_NEW', reviewedById: who.userId, reviewedAt: new Date() } });
        await audit(tx, who, 'VENDOR_CANDIDATE_CREATE', 'candidate_profiles', candidate.id, null, candidate);
        await audit(tx, who, 'VENDOR_SOURCE_APPROVE_NEW', 'vendor_candidate_sources', sourceId, source, approved); return approved;
      });
    },
    async attributeSubmission(submissionId: bigint, sourceId: bigint) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_SUBMISSION_ATTRIBUTE', submissionId, sourceId });
      return db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM submissions WHERE id = ${submissionId} FOR UPDATE`;
        await tx.$queryRaw`SELECT id FROM vendor_candidate_sources WHERE id = ${sourceId} FOR UPDATE`;
        const source = await tx.vendorCandidateSource.findUniqueOrThrow({ where: { id: sourceId } });
        if (!source.candidateId || !['APPROVED_NEW', 'LINKED_EXISTING'].includes(source.reviewStatus)) throw new Error('Explicitly select an approved or linked source.');
        const old = await tx.submission.findUniqueOrThrow({ where: { id: submissionId } });
        if (old.candidateId !== source.candidateId) throw new Error('Source belongs to a different candidate.');
        const submission = await tx.submission.update({ where: { id: submissionId }, data: { vendorCandidateSourceId: sourceId } });
        await audit(tx, who, 'VENDOR_SUBMISSION_ATTRIBUTE', 'submissions', submissionId, old, submission); return submission;
      });
    },
    async performance(vendorId: bigint) {
      const who = await actor(); await deps.assertScope({ actor: who, action: 'VENDOR_PERFORMANCE_READ', vendorId });
      const scope = await deps.reportingScope(who);
      const attributed = { vendorCandidateSource: { response: { vendorId } } };
      const [requirementsShared, candidateResponsesReceived, candidatesApproved, candidatesSubmittedToClients, candidatesSelected, candidatesJoined] = await db.$transaction([
        db.vendorRequirementShare.count({ where: { AND: [scope.shares, { vendorId }] } }),
        db.vendorResponseRecord.count({ where: { AND: [scope.responses, { vendorId }] } }),
        db.vendorCandidateSource.count({ where: { AND: [scope.sources, { response: { vendorId }, reviewStatus: { in: ['APPROVED_NEW', 'LINKED_EXISTING'] } }] } }),
        db.submission.count({ where: { AND: [scope.submissions, attributed, { OR: [{ submittedToClientAt: { not: null } }, { status: 'SUBMITTED_TO_CLIENT' }, { statusHistory: { some: { toStatus: 'SUBMITTED_TO_CLIENT' } } }] }] } }),
        db.submission.count({ where: { AND: [scope.submissions, attributed, { OR: [{ status: 'SELECTED' }, { statusHistory: { some: { toStatus: 'SELECTED' } } }] }] } }),
        db.submission.count({ where: { AND: [scope.submissions, attributed, { OR: [{ status: 'JOINED' }, { statusHistory: { some: { toStatus: 'JOINED' } } }] }] } }),
      ]);
      return { requirementsShared, candidateResponsesReceived, candidatesApproved, candidatesSubmittedToClients, candidatesSelected, candidatesJoined };
    },
  };
}
