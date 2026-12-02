import { Suspense } from 'react';
import { connection } from 'next/server';
import { headers } from 'next/headers';
import { redirect, forbidden } from 'next/navigation';
import { prisma } from '@/server/database/prisma';
import { sessionActor } from '@/modules/system-config/server/auth';
import { getRecruiterDashboard, recruiterQuery } from '@/modules/recruiter-workspace/server/service';
import { directoryQuery } from '@/modules/recruiter-workspace/server/directory';
import { RecruiterDashboard } from '@/modules/recruiter-workspace/components/recruiter-dashboard';
export const metadata = { title: 'Recruiter Dashboard | MetaForge', robots: { index: false, follow: false } };
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
async function Workspace({ searchParams }: Props) {
  await connection(); const incoming = await headers();
  const actor = await sessionActor(prisma, new Request('http://internal/dashboard/recruiter', { headers: { cookie: incoming.get('cookie') ?? '' } }), process.env.SESSION_COOKIE_NAME ?? 'mrap_session');
  if (!actor) redirect('/sign-in');
  if (!actor.roles.some(role => ['RECRUITER', 'ADMIN', 'SUPER_ADMIN'].includes(role))) forbidden();
  const params = new URLSearchParams(); for (const [key, value] of Object.entries(await searchParams)) if (typeof value === 'string') params.set(key, value);
  if (/^[1-9][0-9]*$/.test(params.get('requirement') ?? '')) params.set('view', 'requirements');
  let query; try { query = recruiterQuery(params); } catch { query = recruiterQuery(new URLSearchParams()); }
  const directoryParams = new URLSearchParams(); for (const [key, value] of params) if (key.startsWith('req_')) directoryParams.set(key.slice(4), value);
  let initialDirectoryQuery; try { initialDirectoryQuery = directoryQuery(directoryParams); } catch { initialDirectoryQuery = directoryQuery(new URLSearchParams()); }
  return <RecruiterDashboard initialDirectoryQuery={initialDirectoryQuery} initialRequirementId={/^[1-9][0-9]*$/.test(params.get('requirement') ?? '') ? params.get('requirement') : null} initialTab={params.get('tab') ?? 'overview'} initialCandidateEntry={params.get('panel') === 'add-candidate'} initialData={await getRecruiterDashboard(prisma, actor, query)} />;
}
export default function Page(props: Props) { return <Suspense fallback={<p style={{ padding: 32 }}>Loading your recruitment workspace…</p>}><Workspace {...props} /></Suspense>; }
