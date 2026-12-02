import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { getRequirementWorkspace, requirementQuery } from '@/modules/recruiter-workspace/server/requirement';
export async function GET(request: Request, context: { params: Promise<{ id: string }> }) { try { const { id } = await context.params; return json({ data: await getRequirementWorkspace(prisma, await actorFor(prisma, request), id, requirementQuery(new URL(request.url).searchParams)) }); } catch (error) { return failure(error); } }
