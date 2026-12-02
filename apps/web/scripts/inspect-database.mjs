// Read-only metadata inspection. Never prints connection strings or business rows.
import { createRequire } from 'node:module';
import { PrismaClient } from '@prisma/client';
const nextRequire = createRequire(import.meta.resolve('next/package.json'));
const { loadEnvConfig } = nextRequire('@next/env');
loadEnvConfig(process.cwd());

async function main() {
  const raw = process.env.DATABASE_URL;
  if (!raw || /USERNAME|PASSWORD|replace-with/.test(raw)) {
    console.log('SKIPPED: configure real DATABASE_URL credentials in apps/web/.env.');
    process.exitCode = 2;
    return;
  }
  const url = new URL(raw);
  if (url.protocol !== 'mysql:' || decodeURIComponent(url.pathname.slice(1)) !== 'mra_v3') {
    throw new Error('Inspection requires a MySQL URL targeting mra_v3.');
  }
  url.searchParams.set('connect_timeout', '5');
  const db = new PrismaClient({ datasources: { db: { url: url.toString() } } });
  let stage = 'server';
  try {
    const server = await db.$queryRaw`SELECT VERSION() AS version, DATABASE() AS databaseName, @@collation_database AS collationName`;
    stage = 'metadata';
    const tables = await db.$queryRaw`SELECT TABLE_NAME AS tableName, TABLE_TYPE AS tableType, TABLE_COLLATION AS collationName FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME`;
    const columns = await db.$queryRaw`SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName, COLUMN_TYPE AS columnType, IS_NULLABLE AS isNullable, COLUMN_DEFAULT AS defaultValue, COLLATION_NAME AS collationName, EXTRA AS extra FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME, ORDINAL_POSITION`;
    const indexes = await db.$queryRaw`SELECT TABLE_NAME AS tableName, INDEX_NAME AS indexName, NON_UNIQUE AS nonUnique, SEQ_IN_INDEX AS position, COLUMN_NAME AS columnName FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX`;
    const foreignKeys = await db.$queryRaw`SELECT TABLE_NAME AS tableName, CONSTRAINT_NAME AS constraintName, COLUMN_NAME AS columnName, REFERENCED_TABLE_NAME AS referencedTable, REFERENCED_COLUMN_NAME AS referencedColumn FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA = DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL`;
    console.log(JSON.stringify({ server, tables, columns, indexes, foreignKeys }, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2));
  } catch (error) {
    // Prisma error messages can include host/credential details; emit only a safe code.
    const message = String(error.message || '');
    const reason = /Authentication|access denied/i.test(message) ? 'AUTHENTICATION_FAILED'
      : /reach database|ECONNREFUSED|timed out/i.test(message) ? 'SERVER_UNREACHABLE'
      : /environment variable|not found/i.test(message) ? 'CONFIGURATION_ERROR'
      : /database[^\n]*does not exist|unknown database/i.test(message) ? 'DATABASE_NOT_FOUND'
      : /engine|library/i.test(message) ? 'ENGINE_INITIALIZATION_FAILED'
      : /BigInt|serialize/i.test(message) ? 'METADATA_SERIALIZATION_ERROR'
      : 'CONNECTION_ERROR';
    console.error(`Read-only inspection failed at ${stage} (${error.code || error.errorCode || reason}; ${error.name || 'Error'}). No writes attempted.`);
    process.exitCode = 1;
  } finally {
    await db.$disconnect();
  }
}
main().catch(() => { console.error('Invalid database inspection configuration.'); process.exitCode = 1; });
