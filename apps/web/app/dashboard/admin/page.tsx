import { Suspense } from 'react';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { redirect, forbidden } from 'next/navigation';
import { prisma } from '@/server/database/prisma';
import { sessionActor } from '@/modules/system-config/server/auth';
import { getManagementDashboard, managementQuery } from '@/modules/admin-workspace/server/service';
import { AdminDashboard } from '@/modules/admin-workspace/components/admin-dashboard';
export const metadata = { title: 'Admin Dashboard | MetaForge', robots: { index: false, follow: false } };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
async function Workspace({ searchParams }: Props) {
  await connection(); const incoming = await headers();
  const actor = await sessionActor(prisma, new Request('http://internal/dashboard/admin', { headers: { cookie: incoming.get('cookie') ?? '' } }), process.env.SESSION_COOKIE_NAME ?? 'mrap_session');
  if (!actor) redirect('/sign-in');
  if (!actor.roles.some(role => ['ADMIN', 'SUPER_ADMIN'].includes(role))) forbidden();
  const params = new URLSearchParams(); for (const [key, value] of Object.entries(await searchParams)) if (typeof value === 'string') params.set(key, value);
  let query; try { query = managementQuery(params); } catch { query = managementQuery(new URLSearchParams()); }
  return <AdminDashboard initialCandidateEntry={params.get('panel') === 'add-candidate'} initialData={await getManagementDashboard(prisma, actor, query)} />;
}
export default function Page(props: Props) { return <Suspense fallback={<p style={{ padding: 32 }}>Loading your Admin workspace…</p>}><Workspace {...props} /></Suspense>; }
