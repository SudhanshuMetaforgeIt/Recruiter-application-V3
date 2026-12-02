export const categories = [
  ['AUTHENTICATION_SECURITY', 'Authentication & Security', 'Session and password policies. Deployment secrets stay outside this module.'],
  ['EMAIL_INTEGRATION', 'Email Integration', 'Microsoft Graph delivery settings, without credentials.'],
  ['AI_CONFIGURATION', 'AI Configuration', 'Provider routing and extraction behavior.'],
  ['NOTIFICATIONS', 'Notifications', 'Independent delivery channels and approved retry policy.'],
  ['WORKFLOW_CONFIGURATION', 'Workflow Configuration', 'Recruitment workflows retain their approved lifecycle rules.'],
  ['DOCUMENT_MANAGEMENT', 'Document Management', 'Private documents, file limits and immutable resume versions.'],
  ['REPORTS_PERFORMANCE', 'Reports & Performance', 'Report defaults, availability and caching.'],
  ['AUDIT_LOGGING', 'Audit & Logging', 'Mandatory immutable audit history and technical log retention.'],
] as const;
export type DataType = 'STRING' | 'INTEGER' | 'DECIMAL' | 'BOOLEAN' | 'JSON';
export type Rules = { min?: number; max?: number; allowed?: (string | number | boolean)[]; exact?: unknown; format?: 'identifier' | 'email' };
export type Definition = { key: string; name: string; category: string; type: DataType; mode: 'HOT_RELOAD' | 'RESTART_REQUIRED'; editable: boolean; rules: Rules; initial?: unknown; reason?: string; mandatory?: boolean };
const names = (key: string) => key.toLowerCase().split('_').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
function definition(category: string, key: string, type: DataType, extra: Partial<Definition> = {}): Definition {
  return { key, name: names(key), category, type, mode: 'RESTART_REQUIRED', editable: true, rules: {}, ...extra };
}
const security = 'AUTHENTICATION_SECURITY', notifications = 'NOTIFICATIONS';
export const definitions: Definition[] = [
  definition(security, 'PASSWORD_MIN_LENGTH', 'INTEGER', { initial: 8, rules: { min: 8 }, mandatory: true }),
  definition(security, 'PASSWORD_HASH_COST', 'INTEGER', { initial: 12, rules: { min: 12 }, mandatory: true }),
  definition(security, 'PASSWORD_COMPLEXITY_RULES', 'JSON', { editable: false, reason: 'Complexity policy requires approval; no arbitrary rule is seeded.' }),
  ...['ACCESS_TOKEN_TTL', 'REFRESH_TOKEN_TTL', 'PASSWORD_RESET_TOKEN_TTL'].map(key => definition(security, key, 'INTEGER', { rules: { min: 1 }, reason: 'Duration/units require an explicitly approved deployment policy.' })),
  definition(security, 'LOGIN_RATE_LIMIT', 'JSON', { editable: false, reason: 'Rate-limit policy and schema are not finalized.' }),
  definition('EMAIL_INTEGRATION', 'EMAIL_PROVIDER', 'STRING', { initial: 'MICROSOFT_GRAPH', editable: false, rules: { exact: 'MICROSOFT_GRAPH' } }),
  definition('EMAIL_INTEGRATION', 'EMAIL_RETRY_LIMIT', 'INTEGER', { rules: { min: 0 } }),
  definition('EMAIL_INTEGRATION', 'EMAIL_RETRY_POLICY', 'JSON'),
  definition('EMAIL_INTEGRATION', 'EMAIL_SENDER_ADDRESS', 'STRING', { rules: { format: 'email' } }),
  definition('EMAIL_INTEGRATION', 'EMAIL_SENDER_NAME', 'STRING'),
  ...['AI_PRIMARY_PROVIDER', 'AI_PRIMARY_MODEL', 'AI_FALLBACK_PROVIDER', 'AI_FALLBACK_MODEL'].map(key => definition('AI_CONFIGURATION', key, 'STRING', { rules: { format: 'identifier' } })),
  definition('AI_CONFIGURATION', 'AI_MATCH_THRESHOLD', 'DECIMAL', { editable: false, reason: 'Threshold scale and approved value remain TBD.' }),
  definition('AI_CONFIGURATION', 'AI_EXTRACTION_SETTINGS', 'JSON'),
  definition(notifications, 'NOTIFICATION_RETRY_LIMIT', 'INTEGER', { initial: 4, editable: false, rules: { exact: 4 }, mandatory: true }),
  definition(notifications, 'NOTIFICATION_RETRY_INTERVALS', 'JSON', { initial: [0, 1, 2, 4, 8], editable: false, rules: { exact: [0, 1, 2, 4, 8] }, mandatory: true, reason: 'Minutes: immediate attempt plus retries after 1, 2, 4 and 8 minutes.' }),
  definition(notifications, 'NOTIFICATION_DEAD_LETTER_ENABLED', 'BOOLEAN', { initial: true, editable: false, rules: { exact: true }, mandatory: true }),
  definition(notifications, 'NOTIFICATION_EMAIL_ENABLED', 'BOOLEAN', { editable: false, reason: 'No global email-disable policy was approved; delivery remains independent.' }),
  ...['REQUIREMENT', 'SUBMISSION', 'INTERVIEW', 'OFFER'].map(prefix => definition('WORKFLOW_CONFIGURATION', `${prefix}_WORKFLOW_SETTINGS`, 'JSON', { editable: false, reason: 'Approved lifecycle/authorization rules cannot be replaced by arbitrary JSON.' })),
  definition('DOCUMENT_MANAGEMENT', 'MAX_UPLOAD_SIZE_MB', 'INTEGER', { rules: { min: 1 }, mode: 'HOT_RELOAD' }),
  definition('DOCUMENT_MANAGEMENT', 'ALLOWED_FILE_TYPES', 'JSON'),
  definition('DOCUMENT_MANAGEMENT', 'RESUME_VERSIONING_ENABLED', 'BOOLEAN', { initial: true, editable: false, mandatory: true, rules: { exact: true } }),
  definition('DOCUMENT_MANAGEMENT', 'DOCUMENT_ACCESS_POLICY', 'JSON', { editable: false, reason: 'Private authenticated access is mandatory; policy changes need review.' }),
  definition('REPORTS_PERFORMANCE', 'DEFAULT_REPORT_FORMAT', 'STRING', { rules: { allowed: ['CSV', 'XLSX', 'PDF'] } }),
  definition('REPORTS_PERFORMANCE', 'DEFAULT_REPORT_PERIOD', 'STRING', { rules: { allowed: ['MONTHLY', 'QUARTERLY', 'YEARLY'] } }),
  definition('REPORTS_PERFORMANCE', 'REPORT_CACHE_TTL', 'INTEGER', { rules: { min: 0 }, mode: 'HOT_RELOAD' }),
  definition('AUDIT_LOGGING', 'AUDIT_RETENTION_POLICY', 'JSON', { editable: false, mandatory: true, reason: 'Business audit history must be retained. This module never deletes records.' }),
  definition('AUDIT_LOGGING', 'ACTIVITY_LOG_RETENTION_POLICY', 'JSON', { editable: false, reason: 'Business activity retention is not finalized.' }),
  definition('AUDIT_LOGGING', 'SYSTEM_ERROR_LOG_RETENTION_POLICY', 'JSON'),
  definition('AUDIT_LOGGING', 'CONFIGURATION_CHANGE_LOGGING_ENABLED', 'BOOLEAN', { initial: true, editable: false, mandatory: true, rules: { exact: true } }),
];
export const featureDefinitions = [{ key: 'REPORT_EXPORT_ENABLED', name: 'Configuration report export', category: 'REPORTS_PERFORMANCE', description: 'Allow Super Admin to export the non-secret configuration inventory. Other report workers must also check this flag.' }];
export function lookupDefinition(key: string) { return definitions.find(item => item.key === key); }

