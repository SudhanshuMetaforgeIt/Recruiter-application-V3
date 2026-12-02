// Real Next HTTP tests. Optional --browser creates an ephemeral loopback-only
// fixture-cookie bootstrap server, never a production route or login bypass.
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { createServer as createHTTP } from 'node:http';
import { createServer as createTCP } from 'node:net';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { systemConfigTest } from './system-config-test-runtime.mjs';
try {
  await systemConfigTest(async ({ db, core, databaseUrl, require }) => {
    await core.seedSystemConfig(db);
    const tokens = new Map();
    for (const role of ['SUPER_ADMIN', 'ADMIN', 'LEAD', 'RECRUITER', 'VENDOR', 'CLIENT', 'CANDIDATE']) {
      const user = await db.user.create({ data: { email: `${role.toLowerCase()}@browser.test`, passwordHash: 'test-only', firstName: role === 'SUPER_ADMIN' ? 'Platform Admin' : role, lastName: 'Fixture' } });
      const roleRow = await db.role.create({ data: { code: role, name: role } }); await db.userRole.create({ data: { userId: user.id, roleId: roleRow.id } });
      const token = randomBytes(32).toString('hex'); tokens.set(role, token);
      await db.session.create({ data: { userId: user.id, tokenHash: createHash('sha256').update(token).digest('hex'), expiresAt: new Date(Date.now() + 3600000) } });
    }
    const reservation = createTCP(); await new Promise(resolve => reservation.listen(0, '127.0.0.1', resolve));
    const port = reservation.address().port; await new Promise(resolve => reservation.close(resolve));
    const origin = `http://127.0.0.1:${port}`; const cookieName = 'mrap_configuration_test';
    const server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', String(port)], { env: { ...process.env, DATABASE_URL: databaseUrl, SESSION_COOKIE_NAME: cookieName, APP_ORIGIN: origin }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let output = ''; server.stdout.on('data', chunk => output += chunk); server.stderr.on('data', chunk => output += chunk);
    let bootstrap;
    try {
      let ready = false;
      for (let attempt = 0; attempt < 100; attempt++) { try { const response = await fetch(`${origin}/api/v1/admin/system-config`); if (response.status === 401) { ready = true; break; } } catch {} await new Promise(resolve => setTimeout(resolve, 250)); }
      assert.ok(ready, 'Next server did not become ready.');
      const cookie = role => `${cookieName}=${tokens.get(role)}`;
      let count = 0;
      for (const role of ['ADMIN', 'LEAD', 'RECRUITER', 'VENDOR', 'CLIENT', 'CANDIDATE']) {
        const headers = { Cookie: cookie(role) };
        assert.equal((await fetch(`${origin}/api/v1/admin/system-config/categories`, { headers })).status, 403);
        assert.equal((await fetch(`${origin}/admin/system-config`, { headers })).status, 403);
        assert.equal((await fetch(`${origin}/api/v1/admin/system-config/features/1`, { method: 'PATCH', headers: { ...headers, Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ expectedVersion: 1, value: true }) })).status, 403);
        count += 3;
      }
      const headers = { Cookie: cookie('SUPER_ADMIN') };
      const authorized = await fetch(`${origin}/admin/system-config`, { headers }); assert.equal(authorized.status, 200);
      assert.ok((await authorized.text()).includes('System configuration'));
      const categories = await fetch(`${origin}/api/v1/admin/system-config/categories`, { headers }); assert.equal(categories.status, 200); assert.equal((await categories.json()).data.length, 8);
      const settings = await fetch(`${origin}/api/v1/admin/system-config`, { headers }); assert.equal(settings.status, 200); assert.ok((await settings.json()).data.length > 30);
      count += 3;
      writeFileSync(new URL('../../../docs/database/system-config-http-test-results.json', import.meta.url), JSON.stringify({ observedAt: new Date().toISOString(), realNextServer: true, checks: count, allSixUnauthorizedRolesDeniedForUiAndApi: true, superAdminPageAndApiSucceeded: true, targetDatabaseIsDisposable: true }, null, 2) + '\n');
      console.log(`PASS: ${count} real Next.js HTTP UI/API authorization checks`);
      if (process.argv.includes('--browser')) {
        bootstrap = createHTTP((request, response) => { void request; response.writeHead(302, { 'Set-Cookie': `${cookie('SUPER_ADMIN')}; Path=/; HttpOnly; SameSite=Strict`, Location: `${origin}/admin/system-config`, 'Cache-Control': 'no-store' }); response.end(); });
        await new Promise(resolve => bootstrap.listen(0, '127.0.0.1', resolve));
        console.log(`BROWSER_BOOTSTRAP_URL=http://127.0.0.1:${bootstrap.address().port}`);
        console.log('Disposable preview ready. Send done on stdin after UI verification.');
        process.stdin.resume(); await new Promise(resolve => process.stdin.once('data', resolve)); process.stdin.pause();
      }
    } catch (error) {
      let safe = output;
      for (const secret of [databaseUrl, new URL(databaseUrl).password, decodeURIComponent(new URL(databaseUrl).password), ...tokens.values()]) if (secret) safe = safe.replaceAll(secret, '[redacted]');
      console.error(safe.slice(-5000)); throw error;
    } finally {
      if (bootstrap) await new Promise(resolve => bootstrap.close(resolve));
      server.kill(); await new Promise(resolve => server.once('exit', resolve));
    }
  });
} catch (error) { console.error(`Next HTTP verification failed (${error.code || error.name}): ${error.message}`); process.exitCode = 1; }
