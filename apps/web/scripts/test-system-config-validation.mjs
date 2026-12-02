import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { loadSystemConfigCore } from './system-config-test-runtime.mjs';
const compiled = loadSystemConfigCore(); const { core } = compiled; let checks = 0;
const rejects = (key, value) => { assert.throws(() => core.validateValue(core.lookupDefinition(key), value)); checks++; };
try {
  assert.equal(core.categories.length, 8); assert.equal(new Set(core.definitions.map(item => item.key)).size, core.definitions.length); checks++;
  for (const def of core.definitions.filter(item => item.initial !== undefined)) { core.validateValue(def, def.initial); checks++; }
  rejects('PASSWORD_MIN_LENGTH', 7); rejects('PASSWORD_HASH_COST', 11); rejects('PASSWORD_MIN_LENGTH', '8'); rejects('MAX_UPLOAD_SIZE_MB', 1.5);
  rejects('MAX_UPLOAD_SIZE_MB', 0); rejects('REPORT_CACHE_TTL', -1); rejects('AI_MATCH_THRESHOLD', Infinity); rejects('AI_MATCH_THRESHOLD', true);
  rejects('CONFIGURATION_CHANGE_LOGGING_ENABLED', false); rejects('RESUME_VERSIONING_ENABLED', false); rejects('NOTIFICATION_RETRY_LIMIT', 5);
  rejects('NOTIFICATION_RETRY_INTERVALS', [0, 1, 2]); rejects('AI_EXTRACTION_SETTINGS', null); rejects('AI_EXTRACTION_SETTINGS', 'not JSON');
  rejects('AI_EXTRACTION_SETTINGS', { nested: { api_key: 'fixture-secret' } }); rejects('AI_EXTRACTION_SETTINGS', { bypassApproval: true });
  rejects('AI_EXTRACTION_SETTINGS', JSON.parse('{"__proto__":{"elevate":true}}')); rejects('EMAIL_SENDER_NAME', 'Bearer fixture-token');
  rejects('AI_PRIMARY_MODEL', 'sk-fixtureOnlyNeverPersist012345'); rejects('EMAIL_SENDER_ADDRESS', 'not-an-email');
  rejects('EMAIL_SENDER_NAME', 'mysql://example:example@host/db'); rejects('DEFAULT_REPORT_FORMAT', 'EXE');
  let nested = {}; for (let depth = 0; depth < 15; depth++) nested = { child: nested }; rejects('AI_EXTRACTION_SETTINGS', nested);
  core.validateValue(core.lookupDefinition('ALLOWED_FILE_TYPES'), ['application/pdf']); checks++;
  assert.equal(core.lookupDefinition('ACCESS_TOKEN_TTL').initial, undefined); assert.equal(core.lookupDefinition('AI_MATCH_THRESHOLD').editable, false); checks++;
  writeFileSync(new URL('../../../docs/database/system-config-unit-test-results.json', import.meta.url), JSON.stringify({ observedAt: new Date().toISOString(), checks, passed: true, databaseQueries: 0 }, null, 2) + '\n');
  console.log(`PASS: ${checks} configuration validation/catalog unit checks; no database access.`);
} finally { compiled.cleanup(); }
