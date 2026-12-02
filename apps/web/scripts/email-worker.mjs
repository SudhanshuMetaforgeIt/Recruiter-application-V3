import { Queue, Worker, UnrecoverableError } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const db=new PrismaClient();
const env=process.env;
const mailbox=env.MAILBOX_UPN||env.MS_GRAPH_MAILBOX;
const tenant=env.AZURE_TENANT_ID||env.MS_GRAPH_TENANT_ID;
const clientId=env.AZURE_CLIENT_ID||env.MS_GRAPH_CLIENT_ID;
const secret=env.AZURE_CLIENT_SECRET||env.MS_GRAPH_CLIENT_SECRET;
const aiBase=env.AI_SERVICE_URL||'http://127.0.0.1:8000';
const webBase=env.WEB_API_URL||'http://127.0.0.1:3000';
const hash=value=>createHash('sha256').update(value).digest('hex');
const redis=new URL(env.REDIS_URL||'redis://127.0.0.1:6379/0');
const connection={host:redis.hostname,port:Number(redis.port||6379),db:Number(redis.pathname.slice(1)||0),username:redis.username?decodeURIComponent(redis.username):undefined,password:redis.password?decodeURIComponent(redis.password):undefined,...(redis.protocol==='rediss:'?{tls:{}}:{}),maxRetriesPerRequest:null};
const terminalTime=()=>new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata'});
const defaults={attempts:5,backoff:{type:'exponential',delay:30000},removeOnComplete:{age:604800,count:10000},removeOnFail:{age:2592000,count:10000}};
let tokenCache;
async function token(){if(tokenCache&&tokenCache.expires>Date.now())return tokenCache.value;const r=await fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`,{method:'POST',body:new URLSearchParams({client_id:clientId,client_secret:secret,scope:'https://graph.microsoft.com/.default',grant_type:'client_credentials'}),signal:AbortSignal.timeout(30000)});if(!r.ok)throw new Error(`GRAPH_AUTH_${r.status}`);const data=await r.json();tokenCache={value:data.access_token,expires:Date.now()+(data.expires_in-120)*1000};return tokenCache.value;}
async function graph(url){const target=new URL(url);if(target.origin!=='https://graph.microsoft.com')throw new Error('INVALID_GRAPH_URL');const r=await fetch(target,{headers:{Authorization:`Bearer ${await token()}`,Prefer:'outlook.body-content-type="text", IdType="ImmutableId"'},signal:AbortSignal.timeout(60000)});if(!r.ok)throw new Error(`GRAPH_READ_${r.status}`);return r.json();}
async function ai(endpoint,input){const form=input instanceof FormData;const r=await fetch(new URL(`/api/v1/${endpoint}`,aiBase),{method:'POST',headers:{'X-API-Key':env.AI_SERVICE_API_KEY,...(form?{}:{'Content-Type':'application/json'})},body:form?input:JSON.stringify(input),signal:AbortSignal.timeout(120000)});if(!r.ok)throw new Error(`AI_EXTRACTION_${r.status}`);return r.json();}
const apiRoot=`https://graph.microsoft.com/v1.0/users/${encodeURIComponent(mailbox)}`;
const dedup=id=>hash(['MICROSOFT_GRAPH',mailbox.toLowerCase(),id].join('\0'));
async function alreadyImported(id){return !!await db.communication.findUnique({where:{graphMessageDedupKey:dedup(id)},select:{id:true}});}
async function approved(sender){return db.clientSenderRule.findFirst({where:{senderEmail:sender.toLowerCase(),isActive:true,client:{status:'ACTIVE',deletedAt:null}},select:{clientId:true}});}
async function poll(queue){
 // Persist the next page so large inboxes continue from the last fetched batch.
 const client=await queue.client;const cursorKey='metaforge-mail-poll-cursor';
 const lookback=Math.min(30,Math.max(1,Number(env.MAIL_LOOKBACK_DAYS||7)));
 const since=new Date(Date.now()-lookback*86400000).toISOString();
 let next=await client.get(cursorKey)||`${apiRoot}/mailFolders/inbox/messages?$top=50&$select=id,from&$filter=${encodeURIComponent('receivedDateTime ge '+since)}&$orderby=receivedDateTime desc`;
 let queued=0;let pages=0;
 while(next&&pages++<10){const page=await graph(next);for(const message of page.value||[]){const sender=message.from?.emailAddress?.address?.toLowerCase();if(!sender||!await approved(sender)||await alreadyImported(message.id)||await client.exists('metaforge-mail-final-'+dedup(message.id)))continue;await queue.add('extract',{messageId:message.id},{...defaults,jobId:dedup(message.id)});queued++;}next=page['@odata.nextLink'];if(next)await client.set(cursorKey,next);else await client.del(cursorKey);}
 const counts=await queue.getJobCounts('active','waiting','delayed');
 const pending=Math.max(0,counts.active-1)+counts.waiting+Math.max(0,counts.delayed-1);
 console.log(`[${terminalTime()}] Scheduler run successful. ${queued>0?`${queued} email(s) found for processing. Checking for requirements...`:pending>0?'No new emails found. Previous emails are still processing or awaiting retry.':'No requirements found.'}`);
 return {queued,pages};
}
async function processMessage(messageId){
 if(await alreadyImported(messageId))return {status:'duplicate'};
 const message=await graph(`${apiRoot}/messages/${encodeURIComponent(messageId)}?$select=id,subject,from,toRecipients,ccRecipients,body,receivedDateTime,hasAttachments`);
 const sender=message.from?.emailAddress?.address?.toLowerCase();if(!sender||!await approved(sender))return {status:'sender_not_approved'};
 const recipients=list=>(list||[]).map(r=>r.emailAddress?.address).filter(Boolean).join(', ');
 let text=`Subject: ${message.subject||''}\nFrom: ${sender}\nTo: ${recipients(message.toRecipients)}\nCC: ${recipients(message.ccRecipients)}\n\n${message.body?.content||''}`;
 if(message.hasAttachments){const attachments=await graph(`${apiRoot}/messages/${encodeURIComponent(messageId)}/attachments?$top=25`);for(const item of attachments.value||[]){if(item.isInline||!/^.*\.(pdf|docx)$/i.test(item.name||'')||item.size>10*1024*1024||item['@odata.type']!=='#microsoft.graph.fileAttachment')continue;const attachment=item.contentBytes?item:await graph(`${apiRoot}/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(item.id)}`);const bytes=Buffer.from(attachment.contentBytes||'','base64');if(!bytes.length||bytes.length>10*1024*1024)continue;const form=new FormData();form.set('file',new Blob([bytes],{type:item.name.toLowerCase().endsWith('.pdf')?'application/pdf':'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),item.name);const extracted=await ai('documents/extract',form);text+=`\n\nAttachment ${item.name}:\n${extracted.text}`;}}
 if(text.length>100000)throw new UnrecoverableError('EMAIL_TOO_LARGE_FOR_EXTRACTION');
 const extraction=await ai('jd/parse-email',{text});if(!extraction.isRequirement)return {status:'not_a_requirement'};
 const requirements=extraction.roles.map(role=>({title:role.title,description:[text,'\nExtracted job details:',JSON.stringify(role,null,2)].join('\n').slice(0,100000),...(role.location?{location:role.location}:{}),numberOfPositions:role.positions??1,minExperienceYears:role.minExperience,maxExperienceYears:role.maxExperience,workMode:role.workMode,priority:role.priority,qualification:role.qualification,currency:role.currency,annualBudget:role.budget&&/^\d+(\.\d{1,2})?$/.test(role.budget)?Number(role.budget):null,mandatorySkills:role.mandatorySkills,skills:role.skills}));
 const r=await fetch(new URL('/api/v1/requirements/ingest-email',webBase),{method:'POST',headers:{'Content-Type':'application/json','X-Ingestion-Key':env.INGESTION_API_KEY},body:JSON.stringify({mailbox:mailbox.toLowerCase(),messageId,sender,subject:(message.subject||'(No subject)').slice(0,500),receivedAt:message.receivedDateTime,requirements}),signal:AbortSignal.timeout(60000)});
 if(!r.ok){if(r.status===422)throw new UnrecoverableError('INGESTION_VALIDATION_FAILED');throw new Error(`INGESTION_${r.status}`);}const result=await r.json();return {status:result.duplicate?'duplicate':'imported',roles:requirements.length};
}
async function preflight(){for(const [key,value] of Object.entries({AZURE_TENANT_ID:tenant,AZURE_CLIENT_ID:clientId,AZURE_CLIENT_SECRET:secret,MAILBOX_UPN:mailbox,AI_SERVICE_API_KEY:env.AI_SERVICE_API_KEY,INGESTION_API_KEY:env.INGESTION_API_KEY,INTEGRATION_ACTOR_EMAIL:env.INTEGRATION_ACTOR_EMAIL}))if(!value)throw new Error(`MISSING_${key}`);await db.$queryRaw`SELECT 1`;const actor=await db.user.findFirst({where:{email:env.INTEGRATION_ACTOR_EMAIL,isActive:true,deletedAt:null,userRoles:{some:{endedAt:null,role:{code:{in:['ADMIN','SUPER_ADMIN']}}}}},select:{id:true}});if(!actor)throw new Error('INTEGRATION_ACTOR_NOT_CONFIGURED');await token();console.log('Database, integration actor and Microsoft Graph authentication ready.');}
const queue=new Queue('metaforge-mail-extraction',{connection,defaultJobOptions:defaults});
queue.on('error',()=>console.error('MAIL_QUEUE_CONNECTION_ERROR'));
try{await preflight();await queue.waitUntilReady();if(process.argv.includes('--check')){const sample=await graph(`${apiRoot}/mailFolders/inbox/messages?$top=1&$select=id`);console.log(JSON.stringify({redis:'ready',graph:'ready',inboxReadable:Array.isArray(sample.value),approvedSenders:await db.clientSenderRule.count({where:{isActive:true}})}));await queue.close();await db.$disconnect();process.exit(0);}
 const worker=new Worker('metaforge-mail-extraction',job=>job.name==='poll'?poll(queue):processMessage(job.data.messageId),{connection,concurrency:2,limiter:{max:20,duration:60000}});
 worker.on('completed',async(job,result)=>{if(job.name==='extract'&&['not_a_requirement','imported','duplicate'].includes(result.status)){try{const client=await queue.client;await client.set('metaforge-mail-final-'+dedup(job.data.messageId),result.status,'EX',30*86400);}catch{console.error('MAIL_FINAL_STATE_WRITE_FAILED');}}if(job.name==='extract'){if(result.status==='imported')console.log(`[${terminalTime()}] Fetched requirements: ${result.roles} requirement(s) added to the application.`);else if(result.status==='not_a_requirement')console.log(`[${terminalTime()}] No requirements found in processed email.`);else if(result.status==='duplicate')console.log(`[${terminalTime()}] Email already imported. No new requirements found.`);}console.log(JSON.stringify({event:'completed',jobId:job.id,...result}));});
 worker.on('failed',(job,error)=>console.error(JSON.stringify({event:'failed',jobId:job?.id,reason:error.message})));
 worker.on('error',()=>console.error('MAIL_WORKER_CONNECTION_ERROR'));
 queue.on('error',()=>console.error('MAIL_QUEUE_CONNECTION_ERROR'));
 await queue.upsertJobScheduler('inbox-poll',{every:Math.max(30,Number(env.SCHEDULER_POLL_SECONDS||120))*1000},{name:'poll',data:{},opts:defaults});
 const heartbeatPath=path.resolve(env.SCHEDULER_HEARTBEAT_PATH||'data/scheduler_heartbeat.json');await mkdir(path.dirname(heartbeatPath),{recursive:true});const heartbeat=setInterval(()=>writeFile(heartbeatPath,JSON.stringify({status:'running',at:new Date().toISOString()})).catch(()=>{}),30000);
 console.log('BullMQ email worker started. Outbound mail is disabled.');
 let closing=false;async function shutdown(){if(closing)return;closing=true;clearInterval(heartbeat);await worker.close();await queue.close();await db.$disconnect();process.exit(0);}process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
}catch(error){console.error(error.message);await queue.close();await db.$disconnect();process.exit(1);}
