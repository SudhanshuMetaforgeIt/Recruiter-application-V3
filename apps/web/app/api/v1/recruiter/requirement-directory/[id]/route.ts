import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { getDirectoryRequirement } from '@/modules/recruiter-workspace/server/directory';
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) { try { return json({ data: await getDirectoryRequirement(prisma, await actorFor(prisma, request), (await context.params).id) }); } catch (error) { return failure(error); } }
