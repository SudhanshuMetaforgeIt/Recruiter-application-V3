import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve, dirname, basename, join } from 'node:path';
import { systemConfigTest } from './system-config-test-runtime.mjs';

await systemConfigTest(async ({ db, require }) => {
  const directory = resolve(`.dashboard_test_${randomBytes(8).toString('hex')}`);
  assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.dashboard_test_[a-f0-9]{16}$/); mkdirSync(directory);
  try {
    const compiled = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--rootDir', '.', '--outDir', directory, 'modules/dashboard/server/http.ts'], { encoding: 'utf8', windowsHide: true });
    assert.equal(compiled.status, 0, compiled.stdout);
    const { dashboardQuery, getDashboard } = require(join(directory, 'modules/dashboard/server/service.js'));
    const { createDashboardHttp } = require(join(directory, 'modules/dashboard/server/http.js'));
    const user = await db.user.create({ data: { email: 'super@dashboard.test', firstName: 'Super', lastName: 'Fixture', passwordHash: '!DISABLED_TEST' } });
    const other = await db.user.create({ data: { email: 'recruiter@dashboard.test', firstName: 'Recruiter', lastName: 'Fixture', passwordHash: '!DISABLED_TEST' } });
    const superRole = await db.role.create({ data: { code: 'SUPER_ADMIN', name: 'Super Admin' } });
    await db.userRole.create({ data: { userId: user.id, roleId: superRole.id } });
    const client = await db.client.create({ data: { name: 'Dashboard Client', createdById: user.id } });
    const now = new Date('2026-11-24T10:00:00Z');
    await db.requirement.create({ data: { requirementCode: 'DASH-1', title: 'Platform Engineer', clientId: client.id, createdById: user.id, status: 'OPEN', priority: 'HIGH', targetClosureDate: new Date('2026-11-20'), createdAt: new Date('2026-11-23T19:00:00Z') } });
    await db.requirement.create({ data: { requirementCode: 'DASH-2', title: 'Closed Role', clientId: client.id, createdById: user.id, status: 'CLOSED', createdAt: new Date('2026-10-01') } });
    await db.requirement.create({ data: { requirementCode: 'DASH-3', title: 'Deleted Role', clientId: client.id, createdById: user.id, deletedAt: now } });
    await db.candidate.create({ data: { candidateCode: 'DASH-C1', firstName: 'Alex', lastName: 'Fixture', email: 'candidate@dashboard.test', phone: '0000000000', createdById: user.id, createdAt: new Date('2026-11-24T00:00:00Z') } });
    await db.candidate.create({ data: { candidateCode: 'DASH-C2', firstName: 'Deleted', lastName: 'Fixture', email: 'deleted@dashboard.test', phone: '0000000001', createdById: user.id, deletedAt: now } });
    for (const status of ['SOURCING', 'SUBMISSION', 'INTERVIEWED', 'REOPENED', 'ON_HOLD']) {
      await db.requirement.create({ data: { requirementCode: `DASH-${status}`, title: status, clientId: client.id, createdById: user.id, status, createdAt: new Date('2026-10-01') } });
    }
    const actor = { id: user.id, firstName: 'Super', lastName: 'Fixture', roles: ['SUPER_ADMIN'] };
    const query = dashboardQuery(new URLSearchParams());
    const data = await getDashboard(db, actor, query, now);
    assert.equal(data.totals.requirements, 7); assert.equal(data.totals.activeRequirements, 5);
    assert.equal(data.totals.candidates, 1); assert.equal(data.totals.unassigned, 5); assert.equal(data.totals.overdue, 1);
    assert.equal(data.totals.priorityRequirements, 1); assert.equal(data.totals.interviews, 0); assert.equal(data.totals.placements, 0);
    assert.equal(data.period.requirements, 1); assert.equal(data.period.candidates, 1);
    assert.equal(data.trend.reduce((total, row) => total + row.requirements, 0), 1);
    const week = await getDashboard(db, actor, { ...query, days: 7 }, now);
    assert.equal(week.trend.at(-1).date, '2026-11-24'); assert.equal(week.trend.at(-1).requirements, 1); // IST date boundary
    assert.equal(data.records.length, 5); assert.ok(data.records.some(row => row.title === 'Platform Engineer')); assert.ok(!data.records.some(row => row.status === 'ON_HOLD' || row.status === 'CLOSED')); assert.ok(data.records.some(row => row.status === 'REOPENED'));
    for (const view of ['requirements', 'candidates', 'clients', 'people', 'interviews', 'activity']) {
      const page = await getDashboard(db, actor, { ...query, view }, now);
      assert.ok(Array.isArray(page.records)); assert.equal(page.pageSize, 12);
      assert.ok(!JSON.stringify(page).includes('!DISABLED_TEST'));
    }
    const search = await getDashboard(db, actor, { ...query, view: 'requirements', search: 'Closed' }, now);
    assert.equal(search.total, 1); assert.equal(search.records[0].title, 'Closed Role');
    const empty = await getDashboard(db, actor, { ...query, view: 'candidates', search: 'not-a-match' }, now);
    assert.equal(empty.total, 0);
    await assert.rejects(getDashboard(db, null, query), /AUTHENTICATION_REQUIRED/);
    await assert.rejects(getDashboard(db, { ...actor, roles: ['ADMIN'] }, query), /SUPER_ADMIN_REQUIRED/);
    for (const filter of ['days=365', 'page=0', 'view=passwords', 'search=' + 'x'.repeat(101)]) assert.throws(() => dashboardQuery(new URLSearchParams(filter)));
    const tokens = [randomBytes(32).toString('hex'), randomBytes(32).toString('hex')];
    for (const [index, owner] of [user, other].entries()) await db.session.create({ data: { userId: owner.id, tokenHash: createHash('sha256').update(tokens[index]).digest('hex'), expiresAt: new Date(Date.now() + 3600000) } });
    const http = createDashboardHttp(db, 'mrap_session');
    const request = (token, query = '') => new Request(`http://dashboard.test/api/v1/admin/dashboard${query}`, { headers: token ? { Cookie: `mrap_session=${token}` } : {} });
    assert.equal((await http(request())).status, 401);
    assert.equal((await http(request(tokens[1]))).status, 403);
    assert.equal((await http(request(tokens[0]))).status, 200);
    assert.equal((await http(request(tokens[0], '?view=people&search=Super'))).status, 200);
    assert.equal((await http(request(tokens[0], '?page=-1'))).status, 400);
    await db.userRole.updateMany({ where: { userId: user.id }, data: { endedAt: new Date() } });
    assert.equal((await http(request(tokens[0]))).status, 403);
    console.log('PASS: live totals, soft-delete filtering, IST trend buckets, all directories, search, empty states, filter validation, anonymous/non-Super-Admin denial and revoked-role access');
  } finally {
    assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.dashboard_test_[a-f0-9]{16}$/); rmSync(directory, { recursive: true });
  }
});
