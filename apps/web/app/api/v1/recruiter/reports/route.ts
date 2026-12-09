import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { getReports, reportQuery } from '@/modules/reports/server/service';
export async function GET(request: Request) {
  try { return json({ data: await getReports(prisma, await actorFor(prisma, request), reportQuery(new URL(request.url).searchParams)) }); }
  catch (error) { return failure(error); }
}
