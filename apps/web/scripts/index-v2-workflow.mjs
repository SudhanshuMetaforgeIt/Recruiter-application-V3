// Rebuildable read-only projections. Never creates operational submissions or resumes.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { PrismaClient } from '@prisma/client';
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const apply = process.argv.includes('--apply');
const staging = join(homedir(), '.codex/backups/mra-v3/v2-import-source');
const read = name => JSON.parse(readFileSync(join(staging, name), 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = read('manifest.json'), planBytes = readFileSync(join(staging, 'import-plan.json'));
assert.equal(hash(planBytes), readFileSync(join(staging, 'import-plan.sha256'), 'utf8').trim());
const plan = JSON.parse(planBytes); assert.equal(plan.sourceSha256, manifest.archiveSha256);
const source = {};
for (const collection of ['submissions', 'interviews', 'interview_feedbacks', 'submission_histories', 'offers']) {
 const bytes = readFileSync(join(staging, collection + '.json')); assert.equal(hash(bytes), manifest.collections[collection].sha256); source[collection] = JSON.parse(bytes);
}
const db = new PrismaClient();
try {
 assert.equal(decodeURIComponent(new URL(process.env.DATABASE_URL).pathname.slice(1)), 'mra_v3');
 const archived = new Map((await db.legacyV2DeferredRecord.findMany({ where: { sourceCollection: 'submissions', sourceArchiveHash: manifest.archiveSha256 }, select: { sourceObjectId: true } })).map(r => [r.sourceObjectId, true]));
 const mapped = (collection, id) => plan.mappings[collection]?.[id]?.id;
 const rows = [], unresolved = [];
 const existingRequirements = new Set((await db.requirement.findMany({ select: { id: true } })).map(r => String(r.id)));
 const existingUsers = new Set((await db.user.findMany({ select: { id: true } })).map(r => String(r.id)));
 const existingCandidates = new Set((await db.candidate.findMany({ select: { id: true } })).map(r => String(r.id)));
 const iso = value => new Date(value).toISOString();
 for (const s of source.submissions) {
  if (s.deletedAt) continue;
  assert.ok(archived.has(s._id), 'Submission missing from verified archive');
  const requirementId = mapped('requirements', s.requirementId), recruiterId = mapped('users', s.recruiterId), candidateId = mapped('candidates', s.candidateId);
  if (!existingRequirements.has(requirementId) || !existingUsers.has(recruiterId) || !existingCandidates.has(candidateId)) { unresolved.push(s._id); continue; }
  const rounds = source.interviews.filter(i => i.submissionId === s._id && !i.deletedAt).map(i => ({ id: i._id, code: i.interviewId, type: /final/i.test(i.round) ? 'FINAL' : /l2|second/i.test(i.round) ? 'L2' : /l1|first/i.test(i.round) ? 'L1' : i.round, status: i.status, date: iso(i.dateTime), duration: i.durationMinutes ?? null, meetingLink: i.meetingUrl ?? null, feedback: source.interview_feedbacks.filter(f => f.interviewId === i._id).map(f => ({ outcome: f.recommendation, notes: f.comments ?? null, date: iso(f.createdAt) })) }));
  const stages = source.submission_histories.filter(h => h.submissionId === s._id).map(h => ({ from: h.previousStage, to: h.newStage, date: iso(h.createdAt) }));
  // Explicit whitelist excludes financial terms and source storage paths.
  const offers = source.offers.filter(o => o.submissionId === s._id && !o.deletedAt).map(o => ({ id: o._id, code: o.offerId ?? null, status: o.status, designation: o.designation ?? null, joining: o.joiningDate ? iso(o.joiningDate) : null }));
  rows.push({ sourceObjectId: s._id, sourceArchiveHash: manifest.archiveSha256, requirementId: BigInt(requirementId), recruiterId: BigInt(recruiterId), candidateId: BigInt(candidateId), code: s.submissionId, stage: s.stage, submittedAt: new Date(s.submittedAt || s.createdAt), sourceUpdatedAt: new Date(s.updatedAt || s.createdAt), history: { version: 1, readOnly: true, resumeUnverified: true, stages, rounds, offers, forwardedAt: s.clientForwardedAt ? iso(s.clientForwardedAt) : null } });
 }
 const report = { sourceHash: manifest.archiveSha256, projectedSubmissions: rows.length, projectedInterviews: rows.reduce((n,r) => n + r.history.rounds.length, 0), unresolvedParents: unresolved.length, operationalRowsChanged: 0, mode: apply ? 'apply' : 'dry-run' };
 if (apply) await db.$transaction(async tx => { for (const row of rows) { const found = await tx.legacyV2Submission.findUnique({ where: { sourceObjectId: row.sourceObjectId } }); if (found) { assert.equal(found.sourceArchiveHash, row.sourceArchiveHash); assert.deepEqual(found.history, row.history); assert.equal(found.requirementId, row.requirementId); assert.equal(found.recruiterId, row.recruiterId); assert.equal(found.candidateId, row.candidateId); } else await tx.legacyV2Submission.create({ data: row }); } }, { timeout: 120000 });
 console.log(JSON.stringify(report));
 if (apply) writeFileSync(new URL('../../../docs/database/v2-workflow-index-verification.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
} finally { await db.$disconnect(); }
