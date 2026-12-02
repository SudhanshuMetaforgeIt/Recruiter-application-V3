import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { resolve, join, basename, dirname } from 'node:path';
import { PrismaClient } from '@prisma/client';
const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
export function loadSystemConfigCore() {
  const suffix = randomBytes(8).toString('hex');
  const directory = resolve(`.system_config_test_${suffix}`);
  assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.system_config_test_[a-f0-9]{16}$/);
  mkdirSync(directory);
    const files = ['http', 'service', 'seed', 'runtime', 'auth', 'catalog'].map(name => `modules/system-config/server/${name}.ts`);
    const compile = spawnSync(process.execPath, [require.resolve('typescript/lib/tsc.js'), '--target', 'ES2022', '--module', 'CommonJS', '--moduleResolution', 'Node', '--strict', '--esModuleInterop', '--skipLibCheck', '--outDir', directory, ...files], { encoding: 'utf8', windowsHide: true });
    if (compile.status !== 0) { rmSync(directory, { recursive: true }); console.error(compile.stdout); throw new Error('Module compilation failed.'); }
    const core = Object.assign({}, ...['http', 'service', 'seed', 'runtime', 'auth', 'catalog'].map(name => require(join(directory, `${name}.js`))));
    return { core, cleanup() { assert.equal(dirname(directory), resolve('.')); assert.match(basename(directory), /^\.system_config_test_[a-f0-9]{16}$/); rmSync(directory, { recursive: true }); } };
}
export async function systemConfigTest(run) {
  const url = new URL(process.env.DATABASE_URL || '');
  assert.equal(url.protocol, 'mysql:'); assert.equal(decodeURIComponent(url.pathname.slice(1)), 'mra_v3');
  const database = `mra_v3_system_config_test_${randomBytes(8).toString('hex')}`;
  const temporaryUrl = new URL(url); temporaryUrl.pathname = `/${database}`;
  const compiled = loadSystemConfigCore();
  const admin = new PrismaClient(); const db = new PrismaClient({ datasources: { db: { url: temporaryUrl.toString() } } });
  let created = false;
  try {
    await admin.$executeRawUnsafe(`CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`); created = true;
    const migrated = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: temporaryUrl.toString() }, encoding: 'utf8', windowsHide: true });
    if (migrated.status !== 0) { let output = `${migrated.stdout}\n${migrated.stderr}`; for (const secret of [temporaryUrl.toString(), url.password, decodeURIComponent(url.password)]) if (secret) output = output.replaceAll(secret, '[redacted]'); console.error(output); throw new Error('Disposable replay failed.'); }
    console.log('PASS: all migrations replayed on disposable MySQL');
    await run({ db, core: compiled.core, databaseUrl: temporaryUrl.toString(), require });
  } finally {
    await db.$disconnect(); if (created) await admin.$executeRawUnsafe(`DROP DATABASE \`${database}\``); await admin.$disconnect();
    compiled.cleanup();
    console.log('Removed only task-created test database and compiled test directory.');
  }
}
