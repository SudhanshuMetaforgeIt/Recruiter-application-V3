import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve, dirname, basename, join } from 'node:path';
import { hash as bcryptHash } from 'bcryptjs';
import { systemConfigTest } from './system-config-test-runtime.mjs';

await systemConfigTest(async ({ db, databaseUrl, require }) => {
  const directory = resolve(`.auth_test_${randomBytes(8).toString('hex')}`);
  assert.equal(dirname(directory), resolve('.'));
  assert.match(basename(directory), /^\.auth_test_[a-f0-9]{16}$/);
  mkdirSync(directory);
  let server;
  try {
    const compile = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--rootDir', '.', '--outDir', directory, 'modules/auth/server/http.ts'], { encoding: 'utf8', windowsHide: true });
    assert.equal(compile.status, 0, compile.stdout);
    const { createAuthHttp, RESET_MESSAGE } = require(join(directory, 'modules/auth/server/http.js'));
    const { hashPassword, verifyPassword } = require(join(directory, 'modules/auth/server/password.js'));
    const { graphResetMailer } = require(join(directory, 'modules/auth/server/mail.js'));
    const origin = 'http://auth.example.test';
    const mailbox = [];
    const tasks = [];
    const options = { origin, cookieName: 'mrap_session', secureCookies: false, mailer: async message => { mailbox.push(message); }, defer: task => tasks.push(task) };
    let http = createAuthHttp(db, options);
    const post = (action, input = {}, cookie, overrides = {}) => http(new Request(`${origin}/api/v1/auth/${action}`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...overrides }, body: JSON.stringify(input) }), action);
    const me = cookie => http(new Request(`${origin}/api/v1/auth/me`, { headers: cookie ? { Cookie: cookie } : {} }), 'me');
    const flushMail = async () => { for (const task of tasks.splice(0)) await task(); };
    const digest = value => createHash('sha256').update(value).digest('hex');
    const tokenFrom = message => new URLSearchParams(new URL(message.resetUrl).hash.slice(1)).get('token');
    const cookieFrom = response => response.headers.get('set-cookie').split(';')[0];
    const password = 'A long original password!';
    const user = await db.user.create({ data: { email: 'bcrypt@auth.test', passwordHash: await bcryptHash(password, 10), firstName: 'Bcrypt', lastName: 'Fixture' } });
    const argon = await db.user.create({ data: { email: 'argon@auth.test', passwordHash: await hashPassword(password), firstName: 'Argon', lastName: 'Fixture' } });
    const inactive = await db.user.create({ data: { email: 'inactive@auth.test', passwordHash: await hashPassword(password), isActive: false, firstName: 'Inactive', lastName: 'Fixture' } });
    await db.user.create({ data: { email: 'deleted@auth.test', passwordHash: await hashPassword(password), deletedAt: new Date(), firstName: 'Deleted', lastName: 'Fixture' } });
    await db.user.create({ data: { email: 'disabled@auth.test', passwordHash: '!DISABLED_MIGRATION_ACCOUNT', firstName: 'Disabled', lastName: 'Fixture' } });
    const role = await db.role.create({ data: { name: 'Recruiter', code: 'RECRUITER' } });
    await db.userRole.create({ data: { userId: user.id, roleId: role.id } });
    for (const [code, destination] of [['ADMIN', '/dashboard/admin'], ['SUPER_ADMIN', '/admin']]) {
      const dashboardRole = await db.role.create({ data: { name: code, code } });
      const dashboardUser = await db.user.create({ data: { email: `${code.toLowerCase()}@auth.test`, passwordHash: await hashPassword(password), firstName: code, lastName: 'Dashboard fixture', userRoles: { create: { roleId: dashboardRole.id } } } });
      const signedIn = await post('login', { email: dashboardUser.email, password });
      assert.equal(signedIn.status, 200); assert.equal((await signedIn.json()).data.redirectTo, destination);
    }

    assert.equal((await me()).status, 401);
    assert.equal((await post('login', { email: user.email, password }, undefined, { Origin: 'https://evil.test' })).status, 403);
    assert.equal((await post('login', { email: user.email, password }, undefined, { 'Content-Type': 'text/plain' })).status, 415);
    assert.equal((await post('login', { email: user.email, password: 'a'.repeat(20000) })).status, 413);
    for (const email of ['missing@auth.test', 'inactive@auth.test', 'deleted@auth.test', 'disabled@auth.test']) {
      const denied = await post('login', { email, password });
      assert.equal(denied.status, 401); assert.equal((await denied.json()).error.code, 'INVALID_CREDENTIALS');
    }
    assert.equal((await post('login', { email: user.email, password: 'wrong' })).status, 401);
    const localHttp = createAuthHttp(db, { cookieName: 'mrap_session', secureCookies: false, mailer: null });
    const localResponse = await localHttp(new Request('http://localhost:3000/api/v1/auth/login', { method: 'POST', headers: { Host: '127.0.0.1:3000', Origin: 'http://127.0.0.1:3000', 'Content-Type': 'application/json' }, body: JSON.stringify({ email: 'invalid', password }) }), 'login');
    assert.equal(localResponse.status, 400); assert.equal((await localResponse.json()).error.code, 'INVALID_EMAIL');
    let response = await post('login', { email: user.email.toUpperCase(), password });
    assert.equal(response.status, 200);
    assert.equal((await response.clone().json()).data.redirectTo, '/dashboard/recruiter');
    assert.match(response.headers.get('set-cookie'), /HttpOnly; SameSite=Lax; Max-Age=28800/);
    let cookie = cookieFrom(response);
    const token = cookie.split('=')[1];
    const stored = await db.session.findUnique({ where: { tokenHash: digest(token) } });
    assert.ok(stored); assert.notEqual(stored.tokenHash, token);
    assert.match((await db.user.findUnique({ where: { id: user.id } })).passwordHash, /^\$argon2id\$/);
    const identity = await (await me(cookie)).json();
    assert.deepEqual(identity.data.roles, ['RECRUITER']); assert.equal(identity.data.id, String(user.id)); assert.equal(identity.data.passwordHash, undefined);
    response = await post('login', { email: user.email, password }, cookie);
    const rotated = cookieFrom(response);
    assert.notEqual(rotated, cookie); assert.equal((await me(cookie)).status, 401); cookie = rotated;
    assert.equal((await post('logout', {}, cookie, { Origin: 'https://evil.test' })).status, 403);
    response = await post('logout', {}, cookie);
    assert.equal(response.status, 200); assert.match(response.headers.get('set-cookie'), /Max-Age=0/); assert.equal((await me(cookie)).status, 401);
    assert.equal((await post('logout')).status, 200);
    response = await post('login', { email: argon.email, password });
    assert.equal(response.status, 200);
    const argonCookie = cookieFrom(response);

    const absent = await post('forgot-password', { email: 'missing@auth.test' });
    response = await post('forgot-password', { email: user.email });
    assert.equal(response.status, 202); assert.deepEqual(await absent.json(), await response.json()); assert.equal(mailbox.length, 0);
    await flushMail(); assert.equal(mailbox.length, 1);
    assert.equal(new URL(mailbox[0].resetUrl).search, '');
    const firstToken = tokenFrom(mailbox[0]);
    assert.ok(await db.passwordResetToken.findUnique({ where: { tokenHash: digest(firstToken) } }));
    assert.equal(await db.passwordResetToken.findUnique({ where: { tokenHash: firstToken } }), null);
    await post('forgot-password', { email: user.email }); await flushMail();
    const expiredToken = tokenFrom(mailbox[1]);
    assert.equal((await post('reset-password', { token: firstToken, password: 'A different strong password!' })).status, 400);
    await db.passwordResetToken.update({ where: { tokenHash: digest(expiredToken) }, data: { expiresAt: new Date(Date.now() - 1) } });
    assert.equal((await post('reset-password', { token: expiredToken, password: 'A different strong password!' })).status, 400);
    await post('forgot-password', { email: user.email }); await flushMail();
    const resetToken = tokenFrom(mailbox[2]);
    assert.equal((await post('reset-password', { token: resetToken, password: 'short' })).status, 400);
    response = await post('login', { email: user.email, password });
    const beforeReset = cookieFrom(response);
    const newPassword = 'My new strong passphrase!';
    const races = await Promise.all([post('reset-password', { token: resetToken, password: newPassword }), post('reset-password', { token: resetToken, password: newPassword })]);
    assert.deepEqual(races.map(result => result.status).sort(), [200, 400]);
    assert.equal((await me(beforeReset)).status, 401);
    assert.equal((await me(argonCookie)).status, 200);
    assert.equal((await post('reset-password', { token: resetToken, password: newPassword })).status, 400);
    assert.equal((await post('login', { email: user.email, password })).status, 401);
    assert.equal((await post('login', { email: user.email, password: newPassword })).status, 200);
    assert.ok(await verifyPassword(newPassword, (await db.user.findUnique({ where: { id: user.id } })).passwordHash));
    await db.session.updateMany({ where: { userId: argon.id }, data: { expiresAt: new Date(Date.now() - 1) } });
    assert.equal((await me(argonCookie)).status, 401);
    const beforeInactiveMail = mailbox.length;
    assert.equal((await post('forgot-password', { email: inactive.email })).status, 202); await flushMail(); assert.equal(mailbox.length, beforeInactiveMail);

    // Limits are persisted across handler instances; no in-memory or header-spoof bypass.
    for (let i = 0; i < 10; i++) assert.equal((await post('login', { email: 'limited@auth.test', password })).status, 401);
    http = createAuthHttp(db, options);
    response = await post('login', { email: 'limited@auth.test', password }, undefined, { 'X-Forwarded-For': '1.2.3.4' });
    assert.equal(response.status, 429); assert.equal(response.headers.get('retry-after'), '900');
    const unavailable = createAuthHttp(db, { ...options, mailer: null });
    for (const email of [argon.email, 'missing@auth.test']) assert.equal((await unavailable(new Request(`${origin}/api/v1/auth/forgot-password`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) }), 'forgot-password')).status, 503);
    const broken = createAuthHttp(db, { ...options, defer: undefined, mailer: async () => { throw new Error('private-provider-detail'); } });
    const oldError = console.error; console.error = message => assert.equal(message, 'Password reset email delivery failed. Check mail provider configuration.');
    try {
      response = await broken(new Request(`${origin}/api/v1/auth/forgot-password`, { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: argon.email }) }), 'forgot-password');
      assert.equal(response.status, 202); assert.equal((await response.json()).data.message, RESET_MESSAGE);
      assert.equal(await db.passwordResetToken.count({ where: { userId: argon.id, consumedAt: null } }), 0);
    } finally { console.error = oldError; }

    const realFetch = globalThis.fetch; const providerCalls = [];
    globalThis.fetch = async (url, init) => { providerCalls.push({ url, init }); return providerCalls.length === 1 ? Response.json({ access_token: 'test-provider-token' }) : new Response(null, { status: 202 }); };
    try {
      const mailer = graphResetMailer({ MS_GRAPH_TENANT_ID: 'tenant', MS_GRAPH_CLIENT_ID: 'client', MS_GRAPH_CLIENT_SECRET: 'test-only', MS_GRAPH_SENDER_EMAIL: 'sender@example.test' });
      await mailer({ email: 'recipient@example.test', resetUrl: 'https://auth.example.test/reset-password#token=test' });
      assert.equal(providerCalls.length, 2); assert.match(providerCalls[1].url, /\/sendMail$/);
      const payload = JSON.parse(providerCalls[1].init.body); assert.equal(payload.message.toRecipients[0].emailAddress.address, 'recipient@example.test'); assert.equal(payload.saveToSentItems, false);
    } finally { globalThis.fetch = realFetch; }
    console.log('PASS: password compatibility, cookie rotation, CSRF, reset expiry/resend/replay/concurrency, session revocation, rate limits, mail failure and Graph adapter');

    if (process.argv.includes('--http')) {
      const reservation = createServer(); await new Promise(resolve => reservation.listen(0, '127.0.0.1', resolve));
      const port = reservation.address().port; await new Promise(resolve => reservation.close(resolve));
      const base = `http://127.0.0.1:${port}`; const canonicalOrigin = 'https://auth.example.test';
      server = spawn(process.execPath, [require.resolve('next/dist/bin/next'), 'start', '--hostname', '127.0.0.1', '--port', String(port)], { env: { ...process.env, DATABASE_URL: databaseUrl, APP_ORIGIN: canonicalOrigin, SESSION_COOKIE_NAME: 'mrap_session', NODE_ENV: 'production' }, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
      // Capture nothing: avoid leaking configuration if a child emits a failure diagnostic.
      server.stdout.on('data', () => {}); server.stderr.on('data', () => {});
      let ready = false;
      for (let i = 0; i < 100; i++) { try { if ((await fetch(`${base}/api/v1/auth/me`)).status === 401) { ready = true; break; } } catch {} await new Promise(resolve => setTimeout(resolve, 200)); }
      assert.ok(ready, 'Next HTTP test server did not start');
      const api = (action, body, cookie) => fetch(`${base}/api/v1/auth/${action}`, { method: 'POST', headers: { Origin: canonicalOrigin, 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) });
      response = await api('login', { email: argon.email, password }); assert.equal(response.status, 200); assert.match(response.headers.get('set-cookie'), /; Secure/);
      const httpCookie = cookieFrom(response);
      assert.equal((await fetch(`${base}/api/v1/auth/me`, { headers: { Cookie: httpCookie } })).status, 200);
      const workspace = await fetch(`${base}/workspace`, { headers: { Cookie: httpCookie } }); assert.equal(workspace.status, 200); assert.match(await workspace.text(), /Argon/);
      assert.equal((await api('logout', {}, httpCookie)).status, 200);
      assert.equal((await fetch(`${base}/api/v1/auth/me`, { headers: { Cookie: httpCookie } })).status, 401);
      const signIn = await fetch(`${base}/sign-in`); assert.equal(signIn.status, 200);
      assert.equal((await fetch(`${base}/forgot-password`)).status, 200); assert.equal((await fetch(`${base}/reset-password`)).status, 200);
      console.log('PASS: real Next HTTP login, Secure cookie, identity, protected workspace, logout and recovery routes');
    }
  } finally {
    if (server) { const stopped = new Promise(resolve => server.once('exit', resolve)); server.kill(); await stopped; }
    assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.auth_test_[a-f0-9]{16}$/);
    rmSync(directory, { recursive: true });
  }
});
