import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, cpSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
import { resolve, dirname, basename, join } from 'node:path';
import { PrismaClient, RequirementStatus } from '@prisma/client';

const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const source = new URL(process.env.DATABASE_URL);
assert.equal(source.protocol, 'mysql:'); assert.equal(source.pathname, '/mra_v3');
const suffix = randomBytes(8).toString('hex');
const database = `mra_v3_requirement_states_test_${suffix}`;
const testUrl = new URL(source); testUrl.pathname = `/${database}`;
const directory = resolve(`.requirement_states_test_${suffix}`);
assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.requirement_states_test_[a-f0-9]{16}$/);
const admin = new PrismaClient({ log: [] });
const db = new PrismaClient({ datasources: { db: { url: testUrl.toString() } }, log: [] });
let created = false;
const latest = '20261124120000_requirement_workflow_states';
function migrate() {
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy', '--schema', join(directory, 'schema.prisma')], { env: { ...process.env, DATABASE_URL: testUrl.toString() }, encoding: 'utf8', windowsHide: true });
  assert.equal(result.status, 0, 'Disposable migration replay failed');
}
try {
  mkdirSync(join(directory, 'migrations'), { recursive: true });
  copyFileSync('prisma/schema.prisma', join(directory, 'schema.prisma'));
  for (const item of readdirSync('prisma/migrations', { withFileTypes: true })) if (item.name !== latest) cpSync(join('prisma/migrations', item.name), join(directory, 'migrations', item.name), { recursive: item.isDirectory() });
  await admin.$executeRawUnsafe(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`); created = true;
  migrate();
  const user = await db.user.create({ data: { email: 'states@fixture.test', passwordHash: '!DISABLED', firstName: 'States', lastName: 'Fixture' } });
  const client = await db.client.create({ data: { name: 'States Fixture', createdById: user.id } });
  const oldStatuses = ['NEW', 'ASSIGNED', 'IN_PROGRESS', 'ON_HOLD', 'CLOSED', 'CANCELLED'];
  const mapped = ['OPEN', 'ASSIGNED', 'SOURCING', 'ON_HOLD', 'CLOSED', 'CLOSED'];
  for (const [index, status] of oldStatuses.entries()) {
    const id = BigInt(index + 1);
    await db.$executeRaw`INSERT INTO requirements (id, requirement_code, client_id, title, created_by_id, status, updated_at) VALUES (${id}, ${`STATE-${index}`}, ${client.id}, ${`Fixture ${index}`}, ${user.id}, ${status}, '2026-10-01 00:00:00.000')`;
    const previous = index ? oldStatuses[index - 1] : null;
    await db.$executeRaw`INSERT INTO requirement_status_history (requirement_id, from_status, to_status, changed_by_id, changed_at) VALUES (${id}, ${previous}, ${status}, ${user.id}, '2026-10-01 00:00:00.000')`;
  }
  cpSync(join('prisma/migrations', latest), join(directory, 'migrations', latest), { recursive: true });
  migrate();
  const rows = await db.requirement.findMany({ orderBy: { id: 'asc' }, select: { id: true, status: true, updatedAt: true } });
  assert.deepEqual(rows.map(row => row.status), mapped);
  assert.ok(rows.every(row => row.updatedAt.toISOString() === '2026-10-01T00:00:00.000Z'));
  const history = await db.requirementStatusHistory.findMany({ orderBy: { requirementId: 'asc' } });
  assert.deepEqual(history.map(row => row.toStatus), mapped);
  assert.deepEqual(history.map(row => row.fromStatus), [null, ...mapped.slice(0, -1)]);
  const audits = await db.auditLog.findMany({ where: { action: 'REQUIREMENT_STATUS_MIGRATED' } });
  assert.equal(audits.length, 3);
  assert.deepEqual(audits.map(row => row.oldValues.status).sort(), ['CANCELLED', 'IN_PROGRESS', 'NEW']);
  assert.equal(await db.requirement.count({ where: { status: 'ON_HOLD' } }), 1);
  assert.equal(await db.requirementStatusHistory.count(), 6);
  for (const status of Object.values(RequirementStatus)) {
    await db.requirement.create({ data: { requirementCode: `NEW-${status}`, clientId: client.id, createdById: user.id, title: status, status } });
  }
  const defaultRow = await db.requirement.create({ data: { requirementCode: 'DEFAULT-STATE', clientId: client.id, createdById: user.id, title: 'Default state' } });
  assert.equal(defaultRow.status, 'OPEN');
  await assert.rejects(db.$executeRaw`UPDATE requirements SET status = 'NEW' WHERE id = ${rows[0].id}`);
  console.log('PASS: legacy requirements/history migrated; On Hold and timestamps preserved; audit originals retained; all eight states accepted; default Open; old states rejected');
} finally {
  await db.$disconnect();
  if (created) await admin.$executeRawUnsafe(`DROP DATABASE \`${database}\``);
  await admin.$disconnect();
  assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.requirement_states_test_[a-f0-9]{16}$/); rmSync(directory, { recursive: true, force: true });
  console.log('Removed only task-created migration fixtures.');
}
