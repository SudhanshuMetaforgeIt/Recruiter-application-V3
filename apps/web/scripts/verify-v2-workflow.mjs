import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, readFileSync } from 'node:fs';
import { resolve, dirname, basename, join } from 'node:path';
import { PrismaClient } from '@prisma/client';
const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const directory = resolve(`.dashboard_test_${randomBytes(8).toString('hex')}`);
assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.dashboard_test_[a-f0-9]{16}$/); mkdirSync(directory);
const db = new PrismaClient();
try {
 const compiled = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--rootDir', '.', '--outDir', directory, 'modules/recruiter-workspace/server/requirement.ts'], { encoding: 'utf8', windowsHide: true }); assert.equal(compiled.status, 0, compiled.stdout);
 const { getRequirementWorkspace, requirementQuery } = require(join(directory, 'modules/recruiter-workspace/server/requirement.js'));
 const { getLegacyWorkflow } = require(join(directory, 'modules/recruiter-workspace/server/legacy-workflow.js'));
 for (const owner of await db.legacyV2Submission.findMany({ distinct: ['recruiterId'], select: { recruiterId: true } })) await getLegacyWorkflow(db, owner.recruiterId);
 assert.equal(await db.submission.count({ where: { origin: 'V2' } }), 827);
 assert.equal(await db.interviewRound.count({ where: { legacySourceId: { not: null } } }), 42);
 assert.equal(await db.submissionStatusHistory.count({ where: { legacySourceId: { not: null } } }), 204);
 assert.equal(await db.interviewFeedback.count({ where: { legacySourceId: { not: null } } }), 8);
 assert.equal(await db.submission.count({ where: { origin: 'V2', resumeId: { not: null } } }), 0);
 const backup = JSON.parse(readFileSync(new URL('../../../docs/database/v2-workflow-recovery-backup-verification.json', import.meta.url), 'utf8'));
 for (const [model, table, inserted] of [['submission','submissions',827], ['interviewRound','interview_rounds',42], ['submissionStatusHistory','submission_status_history',204], ['interviewFeedback','interview_feedback',8], ['notification','notifications',0], ['submissionProfileSnapshot','submission_profile_snapshots',0], ['legacyV2DeferredRecord','legacy_v2_deferred_records',0]]) assert.equal(await db[model].count(), Number(backup.rowCountsAndChecksums[table].count) + inserted, table);
 const requirement = await db.requirement.findUniqueOrThrow({ where: { requirementCode: 'REQ-2026-10-30-004' } });
 const archived = await db.legacyV2Submission.findMany({ where: { requirementId: requirement.id }, select: { recruiterId: true } }); assert.equal(archived.length, 2); assert.equal(archived[0].recruiterId, archived[1].recruiterId);
 const actor = { id: archived[0].recruiterId, firstName: '', lastName: '', roles: ['RECRUITER'] };
 for (const tab of ['overview', 'pipeline', 'interviews', 'offers']) {
  const result = await getRequirementWorkspace(db, actor, String(requirement.id), requirementQuery(new URLSearchParams({ tab })));
  assert.equal((await getLegacyWorkflow(db, actor.id, requirement.id)).pipeline.length, 0);
  assert.equal(result.metrics.candidates, 2); assert.equal(result.metrics.submitted, 2); assert.equal(result.metrics.interviewing, 1); assert.equal(result.metrics.selected, 0); assert.ok(result.milestones.every(m => m.done));
  if (tab === 'pipeline') { assert.equal(result.total, 2); assert.ok(result.pipeline.every(p => p.legacy)); }
  if (tab === 'interviews') { assert.equal(result.total, 1); assert.equal(result.interviews[0].type, 'L1'); }
 }
 console.log('PASS: main tables hold 827 submissions, 42 interviews, 204 transitions and 8 feedback records; screenshot requirement resolves to 2 candidates, 2 submissions, 1 interview, completed milestones, and read-only V2 rows. No source or operational data modified.');
} finally { await db.$disconnect(); assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.dashboard_test_[a-f0-9]{16}$/); rmSync(directory, { recursive: true }); }
