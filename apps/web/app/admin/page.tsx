import { Suspense } from 'react';

import { headers } from 'next/headers';
import { connection } from 'next/server';

import { forbidden, redirect } from 'next/navigation';

import { sessionActor } from '@/modules/system-config/server/auth';

import { prisma } from '@/server/database/prisma';

import { dashboardQuery, getDashboard } from '@/modules/dashboard/server/service';

import { SuperAdminDashboard } from '@/modules/dashboard/components/super-admin-dashboard';

import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Super Admin Dashboard | MetaForge', robots: { index: false, follow: false } };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

async function Administration({ searchParams }: Props) {

  await connection();
  const incoming = await headers();

  const actor = await sessionActor(prisma, new Request('http://internal/admin', { headers: { cookie: incoming.get('cookie') ?? '' } }), process.env.SESSION_COOKIE_NAME ?? 'mrap_session');

  if (!actor) redirect('/sign-in');

  if (!actor.roles.includes('SUPER_ADMIN')) forbidden();

  const params = new URLSearchParams();

  for (const [key, value] of Object.entries(await searchParams)) if (typeof value === 'string') params.set(key, value);

  let query;

  try { query = dashboardQuery(params); } catch { query = dashboardQuery(new URLSearchParams()); }

  return <SuperAdminDashboard initialCandidateEntry={params.get('panel') === 'add-candidate'} initialData={await getDashboard(prisma, actor, query)} />;

}

export default function AdministrationPage(props: Props) { return <Suspense fallback={<p style={{ padding: 40, fontFamily: 'Arial' }}>Loading your administration workspace…</p>}><Administration {...props} /></Suspense>; }

