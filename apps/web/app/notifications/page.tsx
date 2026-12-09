import { Suspense } from 'react';
import { connection } from 'next/server';
import { headers } from 'next/headers';
import { redirect, forbidden } from 'next/navigation';
import { prisma } from '@/server/database/prisma';
import { sessionActor } from '@/modules/system-config/server/auth';
import { getInbox, inboxQuery, notificationRoles } from '@/modules/notifications/server/inbox';
import { NotificationInbox } from '@/modules/notifications/components/notification-inbox';
export const metadata = { title: 'Notifications | MetaForge', robots: { index: false, follow: false } };
async function Inbox() {
  await connection();
  const incoming = await headers();
  const actor = await sessionActor(prisma, new Request('http://internal/notifications', { headers: { cookie: incoming.get('cookie') ?? '' } }), process.env.SESSION_COOKIE_NAME ?? 'mrap_session');
  if (!actor) redirect('/sign-in');
  if (!actor.roles.some(role => notificationRoles.includes(role))) forbidden();
  return <NotificationInbox initialData={await getInbox(prisma, actor, inboxQuery(new URLSearchParams()))} />;
}
export default function Page() { return <Suspense fallback={<p style={{ padding: 24 }}>Loading notifications…</p>}><Inbox /></Suspense>; }
