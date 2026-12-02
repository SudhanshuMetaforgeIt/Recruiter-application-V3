import type { PrismaClient } from '@prisma/client';
import { ConfigError } from '../../system-config/server/catalog';
import { sessionActor } from '../../system-config/server/auth';
import { dashboardQuery, getDashboard } from './service';

export function createDashboardHttp(db: PrismaClient, cookieName = process.env.SESSION_COOKIE_NAME ?? 'mrap_session') {
  return async (request: Request) => {
    const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
    try {
      const actor = await sessionActor(db, request, cookieName);
      const data = await getDashboard(db, actor, dashboardQuery(new URL(request.url).searchParams));
      return new Response(JSON.stringify({ data }), { headers });
    } catch (error) {
      return new Response(JSON.stringify({ error: { code: error instanceof ConfigError ? error.code : 'DASHBOARD_UNAVAILABLE' } }), { status: error instanceof ConfigError ? error.status : 503, headers });
    }
  };
}
