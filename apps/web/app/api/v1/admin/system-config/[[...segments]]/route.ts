import { systemConfigHttp } from '@/modules/system-config/server/instance';
type Context = { params: Promise<{ segments?: string[] }> };
async function handle(request: Request, context: Context) { return systemConfigHttp(request, (await context.params).segments || []); }
export { handle as GET, handle as POST, handle as PATCH, handle as PUT, handle as DELETE };
