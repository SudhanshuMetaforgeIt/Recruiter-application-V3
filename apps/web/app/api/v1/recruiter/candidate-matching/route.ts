import { prisma } from '@/server/database/prisma';
import { actorFor, assertOrigin, body, failure, json } from '@/modules/api/server/common';
import { matchingInput, matchRequirementCandidates } from '@/modules/recruiter-workspace/server/candidate-matching';
export async function POST(request: Request) {
  try { const actor = await actorFor(prisma, request); assertOrigin(request); return json({ data: await matchRequirementCandidates(prisma, actor, matchingInput.parse(await body(request))) }); }
  catch (error) { return failure(error); }
}
