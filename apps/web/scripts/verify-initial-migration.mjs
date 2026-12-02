// Replays migrations and tests actual MySQL constraints in a database owned by
// this invocation. Never inserts test fixtures into mra_v3.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const raw = process.env.DATABASE_URL;
if (!raw) throw new Error('DATABASE_URL is required.');
const url = new URL(raw);
assert.equal(url.protocol, 'mysql:');
assert.equal(decodeURIComponent(url.pathname.slice(1)), 'mra_v3');
const temporaryName = `mra_v3_verify_${randomBytes(8).toString('hex')}`;
assert.match(temporaryName, /^mra_v3_verify_[a-f0-9]{16}$/);
const admin = new PrismaClient();
const temporaryUrl = new URL(url);
temporaryUrl.pathname = `/${temporaryName}`;
const db = new PrismaClient({ datasources: { db: { url: temporaryUrl.toString() } } });
let created = false;
let checks = 0;
async function rejects(label, action, expected) {
  await assert.rejects(action, error => {
    const code = String(error.code || '');
    const mysqlCheckFailure = expected.includes('P2004') && /check constraint[^\n]*violated|code: ["']?3819/i.test(String(error.message));
    assert.ok(expected.includes(code) || mysqlCheckFailure, `${label}: unexpected error ${code || error.name}: ${error.message}`);
    return true;
  });
  checks++;
  console.log(`PASS: ${label}`);
}
async function main() {
  await admin.$executeRawUnsafe(`CREATE DATABASE \`${temporaryName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`);
  created = true;
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: temporaryUrl.toString() }, encoding: 'utf8', windowsHide: true,
  });
  if (result.status !== 0) {
    // Migration errors contain SQL diagnostics; redact any connection secrets.
    let diagnostic = `${result.stdout || ''}\n${result.stderr || ''}`;
    for (const secret of [raw, temporaryUrl.toString(), url.password, decodeURIComponent(url.password)]) {
      if (secret) diagnostic = diagnostic.replaceAll(secret, '[redacted]');
    }
    console.error(diagnostic);
    throw new Error('Disposable migration replay failed. Destination was not migrated.');
  }
  console.log('PASS: migration deploy on disposable MySQL database');
  const user = await db.user.create({ data: { email: 'fixture@example.test', passwordHash: 'test-only', firstName: 'Test', lastName: 'User' } });
  const role = await db.role.create({ data: { code: 'RECRUITER', name: 'Recruiter' } });
  const team = await db.team.create({ data: { name: 'Fixture team' } });
  const client = await db.client.create({ data: { name: 'Fixture client', createdById: user.id } });
  const candidateData = { candidateCode: 'fixture-1', firstName: 'Test', lastName: 'Candidate', email: 'Candidate@example.test', phone: '100', createdById: user.id };
  const candidate = await db.candidate.create({ data: candidateData });
  await rejects('case-insensitive candidate email uniqueness', () => db.candidate.create({ data: { ...candidateData, candidateCode: 'fixture-2', email: 'candidate@example.test' } }), ['P2002']);
  const requirement = await db.requirement.create({ data: { requirementCode: 'REQ-2026-19-11-000001', title: 'Fixture', clientId: client.id, createdById: user.id } });
  const resumeData = { candidateId: candidate.id, fileName: 'fixture.pdf', storageKey: 'test-only/fixture.pdf', mimeType: 'application/pdf', fileSizeBytes: 1n, uploadedById: user.id };
  const resume = await db.candidateResume.create({ data: resumeData });
  assert.equal(resume.version, 0);
  await rejects('negative resume versions rejected', () => db.candidateResume.create({ data: { ...resumeData, storageKey: 'test-only/negative', version: -1 } }), ['P2004']);
  const subData = { candidateId: candidate.id, requirementId: requirement.id, recruiterId: user.id, resumeId: resume.id };
  const sub = await db.submission.create({ data: subData });
  await rejects('one submission per candidate/requirement', () => db.submission.create({ data: subData }), ['P2002']);
  await rejects('Lead rejection requires notes', () => db.submission.update({ where: { id: sub.id }, data: { status: 'LEAD_REJECTED' } }), ['P2004']);
  await rejects('negative resubmission count rejected', () => db.submission.update({ where: { id: sub.id }, data: { resubmissionCount: -1 } }), ['P2004']);
  const other = await db.candidate.create({ data: { ...candidateData, candidateCode: 'fixture-other', email: 'other@example.test' } });
  await rejects('submission resume must belong to candidate', () => db.submission.create({ data: { ...subData, candidateId: other.id } }), ['P2003']);
  const assignmentData = { requirementId: requirement.id, userId: user.id, assignedById: user.id };
  const assignment = await db.requirementAssignment.create({ data: assignmentData });
  await rejects('one active requirement assignment', () => db.requirementAssignment.create({ data: assignmentData }), ['P2002']);
  await db.requirementAssignment.update({ where: { id: assignment.id }, data: { status: 'UNASSIGNED', unassignedAt: new Date() } });
  await db.requirementAssignment.create({ data: assignmentData });
  await db.requirementAssignment.createMany({ data: [{ ...assignmentData, status: 'UNASSIGNED' }, { ...assignmentData, status: 'UNASSIGNED' }] });
  const raceRequirement = await db.requirement.create({ data: { requirementCode: 'REQ-2026-19-11-000002', title: 'Concurrent fixture', clientId: client.id, createdById: user.id } });
  const concurrent = await Promise.allSettled([1, 2].map(() => db.requirementAssignment.create({ data: { ...assignmentData, requirementId: raceRequirement.id } })));
  assert.equal(concurrent.filter(result => result.status === 'fulfilled').length, 1);
  assert.equal(concurrent.find(result => result.status === 'rejected').reason.code, 'P2002');
  console.log('PASS: concurrent active assignments admit exactly one winner');
  const roundData = { submissionId: sub.id, roundNumber: 1, roundType: 'FINAL', scheduledAt: new Date(), scheduledById: user.id };
  const round = await db.interviewRound.create({ data: roundData });
  await rejects('one active interview round', () => db.interviewRound.create({ data: { ...roundData, roundNumber: 2 } }), ['P2002']);
  await db.interviewRound.createMany({ data: [{ ...roundData, isActive: false }, { ...roundData, isActive: false }] });
  const feedbackData = { roundId: round.id, outcome: 'HOLD', recordedById: user.id };
  const feedback = await db.interviewFeedback.create({ data: feedbackData });
  await rejects('one current interview feedback', () => db.interviewFeedback.create({ data: feedbackData }), ['P2002']);
  await rejects('FAIL feedback requires notes', () => db.interviewFeedback.create({ data: { ...feedbackData, outcome: 'FAIL', isCurrent: false } }), ['P2004']);
  await db.interviewFeedback.update({ where: { id: feedback.id }, data: { isCurrent: false } });
  await db.interviewFeedback.create({ data: { ...feedbackData, outcome: 'PASS' } });
  await db.interviewFeedback.createMany({ data: [{ ...feedbackData, isCurrent: false }, { ...feedbackData, isCurrent: false }] });
  const offerData = { submissionId: sub.id, baseSalary: 100, totalCtc: 100, offeredDesignation: 'Fixture', validityDate: new Date('2026-12-01'), joiningDate: new Date('2026-12-15'), createdById: user.id };
  const offer = await db.offer.create({ data: offerData });
  await rejects('one current offer', () => db.offer.create({ data: { ...offerData, version: 2 } }), ['P2002']);
  await rejects('offer validity cannot exceed joining date', () => db.offer.update({ where: { id: offer.id }, data: { validityDate: new Date('2026-12-16') } }), ['P2004']);
  await rejects('offer decline requires reason', () => db.offer.update({ where: { id: offer.id }, data: { status: 'DECLINED' } }), ['P2004']);
  await rejects('joined offer requires actual joining date', () => db.offer.update({ where: { id: offer.id }, data: { status: 'JOINED' } }), ['P2004']);
  await db.offer.update({ where: { id: offer.id }, data: { isCurrent: false, status: 'REPLACED' } });
  await db.offer.create({ data: { ...offerData, version: 2 } });
  await db.offer.createMany({ data: [{ ...offerData, version: 3, isCurrent: false }, { ...offerData, version: 4, isCurrent: false }] });
  const userRoleData = { userId: user.id, roleId: role.id };
  await db.userRole.create({ data: userRoleData });
  await rejects('one active user-role assignment', () => db.userRole.create({ data: userRoleData }), ['P2002']);
  await db.userRole.createMany({ data: [{ ...userRoleData, endedAt: new Date() }, { ...userRoleData, endedAt: new Date() }] });
  const membership = { userId: user.id, teamId: team.id };
  await db.userTeam.create({ data: membership });
  await rejects('one active team membership', () => db.userTeam.create({ data: membership }), ['P2002']);
  await db.userTeam.createMany({ data: [{ ...membership, endedAt: new Date() }, { ...membership, endedAt: new Date() }] });
  const targetData = { scope: 'RECRUITER', startDate: new Date('2026-11-01'), endDate: new Date('2026-11-30'), assignedById: user.id };
  await rejects('target scope requires its foreign key', () => db.performanceTarget.create({ data: targetData }), ['P2004']);
  await rejects('target scope prohibits multiple foreign keys', () => db.performanceTarget.create({ data: { ...targetData, userId: user.id, teamId: team.id } }), ['P2004']);
  await db.performanceTarget.createMany({ data: [{ ...targetData, userId: user.id }, { ...targetData, scope: 'TEAM', teamId: team.id }, { ...targetData, scope: 'CLIENT', clientId: client.id }] });
  const notification = await db.notification.create({ data: { recipientUserId: user.id, title: 'Fixture', message: 'Fixture' } });
  const delivery = await db.notificationDelivery.create({ data: { notificationId: notification.id, channel: 'EMAIL' } });
  await db.notificationDelivery.create({ data: { notificationId: notification.id, channel: 'IN_APP', status: 'DELIVERED' } });
  await rejects('delivery count limited to five attempts', () => db.notificationDelivery.update({ where: { id: delivery.id }, data: { attemptsCount: 6 } }), ['P2004']);
  const attempt = { deliveryId: delivery.id, attemptNumber: 1, status: 'FAILED' };
  await db.notificationDeliveryAttempt.create({ data: attempt });
  await rejects('delivery attempt number unique', () => db.notificationDeliveryAttempt.create({ data: attempt }), ['P2002']);
  await rejects('sixth delivery attempt rejected', () => db.notificationDeliveryAttempt.create({ data: { ...attempt, attemptNumber: 6 } }), ['P2004']);
  await rejects('zero delivery attempt rejected', () => db.notificationDeliveryAttempt.create({ data: { ...attempt, attemptNumber: 0 } }), ['P2004']);
  await rejects('history prevents user hard deletion', () => db.user.delete({ where: { id: user.id } }), ['P2003']);
  console.log('PASS: multiple historical records, replacements and all three target scopes retained');
  const diff = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'diff', '--from-schema-datasource', 'prisma/schema.prisma', '--to-schema-datamodel', 'prisma/schema.prisma', '--exit-code'], { env: { ...process.env, DATABASE_URL: temporaryUrl.toString() }, encoding: 'utf8', windowsHide: true });
  assert.equal(diff.status, 0, `Unexpected modeled-schema drift: ${diff.stdout}`);
  console.log(`PASS: zero modeled-schema drift; ${checks} negative constraint checks and one concurrency test passed`);
} 
try {
  await main();
} catch (error) {
  console.error(`Verification failed: ${error.code || error.name}. ${error instanceof assert.AssertionError ? error.message : 'See preceding test/migration diagnostics.'}`);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
  if (created) {
    // Exact task-created random name, never a user-owned or target database.
    await admin.$executeRawUnsafe(`DROP DATABASE \`${temporaryName}\``);
    console.log('Removed the disposable verification database.');
  }
  await admin.$disconnect();
}
