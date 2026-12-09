import assert from 'node:assert/strict';

// Exact identity accounting catches omissions even when aggregate counts agree.
export function validateAccounting(manifest, plan, source) {
  assert.equal(plan.version, 1, 'Unsupported plan version');
  assert.equal(plan.sourceSha256, manifest.archiveSha256, 'Wrong source archive');
  const pending = new Set();
  for (const [collection, info] of Object.entries(manifest.collections)) {
    assert.match(collection, /^[a-z_]+$/, 'Unsafe collection name');
    const rows = source[collection];
    assert.equal(rows?.length, info.documents, 'Source count mismatch: ' + collection);
    assert.equal(plan.sourceCounts[collection], info.documents, 'Plan count mismatch: ' + collection);
    for (const row of rows) {
      // Mongo permits string keys (the counter collection uses one).
      assert.ok(typeof row._id === 'string' && row._id.length > 0, 'Invalid source identity');
      const key = collection + ':' + row._id;
      assert.ok(!pending.has(key), 'Duplicate source identity');
      pending.add(key);
    }
  }
  const outcomes = {};
  for (const decision of plan.decisions) {
    assert.ok(pending.delete(decision.collection + ':' + decision.sourceId), 'Duplicate or unknown decision');
    assert.ok(typeof decision.outcome === 'string' && decision.outcome.length, 'Missing outcome');
    outcomes[decision.outcome] = (outcomes[decision.outcome] || 0) + 1;
  }
  assert.equal(pending.size, 0, 'Source records lack a decision');
  const targetIds = new Map(Object.entries(plan.rows).map(([model, rows]) => [model, new Set(rows.map(row => String(row.id)))]));
  for (const [collection, mappings] of Object.entries(plan.mappings)) {
    const ids = new Set(source[collection]?.map(row => row._id));
    for (const [sourceId, target] of Object.entries(mappings)) {
      assert.ok(ids.has(sourceId), 'Mapping references unknown source');
      assert.ok(targetIds.get(target.model)?.has(String(target.id)), 'Mapping references missing target');
    }
  }
  return { sourceDocuments: plan.decisions.length, outcomes, rowsByModel: Object.fromEntries(Object.entries(plan.rows).map(([model, rows]) => [model, rows.length])), filesToCopy: plan.copies.length };
}
