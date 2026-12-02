import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const originalEnv = { ...process.env };
const expectedMode = process.env.TEST_AI_MODE;
const directory = resolve(`.api_test_${randomBytes(8).toString('hex')}`);
assert.equal(dirname(directory), resolve('.'));
assert.match(basename(directory), /^\.api_test_[a-f0-9]{16}$/);
mkdirSync(directory);
try {
  const compiled = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--rootDir', '.', '--outDir', directory, 'modules/api/server/http.ts', 'modules/auth/server/http.ts'], { encoding: 'utf8', windowsHide: true });
  assert.equal(compiled.status, 0, compiled.stdout);
  process.env.NODE_ENV = 'development';
  process.env.APP_ORIGIN = 'http://192.168.1.200:3000';
  process.env.DEV_ALLOWED_ORIGINS = '192.168.1.200';
  process.env.SESSION_COOKIE_NAME = 'mrap_session';
  const { createApplicationHttp } = require(join(directory, 'modules/api/server/http.js'));
  const { createAuthHttp } = require(join(directory, 'modules/auth/server/http.js'));
  // In-memory session fixture; no production session or candidate writes.
  const db = {
    session: { findFirst: async () => ({ user: { id: 1n, firstName: 'Test', lastName: 'Fixture', userRoles: [{ role: { code: 'RECRUITER' } }] } }) },
    authRateLimit: { upsert: async () => ({ attempts: 1 }), deleteMany: async () => ({ count: 0 }) },
  };
  const http = createApplicationHttp(db);
  function request(origin, host = new URL(origin).host, site = 'same-origin', file = new File(['Name: Test Fixture\nEmail: test@example.test\nSkills: Python'], 'resume.txt', { type: 'text/plain' })) {
    const form = new FormData(); form.set('file', file);
    // Match Next's normalized URL while preserving the browser's actual Host.
    return new Request('http://localhost:3000/api/v1/candidate-entry/parse', { method: 'POST', headers: { host, origin, 'sec-fetch-site': site, cookie: 'mrap_session=fixture-only' }, body: form });
  }
  for (const origin of ['http://127.0.0.1:3000', 'http://localhost:3000', process.env.APP_ORIGIN]) {
    const response = await http(request(origin), ['candidate-entry', 'parse']);
    assert.equal(response.status, 200, `${origin}: ${response.status}`);
    const result = await response.json(); assert.equal(result.data.data.email, 'test@example.test');
    if (expectedMode) assert.equal(result.data.extractionMode, expectedMode);
    const auth = createAuthHttp(db, { secureCookies: false, mailer: null });
    const login = await auth(new Request('http://localhost:3000/api/v1/auth/login', { method: 'POST', headers: { host: new URL(origin).host, origin, 'content-type': 'application/json' }, body: '{"email":"invalid"}' }), 'login');
    assert.equal(login.status, 400); assert.equal((await login.json()).error.code, 'INVALID_EMAIL');
  }
  for (const [origin, host, site] of [
    ['https://evil.test', '127.0.0.1:3000', 'same-origin'],
    ['http://evil.test:3000', 'evil.test:3000', 'same-origin'],
    ['http://127.0.0.1:4000', '127.0.0.1:4000', 'same-origin'],
    ['http://127.0.0.1:3000', '127.0.0.1:3000', 'cross-site'],
  ]) {
    const response = await http(request(origin, host, site), ['candidate-entry', 'parse']);
    assert.equal(response.status, 403); assert.equal((await response.json()).error.code, 'INVALID_REQUEST_ORIGIN');
  }
  process.env.NODE_ENV = 'production';
  assert.equal((await http(request('http://127.0.0.1:3000'), ['candidate-entry', 'parse'])).status, 403);
  process.env.NODE_ENV = 'development';
  const storage = resolve('storage/uploads/mra-v2/resumes');
  const files = readdirSync(storage, { recursive: true }).filter(path => typeof path === 'string');
  for (const [extension, type] of [['.pdf', 'application/pdf'], ['.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']]) {
    const path = files.find(path => path.endsWith(extension)); assert.ok(path);
    const file = new File([readFileSync(join(storage, path))], `stored-resume${extension}`, { type });
    const response = await http(request('http://127.0.0.1:3000', undefined, undefined, file), ['candidate-entry', 'parse']);
    assert.equal(response.status, 200, `Stored ${extension} parse failed with ${response.status}`);
    const parsed = await response.json(); assert.ok(parsed.data.data.email || parsed.data.data.skills?.length);
    if (expectedMode) assert.equal(parsed.data.extractionMode, expectedMode);
  }
  if (process.argv[2]) {
    const file = new File([readFileSync(resolve(process.argv[2]))], 'review-resume.pdf', { type: 'application/pdf' });
    const response = await http(request('http://127.0.0.1:3000', undefined, undefined, file), ['candidate-entry', 'parse']);
    assert.equal(response.status, 200);
    const parsed = (await response.json()).data;
    if (expectedMode) assert.equal(parsed.extractionMode, expectedMode);
    const data = parsed.data;
    assert.ok(data.firstName, 'The supplied resume must extract a first name');
    assert.ok(data.lastName, 'The supplied resume must extract the stated name initials');
    assert.ok(data.currentCompany && data.currentDesignation && data.highestQualification);
    assert.ok(data.skills.length && data.technologies.length);
    console.log('PASS: supplied PDF extracted name, initials, current employer/designation, qualification, skills and technologies through the web handler and live AI service.');
  }
  console.log('PASS: loopback, localhost and LAN parsing plus login origin checks; cross-site, foreign-host and wrong-port rejection; strict production origin; real stored PDF and DOCX through the running AI service. No database writes.');
} finally {
  process.env = originalEnv;
  assert.equal(dirname(directory), resolve('.'));
  assert.match(basename(directory), /^\.api_test_[a-f0-9]{16}$/);
  rmSync(directory, { recursive: true });
}
