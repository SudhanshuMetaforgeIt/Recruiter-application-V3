import { Queue } from 'bullmq';
export const mailQueueName = 'metaforge-mail-extraction';
export function redisConnection() {
 const url=new URL(process.env.REDIS_URL||'redis://127.0.0.1:6379/0');
 return {host:url.hostname,port:Number(url.port||6379),username:url.username?decodeURIComponent(url.username):undefined,password:url.password?decodeURIComponent(url.password):undefined,db:Number(url.pathname.slice(1)||0),...(url.protocol==='rediss:'?{tls:{}}:{}),maxRetriesPerRequest:1,connectTimeout:5000};
}
export function mailQueue(){return new Queue(mailQueueName,{connection:redisConnection(),defaultJobOptions:{attempts:5,backoff:{type:'exponential',delay:30000},removeOnComplete:{age:604800,count:10000},removeOnFail:{age:2592000,count:10000}}});}
export async function queueMailSync(){const queue=mailQueue();try{const job=await queue.add('poll',{}, {jobId:`manual-${Math.floor(Date.now()/120000)}`});return {jobId:job.id,status:'PENDING',queue:mailQueueName};}finally{await queue.close();}}

export async function mailStatus(){const queue=mailQueue();try{return {queue:mailQueueName,counts:await queue.getJobCounts('waiting','active','completed','failed','delayed'),scheduler:!!await queue.getJobScheduler('inbox-poll'),outboundEmailEnabled:false};}finally{await queue.close();}}
