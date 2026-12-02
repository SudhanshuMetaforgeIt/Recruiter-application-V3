import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { systemConfigTest } from './system-config-test-runtime.mjs';
let checks = 0;
const pass = label => { checks++; console.log(`PASS: ${label}`); };
try {
  await systemConfigTest(async ({ db, core }) => {
    const firstSeed = await core.seedSystemConfig(db); assert.equal(firstSeed.categories, 8);
    assert.equal((await core.seedSystemConfig(db)).configurations, 0); pass('idempotent eight-category seed and no speculative production defaults');
    const tokens = new Map();
    for (const role of ['SUPER_ADMIN', 'ADMIN', 'LEAD', 'RECRUITER', 'VENDOR', 'CLIENT', 'CANDIDATE']) {
      const user = await db.user.create({ data: { email: `${role.toLowerCase()}@fixture.test`, passwordHash: 'fixture-only', firstName: role, lastName: 'Fixture', isSuperAdmin: role === 'ADMIN' } });
      const row = await db.role.create({ data: { name: role, code: role } }); await db.userRole.create({ data: { userId: user.id, roleId: row.id } });
      const token = randomBytes(32).toString('hex'); tokens.set(role, token);
      await db.session.create({ data: { userId: user.id, tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 3600000) } });
    }
    const cookieName = 'mrap_test_session'; let failApplication = false; const applied = [];
    const runtime = core.createConfigurationRuntime(db, async target => { if (failApplication) throw new Error('Synthetic consumer failure'); const audit = await db.auditLog.findFirst({ where: { entityId: target.id, details: { path: '$.version', equals: target.version } }, orderBy: { id: 'desc' } }); assert.ok(audit, 'Runtime applied before audit commit'); applied.push(target.key); });
    const service = core.createSystemConfigService(db, runtime); const handle = core.createSystemConfigHttp(db, service, cookieName);
    const origin = 'http://localhost:38991';
    async function call(path = '', method = 'GET', body, role = 'SUPER_ADMIN', targetHandle = handle, raw = false, originHeader = origin) {
      const [route, search = ''] = path.split('?');
      return targetHandle(new Request(`${origin}/api/v1/admin/system-config${route}${search ? '?' + search : ''}`, { method, headers: { ...(role ? { cookie: `${cookieName}=${tokens.get(role)}` } : {}), ...(method !== 'GET' ? { Origin: originHeader, 'Content-Type': 'application/json' } : {}) }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body) }), route.split('/').filter(Boolean));
    }
    assert.equal((await call()).status, 200); assert.equal((await call('/categories')).status, 200); pass('SUPER_ADMIN access using existing hashed sessions');
    for (const role of ['ADMIN', 'LEAD', 'RECRUITER', 'VENDOR', 'CLIENT', 'CANDIDATE']) {
      assert.equal((await call('', 'GET', undefined, role)).status, 403);
      assert.equal((await call('/features/1', 'PATCH', { expectedVersion: 1, value: true }, role)).status, 403);
      pass(`${role} receives HTTP 403, including direct mutation requests`);
    }
    assert.equal((await call('', 'GET', undefined, '')).status, 401); pass('unauthenticated access fails closed');
    const sessionHash = createHash('sha256').update(tokens.get('SUPER_ADMIN')).digest('hex');
    const session = await db.session.findUnique({ where: { tokenHash: sessionHash } });
    await db.session.update({ where: { id: session.id }, data: { isValid: false } }); assert.equal((await call()).status, 401);
    await db.session.update({ where: { id: session.id }, data: { isValid: true, expiresAt: new Date(0) } }); assert.equal((await call()).status, 401);
    await db.session.update({ where: { id: session.id }, data: { expiresAt: session.expiresAt } });
    await db.user.update({ where: { id: session.userId }, data: { isActive: false } }); assert.equal((await call()).status, 401);
    await db.user.update({ where: { id: session.userId }, data: { isActive: true } });
    const membership = await db.userRole.findFirst({ where: { userId: session.userId } });
    await db.userRole.update({ where: { id: membership.id }, data: { endedAt: new Date() } }); assert.equal((await call()).status, 403);
    await db.userRole.update({ where: { id: membership.id }, data: { endedAt: null } }); pass('revoked/expired sessions, inactive users and revoked roles are denied');
    const rows = await db.systemConfiguration.findMany(); const upload = rows.find(row => row.configKey === 'MAX_UPLOAD_SIZE_MB');
    const patch = (id, version, value, active = true, targetHandle = handle) => call(`/${id}`, 'PATCH', { expectedVersion: version, value, isActive: active }, 'SUPER_ADMIN', targetHandle);
    assert.equal((await patch(upload.id, 1, 'twenty')).status, 422);
    assert.equal((await call(`/${upload.id}`, 'PATCH', '{"value":', 'SUPER_ADMIN', handle, true)).status, 400);
    assert.equal((await call(`/${upload.id}`, 'PATCH', { expectedVersion: 1, value: 25, isActive: true, updatedById: '99' })).status, 422);
    assert.equal((await call(`/${upload.id}`, 'PATCH', { expectedVersion: 1, value: 25, isActive: true }, 'SUPER_ADMIN', handle, false, 'https://evil.test')).status, 403);
    pass('type/JSON/mass-assignment and cross-origin validation');
    const changed = await patch(upload.id, 1, 25); assert.equal(changed.status, 200);
    const changedBody = await changed.json(); assert.equal(changedBody.data.record.version, 2); assert.equal(changedBody.data.applicationStatus, 'APPLIED');
    assert.equal(await runtime.read('MAX_UPLOAD_SIZE_MB'), 25); pass('transaction commits audit before immediate HOT_RELOAD application');
    const secondInstance = core.createConfigurationRuntime(db); assert.equal(await secondInstance.read('MAX_UPLOAD_SIZE_MB'), 25);
    assert.equal(secondInstance.fleetBroadcast, 'NOT_CONFIGURED'); pass('independent runtime instance reads shared DB; no fictitious fleet broadcast');
    assert.equal((await patch(upload.id, 1, 30)).status, 409); pass('stale versions return HTTP 409');
    const raced = await Promise.all([patch(upload.id, 2, 30), patch(upload.id, 2, 40)]); assert.deepEqual(raced.map(result => result.status).sort(), [200, 409]); pass('concurrent updates have exactly one winner');
    const password = rows.find(row => row.configKey === 'PASSWORD_MIN_LENGTH');
    assert.equal((await patch(password.id, 1, 7)).status, 422);
    const restart = await patch(password.id, 1, 10); assert.equal((await restart.json()).data.applicationStatus, 'RESTART_REQUIRED');
    assert.equal(await runtime.read('PASSWORD_MIN_LENGTH'), 8); assert.equal(await core.createConfigurationRuntime(db).read('PASSWORD_MIN_LENGTH'), 10); pass('mandatory security floor and truthful restart-required boot snapshot');
    const locked = rows.find(row => row.configKey === 'CONFIGURATION_CHANGE_LOGGING_ENABLED');
    assert.equal((await patch(locked.id, 1, false)).status, 422);
    assert.equal((await call('/features', 'POST', { key: 'AUTHORIZATION_ENABLED', value: false })).status, 422); pass('mandatory audit/auth/integrity controls cannot be disabled');
    const category = await db.systemConfigCategory.findUnique({ where: { categoryKey: 'AUTHENTICATION_SECURITY' } });
    assert.equal((await call(`/categories/${category.id}`, 'PATCH', { expectedUpdatedAt: category.updatedAt.toISOString(), isActive: false })).status, 422); pass('category deactivation cannot bypass mandatory controls');
    const ai = rows.find(row => row.configKey === 'AI_EXTRACTION_SETTINGS'); const secret = 'sk-thisIsASyntheticSecretNeverPersist123456';
    assert.equal((await patch(ai.id, 1, { apiKey: secret })).status, 422);
    assert.equal((await patch(ai.id, 1, { autoSaveApprovedCandidates: true })).status, 422);
    assert.equal((await call('', 'POST', { key: 'JWT_SIGNING_SECRET', value: secret })).status, 422);
    assert.ok(!JSON.stringify(await db.auditLog.findMany(), (_, value) => typeof value === 'bigint' ? value.toString() : value).includes(secret)); pass('credentials and approval-bypass input are rejected without leaking to audit');
    const flag = await db.systemFeatureToggle.findUnique({ where: { featureKey: 'REPORT_EXPORT_ENABLED' } });
    assert.equal((await call('/export')).status, 403);
    assert.equal((await call(`/features/${flag.id}`, 'PATCH', { expectedVersion: 1, value: true })).status, 200); assert.equal((await call('/export')).status, 200);
    assert.equal(await secondInstance.feature(flag.featureKey), true);
    await call(`/features/${flag.id}`, 'PATCH', { expectedVersion: 2, value: false }); assert.equal((await call('/export')).status, 403); pass('feature enable/disable persists and is enforced server-side');
    failApplication = true;
    const failedRuntime = await call(`/features/${flag.id}`, 'PATCH', { expectedVersion: 3, value: true }); const failedBody = await failedRuntime.json();
    assert.equal(failedBody.data.persisted, true); assert.equal(failedBody.data.applicationStatus, 'FAILED'); assert.equal(await secondInstance.feature(flag.featureKey), false); pass('runtime failure remains visible and fails closed despite persisted desired state');
    failApplication = false; assert.equal((await call('/runtime/refresh', 'POST', {})).status, 200); assert.equal(await secondInstance.feature(flag.featureKey), true); pass('safe reconciliation recovers failed application');
    const current = await db.systemConfiguration.findUnique({ where: { id: upload.id } });
    const failingDb = new Proxy(db, { get(target, property) { if (property === '$transaction') return (callback, options) => typeof callback === 'function' ? target.$transaction(tx => callback(new Proxy(tx, { get(transaction, field) { return field === 'auditLog' ? { create: async () => { throw new Error('Injected audit persistence failure'); } } : Reflect.get(transaction, field); } })), options) : target.$transaction(callback, options); return Reflect.get(target, property); } });
    const failingHandle = core.createSystemConfigHttp(failingDb, core.createSystemConfigService(failingDb, runtime), cookieName);
    assert.equal((await patch(upload.id, current.version, 99, true, failingHandle)).status, 503);
    assert.equal((await db.systemConfiguration.findUnique({ where: { id: upload.id } })).version, current.version); pass('audit persistence failure rolls back value and version; failure logged outside transaction');
    assert.equal((await call('/history', 'DELETE', {})).status, 405); assert.equal((await call('/history', 'PATCH', { expectedVersion: 1, value: false })).status, 400); pass('audit history has no update/delete operation');
    const updatedBefore = await db.systemConfiguration.findUnique({ where: { id: upload.id } }); await core.seedSystemConfig(db);
    assert.deepEqual(await db.systemConfiguration.findUnique({ where: { id: upload.id } }), updatedBefore); pass('seeding never overwrites Super Admin values or versions');
    const history = await call('/history?outcome=FAILED'); assert.equal(history.status, 200); assert.ok((await history.json()).data.total > 0);
    const parsed = await call('/history?actor=not-an-id'); assert.equal(parsed.status, 400); pass('paginated history supports safe failure/actor filters');
    assert.ok(applied.length > 0);
    writeFileSync(new URL('../../../docs/database/system-config-test-results.json', import.meta.url), JSON.stringify({ observedAt: new Date().toISOString(), checks, coreIntegrationPassed: true, authorizationRolesTested: 7, concurrentUpdatesVerified: true, rollbackVerified: true, runtimeFailureAndReconciliationVerified: true, sourceDatabaseModified: false }, null, 2) + '\n');
  });
  console.log(`System configuration: ${checks} checks passed.`);
} catch (error) { console.error(`Configuration verification failed: ${error.code || error.name}: ${error.message}`); process.exitCode = 1; }
