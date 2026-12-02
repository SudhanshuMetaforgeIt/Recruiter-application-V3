// Verified V2 history -> native tables. Direct DB writes bypass all workflow side effects.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { PrismaClient } from '@prisma/client';
const states = { 'Submitted': 'LEGACY_SUBMITTED', 'Submitted to Lead': 'SUBMITTED_TO_LEAD', 'Submitted to Client': 'SUBMITTED_TO_CLIENT', 'Interview Scheduled': 'INTERVIEW_L1', 'Offered': 'LEGACY_OFFERED', 'Rejected': 'LEGACY_REJECTED' };
export async function migrateWorkflow(db, { source, mappings, sourceHash, apply = false }) {
 const fallback = await db.user.findUniqueOrThrow({ where: { email: 'v2-migration@migration.invalid' } });
 const mapped = (collection, id) => mappings[collection]?.[id]?.id;
 const report = { sourceHash, submissions: 0, interviews: 0, feedback: 0, histories: 0, alreadyMigrated: 0, unresolved: [], sideEffects: 0, mode: apply ? 'apply' : 'dry-run' };
 const execute = async tx => {
  for (const s of source.submissions) {
   if (s.deletedAt) continue;
   const requirementId = mapped('requirements', s.requirementId), recruiterId = mapped('users', s.recruiterId), candidateId = mapped('candidates', s.candidateId);
   if (!requirementId || !recruiterId || !candidateId) { report.unresolved.push({ sourceId: s._id, reason: 'UNRESOLVED_PARENT', missing: [!requirementId && 'requirement', !recruiterId && 'recruiter', !candidateId && 'candidate'].filter(Boolean) }); continue; }
   assert.ok(await tx.legacyV2DeferredRecord.findFirst({ where: { sourceCollection: 'submissions', sourceObjectId: s._id, sourceArchiveHash: sourceHash } }), 'Source submission is not in the verified archive');
   const status = states[s.stage]; if (!status) { report.unresolved.push({ sourceId: s._id, reason: 'UNMAPPED_STAGE' }); continue; }
   const existing = await tx.submission.findUnique({ where: { legacySourceId: s._id } });
   if (existing) { assert.equal(existing.origin, 'V2'); assert.equal(existing.legacySourceHash, sourceHash); assert.equal(existing.requirementId, BigInt(requirementId)); assert.equal(existing.candidateId, BigInt(candidateId)); assert.equal(existing.recruiterId, BigInt(recruiterId)); assert.equal(existing.status, status); assert.equal(existing.resumeId, null); report.alreadyMigrated++; continue; }
   if (await tx.submission.findUnique({ where: { uq_submission_requirement_candidate: { requirementId: BigInt(requirementId), candidateId: BigInt(candidateId) } } })) { report.unresolved.push({ sourceId: s._id, reason: 'EXISTING_NATIVE_SUBMISSION_CONFLICT' }); continue; }
   const rounds = source.interviews.filter(i => i.submissionId === s._id && !i.deletedAt).sort((a,b) => a.dateTime.localeCompare(b.dateTime) || a._id.localeCompare(b._id));
   const histories = source.submission_histories.filter(h => h.submissionId === s._id);
   report.submissions++; report.interviews += rounds.length; report.histories += histories.filter(h => states[h.newStage]).length;
   report.feedback += rounds.reduce((n, i) => n + source.interview_feedbacks.filter(f => f.interviewId === i._id && ['Passed', 'Rejected', 'Hold'].includes(f.recommendation)).length, 0);
   if (!apply) continue;
   const submission = await tx.submission.create({ data: { requirementId: BigInt(requirementId), recruiterId: BigInt(recruiterId), candidateId: BigInt(candidateId), resumeId: null, status, origin: 'V2', legacySourceId: s._id, legacySourceHash: sourceHash, legacyStage: s.stage, historicalReadOnly: true, submittedToClientAt: s.clientForwardedAt ? new Date(s.clientForwardedAt) : null, createdAt: new Date(s.submittedAt || s.createdAt), updatedAt: new Date(s.updatedAt || s.createdAt), legacyMetadata: { source: s, historicalResume: 'UNKNOWN', snapshot: 'NOT_AVAILABLE_IN_SOURCE', archiveHash: sourceHash } } });
   for (const h of histories) if (states[h.newStage]) await tx.submissionStatusHistory.create({ data: { submissionId: submission.id, fromStatus: states[h.previousStage] ?? null, toStatus: states[h.newStage], changedById: BigInt(mapped('users', h.performedBy) || fallback.id), changedAt: new Date(h.createdAt), notes: h.notes ?? null, legacySourceId: h._id, legacyMetadata: { source: h, archiveHash: sourceHash, actorKnown: !!mapped('users', h.performedBy) } } });
   for (const [index, i] of rounds.entries()) {
    const feedbacks = source.interview_feedbacks.filter(f => f.interviewId === i._id).sort((a,b) => a.createdAt.localeCompare(b.createdAt));
    const latest = feedbacks.at(-1);
    const outcome = { Passed: 'PASS', Rejected: 'FAIL', Hold: 'HOLD' }[latest?.recommendation];
    const roundType = /final/i.test(i.round) ? 'FINAL' : /l2|second/i.test(i.round) ? 'L2' : 'L1';
    const status = outcome || (i.status === 'Completed' ? 'COMPLETED_FEEDBACK_PENDING' : i.status === 'Scheduled' ? 'SCHEDULED' : null); assert.ok(status, 'Unknown interview status');
    const round = await tx.interviewRound.create({ data: { submissionId: submission.id, roundNumber: index + 1, roundType, status, isActive: index === rounds.length - 1, scheduledAt: new Date(i.dateTime), durationMinutes: i.durationMinutes ?? null, meetingLink: i.meetingUrl?.length <= 500 ? i.meetingUrl : null, interviewerNames: i.interviewerName?.length <= 255 ? i.interviewerName : null, interviewerEmails: i.interviewerEmail?.length <= 500 ? i.interviewerEmail : null, scheduledById: fallback.id, createdAt: new Date(i.createdAt), updatedAt: new Date(i.updatedAt || i.createdAt), legacySourceId: i._id, legacyMetadata: { source: i, archiveHash: sourceHash, schedulingActor: 'UNKNOWN' } } });
    for (const [j, f] of feedbacks.entries()) { const feedbackOutcome = { Passed: 'PASS', Rejected: 'FAIL', Hold: 'HOLD' }[f.recommendation]; if (!feedbackOutcome) continue;
     await tx.interviewFeedback.create({ data: { roundId: round.id, outcome: feedbackOutcome, notes: f.comments ?? null, score: f.overallScore >= 0 && f.overallScore <= 99.99 ? f.overallScore : null, isCurrent: j === feedbacks.length - 1, recordedById: fallback.id, recordedAt: new Date(f.createdAt), legacySourceId: f._id, legacyMetadata: { source: f, archiveHash: sourceHash, recordingActor: 'UNKNOWN' } } });
    }
   }
  }
 };
 if (apply) await db.$transaction(execute, { timeout: 120000, isolationLevel: 'Serializable' }); else await execute(db);
 return report;
}
async function main() {
 createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
 const root = join(homedir(), '.codex/backups/mra-v3/v2-import-source'), read = name => JSON.parse(readFileSync(join(root, name), 'utf8'));
 const digest = bytes => createHash('sha256').update(bytes).digest('hex');
 const manifest = read('manifest.json'), planBytes = readFileSync(join(root, 'import-plan.json'));
 assert.equal(digest(planBytes), readFileSync(join(root, 'import-plan.sha256'), 'utf8').trim()); const plan = JSON.parse(planBytes); assert.equal(plan.sourceSha256, manifest.archiveSha256);
 const source = {}; for (const name of ['submissions', 'interviews', 'submission_histories', 'interview_feedbacks']) { const bytes = readFileSync(join(root, name + '.json')); assert.equal(digest(bytes), manifest.collections[name].sha256); source[name] = JSON.parse(bytes); }
 const apply = process.argv.includes('--apply');
 const backup = JSON.parse(readFileSync(new URL('../../../docs/database/v2-workflow-recovery-backup-verification.json', import.meta.url), 'utf8')); assert.equal(backup.recoveredSuccessfully, true); assert.equal(digest(readFileSync(backup.backupPath)), backup.sha256);
 assert.equal(decodeURIComponent(new URL(process.env.DATABASE_URL).pathname.slice(1)), 'mra_v3');
 const db = new PrismaClient();
 try {
  const recovered = await db.auditLog.findFirst({ where: { action: 'V2_CANDIDATE_RECOVERY_COMPLETED' }, select: { details: true } });
  if (recovered) { assert.equal(recovered.details.sourceArchiveSha256, manifest.archiveSha256); for (const row of recovered.details.mapping) { assert.ok(await db.candidate.findUnique({ where: { id: BigInt(row.candidateId) } })); if (!plan.mappings.candidates[row.sourceObjectId]) plan.mappings.candidates[row.sourceObjectId] = { model: 'candidate', id: row.candidateId }; } }
  const report = await migrateWorkflow(db, { source, mappings: plan.mappings, sourceHash: manifest.archiveSha256, apply }); console.log(JSON.stringify({ ...report, unresolved: report.unresolved.length }));
  const privatePath = join(homedir(), '.codex/backups/mra-v3', 'v2-native-workflow-' + (apply ? 'execution' : 'plan') + '.json'); writeFileSync(privatePath, JSON.stringify(report, null, 2) + '\n');
  if (apply) writeFileSync(new URL('../../../docs/database/v2-native-workflow-verification.json', import.meta.url), JSON.stringify({ ...report, unresolved: report.unresolved.length, privateExceptionReport: privatePath }, null, 2) + '\n');
 } finally { await db.$disconnect(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
