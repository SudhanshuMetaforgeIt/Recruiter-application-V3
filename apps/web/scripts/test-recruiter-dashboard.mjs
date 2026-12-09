import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve, dirname, basename, join } from 'node:path';
import { systemConfigTest } from './system-config-test-runtime.mjs';

await systemConfigTest(async ({ db, require }) => {
  const directory = resolve(`.dashboard_test_${randomBytes(8).toString('hex')}`);
  assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.dashboard_test_[a-f0-9]{16}$/); mkdirSync(directory);
  try {
    const compiled = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--rootDir', '.', '--outDir', directory, 'modules/recruiter-workspace/server/service.ts', 'modules/recruiter-workspace/server/requirement.ts', 'modules/recruiter-workspace/server/directory.ts', 'modules/api/server/actions.ts'], { encoding: 'utf8', windowsHide: true });
    assert.equal(compiled.status, 0, compiled.stdout);
    const { getRecruiterDashboard, recruiterQuery } = require(join(directory, 'modules/recruiter-workspace/server/service.js'));
    const users = [];
    for (const name of ['Mine', 'Other']) users.push(await db.user.create({ data: { firstName: name, lastName: 'Fixture', email: `${name.toLowerCase()}@recruiter.test`, passwordHash: '!DISABLED_FIXTURE' } }));
    const actor = { id: users[0].id, firstName: 'Mine', lastName: 'Fixture', roles: ['RECRUITER'] };
    const client = await db.client.create({ data: { name: 'Recruiter fixture', createdById: actor.id } });
    const reqs = [];
    for (const [i, owner] of [users[0], users[1], users[0]].entries()) {
      reqs.push(await db.requirement.create({ data: { requirementCode: `REC-${i}`, title: i === 0 ? 'My Platform role' : i === 1 ? 'Other private role' : 'My paused role', clientId: client.id, createdById: owner.id, status: i === 2 ? 'ON_HOLD' : 'ASSIGNED', assignments: { create: { userId: owner.id, assignedById: owner.id } } } }));
    }
    const profiles = [], resumes = [], submissions = [];
    for (const [i, owner] of users.entries()) {
      profiles.push(await db.candidate.create({ data: { candidateCode: `REC-C${i}`, firstName: owner.firstName, lastName: 'Candidate', email: `candidate${i}@recruiter.test`, phone: '0000000000', createdById: owner.id } }));
      resumes.push(await db.candidateResume.create({ data: { candidateId: profiles[i].id, version: 1, fileName: 'fixture.txt', storageKey: `fixture-${i}.txt`, mimeType: 'text/plain', fileSizeBytes: 10, uploadedById: owner.id } }));
      submissions.push(await db.submission.create({ data: { requirementId: reqs[i].id, candidateId: profiles[i].id, resumeId: resumes[i].id, recruiterId: owner.id, status: 'SUBMITTED_TO_CLIENT' } }));
      await db.interviewRound.create({ data: { submissionId: submissions[i].id, roundNumber: 1, roundType: 'L1', scheduledAt: new Date(Date.now() + 86400000), scheduledById: owner.id } });
      await db.auditLog.create({ data: { action: `${owner.firstName.toUpperCase()}_FIXTURE`, entityName: 'USER', actorUserId: owner.id } });
    }
    // Shared requirement access must not expose another recruiter's candidate or submission in personal lists.
    await db.requirementAssignment.create({ data: { requirementId: reqs[0].id, userId: users[1].id, assignedById: users[1].id } });
    await db.submission.create({ data: { requirementId: reqs[0].id, candidateId: profiles[1].id, resumeId: resumes[1].id, recruiterId: users[1].id } });
    const { getRequirementWorkspace, requirementQuery } = require(join(directory, 'modules/recruiter-workspace/server/requirement.js'));
    await db.offer.create({ data: { submissionId: submissions[0].id, baseSalary: 100000, totalCtc: 120000, offeredDesignation: 'Engineer', validityDate: new Date(Date.now() + 86400000), joiningDate: new Date(Date.now() + 172800000), createdById: actor.id } });
    const foreign = await db.submission.findFirstOrThrow({ where: { requirementId: reqs[0].id, recruiterId: users[1].id } });
    await db.interviewRound.create({ data: { submissionId: foreign.id, roundNumber: 1, roundType: 'L1', scheduledAt: new Date(), scheduledById: users[1].id } });
    await db.offer.create({ data: { submissionId: foreign.id, baseSalary: 990000, totalCtc: 990000, offeredDesignation: 'Private offer', validityDate: new Date(), joiningDate: new Date(), createdById: users[1].id } });
    for (const tab of ['overview', 'pipeline', 'interviews', 'offers']) {
      const flow = await getRequirementWorkspace(db, actor, String(reqs[0].id), requirementQuery(new URLSearchParams({ tab })));
      assert.equal(flow.metrics.candidates, 1); assert.equal(flow.metrics.offers, 1);
      assert.ok(!JSON.stringify(flow).includes('Other Candidate')); assert.ok(!JSON.stringify(flow).includes('Private offer'));
      assert.ok(!JSON.stringify(flow).includes('baseSalary')); assert.ok(!JSON.stringify(flow).includes('totalCtc'));
      if (tab !== 'overview') assert.equal(flow.total, 1);
    }
    await assert.rejects(getRequirementWorkspace(db, actor, String(reqs[1].id), requirementQuery(new URLSearchParams())), /REQUIREMENT_NOT_FOUND/);
    assert.throws(() => requirementQuery(new URLSearchParams('tab=unknown')));
    const query = recruiterQuery(new URLSearchParams());
    const overview = await getRecruiterDashboard(db, actor, query);
    assert.deepEqual(overview.metrics, { assigned: 1, candidates: 2, review: 0, interviews: 1 });
    assert.equal(overview.rows.length, 1); assert.equal(overview.rows[0].title, 'My Platform role');
    assert.equal(overview.candidates.length, 2); assert.equal(overview.schedule[0].name, 'Mine Candidate');
    assert.ok(overview.activity.every(a => a.action === 'MINE FIXTURE'));
    for (const [view, expected] of [['requirements', 2], ['candidates', 2], ['submissions', 1], ['interviews', 1], ['activity', 1]]) {
      const data = await getRecruiterDashboard(db, actor, { ...query, view });
      assert.equal(data.total, expected, view); if (view !== 'candidates') assert.ok(!JSON.stringify(data.rows).includes('Other Candidate')); else { assert.equal(data.rows.find(r => r.candidateId === String(profiles[0].id)).canUpload, true); assert.equal(data.rows.find(r => r.candidateId === String(profiles[1].id)).canUpload, true); } assert.ok(!JSON.stringify(data).includes('Other private role'));
    }
    assert.equal((await getRecruiterDashboard(db, actor, { ...query, view: 'requirements', filter: 'active' })).total, 1);
    assert.equal((await getRecruiterDashboard(db, actor, { ...query, view: 'submissions', filter: 'review' })).total, 0);
    assert.equal((await getRecruiterDashboard(db, actor, { ...query, view: 'submissions', filter: 'client' })).total, 1);
    assert.equal((await getRecruiterDashboard(db, actor, { ...query, view: 'submissions', filter: 'selected' })).total, 0);
    assert.equal((await getRecruiterDashboard(db, actor, { ...query, view: 'requirements', search: 'Other private' })).total, 0);
    await assert.rejects(getRecruiterDashboard(db, { ...actor, roles: ['CLIENT'] }, query), /FORBIDDEN/);
    for (const invalid of ['view=users', 'page=0', 'filter=everyone']) assert.throws(() => recruiterQuery(new URLSearchParams(invalid)));
    const legacyData = (sourceObjectId, requirementId, recruiterId, candidateId) => ({ sourceObjectId, requirementId, recruiterId, candidateId, sourceArchiveHash: 'a'.repeat(64), code: 'V2-TEST', stage: 'Interview Scheduled', submittedAt: new Date(), sourceUpdatedAt: new Date(), history: { version: 1, stages: [{ from: 'Submitted to Lead', to: 'Submitted to Client', date: new Date().toISOString() }], rounds: [{ id: sourceObjectId, code: 'V2-INT', type: 'L1', status: 'Scheduled', date: new Date(Date.now() + 86400000).toISOString(), duration: 30, meetingLink: 'https://example.test/meeting', feedback: [] }], offers: [], forwardedAt: new Date().toISOString() } });
    await db.legacyV2Submission.create({ data: legacyData('a'.repeat(24), reqs[0].id, actor.id, profiles[0].id) });
    await db.legacyV2Submission.create({ data: legacyData('b'.repeat(24), reqs[0].id, users[1].id, profiles[1].id) });
    for (const tab of ['overview', 'pipeline', 'interviews', 'offers']) {
      const flow = await getRequirementWorkspace(db, actor, String(reqs[0].id), requirementQuery(new URLSearchParams({ tab })));
      assert.equal(flow.metrics.candidates, 2); assert.equal(flow.metrics.interviewing, 1); assert.equal(flow.legacyCount, 1);
      assert.ok(!JSON.stringify(flow).includes('Other Candidate'));
      if (tab === 'pipeline') { assert.equal(flow.total, 2); assert.equal(flow.pipeline.filter(s => s.legacy).length, 1); }
      if (tab === 'interviews') { assert.equal(flow.total, 2); assert.equal(flow.interviews.filter(s => s.legacy).length, 1); }
    }
    assert.equal((await getRecruiterDashboard(db, actor, { ...query, view: 'submissions' })).total, 2);
    assert.equal((await getRecruiterDashboard(db, actor, { ...query, view: 'interviews' })).total, 2);
    const merged = await getRecruiterDashboard(db, actor, query);
    assert.equal(merged.metrics.interviews, 2); assert.equal(merged.workspaceMetrics.submissions, 2);
    const { migrateWorkflow } = await import('./migrate-v2-workflow.mjs');
    const { runAction } = require(join(directory, 'modules/api/server/actions.js'));
    await db.user.create({ data: { email: 'v2-migration@migration.invalid', firstName: 'Migration', lastName: 'Actor', passwordHash: '!DISABLED', isActive: false } });
    await db.legacyV2DeferredRecord.create({ data: { sourceCollection: 'submissions', sourceObjectId: 'a'.repeat(24), sourceArchiveHash: 'a'.repeat(64), reviewReason: 'MISSING_EXACT_HISTORICAL_RESUME', sourceDocument: Buffer.from('preserved fixture') } });
    // Use a separate candidate/requirement pair so migration cannot overwrite the existing live submission.
    const legacyCandidate = await db.candidate.create({ data: { candidateCode: 'MIG-C', firstName: 'Historical', lastName: 'Fixture', email: 'historical@fixture.test', phone: '0', createdById: actor.id } });
    await db.legacyV2Submission.update({ where: { sourceObjectId: 'a'.repeat(24) }, data: { candidateId: legacyCandidate.id } });
    const source = { submissions: [{ _id: 'a'.repeat(24), requirementId: 'req', candidateId: 'candidate', recruiterId: 'user', submissionId: 'SUB-OLD', stage: 'Interview Scheduled', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }], interviews: [{ _id: 'c'.repeat(24), submissionId: 'a'.repeat(24), dateTime: new Date().toISOString(), createdAt: new Date().toISOString(), round: 'L1 Technical', status: 'Scheduled' }], submission_histories: [], interview_feedbacks: [] };
    source.interview_feedbacks.push({ _id: 'd'.repeat(24), interviewId: 'c'.repeat(24), recommendation: 'Rejected', comments: null, createdAt: new Date().toISOString() });
    const options = { source, sourceHash: 'a'.repeat(64), mappings: { requirements: { req: { id: String(reqs[0].id) } }, candidates: { candidate: { id: String(legacyCandidate.id) } }, users: { user: { id: String(actor.id) } } } };
    const beforeNotifications = await db.notification.count();
    assert.equal((await migrateWorkflow(db, options)).submissions, 1);
    const migration = await migrateWorkflow(db, { ...options, apply: true }); assert.equal(migration.submissions, 1); assert.equal(migration.interviews, 1); assert.equal(migration.feedback, 1);
    const promoted = await db.submission.findUniqueOrThrow({ where: { legacySourceId: 'a'.repeat(24) } }); assert.equal(promoted.resumeId, null); assert.equal(promoted.origin, 'V2');
    assert.equal((await migrateWorkflow(db, { ...options, apply: true })).alreadyMigrated, 1);
    assert.equal(await db.notification.count(), beforeNotifications); assert.equal(await db.submissionProfileSnapshot.count(), 0);
    const flow = await getRequirementWorkspace(db, actor, String(reqs[0].id), requirementQuery(new URLSearchParams('tab=pipeline'))); assert.equal(flow.total, 2); assert.equal(flow.pipeline.filter(p => p.legacy).length, 1);
    await assert.rejects(runAction(db, new Request('http://localhost/api/v1/submissions/' + promoted.id + '/status', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ expectedStatus: promoted.status, status: 'CLOSED_NOT_PLACED', reason: 'test' }) }), actor, ['submissions', String(promoted.id), 'status']), /HISTORICAL_RECORD_READ_ONLY/);
    await assert.rejects(db.submission.create({ data: { requirementId: reqs[2].id, candidateId: legacyCandidate.id, recruiterId: actor.id, resumeId: null } }));
    await db.candidate.create({ data: { candidateCode: 'UNRELATED-C', firstName: 'Unrelated', lastName: 'Shared', email: 'unrelated@fixture.test', phone: '0', createdById: users[1].id } });
    const sharedDirectory = await getRecruiterDashboard(db, actor, { ...query, view: 'candidates', search: 'Unrelated' }); assert.equal(sharedDirectory.total, 1); assert.equal(sharedDirectory.rows[0].canUpload, false);
    const { getRequirementDirectory, getDirectoryRequirement, directoryQuery, changeDirectoryStatus, requirementStatusChange } = require(join(directory, 'modules/recruiter-workspace/server/directory.js'));
    for (let i = 0; i < 3; i++) await db.requirement.create({ data: { requirementCode: `DIRECTORY-${i}`, title: `Unassigned directory role ${i}`, clientId: client.id, createdById: actor.id } });
    await db.requirement.create({ data: { requirementCode: 'OLD-DIRECTORY', title: 'Old directory role', clientId: client.id, createdById: actor.id, createdAt: new Date('2020-01-01') } });
    await db.requirement.create({ data: { requirementCode: 'DELETED-DIRECTORY', title: 'Deleted directory role', clientId: client.id, createdById: actor.id, deletedAt: new Date() } });
    const hiddenClient = await db.client.create({ data: { name: 'Deleted directory client', createdById: actor.id, deletedAt: new Date() } });
    const hiddenRequirement = await db.requirement.create({ data: { requirementCode: 'HIDDEN-DIRECTORY', title: 'Hidden client role', clientId: hiddenClient.id, createdById: actor.id } });
    const dq = directoryQuery(new URLSearchParams('limit=5'));
    const first = await getRequirementDirectory(db, actor, dq), second = await getRequirementDirectory(db, actor, { ...dq, page: 2 });
    assert.equal(first.total, 7); assert.equal(first.rows.length, 5); assert.equal(second.rows.length, 2); assert.equal(new Set([...first.rows, ...second.rows].map(r=>r.id)).size, 7); assert.equal(first.canCreate, false);
    assert.ok(!first.clients.some(c=>c.name==='Deleted directory client'));
    assert.equal((await getRequirementDirectory(db, actor, { ...dq, status: 'ON_HOLD' })).total, 1);
    assert.equal((await getRequirementDirectory(db, actor, { ...dq, days: '7' })).total, 6);
    assert.equal((await getRequirementDirectory(db, actor, { ...dq, search: 'Other private' })).total, 1);
    assert.equal((await getDirectoryRequirement(db, actor, String(reqs[1].id))).assignedToMe, false);
    assert.equal((await getDirectoryRequirement(db, actor, String(reqs[0].id))).assignedToMe, true);
    assert.equal((await getRequirementDirectory(db, { ...actor, roles: ['ADMIN'] }, dq)).canCreate, true);
    await assert.rejects(getRequirementDirectory(db, { ...actor, roles: ['CLIENT'] }, dq), /FORBIDDEN/);
    await assert.rejects(getDirectoryRequirement(db, actor, String(hiddenRequirement.id)), /REQUIREMENT_NOT_FOUND/);
    for (const invalid of ['status=INVALID', 'page=0', 'limit=999', 'client=9223372036854775808']) assert.throws(()=>directoryQuery(new URLSearchParams(invalid)));
    const beforeHistory = await db.requirementStatusHistory.count({ where: { requirementId: reqs[0].id } });
    const beforeAudits = await db.auditLog.count({ where: { action: 'REQUIREMENT_STATUS_CHANGED', entityId: reqs[0].id } });
    let current = await db.requirement.findUniqueOrThrow({ where: { id: reqs[0].id } });
    const changeInput = (status) => ({ expectedStatus: current.status, expectedUpdatedAt: current.updatedAt.toISOString(), status });
    for (const status of ['OPEN','ASSIGNED','SOURCING','SUBMISSION','INTERVIEWED','CLOSED','ON_HOLD','REOPENED']) {
      await changeDirectoryStatus(db, actor, String(current.id), changeInput(status));
      current = await db.requirement.findUniqueOrThrow({ where: { id: current.id } }); assert.equal(current.status, status); assert.equal(current.closedAt !== null, status === 'CLOSED');
    }
    assert.equal(await db.requirementStatusHistory.count({ where: { requirementId: current.id } }), beforeHistory + 8);
    assert.equal(await db.auditLog.count({ where: { action: 'REQUIREMENT_STATUS_CHANGED', entityId: current.id } }), beforeAudits + 8);
    const historyView = await getDirectoryRequirement(db, actor, String(current.id)); assert.equal(historyView.history[0].actorId, String(actor.id)); assert.equal(historyView.history[0].to, 'REOPENED');
    await changeDirectoryStatus(db,actor,String(current.id),changeInput(current.status)); assert.equal(await db.requirementStatusHistory.count({where:{requirementId:current.id}}),beforeHistory+8);
    const stale = changeInput('OPEN'); const staleFrom = current;
    const race = await Promise.allSettled([changeDirectoryStatus(db, actor, String(current.id), stale), changeDirectoryStatus(db, actor, String(current.id), {...stale,status:'SOURCING'})]); assert.equal(race.filter(r=>r.status==='fulfilled').length,1); assert.equal(race.filter(r=>r.status==='rejected').length,1);
    await assert.rejects(changeDirectoryStatus(db, actor, String(staleFrom.id), stale), /STALE_STATUS/);
    const otherRequirement = await db.requirement.findUniqueOrThrow({ where: { id: reqs[1].id } });
    const forbidden = { expectedStatus: otherRequirement.status, expectedUpdatedAt: otherRequirement.updatedAt.toISOString(), status: 'CLOSED' };
    await assert.rejects(changeDirectoryStatus(db, actor, String(otherRequirement.id), forbidden), /ACTIVE_ASSIGNMENT_REQUIRED/);
    await assert.rejects(changeDirectoryStatus(db, {...actor,roles:['CLIENT']}, String(otherRequirement.id), forbidden), /FORBIDDEN/);
    const unassigned = await db.requirement.findUniqueOrThrow({where:{requirementCode:'DIRECTORY-0'}});
    await assert.rejects(changeDirectoryStatus(db,{...actor,roles:['ADMIN']},String(unassigned.id),{expectedStatus:unassigned.status,expectedUpdatedAt:unassigned.updatedAt.toISOString(),status:'ASSIGNED'}), /RECRUITER_ASSIGNMENT_REQUIRED/);
    assert.equal(await db.requirementStatusHistory.count({where:{requirementId:unassigned.id}}),0);
    assert.throws(()=>requirementStatusChange.parse({...forbidden,status:'INVALID'}));
    console.log('PASS: personal assignment/candidate/submission/interview scopes, shared-requirement isolation, historical/live merging, archived-record isolation, requirement directory filtering/pagination/permissions, atomic recruiter status persistence/auditing/concurrency, hold filtering, own activity and role/filter validation');
  } finally { assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.dashboard_test_[a-f0-9]{16}$/); rmSync(directory, { recursive: true }); }
});
