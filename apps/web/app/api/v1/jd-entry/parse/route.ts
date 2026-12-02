import { prisma } from '@/server/database/prisma';
import { actorFor, allow, assertOrigin, failure, json } from '@/modules/api/server/common';
import { readMultipart, validateUpload } from '@/modules/api/server/files';
import { aiRequest } from '@/modules/api/server/integrations';
import { ConfigError } from '@/modules/system-config/server/catalog';
export async function POST(request: Request) {
 try { const actor=await actorFor(prisma,request);allow(actor,['RECRUITER','LEAD','TEAM_LEAD','ADMIN','SUPER_ADMIN']);assertOrigin(request);
 const form=await readMultipart(request);const file=form.get('file');
 if(file instanceof File&&file.size){if(!/\.(pdf|docx)$/i.test(file.name))throw new ConfigError('UNSUPPORTED_FILE_TYPE',415);await validateUpload(file);const upload=new FormData();upload.set('file',file);return json({data:await aiRequest('jd/parse-file',upload)});}
 const text=String(form.get('text')??'').trim();if(text.length<50||text.length>100000)throw new ConfigError('JD_TEXT_LENGTH',400);return json({data:await aiRequest('jd/parse',{text})});
 }catch(error){return failure(error);}
}
