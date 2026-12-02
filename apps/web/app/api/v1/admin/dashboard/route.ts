import { prisma } from '@/server/database/prisma';
import { createDashboardHttp } from '@/modules/dashboard/server/http';
export const GET = createDashboardHttp(prisma);
