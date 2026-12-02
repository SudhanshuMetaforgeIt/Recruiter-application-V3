import { requirementStatusChange } from '../../recruiter-workspace/server/directory';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import './relations';
import './integrations';
import { apiActions } from './actions';
import { filePaths } from './files';
import { resources, email } from './resources';
import { emailIngestSchema } from './integrations';
import { candidateEntryPaths } from '../../candidate-entry/server';
import { candidateProfileSchema, candidateDraftSchema } from '../../candidate-entry/schema';

type Schema = Record<string, unknown>;
type Operation = Record<string, unknown>;
const inputSchema = (schema: z.ZodType): Schema => {
  const result = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' });
  if (result.properties?.password && typeof result.properties.password === 'object') Object.assign(result.properties.password, { writeOnly: true, format: 'password' });
  return result;
};
const envelope = (data: Schema): Schema => ({ type: 'object', required: ['data'], properties: { data } });
const response = (schema: Schema, description = 'Successful response') => ({ description, content: { 'application/json': { schema } } });
const errors = Object.fromEntries([400, 401, 403, 404, 405, 409, 412, 413, 415, 422, 428, 429, 502, 503].map(status => [status, response({ $ref: '#/components/schemas/Error' }, ({ 400: 'Invalid JSON or request fields', 401: 'Authentication required', 403: 'Role, record scope or Origin denied', 404: 'Record or route not found', 405: 'Method not allowed', 409: 'Duplicate, invalid workflow transition, historical read-only record or concurrent change', 412: 'Stale updatedAt', 413: 'Payload too large', 415: 'Unsupported content type', 422: 'Invalid relationship or business constraint', 428: 'If-Match header required', 429: 'Rate limit exceeded', 502: 'Upstream service failed', 503: 'Service unavailable or required configuration missing' } as Record<number, string>)[status]) ]));
function outputModel(model: string, select: Record<string, unknown>): Schema {
  const found = Prisma.dmmf.datamodel.models.find(item => item.name.toLowerCase() === model.toLowerCase());
  const properties: Record<string, Schema> = {};
  for (const [name, selection] of Object.entries(select)) {
    const field = found?.fields.find(item => item.name === name); if (!field) continue;
    let schema: Schema;
    if (field.kind === 'object') schema = outputModel(field.type, (selection as { select: Record<string, unknown> }).select);
    else if (field.kind === 'enum') schema = { type: 'string', enum: Prisma.dmmf.datamodel.enums.find(item => item.name === field.type)?.values.map(item => item.name) };
    else schema = field.type === 'BigInt' ? { type: 'string', pattern: '^\\d{1,19}$', examples: ['1'], description: '64-bit identifier serialized as a string' } : field.type === 'DateTime' ? { type: 'string', format: 'date-time' } : field.type === 'Decimal' ? { type: 'string', description: 'Exact decimal serialized as a string' } : field.type === 'Int' || field.type === 'Float' ? { type: 'number' } : field.type === 'Boolean' ? { type: 'boolean' } : field.type === 'Json' ? {} : { type: 'string' };
    if (field.isList) schema = { type: 'array', items: schema };
    if (!field.isRequired) schema = { anyOf: [schema, { type: 'null' }] };
    properties[name] = schema;
  }
  return { type: 'object', properties, required: Object.keys(properties), additionalProperties: false };
}
export function createOpenApi() {
  const paths: Record<string, Record<string, Operation>> = {};
  function add(method: string, path: string, tag: string, summary: string, schema?: z.ZodType, roles: readonly string[] = ['SUPER_ADMIN'], result: Schema = envelope({}), status = 200, parameters: object[] = []) {
    const params = [...path.matchAll(/\{([^}]+)\}/g)].map(match => ({ name: match[1], in: 'path', required: true, schema: { type: 'string', pattern: '^[1-9][0-9]{0,18}$' } }));
    const operation: Operation = { operationId: `${method.toLowerCase()}_${path.replace(/[^a-zA-Z0-9]+/g, '_')}`, tags: [tag], summary, description: roles.length ? `Allowed roles: ${roles.join(', ')}. Record-level authorization also applies.` : undefined, security: [{ cookieAuth: [] }], 'x-roles': roles, parameters: [...params, ...parameters], responses: { [status]: response(result), ...errors } };
    if (schema) operation.requestBody = { required: true, content: { 'application/json': { schema: inputSchema(schema) } } };
    (paths[path] ??= {})[method.toLowerCase()] = operation;
    return operation;
  }
  for (const [name, resource] of Object.entries(resources)) {
    const output = outputModel(resource.model, resource.select);
    add('GET', `/${name}`, resource.tag, `List scoped ${name}`, undefined, resource.roles, { type: 'object', properties: { data: { type: 'array', items: output }, pagination: { type: 'object', properties: { page: { type: 'integer' }, limit: { type: 'integer' }, total: { type: 'integer' }, pages: { type: 'integer' } } } } }, 200, [{ name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } }, { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 } }, ...(resource.search.length ? [{ name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } }] : []), ...['clientId', 'candidateId', 'requirementId', 'recipientUserId', 'submissionId'].filter(field => resource.select[field]).map(field => ({ name: field, in: 'query', schema: { type: 'string', pattern: '^[1-9][0-9]*$' } }))]);
    add('GET', `/${name}/{id}`, resource.tag, `Read scoped ${name} record`, undefined, resource.roles, envelope(output));
    if (resource.create) add('POST', `/${name}`, resource.tag, `Create ${name} record`, resource.create, resource.writers ?? resource.roles, envelope(output), 201);
    const version = resource.select.updatedAt ? [{ name: 'If-Match', in: 'header', required: true, description: 'Exact updatedAt ISO timestamp from the last GET, optionally quoted', schema: { type: 'string' } }] : [];
    if (resource.patch) add('PATCH', `/${name}/{id}`, resource.tag, `Update ${name} record`, resource.patch, resource.writers ?? resource.roles, envelope(output), 200, version);
    if (resource.softDelete && resource.writers) add('DELETE', `/${name}/{id}`, resource.tag, `Archive ${name} record`, undefined, resource.writers, envelope(output), 200, version);
  }
  for (const item of apiActions) {
    const operation = add(item.method, item.path, item.tag, item.summary, ['GET', 'DELETE'].includes(item.method) ? undefined : item.schema, item.roles, envelope({}), item.status);
    if (/^\/ai\/(jd|resumes)\/parse$/.test(item.path)) operation.responses = { 200: response(envelope({ type: 'object', required: ['extractionMode', 'data'], properties: { extractionMode: { type: 'string', enum: ['deterministic', 'gemini'] }, data: { type: 'object', properties: { title: { type: ['string', 'null'] }, name: { type: ['string', 'null'] }, email: { type: ['string', 'null'] }, phone: { type: ['string', 'null'] }, experienceYears: { type: ['number', 'null'] }, skills: { type: 'array', items: { type: 'string' } } } } } })), ...errors };
    if (item.path === '/ai/match') operation.responses = { 200: response(envelope({ type: 'object', properties: { mode: { type: 'string', const: 'deterministic' }, score: { type: 'number', minimum: 0, maximum: 100 }, matchedSkills: { type: 'array', items: { type: 'string' } }, missingSkills: { type: 'array', items: { type: 'string' } }, formula: { type: 'string' }, skillCoverage: { type: 'number' }, experienceCoverage: { type: 'number' } } })), ...errors };
    if (item.path.endsWith('.csv')) operation.responses = { 200: { description: 'CSV download (up to 1000 rows)', content: { 'text/csv': { schema: { type: 'string' } } } }, ...errors };
  }
  for (const item of filePaths) {
    const operation = add(item.method, item.path, item.tag, item.summary, undefined, ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER']);
    if (item.method === 'POST') { operation.responses = { 201: response(envelope({})), ...errors }; operation.requestBody = { required: true, content: { 'multipart/form-data': { schema: { type: 'object', required: item.path === '/files' ? ['file', 'entityType', 'entityId'] : ['file'], properties: { file: { type: 'string', format: 'binary', description: 'PDF, DOCX or UTF-8 TXT; maximum 10 MiB' }, ...(item.path === '/files' ? { entityType: { type: 'string', enum: ['CANDIDATE', 'REQUIREMENT', 'CLIENT', 'OFFER'] }, entityId: { type: 'string' } } : {}) } } } } }; }
    if (item.path.endsWith('/download')) operation.responses = { 200: { description: 'Attachment download', content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } } }, ...errors };
  }
  for (const item of candidateEntryPaths) {
    const operation = add(item.method, item.path, 'Candidate entry', item.summary, undefined, ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER'], envelope({}), item.method === 'POST' && item.path !== '/candidate-entry/parse' ? 201 : 200);
    if (item.method === 'POST') operation.requestBody = { required: true, content: { 'multipart/form-data': { schema: { type: 'object', properties: { profile: { type: 'string', description: 'JSON-encoded candidate profile. See CandidateEntryProfile or CandidateEntryDraft schemas.' }, file: { type: 'string', format: 'binary', description: 'Optional PDF, DOCX or TXT resume; up to 10 MiB. Required for parsing unless an owned draft has a saved resume.' }, draftId: { type: 'string' }, expectedUpdatedAt: { type: 'string', format: 'date-time', description: 'Required when saving or finalizing an existing draft' }, removeResume: { type: 'string', enum: ['true'], description: 'Remove the saved attachment from this draft' } }, required: item.path.endsWith('/parse') ? [] : ['profile'] } } } };
    if (item.method === 'GET' && item.path.endsWith('/resume')) operation.responses = { 200: { description: 'Owned draft resume download', content: { 'application/octet-stream': { schema: { type: 'string', format: 'binary' } } } }, ...errors };
    if (item.path === '/candidate-entry/drafts' && item.method === 'POST') operation.responses = { 200: response(envelope({}), 'Existing draft updated'), 201: response(envelope({}), 'New draft created'), ...errors };
    if (item.path === '/candidate-entry/drafts' && item.method === 'GET') operation.parameters = [{ name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } }];
  }
  const publicOp = add('GET', '/health/live', 'Health', 'Public process liveness'); publicOp.security = [];
  add('GET', '/auth/me', 'Authentication', 'Read the current signed-in user', undefined, []);
  for (const [path, schema] of Object.entries({ login: z.object({ email, password: z.string().min(1).max(1024) }).strict(), logout: z.object({}).strict(), 'forgot-password': z.object({ email }).strict(), 'reset-password': z.object({ token: z.string(), password: z.string().min(15).max(128) }).strict() })) {
    const op = add('POST', `/auth/${path}`, 'Authentication', path.replaceAll('-', ' '), schema, []); if (path !== 'logout') op.security = [];
  }
  add('GET', '/admin/dashboard', 'Dashboard', 'Read Super Admin dashboard metrics and paginated directories');
  add('GET', '/recruiter/requirements/{id}', 'Dashboard', 'Read assigned requirement workflow with own pipeline, interviews and nonfinancial offers, including protected V2 history', undefined, ['RECRUITER', 'ADMIN', 'SUPER_ADMIN'], envelope({}), 200, [{ name: 'tab', in: 'query', schema: { type: 'string', enum: ['overview', 'pipeline', 'interviews', 'offers'] } }, { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } }]);
  add('PATCH', '/recruiter/requirement-directory/{id}/status', 'Requirements', 'Save manual requirement status with actor history and audit log; assigned recruiters or administrators only', requirementStatusChange, ['RECRUITER','TEAM_LEAD','LEAD','ADMIN','SUPER_ADMIN'], envelope({}));
  add('GET', '/recruiter/requirement-directory', 'Dashboard', 'Browse the internal requirement directory; workflow permissions are unchanged', undefined, ['RECRUITER', 'TEAM_LEAD', 'LEAD', 'ADMIN', 'SUPER_ADMIN'], envelope({}), 200, [{ name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } }, { name: 'client', in: 'query', schema: { type: 'string' } }, { name: 'status', in: 'query', schema: { type: 'string' } }, { name: 'days', in: 'query', schema: { type: 'string', enum: ['all','7','30','90'] } }, { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } }, { name: 'limit', in: 'query', schema: { type: 'integer', enum: [5,12,25,50] } }]);
  add('GET', '/recruiter/requirement-directory/{id}', 'Dashboard', 'Read a requirement description and assignment details', undefined, ['RECRUITER','TEAM_LEAD','LEAD','ADMIN','SUPER_ADMIN'], envelope({}));
  add('GET', '/recruiter/dashboard', 'Dashboard', 'Read personal recruiter assignments, submissions and interviews, with the shared internal candidate directory', undefined, ['RECRUITER', 'ADMIN', 'SUPER_ADMIN'], envelope({}), 200, [{ name: 'view', in: 'query', schema: { type: 'string', enum: ['overview', 'requirements', 'directory', 'candidates', 'submissions', 'interviews', 'activity'] } }, { name: 'filter', in: 'query', schema: { type: 'string', enum: ['all', 'active', 'drafts', 'review', 'upcoming', 'client', 'selected'] } }, { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } }, { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } }]);
  add('GET', '/management/dashboard', 'Dashboard', 'Read Admin requirements dashboard, summary filters and directories', undefined, ['ADMIN', 'SUPER_ADMIN'], envelope({}), 200, [{ name: 'view', in: 'query', schema: { type: 'string', enum: ['requirements', 'candidates', 'people', 'clients', 'reports', 'activity'] } }, { name: 'metric', in: 'query', schema: { type: 'string', enum: ['total', 'submissions', 'unassigned', 'assigned', 'progress', 'interviews', 'selected', 'rejected'] } }, { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1 } }, ...['client', 'status', 'days', 'search'].map(name => ({ name, in: 'query', schema: { type: 'string' } }))]);
  add('GET', '/admin/client-registry', 'Communications', 'List approved sender rules (cursor pagination)');
  add('PUT', '/admin/client-registry', 'Communications', 'Create or update an approved sender rule', z.object({ senderEmail: email, clientId: z.string(), isActive: z.boolean() }).strict());
  for (const suffix of ['', '/categories', '/features', '/features/{id}', '/catalog', '/history', '/export', '/{id}']) add('GET', `/admin/system-config${suffix}`, 'System configuration', `Read system configuration ${suffix || 'settings'}`);
  for (const suffix of ['', '/features']) add('POST', `/admin/system-config${suffix}`, 'System configuration', 'Create a catalog-defined configuration', z.object({ key: z.string(), value: z.unknown() }).strict());
  for (const suffix of ['/{id}', '/features/{id}']) add('PATCH', `/admin/system-config${suffix}`, 'System configuration', 'Update configuration with optimistic version check', z.object({ expectedVersion: z.number().int(), value: z.unknown().optional(), isActive: z.boolean().optional() }).strict());
  add('PATCH', '/admin/system-config/categories/{id}', 'System configuration', 'Update a configuration category', z.object({ expectedUpdatedAt: z.string(), categoryName: z.string().optional(), description: z.string().optional(), displayOrder: z.number().int().optional(), isActive: z.boolean().optional() }).strict());
  add('POST', '/admin/system-config/runtime/refresh', 'System configuration', 'Reconcile runtime configuration', z.object({}).strict());
  const ingestion = add('POST', '/requirements/ingest-email', 'Communications', 'Idempotently ingest approved-sender requirements', emailIngestSchema, [], envelope({}), 201);
  ingestion.security = [{ ingestionKey: [] }];
  ingestion.description = 'Service-only. Deduplicates mailbox + Graph message ID. Requires an active approved sender and configured integration actor. Returns 200 for duplicate messages; 201 for newly imported messages.';
  return { openapi: '3.1.0', info: { title: 'MetaForge Recruitment V3 API', version: '1.0.0', description: 'Session-authenticated application API. Sign in through the application first; Swagger uses the same HttpOnly cookie. Mutations require the same Origin as APP_ORIGIN. Record IDs and decimals are JSON strings. JSON bodies are limited to 16 KiB; file uploads to 10 MiB. Record access is scoped by role, active assignments, ownership and team membership. x-roles lists accepted role codes. Soft-deleted records are excluded. Workflow changes use dedicated actions. Internal AI service also exposes its own OpenAPI at port 8000/docs.' }, servers: [{ url: '/api/v1' }], paths, components: { securitySchemes: { cookieAuth: { type: 'apiKey', in: 'cookie', name: process.env.SESSION_COOKIE_NAME || 'mrap_session' }, ingestionKey: { type: 'apiKey', in: 'header', name: 'X-Ingestion-Key' } }, schemas: { CandidateEntryProfile: inputSchema(candidateProfileSchema), CandidateEntryDraft: inputSchema(candidateDraftSchema), Error: { type: 'object', properties: { error: { type: 'object', required: ['code'], properties: { code: { type: 'string' }, issues: { type: 'array', items: { type: 'object' } } } } } } } } };
}
