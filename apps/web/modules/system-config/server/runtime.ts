import type { Prisma, PrismaClient } from '@prisma/client';
import { ConfigError, definitions, featureDefinitions, lookupDefinition, validateValue } from './catalog';
export type ApplicationState = 'APPLIED' | 'FAILED' | 'RESTART_REQUIRED' | 'PENDING';
export type RuntimeTarget = { id: bigint; key: string; version: number; feature: boolean; mode: string };
export function createConfigurationRuntime(db: PrismaClient, effect?: (target: RuntimeTarget) => Promise<void>) {
  const listeners = new Set<(target: RuntimeTarget) => void | Promise<void>>();
  const restartSnapshot = new Map<string, { value: Prisma.JsonValue; version: number }>();
  let initialization: Promise<void> | undefined;
  const initialize = () => initialization ??= db.systemConfiguration.findMany({ where: { isActive: true, applicationMode: 'RESTART_REQUIRED', category: { isActive: true } } }).then(rows => { rows.forEach(row => restartSnapshot.set(row.configKey, { value: row.configValue, version: row.version })); });
  async function state(target: RuntimeTarget): Promise<ApplicationState> {
    if (target.mode === 'RESTART_REQUIRED') return 'RESTART_REQUIRED';
    const event = await db.auditLog.findFirst({ where: { entityName: target.feature ? 'SYSTEM_FEATURE_TOGGLE' : 'SYSTEM_CONFIGURATION', entityId: target.id, details: { path: '$.version', equals: target.version } }, orderBy: { id: 'desc' }, select: { details: true } });
    const status = (event?.details as { applicationStatus?: string } | null)?.applicationStatus;
    return status === 'APPLIED' || status === 'FAILED' ? status : 'PENDING';
  }
  return {
    initialize,
    state,
    subscribe(listener: (target: RuntimeTarget) => void | Promise<void>) { listeners.add(listener); return () => listeners.delete(listener); },
    async apply(target: RuntimeTarget) {
      if (target.mode === 'RESTART_REQUIRED') return 'RESTART_REQUIRED' as const;
      // No HOT_RELOAD value cache: every consumer rereads the shared database.
      await effect?.(target);
      for (const listener of listeners) await listener(target);
      return 'APPLIED' as const;
    },
    async read<T = Prisma.JsonValue>(key: string): Promise<T> {
      const def = lookupDefinition(key); if (!def) throw new ConfigError('UNKNOWN_CONFIGURATION', 404);
      await initialize();
      if (def.mode === 'RESTART_REQUIRED') {
        const snapshot = restartSnapshot.get(key); if (!snapshot) throw new ConfigError('SETTING_REQUIRES_RESTART', 503);
        return validateValue(def, snapshot.value) as T;
      }
      const row = await db.systemConfiguration.findUnique({ where: { configKey: key }, include: { category: true } });
      if (!row || !row.isActive || !row.category.isActive) throw new ConfigError('SETTING_NOT_CONFIGURED', 503);
      if (await state({ id: row.id, key, version: row.version, feature: false, mode: row.applicationMode }) !== 'APPLIED') throw new ConfigError('SETTING_NOT_APPLIED', 503);
      return validateValue(def, row.configValue) as T;
    },
    async feature(key: string) {
      if (!featureDefinitions.some(def => def.key === key)) throw new ConfigError('UNREGISTERED_FEATURE', 404);
      const row = await db.systemFeatureToggle.findUnique({ where: { featureKey: key }, include: { category: true } });
      if (!row || !row.isEnabled || !row.category.isActive) return false;
      return await state({ id: row.id, key, version: row.version, feature: true, mode: 'HOT_RELOAD' }) === 'APPLIED';
    },
    async requireFeature(key: string) { if (!await this.feature(key)) throw new ConfigError('FEATURE_DISABLED_OR_NOT_APPLIED', 403); },
    async reconciliationTargets() {
      const [settings, flags] = await Promise.all([db.systemConfiguration.findMany({ where: { applicationMode: 'HOT_RELOAD', isActive: true, category: { isActive: true } } }), db.systemFeatureToggle.findMany()]);
      return [...settings.filter(row => definitions.some(def => def.key === row.configKey)).map(row => ({ id: row.id, key: row.configKey, version: row.version, feature: false, mode: row.applicationMode })), ...flags.filter(row => featureDefinitions.some(def => def.key === row.featureKey)).map(row => ({ id: row.id, key: row.featureKey, version: row.version, feature: true, mode: 'HOT_RELOAD' }))];
    },
    propagation: 'DATABASE_READ_ON_ACCESS' as const,
    fleetBroadcast: 'NOT_CONFIGURED' as const,
  };
}
