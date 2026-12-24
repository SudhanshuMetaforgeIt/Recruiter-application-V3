import { Suspense } from 'react';
import { headers } from 'next/headers';
import { connection } from 'next/server';
import { redirect, forbidden } from 'next/navigation';
import { prisma } from '@/server/database/prisma';
import { sessionActor } from '@/modules/system-config/server/auth';
import { getLeadDashboard, leadQuery } from '@/modules/lead-workspace/server/service';
import { LeadDashboard } from '@/modules/lead-workspace/components/lead-dashboard';
export const metadata={title:'Team Lead | MetaForge',robots:{index:false,follow:false}};
const istToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata'}).format(new Date());
async function Workspace({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){await connection();const incoming=await headers();const sp=await searchParams;const actor=await sessionActor(prisma,new Request('http://internal/dashboard/lead',{headers:{cookie:incoming.get('cookie')??''}}),process.env.SESSION_COOKIE_NAME??'mrap_session');if(!actor)redirect('/sign-in');if(!actor.roles.some(r=>['LEAD','TEAM_LEAD','ADMIN','SUPER_ADMIN'].includes(r)))forbidden();const rawView=typeof sp.view==='string'?sp.view:'overview';const queryParams=new URLSearchParams();if(['overview','reviews','requirements','team','interviews'].includes(rawView))queryParams.set('view',rawView);return <LeadDashboard initialData={await getLeadDashboard(prisma,actor,leadQuery(queryParams))} initialCandidateEntry={sp.panel==='add-candidate'} initialReports={rawView==='reports'} today={istToday()}/>;}
export default function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}){return <Suspense fallback={<p>Loading your team workspace...</p>}><Workspace searchParams={searchParams}/></Suspense>;}
