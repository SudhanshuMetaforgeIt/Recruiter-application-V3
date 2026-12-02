import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { getRecruiterDashboard, recruiterQuery } from '@/modules/recruiter-workspace/server/service';
export async function GET(request: Request) { try { return json({ data: await getRecruiterDashboard(prisma, await actorFor(prisma, request), recruiterQuery(new URL(request.url).searchParams)) }); } catch (error) { return failure(error); } }
