import { prisma } from '@/server/database/prisma';
import { actorFor, assertOrigin, body, failure, json } from '@/modules/api/server/common';
import { changeDirectoryStatus, requirementStatusChange } from '@/modules/recruiter-workspace/server/directory';
export async function PATCH(request:Request,context:{params:Promise<{id:string}>}){try{const actor=await actorFor(prisma,request);assertOrigin(request);return json({data:await changeDirectoryStatus(prisma,actor,(await context.params).id,requirementStatusChange.parse(await body(request)))});}catch(error){return failure(error);}}
