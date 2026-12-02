import { NextResponse, type NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { prisma } from '@/server/database/prisma';
import { sessionActor } from '@/modules/system-config/server/auth';
import { ConfigError } from '@/modules/system-config/server/catalog';
import { systemConfigService } from '@/modules/system-config/server/instance';
// Return a real HTTP 403 before the PPR shell streams; the page and APIs also
// independently verify persisted authorization. No role headers are trusted.
export async function proxy(request: NextRequest) {
  try {
    const actor = await sessionActor(prisma, request, process.env.SESSION_COOKIE_NAME);
    if (actor?.roles.includes('SUPER_ADMIN')) return NextResponse.next();
    if (!actor && request.nextUrl.pathname === '/admin') return NextResponse.redirect(new URL('/sign-in', request.url));
    await systemConfigService.failure({ actor, correlationId: randomUUID() }, new ConfigError('SUPER_ADMIN_REQUIRED', 403));
    return new Response('<!doctype html><html><head><title>Access restricted · MRAP</title><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font-family:Arial;background:#f5f6f3;color:#1d2d32;padding:12vh 8vw"><p>MRAP · Protected workspace</p><h1>Super Admin access required</h1><p>Your current session cannot access this administration workspace.</p><a href="/">Return to the application</a></body></html>', { status: 403, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch { return new Response('Configuration authorization is temporarily unavailable.', { status: 503, headers: { 'Cache-Control': 'no-store' } }); }
}
export const config = { matcher: ['/admin/:path*'] };
