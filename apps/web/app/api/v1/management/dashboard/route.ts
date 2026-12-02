import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { getManagementDashboard, managementQuery } from '@/modules/admin-workspace/server/service';
export async function GET(request: Request) { try { return json({ data: await getManagementDashboard(prisma, await actorFor(prisma, request), managementQuery(new URL(request.url).searchParams)) }); } catch (error) { return failure(error); } }
