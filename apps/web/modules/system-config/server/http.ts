import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '@prisma/client';
import { ConfigError, definitions, featureDefinitions } from './catalog';
import { requireSuperAdmin, sessionActor } from './auth';
import { createSystemConfigService, type ConfigContext } from './service';
const encode = (value: unknown) => JSON.stringify(value, (_, item) => typeof item === 'bigint' ? item.toString() : item);
const response = (value: unknown, status: number, correlationId: string) => new Response(encode(value), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', 'X-Correlation-ID': correlationId, 'X-Content-Type-Options': 'nosniff' } });
function id(value: string | null) { if (!value || !/^[1-9]\d{0,18}$/.test(value)) throw new ConfigError('INVALID_ID', 400); return BigInt(value); }
function integer(value: string | null, fallback: number) { if (value === null) return fallback; const parsed = Number(value); if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > 10000) throw new ConfigError('INVALID_PAGE', 400); return parsed; }
function date(value: string | null) { if (!value) return undefined; if (Number.isNaN(Date.parse(value))) throw new ConfigError('INVALID_DATE', 400); return new Date(value); }
function optionalString(value: unknown) { if (value === undefined) return undefined; if (typeof value !== 'string') throw new ConfigError('INVALID_STRING'); return value; }
export async function readJsonObject(request: Request, maxBytes = 16384) {
  if (!request.headers.get('content-type')?.includes('application/json')) throw new ConfigError('JSON_CONTENT_TYPE_REQUIRED', 415);
  const chunks: Uint8Array[] = []; let size = 0;
  const reader = request.body?.getReader();
  if (reader) while (true) { const result = await reader.read(); if (result.done) break; size += result.value.length; if (size > maxBytes) { await reader.cancel(); throw new ConfigError('REQUEST_TOO_LARGE', 413); } chunks.push(result.value); }
  let parsed: unknown;
  try { parsed = JSON.parse(new TextDecoder().decode(Buffer.concat(chunks))); } catch { throw new ConfigError('INVALID_JSON', 400); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new ConfigError('JSON_OBJECT_REQUIRED');
  return parsed as Record<string, unknown>;
}
function only(input: Record<string, unknown>, keys: string[]) { if (Object.keys(input).some(key => !keys.includes(key))) throw new ConfigError('UNKNOWN_OR_READ_ONLY_FIELD'); }
export function createSystemConfigHttp(db: PrismaClient, service = createSystemConfigService(db), cookieName = process.env.SESSION_COOKIE_NAME) {
  return async (request: Request, segments: string[] = []) => {
    const ctx: ConfigContext = { actor: null, correlationId: randomUUID() };
    try {
      ctx.actor = await sessionActor(db, request, cookieName); requireSuperAdmin(ctx.actor);
      const url = new URL(request.url); const query = url.searchParams;
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        const expectedOrigin = new URL(process.env.APP_ORIGIN || request.url).origin;
        if (request.headers.get('origin') !== expectedOrigin || request.headers.get('sec-fetch-site') === 'cross-site') throw new ConfigError('INVALID_REQUEST_ORIGIN', 403);
      }
      const [area, resource] = segments;
      if (segments.length > 2) throw new ConfigError('NOT_FOUND', 404);
      let result: unknown;
      if (request.method === 'GET') {
        if (!area) {
          const active = query.get('active'); if (active !== null && !['true', 'false'].includes(active)) throw new ConfigError('INVALID_ACTIVE_FILTER', 400);
          result = await service.list(ctx, query.get('category') || undefined, active === null ? undefined : active === 'true');
        } else if (area === 'categories' && !resource) result = await service.listCategories(ctx);
        else if (area === 'features') {
          const rows = await service.listFeatures(ctx, query.get('category') || undefined);
          result = resource ? rows.find(row => row.id === id(resource)) : rows;
          if (!result) throw new ConfigError('NOT_FOUND', 404);
        } else if (area === 'catalog' && !resource) result = { configurations: definitions, features: featureDefinitions, runtime: { propagation: service.runtime.propagation, fleetBroadcast: service.runtime.fleetBroadcast } };
        else if (area === 'history' && !resource) {
          const outcome = query.get('outcome') || undefined;
          if (outcome && !['SUCCESS', 'FAILED'].includes(outcome)) throw new ConfigError('INVALID_OUTCOME_FILTER', 400);
          result = await service.history(ctx, { category: query.get('category') || undefined, key: query.get('key') || undefined, actor: query.get('actor') ? id(query.get('actor')) : undefined, action: query.get('action') || undefined, outcome, from: date(query.get('from')), to: date(query.get('to')), page: integer(query.get('page'), 1) });
        } else if (area === 'export' && !resource) {
          await service.runtime.requireFeature('REPORT_EXPORT_ENABLED');
          const rows = await service.list(ctx);
          const quote = (value: unknown) => { const text = String(value ?? ''); return '"' + (/^[=+\-@\t\r]/.test(text) ? "'" : '') + text.replaceAll('"', '""') + '"'; };
          const csv = [['Key', 'Name', 'Type', 'Value', 'Mode', 'Status'], ...rows.map(row => [row.configKey, row.configName, row.dataType, JSON.stringify(row.configValue), row.applicationMode, row.isActive ? row.applicationStatus : 'INACTIVE'])].map(row => row.map(quote).join(',')).join('\r\n');
          await db.auditLog.create({ data: { actorUserId: ctx.actor.id, action: 'REPORT_DOWNLOAD', entityName: 'SYSTEM_CONFIGURATION', correlationId: ctx.correlationId, details: { module: 'SYSTEM_CONFIG', outcome: 'SUCCESS', format: 'CSV' } } });
          return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="system-configuration.csv"', 'Cache-Control': 'private, no-store' } });
        } else if (/^[1-9]\d*$/.test(area) && !resource) { result = (await service.list(ctx)).find(row => row.id === id(area)); if (!result) throw new ConfigError('NOT_FOUND', 404); }
        else throw new ConfigError('NOT_FOUND', 404);
      } else if (request.method === 'PATCH') {
        const input = await readJsonObject(request);
        if (area === 'categories' && resource) {
          only(input, ['expectedUpdatedAt', 'categoryName', 'description', 'displayOrder', 'isActive']);
          if (input.displayOrder !== undefined && typeof input.displayOrder !== 'number') throw new ConfigError('INVALID_DISPLAY_ORDER');
          if (input.isActive !== undefined && typeof input.isActive !== 'boolean') throw new ConfigError('INVALID_ACTIVE_STATUS');
          result = await service.updateCategory(ctx, id(resource), { expectedUpdatedAt: optionalString(input.expectedUpdatedAt) || '', categoryName: optionalString(input.categoryName), description: optionalString(input.description), displayOrder: input.displayOrder as number | undefined, isActive: input.isActive as boolean | undefined });
        } else {
          only(input, ['expectedVersion', 'value', 'isActive']);
          if (typeof input.expectedVersion !== 'number') throw new ConfigError('EXPECTED_VERSION_REQUIRED');
          if (input.isActive !== undefined && typeof input.isActive !== 'boolean') throw new ConfigError('INVALID_ACTIVE_STATUS');
          result = await service.update(ctx, id(area === 'features' ? resource || null : area), { expectedVersion: input.expectedVersion, value: input.value, isActive: input.isActive as boolean | undefined }, area === 'features');
        }
      } else if (request.method === 'POST') {
        const input = await readJsonObject(request);
        if (area === 'runtime' && resource === 'refresh') { only(input, []); result = await service.reconcile(ctx); }
        else if ((!area || area === 'features') && !resource) { only(input, ['key', 'value']); if (typeof input.key !== 'string') throw new ConfigError('KEY_REQUIRED'); result = await service.create(ctx, input.key, input.value, area === 'features'); }
        else throw new ConfigError('NOT_FOUND', 404);
      } else throw new ConfigError('METHOD_NOT_ALLOWED', 405);
      if (request.method === 'GET') await db.auditLog.create({ data: { actorUserId: ctx.actor.id, action: 'SYSTEM_CONFIG_READ', entityName: 'SYSTEM_CONFIG_ACCESS', correlationId: ctx.correlationId, details: { module: 'SYSTEM_CONFIG', outcome: 'SUCCESS', resource: area && /^[a-z-]+$/.test(area) ? area : 'settings' } } });
      return response({ data: result, correlationId: ctx.correlationId }, 200, ctx.correlationId);
    } catch (error) {
      await service.failure(ctx, error);
      const known = error instanceof ConfigError;
      const duplicate = error && typeof error === 'object' && 'code' in error && error.code === 'P2002';
      return response({ error: { code: known ? error.code : duplicate ? 'DEFINITION_ALREADY_EXISTS' : 'SERVICE_UNAVAILABLE', message: known ? error.code.replaceAll('_', ' ').toLowerCase() : duplicate ? 'Definition already exists.' : 'The operation could not be completed safely.' }, correlationId: ctx.correlationId }, known ? error.status : duplicate ? 409 : 503, ctx.correlationId);
    }
  };
}
