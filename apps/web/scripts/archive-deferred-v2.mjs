import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { Prisma, PrismaClient } from '@prisma/client';

createRequire(import.meta.resolve('next/package.json'))('@next/env').loadEnvConfig(process.cwd());
const db = new PrismaClient();
const archiveTable = 'legacy_v2_deferred_records';

async function snapshot() {
  const tables = await db.$queryRaw`
    SELECT TABLE_NAME AS name FROM information_schema.TABLES
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_TYPE = 'BASE TABLE' ORDER BY TABLE_NAME
  `;
  const snapshot = {};
  for (const { name } of tables) {
    if (name === archiveTable || name === '_prisma_migrations') continue;
    assert.match(name, /^[a-z_]+$/);
    const [row] = await db.$queryRawUnsafe('CHECKSUM TABLE `' + name + '` EXTENDED');
    const checksum = row.Checksum ?? row.f1;
    assert.ok(checksum !== null && checksum !== undefined);
    snapshot[name] = String(checksum);
  }
  return snapshot;
}

function key(row) {
  return row.sourceCollection + ':' + row.sourceObjectId;
}

try {
  const [identity] = await db.$queryRaw`SELECT DATABASE() AS name`;
  assert.equal(identity.name, 'mra_v3');
  const source = spawnSync('python', ['../../infrastructure/scripts/read-deferred-v2-bson.py'], {
    encoding: 'utf8', maxBuffer: 128 * 1024 * 1024, windowsHide: true,
  });
  assert.equal(source.status, 0, 'Failed to read approved records from the original backup');
  const records = source.stdout.trim().split(/\r?\n/).map(line => {
    const row = JSON.parse(line);
    return { ...row, sourceDocument: Buffer.from(row.sourceDocument, 'base64') };
  });
  assert.equal(records.length, 2812);
  const expected = new Map(records.map(row => [key(row), row]));
  assert.equal(expected.size, records.length);
  const before = await snapshot();

  const inserted = await db.$transaction(async tx => {
    const stored = await tx.legacyV2DeferredRecord.findMany();
    assert.ok(stored.every(row => expected.has(key(row))), 'Unexpected archive record');
    const existing = new Set(stored.map(key));
    const missing = records.filter(row => !existing.has(key(row)));
    for (let offset = 0; offset < missing.length; offset += 20) {
      await tx.legacyV2DeferredRecord.createMany({ data: missing.slice(offset, offset + 20) });
    }
    const results = await tx.legacyV2DeferredRecord.findMany();
    assert.equal(results.length, records.length);
    for (const row of results) {
      const original = expected.get(key(row));
      assert.ok(original && Buffer.from(row.sourceDocument).equals(original.sourceDocument), 'Archived BSON mismatch');
      assert.equal(row.sourceArchiveHash, original.sourceArchiveHash);
      assert.equal(row.reviewReason, original.reviewReason);
      assert.equal(row.reviewField, original.reviewField);
    }
    return missing.length;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 120000 });

  assert.deepEqual(await snapshot(), before, 'An operational table checksum changed during archival');
  const countsByCollection = {};
  for (const { sourceCollection } of records) {
    countsByCollection[sourceCollection] = (countsByCollection[sourceCollection] ?? 0) + 1;
  }
  const report = {
    database: identity.name,
    archiveTable,
    verifiedAt: new Date().toISOString(),
    total: records.length,
    insertedThisRun: inserted,
    countsByCollection,
    originalBsonVerified: true,
    operationalTablesUnchanged: Object.keys(before).length,
    sourceArchiveHash: records[0].sourceArchiveHash,
  };
  writeFileSync(new URL('../../../docs/database/mra-v2-deferred-archive-verification.json', import.meta.url), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} catch (error) {
  console.error('Deferred archive failed (' + (error.code ?? error.name) + ').');
  if (error instanceof assert.AssertionError) console.error(error.message.split('\n')[0]);
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
