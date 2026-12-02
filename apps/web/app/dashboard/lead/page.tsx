import { Suspense } from 'react';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { redirect, forbidden } from 'next/navigation';
import { prisma } from '@/server/database/prisma';
import { sessionActor } from '@/modules/system-config/server/auth';
import { getLeadDashboard, leadQuery } from '@/modules/lead-workspace/server/service';
import { LeadDashboard } from '@/modules/lead-workspace/components/lead-dashboard';
export const metadata={title:'Team Lead | MetaForge',robots:{index:false,follow:false}};
async function Workspace(){await connection();const incoming=await headers();const actor=await sessionActor(prisma,new Request('http://internal/dashboard/lead',{headers:{cookie:incoming.get('cookie')??''}}),process.env.SESSION_COOKIE_NAME??'mrap_session');if(!actor)redirect('/sign-in');if(!actor.roles.some(r=>['LEAD','TEAM_LEAD','ADMIN','SUPER_ADMIN'].includes(r)))forbidden();return <LeadDashboard initialData={await getLeadDashboard(prisma,actor,leadQuery(new URLSearchParams()))}/>;}
export default function Page(){return <Suspense fallback={<p>Loading your team workspace...</p>}><Workspace/></Suspense>;}
