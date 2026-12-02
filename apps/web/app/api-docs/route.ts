import { prisma } from '@/server/database/prisma';
import { actorFor, allow, failure } from '@/modules/api/server/common';
export async function GET(request: Request) {
  try {
    allow(await actorFor(prisma, request), ['SUPER_ADMIN']);
    return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MetaForge V3 API documentation</title><link rel="stylesheet" href="/swagger/swagger-ui.css"><style>body{margin:0}header{background:#151c33;color:white;padding:16px 24px;font:16px system-ui}header a{color:#bfcfff;margin-right:24px}</style></head><body><header><a href="/admin">← Dashboard</a>MetaForge V3 API documentation · <a href="/api/openapi">OpenAPI JSON</a></header><div id="swagger-ui"></div><script src="/swagger/swagger-ui-bundle.js"></script><script src="/swagger/init.js"></script></body></html>`, { headers: { 'Content-Type': 'text/html;charset=utf-8', 'Cache-Control': 'private, no-store', 'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'", 'X-Content-Type-Options': 'nosniff' } });
  } catch (error) { return failure(error); }
}
