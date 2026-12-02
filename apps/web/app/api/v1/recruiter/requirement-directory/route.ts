import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { getRequirementDirectory, directoryQuery } from '@/modules/recruiter-workspace/server/directory';
export async function GET(request: Request) { try { return json({ data: await getRequirementDirectory(prisma, await actorFor(prisma, request), directoryQuery(new URL(request.url).searchParams)) }); } catch (error) { return failure(error); } }
