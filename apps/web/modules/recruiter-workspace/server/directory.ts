import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { allow, parseId, type Actor } from '../../api/server/common';
import { id } from '../../api/server/resources';
import { ConfigError } from '../../system-config/server/catalog';
import { requirementStatuses } from '../../requirements/status';
const roles = ['RECRUITER', 'TEAM_LEAD', 'LEAD', 'ADMIN', 'SUPER_ADMIN'];
export const directoryQuery = (params: URLSearchParams) => z.object({ search: z.string().trim().max(100).default(''), client: z.union([z.literal('all'), id]).default('all'), status: z.enum(['all', ...requirementStatuses]).default('all'), days: z.enum(['all','7','30','90']).default('all'), page: z.coerce.number().int().min(1).max(100000).default(1), limit: z.coerce.number().pipe(z.union([z.literal(5),z.literal(12),z.literal(25),z.literal(50)])).default(12) }).parse(Object.fromEntries(params));
export type DirectoryQuery = ReturnType<typeof directoryQuery>;
const base: Prisma.RequirementWhereInput = { deletedAt: null, client: { deletedAt: null } };
const select = { id: true, requirementCode: true, title: true, status: true, priority: true, createdAt: true, updatedAt: true, location: true, workMode: true, numberOfPositions: true, client: { select: { name: true, contacts: { where: { deletedAt: null }, orderBy: [{ isPrimary: 'desc' as const }, { id: 'asc' as const }], take: 1, select: { email: true } } } }, clientContact: { select: { email: true, deletedAt: true } }, assignments: { where: { status: 'ACTIVE' as const, recruiter: { deletedAt: null, isActive: true } }, select: { userId: true, recruiter: { select: { firstName: true, lastName: true } } } } } satisfies Prisma.RequirementSelect;
const row = (r: Prisma.RequirementGetPayload<{ select: typeof select }>, actor: Actor) => ({ id: String(r.id), code: r.requirementCode, title: r.title, status: r.status, priority: r.priority, client: r.client.name, email: r.clientContact && !r.clientContact.deletedAt ? r.clientContact.email : r.client.contacts[0]?.email ?? null, createdAt: r.createdAt.toISOString(), updatedAt: r.updatedAt.toISOString(), canUpdateStatus: actor.roles.some(role=>['SUPER_ADMIN','ADMIN'].includes(role)) || r.assignments.some(a=>a.userId===actor.id), location: r.location, workMode: r.workMode, positions: r.numberOfPositions, assigned: r.assignments.map(a => ({ id: String(a.userId), name: `${a.recruiter.firstName} ${a.recruiter.lastName}` })), assignedToMe: r.assignments.some(a => a.userId === actor.id) });
export async function getRequirementDirectory(db: PrismaClient, actor: Actor, query: DirectoryQuery) {
 allow(actor, roles);
 const search = query.search ? { OR: [{ requirementCode: { contains: query.search } }, { title: { contains: query.search } }, { location: { contains: query.search } }, { client: { name: { contains: query.search } } }, { createdBy: { OR: [{ firstName: { contains: query.search } }, { lastName: { contains: query.search } }] } }, { assignments: { some: { status: 'ACTIVE' as const, recruiter: { OR: [{ firstName: { contains: query.search } }, { lastName: { contains: query.search } }] } } } }] } : {};
 const where: Prisma.RequirementWhereInput = { AND: [base, search, ...(query.client !== 'all' ? [{ clientId: BigInt(query.client) }] : []), ...(query.status !== 'all' ? [{ status: query.status }] : []), ...(query.days !== 'all' ? [{ createdAt: { gte: new Date(Date.now() - Number(query.days) * 86400000) } }] : [])] };
 const [total, records, clients] = await Promise.all([db.requirement.count({ where }), db.requirement.findMany({ where, select, orderBy: [{ createdAt:'desc' },{ id:'desc' }], take: query.limit, skip: (query.page - 1) * query.limit }), db.client.findMany({ where: { deletedAt:null }, select: { id:true,name:true,status:true }, orderBy: { name:'asc' } })]);
 return { query, rows: records.map(r => row(r, actor)), total, pages: Math.ceil(total/query.limit), clients: clients.map(c=>({id:String(c.id),name:c.name,status:c.status})), canCreate: actor.roles.some(role=>['ADMIN','SUPER_ADMIN','LEAD','TEAM_LEAD','RECRUITER'].includes(role)) };
}
export async function getDirectoryRequirement(db: PrismaClient, actor: Actor, rawId: string) {
 allow(actor, roles); const r = await db.requirement.findFirst({ where: { AND: [base,{ id:parseId(rawId) }] }, select: { ...select, jobDescriptionRaw:true, statusHistory: { orderBy: [{changedAt:'desc'},{id:'desc'}], take:100, select: { id:true,fromStatus:true,toStatus:true,reason:true,changedAt:true,changedById:true,changedBy:{select:{firstName:true,lastName:true,email:true}} } }, department:true, qualification:true, targetClosureDate:true, lead: {select:{firstName:true,lastName:true}}, createdBy:{select:{firstName:true,lastName:true}} } });
 if(!r) throw new ConfigError('REQUIREMENT_NOT_FOUND',404);
 return { ...row(r,actor), history:r.statusHistory.map(h=>({id:String(h.id),from:h.fromStatus,to:h.toStatus,reason:h.reason,date:h.changedAt.toISOString(),actorId:String(h.changedById),actor:`${h.changedBy.firstName} ${h.changedBy.lastName}`,email:h.changedBy.email})), canAssignSelf:actor.roles.includes('RECRUITER')&&!r.assignments.some(a=>a.userId===actor.id)&&!['CLOSED','ON_HOLD'].includes(r.status),description:r.jobDescriptionRaw,department:r.department,qualification:r.qualification,target:r.targetClosureDate?.toISOString()??null,lead:r.lead?`${r.lead.firstName} ${r.lead.lastName}`:null,owner:`${r.createdBy.firstName} ${r.createdBy.lastName}` };
}
export type DirectoryData = Awaited<ReturnType<typeof getRequirementDirectory>>;
export type DirectoryDetail = Awaited<ReturnType<typeof getDirectoryRequirement>>;