export class ConfigError extends Error {
  constructor(public code: string, public status = 422) { super(code); this.name = 'ConfigError'; }
}
const credentialKey = /(?:password|secret|token|authorization|credential|private.?key|api.?key|storage.?path|storage.?url)/i;
export function validateNonSecret(value: unknown, depth = 0): void {
  if (depth > 12) throw new ConfigError('JSON_DEPTH_LIMIT');
  if (typeof value === 'number' && !Number.isFinite(value)) throw new ConfigError('NON_FINITE_VALUE');
  if (typeof value === 'string' && /(?:-----BEGIN|\bBearer\s|\b(?:mysql|postgres|redis):\/\/|\bsk-[a-zA-Z0-9]{12,}|\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.)/i.test(value)) throw new ConfigError('SECRET_VALUES_NOT_ALLOWED');
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (credentialKey.test(key) || ['__proto__', 'constructor', 'prototype'].includes(key)) throw new ConfigError('SECRET_OR_UNSAFE_PROPERTY');
      if (/bypass|disable.*(?:auth|audit|review|security|validation)|skip.*(?:review|audit|approval)|(?:auto|direct).*(?:approve|persist|save)|public.*(?:file|document)/i.test(key)) throw new ConfigError('MANDATORY_CONTROL_BYPASS_NOT_ALLOWED');
      validateNonSecret(child, depth + 1);
    }
  }
}
export function validateValue(def: Definition, value: unknown) {
  validateNonSecret(value);
  if (value == null || (def.type === 'INTEGER' && !Number.isSafeInteger(value)) || (def.type === 'DECIMAL' && (typeof value !== 'number' || !Number.isFinite(value))) || (def.type === 'BOOLEAN' && typeof value !== 'boolean') || (def.type === 'STRING' && (typeof value !== 'string' || value.length > 500))) throw new ConfigError('INVALID_DATA_TYPE');
  if (def.type === 'JSON' && (typeof value !== 'object' || value === null)) throw new ConfigError('INVALID_JSON_VALUE');
  if (typeof value === 'number' && ((def.rules.min != null && value < def.rules.min) || (def.rules.max != null && value > def.rules.max))) throw new ConfigError('VALUE_OUT_OF_RANGE');
  if (def.rules.allowed && !def.rules.allowed.includes(value as string | number | boolean)) throw new ConfigError('VALUE_NOT_ALLOWED');
  if ('exact' in def.rules && JSON.stringify(value) !== JSON.stringify(def.rules.exact)) throw new ConfigError('MANDATORY_POLICY_LOCKED');
  if (def.rules.format === 'identifier' && (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,149}$/.test(value))) throw new ConfigError('INVALID_IDENTIFIER');
  if (def.rules.format === 'email' && (typeof value !== 'string' || !/^[^\s@]+@[^\s@]+$/.test(value))) throw new ConfigError('INVALID_EMAIL');
  if (new TextEncoder().encode(JSON.stringify(value)).length > 12000) throw new ConfigError('VALUE_TOO_LARGE');
  return value;
}
