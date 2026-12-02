import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { getLeadDashboard, leadQuery } from '@/modules/lead-workspace/server/service';
export async function GET(request:Request){try{return json({data:await getLeadDashboard(prisma,await actorFor(prisma,request),leadQuery(new URL(request.url).searchParams))});}catch(error){return failure(error);}}
