import { Suspense } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { redirect } from 'next/navigation';
import { sessionActor } from '@/modules/system-config/server/auth';
import { prisma } from '@/server/database/prisma';
import { LogoutButton } from '@/components/auth/logout-button';
import styles from '@/components/auth/sign-in-page.module.css';

async function Workspace() {
  await connection();
  const incoming = await headers();
  const actor = await sessionActor(prisma, new Request('http://internal/workspace', { headers: { cookie: incoming.get('cookie') ?? '' } }), process.env.SESSION_COOKIE_NAME ?? 'mrap_session');
  if (!actor) redirect('/sign-in');
  if (actor.roles.includes('SUPER_ADMIN')) redirect('/admin');
  if (actor.roles.includes('ADMIN')) redirect('/dashboard/admin');
  if (actor.roles.some(role=>['LEAD','TEAM_LEAD'].includes(role))) redirect('/dashboard/lead');
  if (actor.roles.includes('RECRUITER')) redirect('/dashboard/recruiter');
  return <div className={styles.page}><aside className={styles.story}><Link href={actor.roles.includes('SUPER_ADMIN') ? '/admin' : '/workspace'} aria-label="MetaForge dashboard"><Image src="/metaforge-logo.png" alt="MetaForge" width={176} height={40} /></Link><div className={styles.storyContent}><span className={styles.eyebrow}>YOUR CONNECTED WORKSPACE</span><h1>Welcome back,<br /><span>{actor.firstName}.</span></h1><p>You’re signed in to MetaForge. Your recruitment workspace is taking shape.</p></div></aside><main className={styles.main}><div className={styles.formWrap}><div className={styles.formHeading}><h2>Your account</h2><p>{actor.firstName} {actor.lastName}</p></div><p className={styles.notice}>Assigned roles: {actor.roles.length ? actor.roles.join(', ') : 'No roles assigned. Contact your administrator.'}</p>{actor.roles.includes('SUPER_ADMIN') && <p style={{ margin: '25px 0' }}><Link href="/admin/system-config">Open system configuration →</Link></p>}<div style={{ marginTop: 25 }}><LogoutButton /></div><p style={{ marginTop: 25 }}><Link href="/">Back to the platform</Link></p></div></main></div>;
}
export default function Page() { return <Suspense fallback={<p>Verifying your session…</p>}><Workspace /></Suspense>; }
