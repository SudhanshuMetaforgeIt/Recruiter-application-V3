import { prisma } from '@/server/database/prisma';
import { actorFor, allow, failure, json } from '@/modules/api/server/common';
import { createOpenApi } from '@/modules/api/server/openapi';
export async function GET(request: Request) { try { allow(await actorFor(prisma, request), ['SUPER_ADMIN']); return json(createOpenApi()); } catch (error) { return failure(error); } }
