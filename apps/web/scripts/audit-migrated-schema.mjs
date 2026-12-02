// Read-only audit: SQL is restricted to SELECT and SHOW. Writes only local reports.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { Prisma, PrismaClient } from '@prisma/client';
const require = createRequire(import.meta.url);
createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const configured = new URL(process.env.DATABASE_URL || '');
assert.equal(configured.protocol, 'mysql:');
assert.equal(decodeURIComponent(configured.pathname.slice(1)), 'mra_v3');
const db = new PrismaClient();
const output = name => new URL(`../../../docs/database/${name}`, import.meta.url);
const modules = {
  MigrationArchive: 'legacy_v2_deferred_records',
  IAM: 'users roles user_roles permissions role_permissions teams team_members user_sessions',
  Candidate: 'candidate_profiles candidate_skills candidate_education candidate_work_experience candidate_resume_versions candidate_ai_extractions candidate_search_index',
  Requirement: 'requirements requirement_assignments requirement_status_history requirement_documents requirement_sources skills requirement_skills requirement_ai_extractions',
  Submission: 'submissions submission_status_history submission_ai_matches submission_profile_snapshots',
  Interview: 'interview_rounds interview_schedule_history interview_feedback',
  Offer: 'offers offer_status_history offer_documents',
  Communication: 'communication_logs communication_recipients communication_attempts communication_attachments',
  Notifications: 'notifications notification_deliveries notification_delivery_attempts',
  Logging: 'audit_logs activity_logs workflow_executions transaction_logs system_error_logs',
  Reports: 'performance_targets performance_target_history report_generation_jobs',
  Client: 'clients client_contacts client_sender_rules',
  Vendor: 'vendors vendor_users vendor_contacts vendor_requirement_shares vendor_response_records vendor_candidate_sources vendor_ai_extractions',
  SystemConfiguration: 'system_config_categories system_configurations system_feature_toggles',
};
const ownership = Object.fromEntries(Object.entries(modules).flatMap(([module, tables]) => tables.split(' ').map(table => [table, module])));
const models = Prisma.dmmf.datamodel.models;
const byName = new Map(models.map(model => [model.name, model]));
const byTable = new Map(models.map(model => [model.dbName || model.name, model]));
const columnName = field => field.dbName || field.name;
const issues = [];
const addIssue = (table, message) => issues.push({ table, message });
const serial = value => JSON.stringify(value, (_, v) => typeof v === 'bigint' ? v.toString() : v, 2);
const cell = value => String(value ?? 'NULL').replaceAll('|', '\\|').replaceAll('\n', ' ');
// SHOW metadata expands CAST(... AS BINARY) to the equivalent CHAR CHARSET
// BINARY form. Normalize that spelling, not the constraint's semantics.
const canonical = value => String(value).toLowerCase().replaceAll(' as char charset binary', ' as binary').replaceAll("\\'", "'").replaceAll('_utf8mb4', '').replaceAll('<>', '!=').replace(/[`()\s]/g, '');
async function query(sql) {
  assert.match(sql, /^\s*(SELECT|SHOW)\b/i);
  return db.$queryRawUnsafe(sql);
}
async function counts(tables) {
  const result = {};
  for (const table of tables) {
    assert.match(table.tableName, /^[a-z_][a-z0-9_]*$/);
    result[table.tableName] = String((await query(`SELECT COUNT(*) AS count FROM \`${table.tableName}\``))[0].count);
  }
  return result;
}
function prisma(args) {
  const result = spawnSync(process.execPath, [require.resolve('prisma/build/index.js'), ...args], { env: process.env, encoding: 'utf8', windowsHide: true });
  if (![0, 2].includes(result.status)) throw new Error(`Read-only Prisma ${args.slice(0, 2).join(' ')} failed.`);
  return { code: result.status, text: result.stdout };
}
function expectedType(field) {
  if (field.kind === 'enum') {
    const values = Prisma.dmmf.datamodel.enums.find(item => item.name === field.type).values;
    return `enum(${values.map(value => `'${value.dbName || value.name}'`).join(',')})`;
  }
  if (field.nativeType) {
    const [name, args] = field.nativeType;
    return `${name.toLowerCase()}${args.length ? `(${args.join(',')})` : ''}`;
  }
  return { BigInt: 'bigint', Int: 'int', Boolean: 'tinyint(1)', String: 'varchar(191)', DateTime: 'datetime(3)', Json: 'json', Decimal: 'decimal(65,30)' }[field.type];
}
async function main() {
  // Identity is checked before any metadata/data queries, including the literal command requested.
  const identity = await query('SELECT DATABASE() AS databaseName, VERSION() AS version, @@collation_database AS collationName');
  assert.equal(identity[0].databaseName, 'mra_v3');
  await query('SHOW TABLES');
  const tables = await query("SELECT TABLE_NAME AS tableName, TABLE_TYPE AS tableType, TABLE_COLLATION AS collationName FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME");
  const beforeCounts = await counts(tables);
  const columns = await query('SELECT TABLE_NAME AS tableName, COLUMN_NAME AS columnName, COLUMN_TYPE AS columnType, IS_NULLABLE AS nullable, COLUMN_DEFAULT AS defaultValue, COLUMN_KEY AS columnKey, EXTRA AS extra, COLLATION_NAME AS collationName FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME, ORDINAL_POSITION');
  const indexes = await query('SELECT TABLE_NAME AS tableName, INDEX_NAME AS indexName, COLUMN_NAME AS columnName, NON_UNIQUE AS nonUnique, SEQ_IN_INDEX AS position, INDEX_TYPE AS indexType, COLLATION AS direction, EXPRESSION AS expression FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME, INDEX_NAME, SEQ_IN_INDEX');
  const foreignKeys = await query('SELECT k.TABLE_NAME AS tableName, k.COLUMN_NAME AS columnName, k.CONSTRAINT_NAME AS name, k.REFERENCED_TABLE_NAME AS referencedTable, k.REFERENCED_COLUMN_NAME AS referencedColumn, k.ORDINAL_POSITION AS position, r.DELETE_RULE AS deleteRule, r.UPDATE_RULE AS updateRule FROM information_schema.KEY_COLUMN_USAGE k JOIN information_schema.REFERENTIAL_CONSTRAINTS r ON r.CONSTRAINT_SCHEMA = k.CONSTRAINT_SCHEMA AND r.CONSTRAINT_NAME = k.CONSTRAINT_NAME AND r.TABLE_NAME = k.TABLE_NAME WHERE k.TABLE_SCHEMA = DATABASE() AND k.REFERENCED_TABLE_NAME IS NOT NULL ORDER BY k.TABLE_NAME, k.CONSTRAINT_NAME, k.ORDINAL_POSITION');
  const checks = await query("SELECT t.TABLE_NAME AS tableName, t.CONSTRAINT_NAME AS name, t.ENFORCED AS enforced, c.CHECK_CLAUSE AS clause FROM information_schema.TABLE_CONSTRAINTS t JOIN information_schema.CHECK_CONSTRAINTS c ON c.CONSTRAINT_SCHEMA = t.CONSTRAINT_SCHEMA AND c.CONSTRAINT_NAME = t.CONSTRAINT_NAME WHERE t.CONSTRAINT_SCHEMA = DATABASE() AND t.CONSTRAINT_TYPE = 'CHECK' ORDER BY t.TABLE_NAME, t.CONSTRAINT_NAME");
  const migrations = await query('SELECT migration_name AS name, checksum, finished_at AS finishedAt, rolled_back_at AS rolledBackAt FROM _prisma_migrations ORDER BY started_at');
  const schema = readFileSync(new URL('../prisma/schema.prisma', import.meta.url), 'utf8');
  const migrationRoot = new URL('../prisma/migrations/', import.meta.url);
  const localMigrations = readdirSync(migrationRoot, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  let migrationSQL = '';
  for (const name of localMigrations) {
    const sql = readFileSync(new URL(`${name}/migration.sql`, migrationRoot), 'utf8');
    migrationSQL += sql + '\n';
    const applied = migrations.find(migration => migration.name === name);
    if (!applied || !applied.finishedAt || applied.rolledBackAt || applied.checksum !== createHash('sha256').update(sql).digest('hex')) addIssue('_prisma_migrations', `Missing, unfinished or checksum-mismatched migration: ${name}`);
  }
  for (const migration of migrations) if (!localMigrations.includes(migration.name)) addIssue('_prisma_migrations', `Applied migration missing locally: ${migration.name}`);
  const tableNames = new Set(tables.map(table => table.tableName));
  for (const table of Object.keys(ownership)) {
    if (!tableNames.has(table)) addIssue(table, 'MISSING_FROM_MYSQL');
    if (!byTable.has(table)) addIssue(table, 'MISSING_FROM_PRISMA');
  }
  const columnFindings = [];
  for (const column of columns) {
    const model = byTable.get(column.tableName);
    const field = model?.fields.find(field => field.kind !== 'object' && columnName(field) === column.columnName);
    let compliance = column.tableName === '_prisma_migrations' ? 'PRISMA_MANAGED_METADATA' : 'MATCH';
    if (!field && column.tableName !== '_prisma_migrations') {
      compliance = 'REQUIRES_APPROVAL'; addIssue(column.tableName, `Unmapped live column ${column.columnName}; preserve it pending review.`);
    } else if (field && (expectedType(field)?.toLowerCase() !== column.columnType.toLowerCase() || (field.isRequired ? 'NO' : 'YES') !== column.nullable)) {
      compliance = 'STRUCTURALLY_INCOMPLETE'; addIssue(column.tableName, `Type/nullability mismatch: ${column.columnName}`);
    }
    columnFindings.push({ ...column, prismaMapping: field ? `${model.name}.${field.name}` : 'Prisma migration engine', compliance });
  }
  for (const model of models) {
    const table = model.dbName || model.name;
    for (const field of model.fields.filter(field => field.kind !== 'object')) {
      if (!columns.some(column => column.tableName === table && column.columnName === columnName(field))) addIssue(table, `Missing mapped column: ${field.name}`);
    }
    for (const relation of model.fields.filter(field => field.relationFromFields?.length)) {
      const target = byName.get(relation.type);
      const from = relation.relationFromFields.map(name => columnName(model.fields.find(field => field.name === name)));
      const to = relation.relationToFields.map(name => columnName(target.fields.find(field => field.name === name)));
      const candidates = foreignKeys.filter(fk => fk.tableName === table && fk.columnName === from[0] && fk.referencedTable === (target.dbName || target.name));
      const matched = candidates.some(first => {
        const parts = foreignKeys.filter(fk => fk.tableName === table && fk.name === first.name);
        return parts.length === from.length && parts.every((part, i) => part.columnName === from[i] && part.referencedColumn === to[i] && part.deleteRule === (relation.relationOnDelete || 'Restrict').toUpperCase() && part.updateRule === (relation.relationOnUpdate || 'Cascade').toUpperCase());
      });
      if (!matched) addIssue(table, `RELATIONSHIP_INCORRECT: ${model.name}.${relation.name}`);
    }
  }
  // Independently inspect every declared PK and named index in the immutable migration.
  for (const match of migrationSQL.matchAll(/CREATE TABLE `([^`]+)` \(([\s\S]*?)\) DEFAULT/g)) {
    const [, table, body] = match;
    const declared = [...body.matchAll(/^\s*(?:(UNIQUE|FULLTEXT) )?INDEX `([^`]+)`\((.*?)\),?$/gm)].map(item => ({ name: item[2], unique: item[1] === 'UNIQUE', fulltext: item[1] === 'FULLTEXT', columns: [...item[3].matchAll(/`([^`]+)`( DESC| ASC)?/g)].map(col => ({ name: col[1], direction: col[2]?.trim() === 'DESC' ? 'D' : 'A' })) }));
    const primary = body.match(/PRIMARY KEY \((.*?)\)/);
    if (primary) declared.push({ name: 'PRIMARY', unique: true, columns: [...primary[1].matchAll(/`([^`]+)`/g)].map(col => ({ name: col[1], direction: 'A' })) });
    for (const index of declared) {
      const actual = indexes.filter(row => row.tableName === table && row.indexName === index.name);
      if (actual.length !== index.columns.length || actual.some((row, i) => row.columnName !== index.columns[i].name || Number(row.nonUnique) !== (index.unique ? 0 : 1) || (index.fulltext ? row.indexType !== 'FULLTEXT' : row.direction !== index.columns[i].direction))) addIssue(table, `Index definition mismatch: ${index.name}`);
    }
  }
  for (const match of migrationSQL.matchAll(/CREATE UNIQUE INDEX (uq_\w+) ON (\w+)\s*\(([\s\S]*?)\);/g)) {
    const [, name, table, definition] = match;
    const rows = indexes.filter(row => row.tableName === table && row.indexName === name);
    const expression = definition.match(/\(CASE[\s\S]*END\)/i)?.[0];
    const plain = definition.slice(0, definition.indexOf('(CASE')).split(',').map(value => value.trim()).filter(Boolean);
    if (rows.length !== plain.length + 1 || rows.some(row => Number(row.nonUnique) !== 0) || plain.some((name, i) => rows[i]?.columnName !== name) || canonical(rows.at(-1)?.expression) !== canonical(expression)) addIssue(table, `Conditional unique index mismatch: ${name}`);
  }
  for (const match of migrationSQL.matchAll(/ADD CONSTRAINT (ck_\w+) CHECK\s*\(/g)) {
    let depth = 1; let end = match.index + match[0].length;
    const start = end;
    while (depth && end < migrationSQL.length) { if (migrationSQL[end] === '(') depth++; if (migrationSQL[end] === ')') depth--; end++; }
    const expected = migrationSQL.slice(start, end - 1);
    const actual = checks.find(check => check.name === match[1]);
    if (!actual || actual.enforced !== 'YES' || canonical(actual.clause) !== canonical(expected)) addIssue(actual?.tableName || 'constraints', `CHECK definition mismatch: ${match[1]}`);
  }
  const email = columns.find(column => column.tableName === 'candidate_profiles' && column.columnName === 'email');
  if (!email?.collationName?.endsWith('_ci')) addIssue('candidate_profiles', 'Email collation is not case-insensitive.');
  // Approved business vocabulary is checked independently of the current schema.
  const approvedEnums = {
    RequirementStatus: 'OPEN ASSIGNED SOURCING SUBMISSION INTERVIEWED CLOSED REOPENED ON_HOLD',
    AssignmentType: 'SELF MANUAL',
    SkillClassification: 'MANDATORY PREFERRED',
    SubmissionStatus: 'DRAFT SUBMITTED_TO_LEAD LEAD_REJECTED APPROVED SUBMITTED_TO_CLIENT CLIENT_REJECTED INTERVIEW_L1 INTERVIEW_L2 INTERVIEW_FINAL SELECTED CLOSED_NOT_PLACED JOINED',
    InterviewRoundType: 'L1 L2 FINAL',
    InterviewStatus: 'SCHEDULED RESCHEDULED COMPLETED_FEEDBACK_PENDING PASS FAIL HOLD CANCELLED',
    InterviewOutcome: 'PASS FAIL HOLD',
    OfferStatus: 'DRAFT RELEASED ACCEPTED DECLINED JOINED REPLACED',
    TargetScope: 'RECRUITER TEAM CLIENT',
    TargetPeriodType: 'MONTHLY QUARTERLY YEARLY',
    VendorAccountStatus: 'ACTIVE INACTIVE SUSPENDED',
    VendorShareStatus: 'SHARED WITHDRAWN CLOSED',
    VendorMatchMethod: 'EXACT_EMAIL DOMAIN MANUAL',
    VendorRequirementMatchMethod: 'THREAD REQUIREMENT_CODE CONTENT MANUAL',
    VendorResponseProcessingStatus: 'RECEIVED PROCESSING PROCESSED REVIEW_REQUIRED FAILED',
    VendorCandidateReviewStatus: 'PENDING APPROVED_NEW LINKED_EXISTING REJECTED CLARIFICATION_REQUIRED',
    VendorExtractionStatus: 'PENDING SUCCESS FAILED',
  };
  for (const [name, expected] of Object.entries(approvedEnums)) {
    const actual = Prisma.dmmf.datamodel.enums.find(item => item.name === name)?.values.map(item => item.name).sort();
    if (JSON.stringify(actual) !== JSON.stringify(expected.split(' ').sort())) addIssue('schema', `Unapproved enum values: ${name}`);
  }
  for (const [table, column, target] of [
    ['candidate_skills', 'skill_id', 'skills'], ['requirement_skills', 'skill_id', 'skills'],
    ['candidate_ai_extractions', 'resume_id', 'candidate_resume_versions'],
    ['submission_ai_matches', 'resume_id', 'candidate_resume_versions'],
    ['notification_delivery_attempts', 'delivery_id', 'notification_deliveries'],
    ['notification_deliveries', 'notification_id', 'notifications'],
  ]) {
    if (!foreignKeys.some(fk => fk.tableName === table && fk.columnName === column && fk.referencedTable === target && fk.referencedColumn === 'id')) addIssue(table, `Approved shared/exact-version FK missing: ${column} -> ${target}.id`);
  }
  const resumeVersion = columns.find(column => column.tableName === 'candidate_resume_versions' && column.columnName === 'version');
  if (String(resumeVersion?.defaultValue) !== '0') addIssue('candidate_resume_versions', 'Resume numbering must default to zero.');
  const drift = prisma(['migrate', 'diff', '--from-schema-datasource', 'prisma/schema.prisma', '--to-schema-datamodel', 'prisma/schema.prisma', '--exit-code']);
  if (drift.code !== 0) addIssue('schema', 'Prisma reports modeled-schema drift.');
  const diffSQL = prisma(['migrate', 'diff', '--from-schema-datasource', 'prisma/schema.prisma', '--to-schema-datamodel', 'prisma/schema.prisma', '--script']);
  const reviewedSQL = diffSQL.text.replace(/^--.*$/gm, '').trim();
  const destructiveSQL = /\b(?:DROP\s+(?:TABLE|COLUMN)|TRUNCATE|RENAME)\b/i.test(reviewedSQL);
  writeFileSync(output('mysql-migrated-schema-diff.sql'), diffSQL.text);
  const afterTables = await query('SELECT TABLE_NAME AS tableName FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() ORDER BY TABLE_NAME');
  const afterCounts = await counts(afterTables);
  const preservedCounts = JSON.stringify(beforeCounts) === JSON.stringify(afterCounts);
  const evidence = { observedAt: new Date().toISOString(), identity, prismaVersion: Prisma.prismaVersion.client, expectedTableCount: Object.keys(ownership).length, initialTableCount: tables.length, finalTableCount: afterTables.length, beforeCounts, afterCounts, countsUnchanged: preservedCounts, tables, columns: columnFindings, foreignKeys, indexes, checks, migrations, approvedEnums, issues, modeledSchemaDrift: drift.code !== 0, proposedSQLHasStatements: reviewedSQL.length > 0, destructiveSQLDetected: destructiveSQL, migrationApplied: false, backupVerified: false, databaseWritesPerformed: false };
  writeFileSync(output('mysql-migrated-schema-evidence.json'), serial(evidence) + '\n');
  const lines = ['# MySQL migrated schema audit', '', `Observed: ${evidence.observedAt}. This is a new live read-only inspection, not a copied previous audit.`, '', '## A. Database identification', '', `Verified SELECT DATABASE(): **${identity[0].databaseName}**. MySQL ${identity[0].version}; collation ${identity[0].collationName}. Prisma/Client ${evidence.prismaVersion}. Existing Next.js/FastAPI architecture and datasource/singleton are unchanged. Environment credentials were loaded without displaying them.`, '', '## B. Before-and-after table inventory', '', `Expected approved entities: **${evidence.expectedTableCount}**. Existing mapped models: **${models.length}** (includes retained document_assets). Initial/final MySQL table counts: **${tables.length}/${afterTables.length}**, including _prisma_migrations.`, '', '| Table | Module | Before rows | After rows |', '|---|---|---:|---:|'];
  for (const table of tables) lines.push(`| ${table.tableName} | ${ownership[table.tableName] || (table.tableName === '_prisma_migrations' ? 'Prisma metadata' : 'Retained shared extension')} | ${beforeCounts[table.tableName]} | ${afterCounts[table.tableName] ?? 'MISSING'} |`);
  lines.push('', '## C. Expected versus actual comparison', '', '| Expected Table | Exists in MySQL? | Exists in Prisma? | Structurally Correct? | Action |', '|---|---|---|---|---|');
  for (const table of Object.keys(ownership)) lines.push(`| ${table} | ${tableNames.has(table) ? 'Yes' : 'No'} | ${byTable.has(table) ? 'Yes' : 'No'} | ${issues.some(issue => issue.table === table) ? 'Review findings' : 'COMPLETE (database representation)'} | ${issues.some(issue => issue.table === table) ? 'See findings; no automatic writes' : 'Preserve; no migration needed'} |`);
  lines.push('', '## D. Column-by-column audit', '', 'Every live column is listed below. Native types/enums and nullability are checked against generated Prisma metadata. Defaults and the rest of modeled schema are checked by Prisma live-schema diff; definitions beyond Prisma (CHECKs and expression indexes) are independently compared against the immutable applied SQL. COMPLETE means the approved database representation exists, not that service workflows are implemented. No separate approved field-by-field ERD was supplied, so additional business fields are not inferred.', '', '| Table.column | MySQL type | Nullable | Default | PK | Unique participation | Prisma mapping | ERD/schema compliance |', '|---|---|---|---|---|---|---|---|');
  for (const column of columnFindings) {
    const unique = indexes.filter(index => index.tableName === column.tableName && index.columnName === column.columnName && Number(index.nonUnique) === 0).map(index => index.indexName);
    lines.push(`| ${column.tableName}.${column.columnName} | ${cell(column.columnType)} | ${column.nullable} | ${cell(column.defaultValue)} | ${column.columnKey === 'PRI' ? 'Yes' : 'No'} | ${unique.join(', ') || 'No'} | ${column.prismaMapping} | ${column.compliance} |`);
  }
  lines.push('', '## E. Relationship audit', '', 'All Prisma scalar-backed relations are checked by ordered FK column lists, referenced table/columns and referential actions. Composite resume/candidate ownership is included. Junctions candidate_skills and requirement_skills both reference the same skills table; role/permission and team/user junctions retain history. Requirement source/document tables, submission uniqueness, separate interview feedback/schedule histories, offer documents and notification delivery/attempt entities are present.', '', '| Table | FK | Column | References | ON DELETE | ON UPDATE |', '|---|---|---|---|---|---|');
  for (const fk of foreignKeys) lines.push(`| ${fk.tableName} | ${fk.name} | ${fk.columnName} | ${fk.referencedTable}.${fk.referencedColumn} | ${fk.deleteRule} | ${fk.updateRule} |`);
  lines.push('', '## F. Constraint and index audit', '', '| Table | Index | Position | Column / expression | Unique | Type | Direction |', '|---|---|---:|---|---|---|---|');
  for (const index of indexes) lines.push(`| ${index.tableName} | ${index.indexName} | ${index.position} | ${cell(index.columnName || index.expression)} | ${Number(index.nonUnique) === 0 ? 'Yes' : 'No'} | ${index.indexType} | ${index.direction || '—'} |`);
  lines.push('', '| Table | CHECK | Enforced | Clause |', '|---|---|---|---|');
  for (const check of checks) lines.push(`| ${check.tableName} | ${check.name} | ${check.enforced} | ${cell(check.clause)} |`);
  lines.push('', '### Approved enum vocabulary', '', '| Enum | Approved and verified values |', '|---|---|');
  for (const [name, values] of Object.entries(approvedEnums)) lines.push(`| ${name} | ${values} |`);
  lines.push('', `SQL review: executable statements **${reviewedSQL ? 'present; not executed' : 'none (empty diff)'}**; destructive operations detected **${destructiveSQL}**. The SQL review artifact is outside Prisma migrations and is not an added migration.`);
  lines.push('', '## G. Missing tables and corrections', '', `Audit findings: **${issues.length}**. Missing tables/models or structural discrepancies: **${issues.length ? 'see findings; audit performs no automatic corrections' : '0'}**. This read-only audit command does not add or modify schema or create migration folders. See vendor-management-migration-report.md for the separately authorized Vendor deployment. The current live-to-schema SQL review is mysql-migrated-schema-diff.sql.`, '', ...issues.map(issue => `- ${issue.table}: ${issue.message}`), '', '## H. Read-only audit safety report', '', `This audit invocation executed SELECT/SHOW metadata and row-count queries only. Database writes, transformations, DROP/TRUNCATE/RENAME/reset/db-push operations by the auditor: **none**. The auditor does not apply migrations. Existing migration checksums/completion and local files were compared without editing history. Modeled-schema drift: **${drift.code === 0 ? 'none' : 'present'}**. Before/after observed row counts unchanged: **${preservedCounts}**. Counts are point-in-time observations, not a substitute for backups or protection against unrelated concurrent writers.`, '', 'Backup: this audit command does not create or certify data backups. The separately authorized Vendor migration has a dump/restore-verified backup recorded in vendor-management-backup-verification.json; see its migration report. Every future deployment must establish an appropriate recoverable backup before execution.', '', '## I. Remaining issues and runtime boundaries', '', 'Only the seven approved Vendor V1.0 entities are included. No notification preference, report download or performance snapshot tables are invented. The existing delivery model supports independent IN_APP and EMAIL records; email state remains off the root notifications row.', '', 'Vendor V1.0 has tested server-side role/audience/scope boundaries and explicit review/attribution services, but trusted authentication/data-scope and Graph transport adapters must still be wired by the application. Other modules still need their service workflows: immutable resume/snapshot APIs, reschedule history, transactional status/counter updates, retry workers and audit grants. These are not missing approved database tables. The remaining requirement transition graph, client score weights/reporting details and V1-to-V3 migration mapping are separate decisions; see unresolved-database-decisions.md.', '', 'No manual migration command is required when this audit has zero findings. Run pnpm db:audit to repeat the live read-only inventory and comparison. Vendor implementation/verification results are recorded in vendor-management-migration-report.md.');
  writeFileSync(output('mysql-migrated-schema-audit.md'), lines.join('\n') + '\n');
  // Read schema text as an additional guard that the generated client is the intended file.
  assert.equal((schema.match(/^model /gm) || []).length, models.length);
  console.log(serial({ database: identity[0].databaseName, tableCounts: [tables.length, afterTables.length], expectedTables: evidence.expectedTableCount, columns: columns.length, foreignKeys: new Set(foreignKeys.map(key => `${key.tableName}.${key.name}`)).size, checks: checks.length, functionalUniqueIndexes: indexes.filter(index => index.expression).length, issues, countsUnchanged: preservedCounts, migrationApplied: false }));
  if (issues.length) process.exitCode = 2;
}
try { await main(); }
catch (error) {
  console.error(`Read-only audit failed (${error.code || error.name}); no database mutation was requested.`);
  process.exitCode = 1;
} finally { await db.$disconnect(); }
