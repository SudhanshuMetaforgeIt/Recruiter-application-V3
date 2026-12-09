import assert from 'node:assert/strict';
import { test } from 'node:test';
import { validateAccounting } from './v2-etl-validation.mjs';

const id = '1234567890abcdef12345678';
function fixture() {
  return [{ archiveSha256: 'hash', collections: { candidates: { documents: 1 } } },
    { version: 1, sourceSha256: 'hash', sourceCounts: { candidates: 1 }, decisions: [{ collection: 'candidates', sourceId: id, outcome: 'IMPORTED' }], mappings: { candidates: { [id]: { model: 'candidate', id: '100' } } }, rows: { candidate: [{ id: '100' }] }, copies: [] },
    { candidates: [{ _id: id }] }];
}
test('accounts for each source identity and mapped target', () => {
  assert.equal(validateAccounting(...fixture()).sourceDocuments, 1);
});
for (const [name, mutate] of [
  ['missing decision', f => { f[1].decisions = []; }],
  ['duplicate decision', f => { f[1].decisions.push(f[1].decisions[0]); }],
  ['same count but wrong identity', f => { f[1].decisions[0].sourceId = 'abcdef1234567890abcdef12'; }],
  ['missing mapped target', f => { f[1].rows.candidate = []; }],
  ['wrong archive', f => { f[1].sourceSha256 = 'other'; }],
  ['duplicate source identity', f => { f[2].candidates.push(f[2].candidates[0]); f[0].collections.candidates.documents = 2; f[1].sourceCounts.candidates = 2; }],
]) test('rejects ' + name, () => {
  const f = fixture(); mutate(f); assert.throws(() => validateAccounting(...f));
});
