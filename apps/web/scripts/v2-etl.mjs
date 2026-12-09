// Snapshot ETL coordinator. Existing conversion/import scripts own DB semantics.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { validateAccounting } from './v2-etl-validation.mjs';

const web = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = resolve(web, '../..');
const staging = join(homedir(), '.codex/backups/mra-v3/v2-import-source');
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const mode = process.argv[2] || 'status';
const allowed = ['status', 'prepare', 'validate', 'dry-run', 'apply', 'verify'];
assert.ok(allowed.includes(mode) && process.argv.length <= 3, 'Use v2-etl.mjs ' + allowed.join('|'));

function run(script, args = []) {
  console.log('ETL stage: ' + script);
  const python = script.endsWith('.py');
  const result = spawnSync(python ? 'python' : process.execPath,
    [python ? join(root, script) : join(web, 'scripts', script), ...args],
    { cwd: web, stdio: 'inherit', windowsHide: true });
  assert.ok(!result.error && result.status === 0, 'ETL stage failed; subsequent stages were stopped');
}

function validate() {
  const manifest = read(join(staging, 'manifest.json'));
  const bytes = readFileSync(join(staging, 'import-plan.json'));
  assert.equal(hash(bytes), readFileSync(join(staging, 'import-plan.sha256'), 'utf8').trim(), 'Plan hash mismatch');
  const plan = JSON.parse(bytes);
  assert.equal(plan.rulesSha256, hash(readFileSync(join(root, 'docs/database/mra-v2-client-cleanup-rules.json'))), 'Client rules changed');
  const source = {};
  for (const [collection, info] of Object.entries(manifest.collections)) {
    assert.match(collection, /^[a-z_]+$/);
    const bytes = readFileSync(join(staging, collection + '.json'));
    assert.equal(hash(bytes), info.sha256, 'Source collection hash mismatch');
    source[collection] = JSON.parse(bytes);
  }
  console.log(JSON.stringify({ validated: true, ...validateAccounting(manifest, plan, source) }, null, 2));
}

async function main() {
  if (mode === 'status') {
    const executionPath = join(root, 'docs/database/mra-v2-import-execution.json');
    const execution = existsSync(executionPath) ? read(executionPath) : null;
    console.log(JSON.stringify({ mode, sourceStaged: existsSync(join(staging, 'manifest.json')), planExists: existsSync(join(staging, 'import-plan.json')), recordedInitialImportPassed: execution?.passed === true, completedAt: execution?.completedAt ?? null, note: 'Offline evidence only. verify compares the original snapshot; later application edits and follow-up migrations can invalidate those comparisons.' }, null, 2));
    return;
  }
  if (mode === 'prepare') {
    // Never replace private plans or initial backup evidence during a rerun.
    for (const path of [join(staging, 'manifest.json'), join(staging, 'import-plan.json'), join(root, 'docs/database/v2-import-backup-verification.json'), join(root, 'docs/database/mra-v2-import-execution.json')]) {
      assert.ok(!existsSync(path), 'Existing batch evidence found. Preserve it; use validate/verify or a separately designed follow-up batch.');
    }
    createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(web);
    const { PrismaClient } = await import('@prisma/client');
    const url = new URL(process.env.DATABASE_URL || '');
    assert.equal(url.protocol, 'mysql:');
    assert.equal(decodeURIComponent(url.pathname.slice(1)), 'mra_v3');
    const db = new PrismaClient();
    try {
      assert.equal(await db.auditLog.count({ where: { action: 'V2_IMPORT_COMPLETED' } }), 0, 'Database already has a completed import');
    } finally { await db.$disconnect(); }
    run('infrastructure/scripts/prepare-v2-import.py');
    run('backup-v2-import.mjs');
    run('v2-collation-keys.mjs');
    run('plan-v2-import.mjs');
    validate();
    return;
  }
  validate();
  if (mode !== 'validate') run('import-v2-data.mjs', ['--' + mode]);
}

main().catch(error => {
  // Source rows/Prisma failures can contain personal data. Avoid dumping them.
  if (error instanceof assert.AssertionError) console.error(error.message.split('\n')[0]);
  console.error('ETL stopped. Preserve the batch artifacts. Check prerequisites, hashes, existing-batch guards and the failed stage; never delete evidence to force a retry.');
  process.exitCode = 1;
});
