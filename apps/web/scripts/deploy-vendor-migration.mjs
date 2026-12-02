// Applies only the reviewed additive Vendor migration after a verified backup.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const url = new URL(process.env.DATABASE_URL || '');
assert.equal(url.protocol, 'mysql:'); assert.equal(decodeURIComponent(url.pathname.slice(1)), 'mra_v3');
const db = new PrismaClient();
const reportPath = name => new URL(`../../../docs/database/${name}`, import.meta.url);
const name = '20261119140000_vendor_management_v1';
const sql = readFileSync(new URL(`../prisma/migrations/${name}/migration.sql`, import.meta.url), 'utf8');
const checksum = createHash('sha256').update(sql).digest('hex');
const newTables = ['vendors', 'vendor_users', 'vendor_contacts', 'vendor_requirement_shares', 'vendor_response_records', 'vendor_candidate_sources', 'vendor_ai_extractions'];
const cleanSQL = sql.replace(/^--.*$/gm, '').trim();
const statements = cleanSQL.split(';').map(part => part.trim()).filter(Boolean);
for (const statement of statements) assert.match(statement, /^(?:CREATE TABLE|CREATE (?:UNIQUE )?INDEX|ALTER TABLE [\w`]+ ADD (?:COLUMN|CONSTRAINT))\b/i, 'Unexpected SQL operation; deployment refused.');
assert.deepEqual([...sql.matchAll(/CREATE TABLE `(\w+)`/g)].map(match => match[1]).sort(), [...newTables].sort());
for (const match of sql.matchAll(/ALTER TABLE `?(\w+)`?/g)) assert.ok([...newTables, 'submissions', 'communication_logs'].includes(match[1]));
assert.ok(!/\b(?:DROP|TRUNCATE|RENAME|MODIFY|CHANGE)\b/i.test(cleanSQL));
function cli(args) {
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], { env: process.env, encoding: 'utf8', windowsHide: true });
  if (result.status !== 0) {
    let diagnostic = `${result.stdout || ''}\n${result.stderr || ''}`;
    for (const secret of [process.env.DATABASE_URL, url.password, decodeURIComponent(url.password)]) if (secret) diagnostic = diagnostic.replaceAll(secret, '[redacted]');
    console.error(diagnostic); throw new Error('Prisma migration command failed; no destructive recovery attempted.');
  }
  return result.stdout;
}
async function legacyDigest(tables, columnDefinitions) {
  const hashes = {};
  for (const table of tables.filter(table => table !== '_prisma_migrations')) {
    assert.match(table, /^[a-z_]+$/);
    const columns = columnDefinitions.filter(column => column.tableName === table).map(column => column.columnName);
    columns.forEach(column => assert.match(column, /^[a-z_]+$/));
    const rows = await db.$queryRawUnsafe(`SELECT SHA2(CAST(JSON_ARRAY(${columns.map(column => `\`${column}\``).join(',')}) AS CHAR CHARACTER SET utf8mb4), 256) AS digest FROM \`${table}\``);
    hashes[table] = { rows: rows.length, digest: createHash('sha256').update(rows.map(row => row.digest).sort().join('\n')).digest('hex') };
  }
  return hashes;
}
try {
  const identity = await db.$queryRaw`SELECT DATABASE() AS databaseName, VERSION() AS version`;
  assert.equal(identity[0].databaseName, 'mra_v3');
  const backup = JSON.parse(readFileSync(reportPath('vendor-management-backup-verification.json'), 'utf8'));
  assert.equal(backup.database, 'mra_v3'); assert.equal(backup.recoveredSuccessfully, true); assert.equal(backup.restoreDatabaseRemoved, true);
  assert.equal(createHash('sha256').update(readFileSync(backup.backupPath)).digest('hex'), backup.sha256);
  let beforeTables, beforeMigrations, columns, before;
  if (process.argv.includes('--verify-only')) {
    const baseline = JSON.parse(readFileSync(reportPath('vendor-management-deployment-before.json'), 'utf8'));
    assert.equal(baseline.migrationChecksum, checksum);
    assert.equal(baseline.backupSha256, backup.sha256);
    beforeTables = baseline.beforeTables; beforeMigrations = baseline.beforeMigrations; before = baseline.legacyData;
    columns = baseline.columns || JSON.parse(readFileSync(reportPath('vendor-management-pre-change.json'), 'utf8')).columns;
  } else {
  beforeTables = (await db.$queryRaw`SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME`).map(table => table.name);
  assert.deepEqual([...beforeTables].sort(), Object.keys(backup.rowCountsAndChecksums).sort(), 'Destination structure changed since backup.');
  for (const table of beforeTables) {
    assert.match(table, /^[a-z_]+$/);
    const counts = await db.$queryRawUnsafe(`SELECT COUNT(*) AS count FROM \`${table}\``);
    const sums = await db.$queryRawUnsafe(`CHECKSUM TABLE \`${table}\` EXTENDED`);
    assert.equal(String(counts[0].count), backup.rowCountsAndChecksums[table].count, `Fresh backup required: ${table} changed.`);
    assert.equal(String(sums[0].Checksum), backup.rowCountsAndChecksums[table].checksum, `Fresh backup required: ${table} changed.`);
  }
  assert.ok(newTables.every(table => !beforeTables.includes(table)), 'Vendor tables already exist; do not recreate them.');
  beforeMigrations = await db.$queryRaw`SELECT migration_name AS name, checksum, finished_at AS finishedAt, rolled_back_at AS rolledBackAt FROM _prisma_migrations ORDER BY started_at`;
  assert.ok(!beforeMigrations.some(migration => migration.name === name));
  assert.ok(beforeMigrations.every(migration => migration.finishedAt && !migration.rolledBackAt));
  const migrationRoot = new URL('../prisma/migrations/', import.meta.url);
  const local = readdirSync(migrationRoot, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  assert.deepEqual(local, [...beforeMigrations.map(migration => migration.name), name].sort(), 'Unreviewed pending migration detected.');
  for (const migration of beforeMigrations) assert.equal(createHash('sha256').update(readFileSync(new URL(`${migration.name}/migration.sql`, migrationRoot))).digest('hex'), migration.checksum);
  columns = await db.$queryRaw`SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME, ORDINAL_POSITION`;
  before = await legacyDigest(beforeTables, columns);
  writeFileSync(reportPath('vendor-management-deployment-before.json'), JSON.stringify({ observedAt: new Date().toISOString(), identity, beforeTables, beforeMigrations, columns, legacyData: before, backupSha256: backup.sha256, migrationChecksum: checksum }, null, 2) + '\n');
  // User authorized this reviewed, backed-up, additive migration in the ERD task.
  cli(['migrate', 'deploy']);
  }
  const afterTables = (await db.$queryRaw`SELECT TABLE_NAME AS name FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME`).map(table => table.name);
  assert.deepEqual([...afterTables].sort(), [...beforeTables, ...newTables].sort());
  assert.deepEqual(await legacyDigest(beforeTables, columns), before, 'Existing column values changed during deployment.');
  const afterMigrations = await db.$queryRaw`SELECT migration_name AS name, checksum, finished_at AS finishedAt, rolled_back_at AS rolledBackAt FROM _prisma_migrations ORDER BY started_at`;
  const applied = afterMigrations.find(migration => migration.name === name);
  assert.equal(applied?.checksum, checksum); assert.ok(applied.finishedAt); assert.equal(applied.rolledBackAt, null);
  for (const existing of beforeMigrations) assert.equal(JSON.stringify(afterMigrations.find(migration => migration.name === existing.name)), JSON.stringify(existing));
  const audit = spawnSync(process.execPath, ['scripts/audit-migrated-schema.mjs'], { env: process.env, encoding: 'utf8', windowsHide: true });
  assert.equal(audit.status, 0, 'Post-deployment audit failed; inspect audit evidence without resetting.');
  const evidence = JSON.parse(readFileSync(reportPath('mysql-migrated-schema-evidence.json'), 'utf8'));
  assert.equal(evidence.issues.length, 0); assert.equal(evidence.modeledSchemaDrift, false);
  cli(['migrate', 'status']);
  const report = { appliedAt: applied.finishedAt, verifiedAt: new Date().toISOString(), database: 'mra_v3', migration: applied, initialTableCount: beforeTables.length, finalTableCount: afterTables.length, newTables, backupPath: backup.backupPath, backupVerified: true, legacyColumnHashesPreserved: true, originalMigrationsUnchanged: true, auditFindings: evidence.issues, modeledSchemaDrift: evidence.modeledSchemaDrift, foreignKeys: new Set(evidence.foreignKeys.map(key => `${key.tableName}.${key.name}`)).size, checkConstraints: evidence.checks.length, functionalUniqueIndexes: evidence.indexes.filter(index => index.expression).length, databaseReset: false };
  writeFileSync(reportPath('vendor-management-deployment-verification.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error(`Vendor deployment stopped (${error.code || error.name}): ${error instanceof assert.AssertionError ? error.message : 'Inspect preceding diagnostics; no destructive recovery attempted.'}`);
  process.exitCode = 1;
} finally { await db.$disconnect(); }
