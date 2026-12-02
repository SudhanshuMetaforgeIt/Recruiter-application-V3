import { Suspense } from 'react';
import { connection } from 'next/server';
import { headers } from 'next/headers';
import { redirect, forbidden } from 'next/navigation';
import { prisma } from '@/server/database/prisma';
import { sessionActor } from '@/modules/system-config/server/auth';
import { CandidateEntryFallback } from '@/modules/candidate-entry/components/candidate-entry-fallback';
export const metadata = { title: 'Add Candidate | MetaForge', robots: { index: false, follow: false } };
async function Entry() {
  await connection(); const incoming = await headers();
  const actor = await sessionActor(prisma, new Request('http://internal/candidates/new', { headers: { cookie: incoming.get('cookie') ?? '' } }), process.env.SESSION_COOKIE_NAME ?? 'mrap_session');
  if (!actor) redirect('/sign-in');
  if (!actor.roles.some(r => ['SUPER_ADMIN', 'ADMIN', 'RECRUITER', 'LEAD', 'TEAM_LEAD'].includes(r))) forbidden();
  const dashboard = actor.roles.includes('SUPER_ADMIN') ? '/admin' : actor.roles.includes('ADMIN') ? '/dashboard/admin' : actor.roles.includes('RECRUITER') ? '/dashboard/recruiter' : '/workspace';
  if (dashboard !== '/workspace') redirect(`${dashboard}?view=candidates&panel=add-candidate`);
  // Request-time default for the account workspace, which has no dashboard shell yet.
  // eslint-disable-next-line react-hooks/purity
  const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);
  return <CandidateEntryFallback today={today} />;
}
export default function Page() { return <Suspense fallback={<p style={{ padding: 32 }}>Opening candidate entry…</p>}><Entry /></Suspense>; }
