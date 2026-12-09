import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { allow, type Actor } from '../../api/server/common';
export const notificationRoles = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER', 'DEV_TEAM', 'CLIENT', 'VENDOR'];
export const inboxQuery = (params: URLSearchParams) => z.object({
  category: z.enum(['ALL', 'REQUIREMENTS', 'INTERVIEWS', 'SYSTEM']).default('ALL'),
  status: z.enum(['all', 'unread', 'read']).default('all'),
  search: z.string().trim().max(100).default(''),
  page: z.coerce.number().int().min(1).max(100000).default(1),
}).parse(Object.fromEntries(params));
export async function getInbox(db: PrismaClient, actor: Actor, query: ReturnType<typeof inboxQuery>) {
  allow(actor, notificationRoles);
  const scope = { recipientUserId: actor.id };
  const where: Prisma.NotificationWhereInput = { ...scope,
    ...(query.category === 'REQUIREMENTS' ? { type: { in: ['ASSIGNMENT', 'SUBMISSION', 'OFFER'] } } : query.category === 'INTERVIEWS' ? { type: 'INTERVIEW' } : query.category === 'SYSTEM' ? { type: { in: ['SYSTEM', 'ALERT'] } } : {}),
    ...(query.status !== 'all' ? { isRead: query.status === 'read' } : {}),
    ...(query.search ? { OR: [{ title: { contains: query.search } }, { message: { contains: query.search } }] } : {}),
  };
  const [total, unread, groups, rows] = await Promise.all([
    db.notification.count({ where }), db.notification.count({ where: { ...scope, isRead: false } }),
    db.notification.groupBy({ by: ['type'], where: scope, _count: { _all: true } }),
    db.notification.findMany({ where, take: 20, skip: (query.page - 1) * 20, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: { id: true, title: true, message: true, type: true, severity: true, isRead: true, createdAt: true, actionUrl: true } }),
  ]);
  const count = (types: string[]) => groups.filter(g => types.includes(g.type)).reduce((n, g) => n + g._count._all, 0);
  return { total, unread, pages: Math.ceil(total / 20), categories: { ALL: count(['ASSIGNMENT', 'SUBMISSION', 'OFFER', 'INTERVIEW', 'SYSTEM', 'ALERT']), REQUIREMENTS: count(['ASSIGNMENT', 'SUBMISSION', 'OFFER']), INTERVIEWS: count(['INTERVIEW']), SYSTEM: count(['SYSTEM', 'ALERT']) }, rows: rows.map(row => ({ ...row, id: String(row.id), createdAt: row.createdAt.toISOString() })) };
}
export type InboxData = Awaited<ReturnType<typeof getInbox>>;
