import { Prisma } from '@prisma/client';
import { prisma } from '@/server/database/prisma';
import { normalizeSenderEmail } from '@/modules/client-registry/server/registry';
import { requireSuperAdmin, sessionActor } from '@/modules/system-config/server/auth';
import { ConfigError } from '@/modules/system-config/server/catalog';
import { readJsonObject } from '@/modules/system-config/server/http';

function response(data: unknown, status = 200) {
  const body = JSON.stringify(data, (_, value) => typeof value === 'bigint' ? String(value) : value);
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
  });
}

async function handle(request: Request) {
  try {
    const actor = await sessionActor(prisma, request, process.env.SESSION_COOKIE_NAME);
    requireSuperAdmin(actor);
    if (request.method === 'GET') {
      const cursor = new URL(request.url).searchParams.get('cursor');
      const after = cursor === null ? undefined : parseId(cursor);
      const rules = await prisma.clientSenderRule.findMany({
        where: { id: after === undefined ? undefined : { gt: after } },
        orderBy: { id: 'asc' },
        take: 101,
        include: { client: { select: { name: true, status: true, deletedAt: true } } },
      });
      const data = rules.slice(0, 100);
      return response({ data, nextCursor: rules.length > 100 ? data.at(-1)?.id : null });
    }

    const origin = new URL(process.env.APP_ORIGIN || request.url).origin;
    if (request.headers.get('origin') !== origin || request.headers.get('sec-fetch-site') === 'cross-site') {
      throw new ConfigError('INVALID_REQUEST_ORIGIN', 403);
    }
    const input = await readJsonObject(request);
    const senderEmail = normalizeSenderEmail(input.senderEmail);
    if (!senderEmail || typeof input.isActive !== 'boolean') throw new ConfigError('INVALID_SENDER_RULE', 400);
    const isActive = input.isActive;
    const clientId = parseId(input.clientId);
    const result = await prisma.$transaction(async tx => {
      const previous = await tx.clientSenderRule.findUnique({ where: { senderEmail } });
      if (isActive) {
        const client = await tx.client.findFirst({ where: { id: clientId, status: 'ACTIVE', deletedAt: null } });
        if (!client) throw new ConfigError('ACTIVE_CLIENT_REQUIRED', 422);
      } else if (!previous || previous.clientId !== clientId) {
        throw new ConfigError('SENDER_RULE_NOT_FOUND', 404);
      }
      if (previous?.clientId === clientId && previous.isActive === isActive) return previous;
      const rule = await tx.clientSenderRule.upsert({
        where: { senderEmail },
        create: { senderEmail, clientId, isActive },
        update: { clientId, isActive },
      });
      await tx.auditLog.create({
        data: {
          action: 'CLIENT_SENDER_RULE_CHANGED',
          entityName: 'CLIENT_SENDER_RULE',
          entityId: rule.id,
          actorUserId: actor.id,
          oldValues: previous ? { clientId: String(previous.clientId), isActive: previous.isActive } : undefined,
          newValues: { senderEmail, clientId: String(clientId), isActive },
        },
      });
      return rule;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    return response({ data: result });
  } catch (error) {
    if (error instanceof ConfigError) return response({ error: { code: error.code } }, error.status);
    if (error instanceof Prisma.PrismaClientKnownRequestError && ['P2002', 'P2034'].includes(error.code)) {
      return response({ error: { code: 'CONCURRENT_RULE_CHANGE' } }, 409);
    }
    return response({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503);
  }
}

function parseId(value: unknown) {
  if (typeof value !== 'string' || !/^[1-9]\d{0,18}$/.test(value) || BigInt(value) > BigInt('9223372036854775807')) {
    throw new ConfigError('INVALID_ID', 400);
  }
  return BigInt(value);
}

export { handle as GET, handle as PUT };
