// Creates a real backup outside the repository and proves it can be restored.
// No target writes. Only this invocation's random restore database is removed.
import assert from 'node:assert/strict';
import { randomBytes, createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdirSync, openSync, closeSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { homedir } from 'node:os';
import { PrismaClient } from '@prisma/client';
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const url = new URL(process.env.DATABASE_URL || '');
assert.equal(url.protocol, 'mysql:'); assert.equal(decodeURIComponent(url.pathname.slice(1)), 'mra_v3');
const db = new PrismaClient();
const workflowFollowup = process.argv.includes('--workflow-recovery');
const candidateFollowup = process.argv.includes('--followup-candidates');
const restoreName = `mra_v3_backup_verify_${randomBytes(8).toString('hex')}`;
assert.match(restoreName, /^mra_v3_backup_verify_[a-f0-9]{16}$/);
let created = false; let backupStage = 'identity';
const directory = join(homedir(), '.codex', 'backups', 'mra-v3');
mkdirSync(directory, { recursive: true });
const backupPath = join(directory, `before_v2_${workflowFollowup ? 'workflow_recovery' : candidateFollowup ? 'candidate_recovery' : 'import'}_${new Date().toISOString().replace(/[:.]/g, '-')}_${randomBytes(4).toString('hex')}.sql`);
const common = [`--host=${url.hostname}`, `--port=${url.port || '3306'}`, `--user=${decodeURIComponent(url.username)}`, '--default-character-set=utf8mb4'];
// Password is passed only through the child environment, never shell arguments,
// process output, a connection URL in a command line, or a credential file.
const childEnv = { ...process.env, MYSQL_PWD: decodeURIComponent(url.password) };
async function snapshot(database) {
  assert.match(database, /^mra_v3(?:_backup_verify_[a-f0-9]{16})?$/);
  const tables = await db.$queryRawUnsafe(`SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = '${database}' AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME`);
  const rows = {};
  for (const table of tables) {
    assert.match(table.name, /^[a-z0-9_]+$/);
    const count = await db.$queryRawUnsafe(`SELECT COUNT(*) AS count FROM \`${database}\`.\`${table.name}\``);
    const checksum = await db.$queryRawUnsafe(`CHECKSUM TABLE \`${database}\`.\`${table.name}\` EXTENDED`);
    // Prisma's MySQL driver exposes CHECKSUM's anonymous result as f0/f1.
    const value = checksum[0].Checksum ?? checksum[0].f1;
    assert.ok(value !== undefined && value !== null, 'Missing physical table checksum');
    rows[table.name] = { count: String(count[0].count), checksum: String(value) };
  }
  return rows;
}
try {
  const identity = await db.$queryRaw`SELECT DATABASE() AS databaseName`;
  assert.equal(identity[0].databaseName, 'mra_v3');
  const imported = await db.auditLog.count({ where: { action: 'V2_IMPORT_COMPLETED' } });
  assert.equal(imported, workflowFollowup || candidateFollowup ? 1 : 0, 'Unexpected initial-import state; preserve existing backup evidence.');
  backupStage = 'source snapshot';
  const before = await snapshot('mra_v3');
  backupStage = 'dump';
  const fd = openSync(backupPath, 'wx', 0o600);
  let dump;
  try {
    dump = spawnSync('mysqldump.exe', [...common, '--single-transaction', '--routines', '--triggers', '--events', '--hex-blob', '--no-tablespaces', '--column-statistics=0', '--set-gtid-purged=OFF', 'mra_v3'], { env: childEnv, stdio: ['ignore', fd, 'pipe'], windowsHide: true });
  } finally { closeSync(fd); }
  assert.equal(dump.status, 0, 'mysqldump failed; backup is not verified.');
  assert.ok(statSync(backupPath).size > 0);
  const bytes = readFileSync(backupPath);
  assert.ok(!/\bUSE\s+`?mra_v3`?\s*;/i.test(bytes.toString()), 'Backup must not redirect restoration to the source database.');
  backupStage = 'restore';
  await db.$executeRawUnsafe(`CREATE DATABASE \`${restoreName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`);
  created = true;
  const restore = spawnSync('mysql.exe', [...common, `--database=${restoreName}`], { env: childEnv, input: bytes, stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
  assert.equal(restore.status, 0, 'Backup restore failed; no target migration is allowed.');
  backupStage = 'restore comparison';
  const restored = await snapshot(restoreName);
  const after = await snapshot('mra_v3');
  assert.deepEqual(restored, before, 'Restored row counts/checksums differ from the source snapshot.');
  assert.deepEqual(after, before, 'Source changed during backup verification; obtain a fresh consistent backup.');
  const report = { database: 'mra_v3', verifiedAt: new Date().toISOString(), backupPath, sha256: createHash('sha256').update(bytes).digest('hex'), bytes: bytes.length, tableCount: Object.keys(before).length, recoveredSuccessfully: true, sourceUnchangedDuringVerification: true, rowCountsAndChecksums: before, restoreDatabaseRemoved: true };
  // Remove only our random, freshly-created restore database, then certify cleanup.
  await db.$executeRawUnsafe(`DROP DATABASE \`${restoreName}\``); created = false;
  writeFileSync(new URL(`../../../docs/database/${workflowFollowup ? 'v2-workflow-recovery' : candidateFollowup ? 'v2-candidate-recovery' : 'v2-import'}-backup-verification.json`, import.meta.url), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ database: report.database, backupPath, bytes: bytes.length, tablesRestored: report.tableCount, recoveredSuccessfully: true, sourceUnchanged: true }, null, 2));
} catch (error) {
  console.error(`Backup verification failed at ${backupStage} (${error.code || error.name}); target database was not modified.`);
  process.exitCode = 1;
} finally {
  if (created) await db.$executeRawUnsafe(`DROP DATABASE \`${restoreName}\``);
  await db.$disconnect();
}

