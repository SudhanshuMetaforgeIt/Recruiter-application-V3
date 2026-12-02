import { queueMailSync, mailStatus } from '../../email-ingestion/server/queue';
import { readJsonObject } from '../../system-config/server/http';
import { createHash, timingSafeEqual } from 'node:crypto';
import { Prisma, type PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { action } from './actions';
import { audit, body, code, isManager, json } from './common';
import { dateTime, email, text } from './resources';
import { ConfigError } from '../../system-config/server/catalog';
import { lookupApprovedSender } from '../../client-registry/server/registry';

const internal = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER'];
export const aiText = z.object({ text: text(100000) }).strict();
export const matchInput = z.object({ requiredSkills: z.array(text(100)).min(1).max(100), candidateSkills: z.array(text(100)).max(200), minimumExperience: z.number().min(0).max(99).default(0), candidateExperience: z.number().min(0).max(99).default(0) }).strict();
export async function aiRequest(path: string, input?: unknown) {
  const base = process.env.AI_SERVICE_URL; const key = process.env.AI_SERVICE_API_KEY;
  if (!base || !key) throw new ConfigError('AI_SERVICE_NOT_CONFIGURED', 503);
  const url = new URL(base); if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) throw new ConfigError('INVALID_AI_SERVICE_URL', 503);
  let response: Response;
  try { response = await fetch(new URL(`/api/v1/${path}`, url), { method: input === undefined ? 'GET' : 'POST', headers: { 'X-API-Key': key, ...(input instanceof FormData ? {} : { 'Content-Type': 'application/json' }) }, body: input === undefined ? undefined : input instanceof FormData ? input : JSON.stringify(input), signal: AbortSignal.timeout(120000), cache: 'no-store', redirect: 'error' }); }
  catch { throw new ConfigError('AI_SERVICE_UNAVAILABLE', 503); }
  if (!response.ok) throw new ConfigError(response.status === 503 ? 'AI_SERVICE_UNAVAILABLE' : 'AI_SERVICE_REQUEST_FAILED', response.status === 422 ? 422 : 502);
  const result: unknown = await response.json(); return result;
}
for (const kind of ['jd', 'resumes'] as const) action('POST', `/ai/${kind}/parse`, 'AI', `Extract ${kind === 'jd' ? 'job description' : 'resume'} fields from text`, internal, aiText, async (_, input) => aiRequest(`${kind}/parse`, input));
action('POST', '/ai/match', 'AI', 'Score explicit skills and experience using a documented deterministic formula', internal, matchInput, async (_, input) => aiRequest('match', input));
const jobInput = z.discriminatedUnion('type', [z.object({ type: z.literal('jd'), input: aiText }).strict(), z.object({ type: z.literal('resume'), input: aiText }).strict(), z.object({ type: z.literal('match'), input: matchInput }).strict()]);
action('POST', '/ai/jobs', 'AI', 'Queue an extraction or match job in Redis/Celery', internal, jobInput, async ({ db, actor }, input) => {
  const row = await db.workflowExecution.create({ data: { workflowName: `AI ${input.type}`, workflowType: input.type, triggeredById: actor.id, inputPayload: input as Prisma.InputJsonValue } });
  try { const result = z.object({ taskId: z.uuid() }).parse(await aiRequest('jobs', input)); await db.workflowExecution.update({ where: { id: row.id }, data: { correlationId: result.taskId } }); return { id: row.id, status: 'PENDING' }; }
  catch (error) { await db.workflowExecution.update({ where: { id: row.id }, data: { status: 'FAILED', completedAt: new Date(), errorMessage: 'Queue request failed' } }); throw error; }
}, 202);
action('GET', '/ai/jobs/{id}', 'AI', 'Poll an owned job and retrieve its result', internal, z.object({}).strict(), async ({ db, actor, ids }) => {
  const row = await db.workflowExecution.findFirst({ where: { id: ids.id, ...(isManager(actor) ? {} : { triggeredById: actor.id }) } });
  if (!row?.correlationId) throw new ConfigError('JOB_NOT_FOUND', 404);
  if (['COMPLETED', 'FAILED'].includes(row.status)) return { id: row.id, status: row.status, result: row.outputPayload };
  const result = z.object({ status: z.enum(['PENDING', 'RUNNING', 'COMPLETED', 'FAILED']), result: z.unknown().optional() }).parse(await aiRequest(`jobs/${encodeURIComponent(row.correlationId)}`));
  await db.workflowExecution.update({ where: { id: row.id }, data: { status: result.status, ...(['COMPLETED', 'FAILED'].includes(result.status) ? { completedAt: new Date(), outputPayload: result.result == null ? Prisma.JsonNull : result.result as Prisma.InputJsonValue } : {}) } });
  return { id: row.id, ...result };
});
action('POST', '/integrations/email/sync', 'Communications', 'Queue a read-only Microsoft Graph inbox synchronization', ['SUPER_ADMIN', 'ADMIN'], z.object({}).strict(), async () => queueMailSync(), 202);

action('GET', '/integrations/email/status', 'Communications', 'Read BullMQ email ingestion queue counts', ['SUPER_ADMIN','ADMIN'], z.object({}).strict(), async()=>mailStatus());

