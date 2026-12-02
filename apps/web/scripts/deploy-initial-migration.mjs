// Guarded first deployment only. For later approved releases use migrate deploy.
import assert from 'node:assert/strict';
import { writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { Prisma, PrismaClient } from '@prisma/client';
const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const url = new URL(process.env.DATABASE_URL || '');
assert.equal(url.protocol, 'mysql:');
assert.equal(decodeURIComponent(url.pathname.slice(1)), 'mra_v3');
const migrationName = '20261119123000_initial_v3';
const sql = readFileSync(new URL(`../prisma/migrations/${migrationName}/migration.sql`, import.meta.url), 'utf8');
assert.equal((sql.match(/^CREATE TABLE /gm) || []).length, 51);
assert.equal((sql.match(/^CREATE UNIQUE INDEX uq_/gm) || []).length, 6);
assert.equal((sql.match(/ADD CONSTRAINT ck_/g) || []).length, 10);
assert.ok(!/(?:^|;)\s*(?:DROP|TRUNCATE|DELETE|UPDATE|INSERT)\b/i.test(sql.replace(/^--.*$/gm, '')));
const checksum = createHash('sha256').update(sql).digest('hex');
const db = new PrismaClient();
const stringify = value => JSON.stringify(value, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2);
function cli(args) {
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], { env: process.env, encoding: 'utf8', windowsHide: true });
  if (result.status !== 0) {
    // Do not print a connection URL or credentials through CLI diagnostics.
    let diagnostic = `${result.stdout || ''}\n${result.stderr || ''}`;
    for (const secret of [process.env.DATABASE_URL, url.password, decodeURIComponent(url.password)]) {
      if (secret) diagnostic = diagnostic.replaceAll(secret, '[redacted]');
    }
    console.error(diagnostic);
    throw new Error(`Prisma ${args.slice(0, 2).join(' ')} failed; inspect migration status before any retry.`);
  }
  return result.stdout;
}
async function main() {
  const server = await db.$queryRaw`SELECT VERSION() AS version, DATABASE() AS databaseName, @@collation_database AS collationName`;
  assert.equal(server[0].databaseName, 'mra_v3');
  const tables = await db.$queryRaw`SELECT TABLE_NAME AS tableName FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()`;
  assert.equal(tables.length, 0, 'Initial deployment refused: destination is not empty. No reset or cleanup attempted.');
  const before = { observedAt: new Date().toISOString(), server, tables, migrationName, checksum, userAuthorized: true };
  writeFileSync(new URL('../../../docs/database/pre-migration-state.json', import.meta.url), stringify(before) + '\n');
  // This is the first database write to the user-confirmed target. No reset,
  // db push, shadow database or introspection overwrite is involved.
  cli(['migrate', 'deploy']);
  const migrations = await db.$queryRaw`SELECT migration_name AS name, checksum, finished_at AS finishedAt, rolled_back_at AS rolledBackAt FROM _prisma_migrations`;
  assert.equal(migrations.length, 1);
  assert.equal(migrations[0].name, migrationName);
  assert.equal(migrations[0].checksum, checksum);
  assert.ok(migrations[0].finishedAt);
  assert.equal(migrations[0].rolledBackAt, null);
  const tableCount = await db.$queryRaw`SELECT COUNT(*) AS count FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE'`;
  assert.equal(Number(tableCount[0].count), 52);
  const checks = await db.$queryRaw`SELECT TABLE_NAME AS tableName, CONSTRAINT_NAME AS name, ENFORCED AS enforced FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_TYPE = 'CHECK' ORDER BY CONSTRAINT_NAME`;
  assert.equal(checks.length, 10);
  assert.ok(checks.every(check => check.enforced === 'YES'));
  const expressions = await db.$queryRaw`SELECT TABLE_NAME AS tableName, INDEX_NAME AS name, EXPRESSION AS expression FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND EXPRESSION IS NOT NULL ORDER BY INDEX_NAME`;
  assert.equal(expressions.length, 6);
  const emailColumn = await db.$queryRaw`SELECT COLLATION_NAME AS collationName FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'candidate_profiles' AND COLUMN_NAME = 'email'`;
  assert.equal(emailColumn[0].collationName, 'utf8mb4_0900_ai_ci');
  const foreignKeys = await db.$queryRaw`SELECT COUNT(*) AS count FROM information_schema.TABLE_CONSTRAINTS WHERE CONSTRAINT_SCHEMA = DATABASE() AND CONSTRAINT_TYPE = 'FOREIGN KEY'`;
  const expectedForeignKeys = Prisma.dmmf.datamodel.models.flatMap(model => model.fields.filter(field => field.relationFromFields?.length)).length;
  assert.equal(Number(foreignKeys[0].count), expectedForeignKeys);
  const fullTextIndexes = await db.$queryRaw`SELECT TABLE_NAME AS tableName, INDEX_NAME AS name FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND INDEX_TYPE = 'FULLTEXT'`;
  assert.equal(fullTextIndexes.length, 2);
  for (const model of Prisma.dmmf.datamodel.models) {
    const table = model.dbName || model.name;
    assert.match(table, /^[a-z_]+$/);
    const rows = await db.$queryRawUnsafe(`SELECT COUNT(*) AS count FROM \`${table}\``);
    assert.equal(Number(rows[0].count), 0, `Unexpected business records in ${table}`);
  }
  const status = cli(['migrate', 'status']);
  cli(['migrate', 'diff', '--from-schema-datasource', 'prisma/schema.prisma', '--to-schema-datamodel', 'prisma/schema.prisma', '--exit-code']);
  const report = { observedAt: new Date().toISOString(), server, migrations, applicationTableCount: 51, totalTableCount: 52, foreignKeyCount: expectedForeignKeys, checks, functionalUniqueIndexes: expressions, fullTextIndexes, candidateEmailCollation: emailColumn[0].collationName, modeledSchemaDrift: false, businessRowCount: 0, status: status.includes('up to date') ? 'up to date' : 'check CLI status' };
  writeFileSync(new URL('../../../docs/database/migration-verification.json', import.meta.url), stringify(report) + '\n');
  console.log(stringify(report));
}
try {
  await main();
} catch (error) {
  console.error(`Initial deployment stopped: ${error.code || error.name}. ${error instanceof assert.AssertionError ? error.message : 'See preceding diagnostics. No destructive recovery attempted.'}`);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
