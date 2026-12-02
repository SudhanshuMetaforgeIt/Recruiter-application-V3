import { Prisma, type PrismaClient } from '@prisma/client';
import { categories, definitions, featureDefinitions } from './catalog';
const inputJSON = (value: unknown) => value === null ? Prisma.JsonNull : value as Prisma.InputJsonValue;
export async function seedSystemConfig(db: PrismaClient) {
  // A real transaction and CREATE-only upserts preserve every administrator edit.
  return db.$transaction(async tx => {
    const counts = { categories: 0, configurations: 0, features: 0 };
    for (const [order, [key, name, description]] of categories.entries()) {
      if (!await tx.systemConfigCategory.findUnique({ where: { categoryKey: key } })) {
        const row = await tx.systemConfigCategory.create({ data: { categoryKey: key, categoryName: name, description, displayOrder: order } });
        await tx.auditLog.create({ data: { action: 'CONFIGURATION_CATEGORY_UPDATED', entityName: 'SYSTEM_CONFIG_CATEGORY', entityId: row.id, details: { module: 'SYSTEM_CONFIG', outcome: 'SUCCESS', source: 'SEED', key } } });
        counts.categories++;
      }
    }
    const categoryRows = await tx.systemConfigCategory.findMany();
    for (const def of definitions) {
      if (await tx.systemConfiguration.findUnique({ where: { configKey: def.key } })) continue;
      const categoryId = categoryRows.find(category => category.categoryKey === def.category)!.id;
      const row = await tx.systemConfiguration.create({ data: { categoryId, configKey: def.key, configName: def.name, description: def.reason || 'Non-secret application setting; unset values require explicit configuration.', configValue: inputJSON(def.initial ?? null), defaultValue: def.initial === undefined ? Prisma.DbNull : inputJSON(def.initial), dataType: def.type, validationRules: def.rules as Prisma.InputJsonValue, applicationMode: def.mode, isEditable: def.editable, isActive: def.initial !== undefined } });
      await tx.auditLog.create({ data: { action: 'SYSTEM_CONFIG_CREATED', entityName: 'SYSTEM_CONFIGURATION', entityId: row.id, newValues: inputJSON(def.initial ?? null), details: { module: 'SYSTEM_CONFIG', outcome: 'SUCCESS', source: 'SEED', key: def.key, category: def.category, version: 1, applicationStatus: def.mode === 'RESTART_REQUIRED' ? 'RESTART_REQUIRED' : 'APPLIED' } } });
      counts.configurations++;
    }
    for (const def of featureDefinitions) {
      if (await tx.systemFeatureToggle.findUnique({ where: { featureKey: def.key } })) continue;
      const row = await tx.systemFeatureToggle.create({ data: { categoryId: categoryRows.find(category => category.categoryKey === def.category)!.id, featureKey: def.key, featureName: def.name, description: def.description, isEnabled: false } });
      await tx.auditLog.create({ data: { action: 'FEATURE_DISABLED', entityName: 'SYSTEM_FEATURE_TOGGLE', entityId: row.id, newValues: false, details: { module: 'SYSTEM_CONFIG', outcome: 'SUCCESS', source: 'SEED', key: def.key, category: def.category, version: 1, applicationStatus: 'APPLIED' } } });
      counts.features++;
    }
    return counts;
  }, { timeout: 30000 });
}