export const emailIngestSchema = z.object({ mailbox: email, messageId: text(255), sender: email, subject: text(500), receivedAt: dateTime, requirements: z.array(z.object({ title: text(255), description: text(100000), location: text(200).optional(), numberOfPositions: z.number().int().min(1).max(10000).optional(), minExperienceYears: z.number().min(0).max(99).nullable().optional(), maxExperienceYears: z.number().min(0).max(99).nullable().optional(), workMode: z.enum(['ONSITE','HYBRID','REMOTE']).nullable().optional(), priority: z.enum(['LOW','MEDIUM','HIGH','URGENT']).nullable().optional(), qualification: z.string().max(255).nullable().optional(), currency: z.enum(['INR','USD','GBP','EUR','AED']).nullable().optional(), annualBudget: z.number().min(0).max(9999999999.99).nullable().optional(), mandatorySkills: z.array(text(100)).max(100).optional(), skills: z.array(text(100)).max(100).optional() }).strict()).min(1).max(25) }).strict();
export async function ingestEmail(db: PrismaClient, request: Request) {
  const configured = process.env.INGESTION_API_KEY;
  if (!configured) throw new ConfigError('INGESTION_NOT_CONFIGURED', 503);
  const supplied = request.headers.get('x-ingestion-key') ?? '';
  const hash = (value: string) => createHash('sha256').update(value).digest();
  if (!timingSafeEqual(hash(configured), hash(supplied))) throw new ConfigError('INVALID_INGESTION_KEY', 401);
  const input = emailIngestSchema.parse(await readJsonObject(request, 2 * 1024 * 1024));
  for (const item of input.requirements) if (item.minExperienceYears != null && item.maxExperienceYears != null && item.minExperienceYears > item.maxExperienceYears) throw new ConfigError('INVALID_EXPERIENCE_RANGE',400);
  const user = await db.user.findFirst({ where: { email: process.env.INTEGRATION_ACTOR_EMAIL || '', isActive: true, deletedAt: null, userRoles: { some: { endedAt: null, role: { code: { in: ['SUPER_ADMIN', 'ADMIN'] } } } } } });
  if (!user) throw new ConfigError('INTEGRATION_ACTOR_NOT_CONFIGURED', 503);
  const sender = await lookupApprovedSender(db, input.sender); if (!sender) throw new ConfigError('SENDER_NOT_APPROVED', 422);
  const dedup = createHash('sha256').update(['MICROSOFT_GRAPH', input.mailbox, input.messageId].join('\0')).digest('hex');
  const existing = await db.communication.findUnique({ where: { graphMessageDedupKey: dedup }, select: { id: true } });
  if (existing) return json({ data: existing, duplicate: true });
  const actor = { id: user.id, firstName: user.firstName, lastName: user.lastName, roles: ['ADMIN'] };
  let data;
  try { data = await db.$transaction(async tx => {
    const communication = await tx.communication.create({ data: { direction: 'INBOUND', status: 'RECEIVED', subject: input.subject, sender: input.sender, messageId: input.messageId, graphMailboxId: input.mailbox, graphMessageDedupKey: dedup, receivedAt: new Date(input.receivedAt), clientId: sender.clientId, userId: user.id } });
    const requirements = [];
    for (const item of input.requirements) {
      const row = await tx.requirement.create({ data: { requirementCode: code('REQ'), clientId: sender.clientId, title: item.title, jobDescriptionRaw: item.description, location: item.location, numberOfPositions:item.numberOfPositions, minExperienceYears:item.minExperienceYears, maxExperienceYears:item.maxExperienceYears, workMode:item.workMode??undefined, priority:item.priority??undefined, qualification:item.qualification, currency:item.currency??undefined, maxSalary:item.annualBudget, status: 'OPEN', createdById: user.id }, select: { id: true, requirementCode: true, status: true } });
      for (const [classification,names] of [['MANDATORY',item.mandatorySkills??[]],['PREFERRED',item.skills??[]]] as const) {
        for (const name of names) { const skill=await tx.skill.upsert({where:{name},create:{name},update:{}});await tx.requirementSkill.upsert({where:{requirementId_skillId:{requirementId:row.id,skillId:skill.id}},create:{requirementId:row.id,skillId:skill.id,classification},update:{}}); }
      }
      await tx.requirementSource.create({ data: { requirementId: row.id, sourceType: 'EMAIL', sourceReference: String(communication.id) } });
      await tx.requirementStatusHistory.create({ data: { requirementId: row.id, toStatus: 'OPEN', changedById: user.id, reason: 'Approved email ingestion' } });
      await audit(tx, actor, 'REQUIREMENT_INGESTED', 'REQUIREMENT', row.id); requirements.push(row);
    }
    return { communicationId: communication.id, requirements };
  }, { timeout: 60000 }); } catch(error) { if(error instanceof Prisma.PrismaClientKnownRequestError && error.code==='P2002'){const duplicate=await db.communication.findUnique({where:{graphMessageDedupKey:dedup},select:{id:true}});if(duplicate)return json({data:duplicate,duplicate:true});}throw error; }
  return json({ data, duplicate: false }, 201);
}
