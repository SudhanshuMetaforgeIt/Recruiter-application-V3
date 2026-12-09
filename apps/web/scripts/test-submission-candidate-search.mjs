import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve, join, dirname, basename } from 'node:path';
import { systemConfigTest } from './system-config-test-runtime.mjs';

await systemConfigTest(async ({ db, require }) => {
  const directory = resolve('.dashboard_test_' + randomBytes(8).toString('hex'));
  assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.dashboard_test_[a-f0-9]{16}$/);
  mkdirSync(directory);
  try {
    const compile = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--rootDir', '.', '--outDir', directory, 'modules/recruiter-workspace/server/submission-candidates.ts', 'modules/recruiter-workspace/server/candidate-matching.ts', 'modules/api/server/actions.ts', 'modules/api/server/relations.ts', 'modules/api/server/crud.ts'], { encoding: 'utf8', windowsHide: true });
    assert.equal(compile.status, 0, compile.stdout);
    const { searchSubmissionCandidates, submissionCandidateQuery } = require(join(directory, 'modules/recruiter-workspace/server/submission-candidates.js'));
    const { runAction } = require(join(directory, 'modules/api/server/actions.js'));
    require(join(directory, 'modules/api/server/relations.js'));
    const { crud } = require(join(directory, 'modules/api/server/crud.js'));
    const recruiter = await db.user.create({ data: { firstName: 'Recruiter', lastName: 'Fixture', email: 'search@fixture.test', passwordHash: '!DISABLED' } });
    const other = await db.user.create({ data: { firstName: 'Other', lastName: 'Fixture', email: 'other@fixture.test', passwordHash: '!DISABLED' } });
    const actor = { id: recruiter.id, firstName: 'Recruiter', lastName: '', roles: ['RECRUITER'] };
    const candidates = [], resumes = [];
    for (let i = 0; i < 14; i++) {
      candidates.push(await db.candidate.create({ data: { candidateCode: `SEARCH-${i}`, firstName: 'Shared', lastName: `Candidate ${i}`, email: `candidate${i}@fixture.test`, phone: `999000${i}`, primarySkill: 'Embedded C++', currentLocation: 'Pune', totalExperienceYears: 4, createdById: other.id } }));
      resumes.push(await db.candidateResume.create({ data: { candidateId: candidates[i].id, version: 1, fileName: 'resume.txt', storageKey: `search-${i}`, mimeType: 'text/plain', fileSizeBytes: 10, uploadedById: other.id } }));
    }
    // Both recruiters can inspect the other recruiter's records before any submission links them.
    for (const reader of [actor, { ...actor, id: other.id }]) {
      const id = String(candidates[13].id);
      const response = await crud(db, new Request(`http://localhost/api/v1/candidates/${id}`), reader, ['candidates', id]);
      assert.equal(response.status, 200);
      assert.equal((await response.json()).data.id, id);
      for (const relation of ['skills', 'education', 'experience']) {
        const read = await runAction(db, new Request(`http://localhost/api/v1/candidates/${id}/${relation}`), reader, ['candidates', id, relation]);
        assert.equal(read.status, 200, relation);
      }
    }
    for (const [i, state] of ['BLACKLISTED', 'DO_NOT_CONTACT', 'INACTIVE', 'PLACED'].entries()) {
      await db.candidate.update({ where: { id: candidates[i].id }, data: { status: state } });
    }
    const query = submissionCandidateQuery(new URLSearchParams('search=Embedded+Pune+3-5+years'));
    const eligible = await searchSubmissionCandidates(db, actor, query);
    assert.equal(eligible.total, 10); assert.ok(eligible.candidates.every(c => !candidates.slice(0,4).some(x => String(x.id) === c.id)));
    assert.equal((await searchSubmissionCandidates(db, actor, { ...query, search: 'candidate13@fixture.test' })).total, 1);
    await db.candidate.updateMany({ data: { status: 'ACTIVE' } });
    const first = await searchSubmissionCandidates(db, actor, { search: '', page: 1 });
    const second = await searchSubmissionCandidates(db, actor, { search: '', page: 2 });
    assert.equal(first.candidates.length, 12); assert.equal(second.candidates.length, 2);
    assert.ok(!second.candidates.some(c => first.candidates.some(a => a.id === c.id)));
    await db.candidateResume.delete({ where: { id: resumes[0].id } });
    await db.candidate.update({ where: { id: candidates[1].id }, data: { deletedAt: new Date() } });
    assert.equal((await searchSubmissionCandidates(db, actor, { search: '', page: 1 })).total, 12);
    await assert.rejects(searchSubmissionCandidates(db, { ...actor, roles: ['CLIENT'] }, query), /FORBIDDEN/);
    assert.throws(() => submissionCandidateQuery(new URLSearchParams('page=0')));
    const client = await db.client.create({ data: { name: 'Search fixture', createdById: recruiter.id } });
    const requirement = await db.requirement.create({ data: { requirementCode: 'SEARCH-REQ', title: 'Embedded developer', clientId: client.id, createdById: recruiter.id } });
    const submit = (candidateId, resumeId) => runAction(db, new Request('http://localhost/api/v1/submissions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ requirementId: String(requirement.id), candidateId: String(candidateId), resumeId: String(resumeId) }) }), actor, ['submissions']);
    await assert.rejects(submit(candidates[2].id, resumes[2].id), /ACTIVE_ASSIGNMENT_REQUIRED/);
    await db.requirementAssignment.create({ data: { requirementId: requirement.id, userId: recruiter.id, assignedById: recruiter.id } });
    await assert.rejects(submit(candidates[2].id, resumes[3].id), /RESUME_CANDIDATE_MISMATCH/);
    await db.candidate.update({ where: { id: candidates[2].id }, data: { status: 'DO_NOT_CONTACT' } });
    await assert.rejects(submit(candidates[2].id, resumes[2].id), /CANDIDATE_NOT_AVAILABLE/);
    await db.candidate.update({ where: { id: candidates[2].id }, data: { status: 'ACTIVE' } });
    await submit(candidates[2].id, resumes[2].id);
    assert.equal(await db.submission.count({ where: { candidateId: candidates[2].id, recruiterId: recruiter.id, resumeId: resumes[2].id } }), 1);
    const bulk = (rows, reader = actor, extra = {}, reqId = requirement.id) => runAction(db, new Request('http://localhost/api/v1/submissions/bulk', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ requirementId: String(reqId), candidates: rows.map(([candidate, resume]) => ({ candidateId: String(candidate.id), resumeId: String(resume.id) })), ...extra }) }), reader, ['submissions', 'bulk']);
    const rows = [[candidates[3], resumes[3]], [candidates[4], resumes[4]]];
    const batch = await (await bulk(rows, actor, { sendToLead: true, notes: 'Both candidates fit the role.' })).json();
    assert.equal(batch.data.createdCount, 2);
    assert.equal(await db.submission.count({ where: { requirementId: requirement.id, candidateId: { in: [candidates[3].id, candidates[4].id] }, status: 'SUBMITTED_TO_LEAD' } }), 2);
    const repeat = await (await bulk(rows)).json(); assert.equal(repeat.data.createdCount, 0); assert.equal(repeat.data.skippedCandidateIds.length, 2);
    await assert.rejects(bulk([[candidates[5], resumes[5]], [candidates[6], resumes[7]]]), /RESUME_CANDIDATE_MISMATCH/);
    assert.equal(await db.submission.count({ where: { requirementId: requirement.id, candidateId: candidates[5].id } }), 0, 'Batch must roll back fully');
    await assert.rejects(bulk([rows[0], rows[0]]));
    const otherActor = { ...actor, id: other.id };
    await db.requirementAssignment.create({ data: { requirementId: requirement.id, userId: other.id, assignedById: recruiter.id } });
    assert.equal((await (await bulk([[candidates[7], resumes[7]], [candidates[8], resumes[8]]], otherActor)).json()).data.createdCount, 2);
    const another = await db.requirement.create({ data: { requirementCode: 'SEARCH-REQ-2', title: 'Another role', clientId: client.id, createdById: recruiter.id, assignments: { create: { userId: recruiter.id, assignedById: recruiter.id } } } });
    assert.equal((await (await bulk(rows, actor, {}, another.id)).json()).data.createdCount, 2, 'Same candidates can be sourced to another requirement');
    const { matchRequirementCandidates } = require(join(directory, 'modules/recruiter-workspace/server/candidate-matching.js'));
    await assert.rejects(matchRequirementCandidates(db, actor, { requirementId: String(another.id), search: '', page: 1 }), /MATCHING_REQUIREMENT_SKILLS_REQUIRED/);
    const skill = await db.skill.create({ data: { name: 'Python' } });
    await db.requirementSkill.create({ data: { requirementId: another.id, skillId: skill.id, classification: 'MANDATORY' } });
    await db.candidate.update({ where: { id: candidates[13].id }, data: { skillsText: 'Python' } });
    const scorer = async payload => ({ mode: 'explainable-v1', candidates: payload.candidates.map(c => ({ id: c.id, score: c.skills.includes('Python') ? 100 : 10, matchedSkills: c.skills.includes('Python') ? ['Python'] : [], missingSkills: c.skills.includes('Python') ? [] : ['Python'], preferredMatches: [], experienceKnown: c.experience !== null, meetsMinimumExperience: null })) });
    const matches = await matchRequirementCandidates(db, actor, { requirementId: String(another.id), search: '', page: 1 }, scorer);
    assert.equal(matches.candidates[0].id, String(candidates[13].id), 'Shared profile ranks first on job criteria');
    assert.ok(!matches.candidates.some(c => [candidates[3].id, candidates[4].id].some(id => String(id) === c.id)), 'Already submitted profiles excluded');
    await assert.rejects(matchRequirementCandidates(db, actor, { requirementId: String(another.id), search: '', page: 1 }, async () => ({ mode: 'explainable-v1', candidates: [] })), /MATCHING_RESPONSE_INVALID/);
    await assert.rejects(matchRequirementCandidates(db, { ...actor, roles: ['CLIENT'] }, { requirementId: String(another.id), search: '', page: 1 }, scorer), /FORBIDDEN/);
    const largePool = Array.from({ length: 501 }, (_, index) => ({ id: BigInt(index + 1), candidateCode: `POOL-${index}`, firstName: 'Pool', lastName: 'Candidate', email: 'pool@example.test', phone: '0', primarySkill: index === 500 ? 'Python' : 'Java', skillsText: null, technologies: null, currentLocation: null, totalExperienceYears: 4, currentCompany: null, skills: [] }));
    let batches = 0;
    const largeDb = { requirement: { findFirst: async () => ({ id: 1n, title: 'Pool test', status: 'OPEN', minExperienceYears: 3 }) }, requirementSkill: { findMany: async () => [{ classification: 'MANDATORY', skill: { name: 'Python' } }] }, candidate: { findMany: async args => { batches++; return largePool.filter(c => !args.cursor || c.id > args.cursor.id).slice(0, args.take); } } };
    const largeMatches = await matchRequirementCandidates(largeDb, actor, { requirementId: '1', search: '', page: 1 }, scorer);
    assert.equal(largeMatches.total, 501); assert.equal(largeMatches.candidates[0].id, '501'); assert.equal(batches, 3, 'Ranking must scan beyond the first 500 candidates');
    console.log('PASS: shared search and bulk submission; matching criteria, global ranking, shared candidate inclusion, existing-submission exclusion, role checks and response validation.');
  } finally { rmSync(directory, { recursive: true }); }
});
