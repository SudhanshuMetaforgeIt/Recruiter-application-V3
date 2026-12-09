import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { getInbox, inboxQuery } from '@/modules/notifications/server/inbox';
export async function GET(request: Request) {
  try { return json({ data: await getInbox(prisma, await actorFor(prisma, request), inboxQuery(new URL(request.url).searchParams)) }); }
  catch (error) { return failure(error); }
}
