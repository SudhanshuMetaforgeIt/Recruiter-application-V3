import { prisma } from '@/server/database/prisma';
import { createAuthHttp } from '@/modules/auth/server/http';
import { after } from 'next/server';

const authHttp = createAuthHttp(prisma, { defer: after });
type Context = { params: Promise<{ action: string }> };
async function handle(request: Request, context: Context) {
  return authHttp(request, (await context.params).action);
}
export { handle as GET, handle as POST };