export const requirementStatusChange = z.object({ expectedStatus:z.enum(requirementStatuses), expectedUpdatedAt:z.iso.datetime({offset:true}), status:z.enum(requirementStatuses) }).strict();
export async function changeDirectoryStatus(db:PrismaClient,actor:Actor,rawId:string,input:z.infer<typeof requirementStatusChange>) {
 allow(actor,roles);const requirementId=parseId(rawId);
 return db.$transaction(async tx=>{
  await tx.$queryRaw`SELECT id FROM requirements WHERE id = ${requirementId} FOR UPDATE`;
  const current=await tx.requirement.findFirst({where:{AND:[base,{id:requirementId}]}});
  if(!current)throw new ConfigError('REQUIREMENT_NOT_FOUND',404);
  const manager=actor.roles.some(role=>['ADMIN','SUPER_ADMIN'].includes(role));
  if(!manager&&!await tx.requirementAssignment.findFirst({where:{requirementId,userId:actor.id,status:'ACTIVE'}}))throw new ConfigError('ACTIVE_ASSIGNMENT_REQUIRED',403);
  if(current.status!==input.expectedStatus||current.updatedAt.toISOString()!==new Date(input.expectedUpdatedAt).toISOString())throw new ConfigError('STALE_STATUS',409);
  if(current.status===input.status)return {id:String(current.id),status:current.status,updatedAt:current.updatedAt.toISOString()};
  if(input.status==='ASSIGNED'&&!await tx.requirementAssignment.findFirst({where:{requirementId,status:'ACTIVE',recruiter:{deletedAt:null,isActive:true}}}))throw new ConfigError('RECRUITER_ASSIGNMENT_REQUIRED',409);
  const changedAt=new Date();const reason='Manual status update from requirement status dropdown';
  const row=await tx.requirement.update({where:{id:requirementId},data:{status:input.status,closedAt:input.status==='CLOSED'?changedAt:null,updatedAt:changedAt}});
  await tx.requirementStatusHistory.create({data:{requirementId,fromStatus:current.status,toStatus:row.status,changedById:actor.id,changedAt,reason}});
  await tx.auditLog.create({data:{actorUserId:actor.id,action:'REQUIREMENT_STATUS_CHANGED',entityName:'REQUIREMENT',entityId:requirementId,createdAt:changedAt,oldValues:{status:current.status},newValues:{status:row.status},details:{fromStatus:current.status,toStatus:row.status,reason,channel:'REQUIREMENT_STATUS_DROPDOWN',actorName:`${actor.firstName} ${actor.lastName}`,actorRoles:actor.roles}}});
  return {id:String(row.id),status:row.status,updatedAt:row.updatedAt.toISOString()};
 });
}
