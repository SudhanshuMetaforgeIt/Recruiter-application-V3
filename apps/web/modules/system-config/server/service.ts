import { Prisma, type PrismaClient } from '@prisma/client';
import { categories, ConfigError, definitions, featureDefinitions, lookupDefinition, validateValue, validateNonSecret } from './catalog';
import { requireSuperAdmin, type ConfigActor } from './auth';
import { createConfigurationRuntime, type RuntimeTarget } from './runtime';
export type ConfigContext = { actor: ConfigActor | null; correlationId: string; target?: { entity: string; id: bigint; key: string; category: string } };
const json = (value: unknown): Prisma.InputJsonValue | typeof Prisma.JsonNull => {
  try { validateNonSecret(value); } catch { return '[REDACTED]'; }
  return value === null ? Prisma.JsonNull : JSON.parse(JSON.stringify(value, (_, item) => typeof item === 'bigint' ? item.toString() : item));
};
type AuditInput = { action: string; entity?: string; id?: bigint; key?: string; category?: string; version?: number; outcome?: string; applicationStatus?: string; oldValue?: unknown; newValue?: unknown; code?: string };
export function createSystemConfigService(db: PrismaClient, runtime = createConfigurationRuntime(db)) {
  async function audit(tx: Pick<Prisma.TransactionClient, 'auditLog'>, ctx: ConfigContext, event: AuditInput) {
    return tx.auditLog.create({ data: { actorUserId: ctx.actor?.id, action: event.action, entityName: event.entity || 'SYSTEM_CONFIGURATION', entityId: event.id, correlationId: ctx.correlationId, oldValues: event.oldValue === undefined ? undefined : json(event.oldValue), newValues: event.newValue === undefined ? undefined : json(event.newValue), details: { module: 'SYSTEM_CONFIG', outcome: event.outcome || 'SUCCESS', key: event.key, category: event.category, version: event.version, applicationStatus: event.applicationStatus, code: event.code } } });
  }
  async function failure(ctx: ConfigContext, error: unknown) {
    const code = error instanceof ConfigError ? error.code : 'PERSISTENCE_FAILURE';
    try { await audit(db, ctx, { ...ctx.target, action: error instanceof ConfigError && error.status < 500 ? 'CONFIGURATION_VALIDATION_FAILED' : 'CONFIGURATION_UPDATE_FAILED', outcome: 'FAILED', code }); }
    catch { console.error(JSON.stringify({ event: 'CONFIGURATION_FAILURE_AUDIT_UNAVAILABLE', correlationId: ctx.correlationId, code })); }
  }
  async function finish(ctx: ConfigContext, target: RuntimeTarget) {
    const category = target.feature ? featureDefinitions.find(def => def.key === target.key)?.category : lookupDefinition(target.key)?.category;
    try {
      const applicationStatus = await runtime.apply(target);
      await audit(db, ctx, { action: 'CONFIGURATION_APPLICATION_RESULT', entity: target.feature ? 'SYSTEM_FEATURE_TOGGLE' : 'SYSTEM_CONFIGURATION', id: target.id, key: target.key, category, version: target.version, applicationStatus });
      return { persisted: true, applicationStatus, propagation: runtime.propagation, fleetBroadcast: runtime.fleetBroadcast };
    } catch {
      await audit(db, ctx, { action: 'CONFIGURATION_APPLICATION_RESULT', entity: target.feature ? 'SYSTEM_FEATURE_TOGGLE' : 'SYSTEM_CONFIGURATION', id: target.id, key: target.key, category, version: target.version, applicationStatus: 'FAILED', outcome: 'FAILED', code: 'RUNTIME_APPLICATION_FAILED' }).catch(() => console.error(JSON.stringify({ event: 'CONFIGURATION_APPLICATION_AUDIT_UNAVAILABLE', correlationId: ctx.correlationId })));
      return { persisted: true, applicationStatus: 'FAILED', propagation: runtime.propagation, fleetBroadcast: runtime.fleetBroadcast };
    }
  }
  async function authorized(ctx: ConfigContext) { requireSuperAdmin(ctx.actor); }
  return {
    runtime, failure,
    async listCategories(ctx: ConfigContext) { await authorized(ctx); return db.systemConfigCategory.findMany({ orderBy: [{ displayOrder: 'asc' }, { id: 'asc' }], include: { _count: { select: { configurations: true, features: true } } } }); },
    async list(ctx: ConfigContext, category?: string, active?: boolean) {
      await authorized(ctx);
      const rows = await db.systemConfiguration.findMany({ where: { category: category ? { categoryKey: category } : undefined, isActive: active }, include: { category: true, updatedBy: { select: { firstName: true, lastName: true } } }, orderBy: { configKey: 'asc' } });
      // Only vetted non-secret keys enter this module's read APIs, even if a
      // privileged external DB writer inserted an unregistered credential row.
      return Promise.all(rows.filter(row => lookupDefinition(row.configKey)).map(async row => {
        let redacted = false;
        try { validateNonSecret(row.configValue); validateNonSecret(row.defaultValue); } catch { redacted = true; }
        return { ...row, configValue: redacted ? null : row.configValue, defaultValue: redacted ? null : row.defaultValue, redacted, applicationStatus: await runtime.state({ id: row.id, key: row.configKey, version: row.version, feature: false, mode: row.applicationMode }), pending: row.configValue === null, policyNote: lookupDefinition(row.configKey)?.reason };
      }));
    },
    async listFeatures(ctx: ConfigContext, category?: string) {
      await authorized(ctx);
      const rows = await db.systemFeatureToggle.findMany({ where: { category: category ? { categoryKey: category } : undefined }, include: { category: true, updatedBy: { select: { firstName: true, lastName: true } } }, orderBy: { featureKey: 'asc' } });
      return Promise.all(rows.filter(row => featureDefinitions.some(def => def.key === row.featureKey)).map(async row => ({ ...row, applicationStatus: await runtime.state({ id: row.id, key: row.featureKey, version: row.version, feature: true, mode: 'HOT_RELOAD' }) })));
    },
    async create(ctx: ConfigContext, key: string, value: unknown, feature = false) {
      await authorized(ctx); await runtime.initialize();
      const def = lookupDefinition(key); const flag = featureDefinitions.find(item => item.key === key);
      if ((!feature && !def) || (feature && !flag)) throw new ConfigError('UNREGISTERED_DEFINITION');
      if (def && !def.editable && JSON.stringify(value) !== JSON.stringify(def.initial)) throw new ConfigError('MANDATORY_POLICY_LOCKED');
      if (feature && typeof value !== 'boolean') throw new ConfigError('INVALID_DATA_TYPE');
      if (!feature) validateValue(def!, value);
      const categoryKey = (feature ? flag! : def!).category;
      const row = await db.$transaction(async tx => {
        const category = await tx.systemConfigCategory.findUniqueOrThrow({ where: { categoryKey } });
        if (!category.isActive) throw new ConfigError('CATEGORY_INACTIVE');
        if (feature) {
          const created = await tx.systemFeatureToggle.create({ data: { categoryId: category.id, featureKey: key, featureName: flag!.name, description: flag!.description, isEnabled: value as boolean, updatedById: ctx.actor!.id } });
          await audit(tx, ctx, { action: value ? 'FEATURE_ENABLED' : 'FEATURE_DISABLED', entity: 'SYSTEM_FEATURE_TOGGLE', id: created.id, key, category: categoryKey, version: 1, newValue: value, applicationStatus: 'PENDING' }); return created;
        }
        const created = await tx.systemConfiguration.create({ data: { categoryId: category.id, configKey: key, configName: def!.name, configValue: json(value), dataType: def!.type, validationRules: json(def!.rules), applicationMode: def!.mode, isEditable: def!.editable, updatedById: ctx.actor!.id } });
        await audit(tx, ctx, { action: 'SYSTEM_CONFIG_CREATED', id: created.id, key, category: categoryKey, version: 1, newValue: value, applicationStatus: 'PENDING' }); return created;
      });
      return { record: row, ...await finish(ctx, { id: row.id, key, version: row.version, feature, mode: feature ? 'HOT_RELOAD' : def!.mode }) };
    },
    async update(ctx: ConfigContext, id: bigint, input: { expectedVersion: number; value?: unknown; isActive?: boolean }, feature = false) {
      await authorized(ctx); await runtime.initialize();
      if (!Number.isSafeInteger(input.expectedVersion) || input.expectedVersion < 1) throw new ConfigError('EXPECTED_VERSION_REQUIRED');
      const result = await db.$transaction(async tx => {
        if (feature) {
          const old = await tx.systemFeatureToggle.findUnique({ where: { id }, include: { category: true } });
          if (!old || !featureDefinitions.some(def => def.key === old.featureKey)) throw new ConfigError('FEATURE_NOT_FOUND', 404);
          ctx.target = { entity: 'SYSTEM_FEATURE_TOGGLE', id, key: old.featureKey, category: old.category.categoryKey };
          if (!old.isEditable || !old.category.isActive) throw new ConfigError('FEATURE_NOT_EDITABLE');
          if (typeof input.value !== 'boolean' || input.isActive !== undefined) throw new ConfigError('INVALID_FEATURE_UPDATE');
          const changed = await tx.systemFeatureToggle.updateMany({ where: { id, version: input.expectedVersion, isEditable: true }, data: { isEnabled: input.value, version: { increment: 1 }, updatedById: ctx.actor!.id } });
          if (changed.count !== 1) throw new ConfigError('STALE_VERSION', 409);
          const row = await tx.systemFeatureToggle.findUniqueOrThrow({ where: { id } });
          await audit(tx, ctx, { action: input.value ? 'FEATURE_ENABLED' : 'FEATURE_DISABLED', entity: 'SYSTEM_FEATURE_TOGGLE', id, key: old.featureKey, category: old.category.categoryKey, version: row.version, oldValue: old.isEnabled, newValue: row.isEnabled, applicationStatus: 'PENDING' });
          return { row, key: old.featureKey, mode: 'HOT_RELOAD' };
        }
        const old = await tx.systemConfiguration.findUnique({ where: { id }, include: { category: true } });
        const def = old && lookupDefinition(old.configKey);
        if (!old || !def) throw new ConfigError('CONFIGURATION_NOT_FOUND', 404);
        ctx.target = { entity: 'SYSTEM_CONFIGURATION', id, key: old.configKey, category: old.category.categoryKey };
        if (!old.isEditable || !def.editable) throw new ConfigError('SETTING_NOT_EDITABLE');
        if (!old.category.isActive) throw new ConfigError('CATEGORY_INACTIVE');
        if (input.isActive !== undefined && typeof input.isActive !== 'boolean') throw new ConfigError('INVALID_ACTIVE_STATUS');
        if (!old.isActive && input.isActive !== true) throw new ConfigError('SETTING_INACTIVE');
        if (def.mandatory && input.isActive === false) throw new ConfigError('MANDATORY_POLICY_LOCKED');
        if (input.value === undefined && input.isActive === undefined) throw new ConfigError('EMPTY_UPDATE');
        const value = input.value === undefined ? old.configValue : input.value;
        validateValue(def, value);
        const changed = await tx.systemConfiguration.updateMany({ where: { id, version: input.expectedVersion, isEditable: true }, data: { configValue: json(value), isActive: input.isActive, version: { increment: 1 }, updatedById: ctx.actor!.id } });
        if (changed.count !== 1) throw new ConfigError('STALE_VERSION', 409);
        const row = await tx.systemConfiguration.findUniqueOrThrow({ where: { id } });
        await audit(tx, ctx, { action: input.isActive === false ? 'SYSTEM_CONFIG_DISABLED' : input.isActive === true && !old.isActive ? 'SYSTEM_CONFIG_ENABLED' : 'SYSTEM_CONFIG_UPDATED', id, key: old.configKey, category: old.category.categoryKey, version: row.version, oldValue: old.configValue, newValue: value, applicationStatus: 'PENDING' });
        return { row, key: old.configKey, mode: old.applicationMode };
      });
      return { record: result.row, ...await finish(ctx, { id, key: result.key, version: result.row.version, feature, mode: result.mode }) };
    },
    async updateCategory(ctx: ConfigContext, id: bigint, input: { expectedUpdatedAt: string; categoryName?: string; description?: string; displayOrder?: number; isActive?: boolean }) {
      await authorized(ctx);
      const old = await db.systemConfigCategory.findUnique({ where: { id } });
      if (!old || !categories.some(category => category[0] === old.categoryKey)) throw new ConfigError('CATEGORY_NOT_FOUND', 404);
      if (!input.expectedUpdatedAt || Number.isNaN(Date.parse(input.expectedUpdatedAt))) throw new ConfigError('EXPECTED_TIMESTAMP_REQUIRED');
      validateNonSecret({ name: input.categoryName, description: input.description });
      if (input.categoryName !== undefined && (!input.categoryName.trim() || input.categoryName.length > 150)) throw new ConfigError('INVALID_CATEGORY_NAME');
      if (input.description !== undefined && input.description.length > 2000) throw new ConfigError('DESCRIPTION_TOO_LONG');
      if (input.displayOrder !== undefined && !Number.isSafeInteger(input.displayOrder)) throw new ConfigError('INVALID_DISPLAY_ORDER');
      if (input.isActive !== undefined && typeof input.isActive !== 'boolean') throw new ConfigError('INVALID_ACTIVE_STATUS');
      if (input.isActive === false && definitions.some(def => def.category === old.categoryKey && def.mandatory)) throw new ConfigError('CATEGORY_CONTAINS_MANDATORY_CONTROLS');
      const record = await db.$transaction(async tx => {
        const changed = await tx.systemConfigCategory.updateMany({ where: { id, updatedAt: new Date(input.expectedUpdatedAt) }, data: { categoryName: input.categoryName, description: input.description, displayOrder: input.displayOrder, isActive: input.isActive } });
        if (!changed.count) throw new ConfigError('STALE_VERSION', 409);
        const row = await tx.systemConfigCategory.findUniqueOrThrow({ where: { id } });
        await audit(tx, ctx, { action: 'CONFIGURATION_CATEGORY_UPDATED', entity: 'SYSTEM_CONFIG_CATEGORY', id, key: old.categoryKey, oldValue: { name: old.categoryName, isActive: old.isActive, order: old.displayOrder }, newValue: { name: row.categoryName, isActive: row.isActive, order: row.displayOrder } }); return row;
      });
      return record;
    },
    async history(ctx: ConfigContext, filter: { category?: string; key?: string; actor?: bigint; action?: string; outcome?: string; from?: Date; to?: Date; page?: number }) {
      await authorized(ctx);
      const where: Prisma.AuditLogWhereInput = { AND: [{ details: { path: '$.module', equals: 'SYSTEM_CONFIG' } }, ...(['category', 'key', 'outcome'] as const).filter(key => filter[key]).map(key => ({ details: { path: `$.${key}`, equals: filter[key] } }))], actorUserId: filter.actor, action: filter.action, createdAt: { gte: filter.from, lte: filter.to } };
      const [records, total] = await db.$transaction([db.auditLog.findMany({ where, take: 25, skip: ((filter.page || 1) - 1) * 25, orderBy: { id: 'desc' }, include: { actor: { select: { firstName: true, lastName: true } } } }), db.auditLog.count({ where })]);
      return { records, total, page: filter.page || 1, pageSize: 25 };
    },
    async reconcile(ctx: ConfigContext) { await authorized(ctx); const targets = await runtime.reconciliationTargets(); const results = []; for (const target of targets) results.push({ key: target.key, ...await finish(ctx, target) }); return results; },
  };
}
