import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import { createVendorService, graphMessageDedupKey } from '../modules/vendors/server/service.ts';
const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const url = new URL(process.env.DATABASE_URL || '');
assert.equal(decodeURIComponent(url.pathname.slice(1)), 'mra_v3');
const name = `mra_v3_vendor_verify_${randomBytes(8).toString('hex')}`;
assert.match(name, /^mra_v3_vendor_verify_[a-f0-9]{16}$/);
const temporaryUrl = new URL(url); temporaryUrl.pathname = `/${name}`;
const admin = new PrismaClient();
const db = new PrismaClient({ datasources: { db: { url: temporaryUrl.toString() } } });
let created = false; let tests = 0;
async function rejects(label, fn, codes) {
  await assert.rejects(fn, error => !codes || codes.includes(error.code) || (codes.includes('CHECK') && /check constraint[^\n]*violated|code: ["']?3819/i.test(error.message)));
  tests++; console.log(`PASS: ${label}`);
}
try {
  await admin.$executeRawUnsafe(`CREATE DATABASE \`${name}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`); created = true;
  const migrate = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: temporaryUrl.toString() }, encoding: 'utf8', windowsHide: true });
  if (migrate.status !== 0) {
    // SQL errors are safe diagnostics; strip connection secrets first.
    let text = `${migrate.stdout || ''}\n${migrate.stderr || ''}`;
    for (const secret of [temporaryUrl.toString(), url.password, decodeURIComponent(url.password)]) if (secret) text = text.replaceAll(secret, '[redacted]');
    console.error(text); throw new Error('Migration replay failed.');
  }
  console.log('PASS: baseline and additive Vendor migration replayed successfully');
  const userData = email => ({ email, passwordHash: 'fixture-only', firstName: 'Test', lastName: 'User' });
  const operator = await db.user.create({ data: userData('admin@example.test') });
  const portal = await db.user.create({ data: userData('portal@example.test') });
  const recruiter = await db.user.create({ data: userData('recruiter@example.test') });
  for (const [userId, code] of [[operator.id, 'ADMIN'], [portal.id, 'VENDOR'], [recruiter.id, 'RECRUITER']]) {
    const role = await db.role.create({ data: { name: code, code } });
    await db.userRole.create({ data: { userId, roleId: role.id } });
  }
  let current = { userId: operator.id, audience: 'INTERNAL' };
  let scopeAllowed = true;
  const service = createVendorService({ database: db, resolveActor: async () => current, assertScope: async () => { if (!scopeAllowed) throw new Error('Denied data scope.'); }, reportingScope: async () => ({ shares: {}, responses: {}, sources: {}, submissions: {} }) });
  const vendor = await service.createVendor({ vendorCode: 'V-A', vendorName: 'Vendor A' });
  const other = await service.createVendor({ vendorCode: 'V-B', vendorName: 'Vendor B' });
  await service.addPortalUser(vendor.id, portal.id);
  await rejects('portal users cannot join multiple vendors', () => service.addPortalUser(other.id, portal.id), ['P2002']);
  await rejects('portal mappings require VENDOR global role', () => service.addPortalUser(vendor.id, recruiter.id));
  const originalContact = await service.registerContact({ vendorId: vendor.id, contactName: 'A', email: 'Contact@vendor.test', allowDomainMatching: false });
  await service.configureContact(originalContact.id, { allowDomainMatching: false, vendorId: other.id });
  assert.equal((await db.vendorContact.findUniqueOrThrow({ where: { id: originalContact.id } })).vendorId, vendor.id);
  console.log('PASS: contact configuration rejects mass-assignment of vendor ownership');
  await rejects('active contact cannot belong to another vendor', () => service.registerContact({ vendorId: other.id, contactName: 'B', email: 'contact@vendor.test' }));
  await rejects('active email uniqueness is enforced by MySQL', () => db.vendorContact.create({ data: { vendorId: other.id, contactName: 'Bypass', email: 'contact@vendor.test', normalizedEmail: 'contact@vendor.test', emailDomain: 'vendor.test' } }), ['P2002']);
  await db.vendorContact.createMany({ data: [1, 2].map(() => ({ vendorId: other.id, contactName: 'History', email: 'contact@vendor.test', normalizedEmail: 'contact@vendor.test', emailDomain: 'vendor.test', isActive: false })) });
  assert.equal((await service.identifyVendor('CONTACT@VENDOR.TEST')).vendorId, vendor.id);
  assert.equal(await service.identifyVendor('unknown@vendor.test'), null);
  await service.registerContact({ vendorId: vendor.id, contactName: 'Domain A', email: 'domain@vendor.test', allowDomainMatching: true });
  assert.equal((await service.identifyVendor('unknown@vendor.test')).method, 'DOMAIN');
  await service.registerContact({ vendorId: other.id, contactName: 'Domain B', email: 'other@vendor.test', allowDomainMatching: true });
  assert.equal(await service.identifyVendor('unknown@vendor.test'), null);
  assert.equal((await service.identifyVendor('contact@vendor.test')).vendorId, vendor.id);
  console.log('PASS: exact-email priority, opt-in domains and ambiguous-domain manual review');
  await rejects('normalization cannot be bypassed by direct SQL inserts', () => db.vendorContact.create({ data: { vendorId: other.id, contactName: 'Invalid', email: 'Bad@another.test', normalizedEmail: 'WRONG', emailDomain: 'another.test' } }), ['CHECK']);
  const client = await db.client.create({ data: { name: 'Client', createdById: operator.id } });
  const requirement = await db.requirement.create({ data: { requirementCode: 'REQ-2026-19-11-000100', clientId: client.id, title: 'Role', createdById: operator.id } });
  const share = await service.shareRequirement(vendor.id, requirement.id);
  await rejects('only one SHARED row per vendor/requirement', () => service.shareRequirement(vendor.id, requirement.id), ['P2002']);
  await service.withdrawShare(share.id);
  await service.shareRequirement(vendor.id, requirement.id);
  assert.equal(await db.vendorRequirementShare.count({ where: { vendorId: vendor.id } }), 2);
  current = { userId: portal.id, audience: 'VENDOR' };
  assert.equal((await service.getOwnSharedRequirements()).length, 1);
  for (const [label, action] of [
    ['performance', () => service.performance(vendor.id)],
    ['internal reviews', () => service.listCandidateSources(1n)],
    ['company management', () => service.createVendor({ vendorCode: 'FORBIDDEN', vendorName: 'Forbidden' })],
    ['AI details', () => service.appendExtraction({ responseId: 1n, version: 1, status: 'FAILED', extractedData: {} })],
    ['raw response details', () => service.getResponseDetails(1n)],
  ]) await rejects(`vendor portal cannot access ${label}`, action);
  current = { userId: operator.id, audience: 'INTERNAL' };
  await service.setAccountStatus(vendor.id, 'SUSPENDED');
  current = { userId: portal.id, audience: 'VENDOR' };
  await rejects('suspended company immediately loses portal access', () => service.getOwnSharedRequirements());
  current = { userId: operator.id, audience: 'INTERNAL' }; await service.setAccountStatus(vendor.id, 'ACTIVE');
  const email = { mailboxId: 'mailbox-A', messageId: 'GraphMessageA', sender: 'contact@vendor.test', subject: requirement.requirementCode, receivedAt: new Date(), bodyText: 'Original body', attachments: [{ fileName: 'resume.pdf', storageKey: 'private/fixture.pdf', mimeType: 'application/pdf', fileSizeBytes: 1n }] };
  const first = await service.recordIncomingEmail(email);
  const retry = await service.recordIncomingEmail({ ...email, bodyText: 'Must not overwrite' });
  assert.equal(first.id, retry.id);
  assert.equal(first.requirementMatchMethod, 'REQUIREMENT_CODE');
  assert.equal(first.processingStatus, 'RECEIVED');
  assert.equal(await db.communicationAttachment.count(), 1);
  assert.equal((await db.communication.findUniqueOrThrow({ where: { id: first.communicationLogId } })).bodyText, 'Original body');
  const anotherMailbox = await service.recordIncomingEmail({ ...email, mailboxId: 'mailbox-B', attachments: [] });
  assert.notEqual(anotherMailbox.id, first.id);
  const differentCase = await service.recordIncomingEmail({ ...email, messageId: 'graphmessagea', attachments: [] });
  assert.notEqual(differentCase.id, first.id);
  await db.communication.update({ where: { id: first.communicationLogId }, data: { requirementId: requirement.id, conversationId: 'ExactThreadA' } });
  const byThread = await service.recordIncomingEmail({ ...email, messageId: 'thread-reply', conversationId: 'ExactThreadA', subject: 'Unrelated subject without a code', attachments: [] });
  assert.equal(byThread.requirementMatchMethod, 'THREAD'); assert.equal(byThread.matchedRequirementId, requirement.id);
  const duplicates = await Promise.all([1, 2].map(() => service.recordIncomingEmail({ ...email, messageId: 'concurrent-message', attachments: [] })));
  assert.equal(duplicates[0].id, duplicates[1].id);
  console.log('PASS: mailbox-scoped, case-sensitive and concurrent Graph idempotency; attachments/bodies retained');
  const unmatched = await service.recordIncomingEmail({ ...email, messageId: 'unmatched', sender: 'nobody@unknown.test', subject: 'No known requirement', attachments: [] });
  assert.equal(unmatched.vendorId, null); assert.equal(unmatched.requirementMatchMethod, null); assert.equal(unmatched.processingStatus, 'REVIEW_REQUIRED');
  await rejects('Graph identity digest cannot be spoofed', () => db.communication.create({ data: { direction: 'INBOUND', sender: 'fake@test', subject: 'Fake', provider: 'MICROSOFT_GRAPH', messageId: 'id', graphMailboxId: 'box', graphMessageDedupKey: '0'.repeat(64) } }), ['CHECK']);
  assert.equal(graphMessageDedupKey('box', 'id').length, 64);
  const source = await service.addCandidateSource({ responseId: first.id, name: 'Candidate', email: 'candidate@example.test' });
  await service.addCandidateSource({ responseId: first.id, name: 'Second candidate' });
  await service.appendExtraction({ responseId: first.id, version: 1, status: 'FAILED', extractedData: { error: 'Fixture failure' } });
  await service.appendExtraction({ responseId: first.id, version: 2, status: 'SUCCESS', extractedData: { candidates: ['candidate'] } });
  await rejects('extraction versions are append-only and unique', () => service.appendExtraction({ responseId: first.id, version: 1, status: 'SUCCESS', extractedData: {} }), ['P2002']);
  assert.equal(await db.candidate.count(), 0);
  await rejects('internal rejection requires a reason', () => service.reviewCandidate({ sourceId: source.id, decision: 'REJECTED' }));
  await rejects('database rejection also requires a reason', () => db.vendorCandidateSource.update({ where: { id: source.id }, data: { reviewStatus: 'REJECTED' } }), ['CHECK']);
  await rejects('approval requires an approved candidate link', () => db.vendorCandidateSource.update({ where: { id: source.id }, data: { reviewStatus: 'LINKED_EXISTING' } }), ['CHECK']);
  await service.approveNewCandidate(source.id, { candidateCode: 'TEST-CANDIDATE', firstName: 'Test', lastName: 'Candidate', email: 'candidate@example.test', phone: '100' });
  const approved = await db.vendorCandidateSource.findUniqueOrThrow({ where: { id: source.id } });
  const existingSource = await service.addCandidateSource({ responseId: anotherMailbox.id, name: 'Same candidate' });
  await service.reviewCandidate({ sourceId: existingSource.id, decision: 'LINKED_EXISTING', candidateId: approved.candidateId });
  assert.equal(await db.candidate.count(), 1);
  const resume = await db.candidateResume.create({ data: { candidateId: approved.candidateId, fileName: 'resume.pdf', storageKey: 'private/resume-0', mimeType: 'application/pdf', fileSizeBytes: 1n, uploadedById: operator.id } });
  const submission = await db.submission.create({ data: { candidateId: approved.candidateId, requirementId: requirement.id, recruiterId: recruiter.id, resumeId: resume.id, status: 'SELECTED', submittedToClientAt: new Date() } });
  assert.equal(submission.vendorCandidateSourceId, null);
  await service.attributeSubmission(submission.id, source.id);
  const differentCandidate = await db.candidate.create({ data: { candidateCode: 'DIFFERENT', firstName: 'Other', lastName: 'Candidate', email: 'different@example.test', phone: '200', createdById: operator.id } });
  const differentResume = await db.candidateResume.create({ data: { candidateId: differentCandidate.id, fileName: 'other.pdf', storageKey: 'private/different', mimeType: 'application/pdf', fileSizeBytes: 1n, uploadedById: operator.id } });
  await rejects('source resume must belong to the linked candidate', () => db.vendorCandidateSource.update({ where: { id: source.id }, data: { resumeVersionId: differentResume.id } }), ['P2003']);
  await rejects('submission source must belong to its candidate', () => db.submission.create({ data: { candidateId: differentCandidate.id, requirementId: requirement.id, recruiterId: recruiter.id, resumeId: differentResume.id, vendorCandidateSourceId: source.id } }), ['P2003']);
  const metrics = await service.performance(vendor.id);
  assert.equal(metrics.requirementsShared, 2); assert.equal(metrics.candidatesApproved, 2); assert.equal(metrics.candidatesSubmittedToClients, 1); assert.equal(metrics.candidatesSelected, 1); assert.equal(metrics.candidatesJoined, 0);
  scopeAllowed = false;
  await rejects('internal data scope failures deny access', () => service.performance(vendor.id)); scopeAllowed = true;
  const limited = createVendorService({ database: db, resolveActor: async () => current, assertScope: async () => {}, reportingScope: async () => ({ shares: { id: -1n }, responses: { id: -1n }, sources: { id: -1n }, submissions: { id: -1n } }) });
  assert.ok(Object.values(await limited.performance(vendor.id)).every(value => value === 0));
  assert.ok(await db.auditLog.count() > 0);
  console.log(`PASS: ${tests} negative integrity/access tests; review, explicit attribution and six scoped metrics verified`);
} catch (error) {
  console.error(`Vendor verification failed: ${error.code || error.name}: ${error.message}`);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
  if (created) { await admin.$executeRawUnsafe(`DROP DATABASE \`${name}\``); console.log('Removed only the disposable Vendor verification database.'); }
  await admin.$disconnect();
}
