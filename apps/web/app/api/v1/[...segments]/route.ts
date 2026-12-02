import { prisma } from '@/server/database/prisma';
import { createApplicationHttp } from '@/modules/api/server/http';
const handle = createApplicationHttp(prisma);
async function route(request: Request, context: { params: Promise<{ segments: string[] }> }) { return handle(request, (await context.params).segments); }
export { route as GET, route as POST, route as PATCH, route as PUT, route as DELETE };
