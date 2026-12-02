import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, readdirSync } from 'node:fs';
import { resolve, join, dirname, basename } from 'node:path';
import { systemConfigTest } from './system-config-test-runtime.mjs';

await systemConfigTest(async ({ db, require }) => {
  const directory = resolve(`.api_test_${randomBytes(8).toString('hex')}`); assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.api_test_[a-f0-9]{16}$/); mkdirSync(directory);
  const originalEnv = { ...process.env }; const originalFetch = globalThis.fetch;
  try {
    process.env.APP_ORIGIN = 'https://candidate.fixture.test'; process.env.SESSION_COOKIE_NAME = 'mrap_session'; process.env.STORAGE_LOCAL_ROOT = join(directory, 'uploads'); process.env.AI_SERVICE_URL = 'https://ai.fixture.test'; process.env.AI_SERVICE_API_KEY = 'fixture-only-key';
    const compiled = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--rootDir', '.', '--outDir', directory, 'modules/api/server/http.ts'], { encoding: 'utf8', windowsHide: true }); assert.equal(compiled.status, 0, compiled.stdout);
    const { createApplicationHttp } = require(join(directory, 'modules/api/server/http.js')); const http = createApplicationHttp(db);
    const accounts = [];
    for (const [i, code] of ['RECRUITER', 'RECRUITER', 'CLIENT'].entries()) {
      const role = await db.role.upsert({ where: { code }, create: { name: code, code }, update: {} }); const user = await db.user.create({ data: { firstName: 'Fixture', lastName: String(i), email: `owner${i}@candidate.fixture.test`, passwordHash: '!DISABLED_FIXTURE', userRoles: { create: { roleId: role.id } } } });
      const token = randomBytes(32).toString('hex'); await db.session.create({ data: { userId: user.id, tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 3600000) } }); accounts.push({ user, token });
    }
    async function call(method, path, form, who = 0, expected = 200) {
      const response = await http(new Request(process.env.APP_ORIGIN + '/api/v1/candidate-entry' + path, { method, headers: { origin: process.env.APP_ORIGIN, ...(who === null ? {} : { cookie: `mrap_session=${accounts[who].token}` }) }, body: form }), ['candidate-entry', ...path.split('?')[0].split('/').filter(Boolean)]);
      const value = response.headers.get('content-type')?.includes('application/json') ? await response.json() : await response.text(); assert.equal(response.status, expected, `${method} ${path}: ${JSON.stringify(value)}`); return value;
    }
    function form(profile = {}, draft, resume = false) { const data = new FormData(); data.set('profile', JSON.stringify(profile)); if (draft) { data.set('draftId', draft.id); data.set('expectedUpdatedAt', draft.updatedAt); } if (resume) data.set('file', new File(['Alex Fixture\nalex@example.test\nPython 5 years'], 'resume.txt', { type: 'text/plain' })); return data; }
    await call('GET', '/drafts', undefined, null, 401); await call('GET', '/drafts', undefined, 2, 403);
    const saved = (await call('POST', '/drafts', form({ firstName: 'Alex', email: 'incomplete' }, null, true), 0, 201)).data;
    assert.equal(await db.candidate.count(), 0); assert.equal(saved.resumeFileName, 'resume.txt');
    assert.match(await call('GET', `/drafts/${saved.id}/resume`), /Alex Fixture/);
    await call('GET', `/drafts/${saved.id}`, undefined, 1, 404);
    await call('POST', '/drafts', form({ firstName: 'Stolen' }, saved), 1, 404);
    await call('POST', '/drafts', form({ firstName: 'Stale' }, { ...saved, updatedAt: '2000-01-01T00:00:00.000Z' }), 0, 409);
    globalThis.fetch = async (url, options) => {
      assert.equal(new URL(url).host, 'ai.fixture.test'); assert.equal(options.headers['X-API-Key'], 'fixture-only-key');
      assert.ok(String(url).endsWith('/resumes/parse-file')); assert.ok(options.body instanceof FormData);
      return Response.json({ extractionMode: 'deterministic', data: { email: 'alex@example.test', skills: ['Python'], experienceYears: 5 } });
    };
    const parsed = await call('POST', '/parse', form({}, saved)); assert.equal(parsed.data.data.email, 'alex@example.test'); assert.equal(await db.candidate.count(), 0);
    globalThis.fetch = originalFetch;
    const profile = { firstName: 'Alex', lastName: 'Fixture', email: 'alex@example.test', phone: '0000000000', externalReference: 'EXT-42', profileDate: '2026-11-25', currentCompany: 'Example', currentDesignation: 'Engineer', linkedinUrl: 'https://www.linkedin.com/in/fixture', highestQualification: 'B.Tech', skillsText: 'Python, Communication', technologies: 'Docker, FastAPI', totalExperienceYears: 5.5, relevantExperienceYears: 3.5, currentCtc: 1200000, expectedCtc: 1500000, currency: 'INR', noticePeriodDays: 30, currentLocation: 'Bengaluru', preferredLocation: 'Remote', interviewAvailability: 'Weekdays after 5 PM IST', offerInHand: false, reasonForChange: 'Career growth', summary: 'Fixture notes', source: 'Referral' };
    await call('POST', '', form({ ...profile, createdById: '99' }), 0, 400);
    await call('POST', '', form({ ...profile, relevantExperienceYears: 8 }), 0, 400);
    const created = (await call('POST', '', form(profile, saved), 0, 201)).data;
    const row = await db.candidate.findUnique({ where: { id: BigInt(created.id) }, include: { resumes: true } });
    assert.equal(row.createdById, accounts[0].user.id); assert.equal(row.technologies, profile.technologies); assert.equal(row.highestQualification, 'B.Tech'); assert.equal(row.interviewAvailability, profile.interviewAvailability); assert.equal(row.offerInHand, false); assert.equal(row.currentCtc.toString(), '1200000'); assert.equal(row.relevantExperienceYears.toString(), '3.5'); assert.equal(row.resumes.length, 1); assert.equal(row.resumes[0].fileName, 'resume.txt'); assert.equal(await db.candidateEntryDraft.count(), 0);
    await call('POST', '', form(profile, null, true), 0, 409);
    assert.equal(readdirSync(join(directory, 'uploads')).length, 1, 'Failed duplicate intake must not leave an orphan resume');
    await call('GET', `/drafts/${saved.id}`, undefined, 0, 404);
    await call('POST', '/drafts', form({ firstName: 'No resume' }), 0, 201);
    assert.equal((await call('GET', '/drafts')).pagination.total, 1);
    console.log('PASS: full profile persistence, atomic resume creation, incomplete drafts with retained files, human-reviewed parsing boundary, ownership, stale drafts, validation and duplicate prevention');
  } finally { globalThis.fetch = originalFetch; process.env = originalEnv; assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.api_test_[a-f0-9]{16}$/); rmSync(directory, { recursive: true, force: true }); }
});
