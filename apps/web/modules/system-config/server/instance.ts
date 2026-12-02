import { prisma } from '@/server/database/prisma';
import { createConfigurationRuntime } from './runtime';
import { createSystemConfigService } from './service';
import { createSystemConfigHttp } from './http';
export const configurationRuntime = createConfigurationRuntime(prisma);
export const systemConfigService = createSystemConfigService(prisma, configurationRuntime);
export const systemConfigHttp = createSystemConfigHttp(prisma, systemConfigService);
