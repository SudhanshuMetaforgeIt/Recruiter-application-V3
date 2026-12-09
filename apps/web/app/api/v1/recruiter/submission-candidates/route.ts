import { prisma } from '@/server/database/prisma';
import { actorFor, failure, json } from '@/modules/api/server/common';
import { searchSubmissionCandidates, submissionCandidateQuery } from '@/modules/recruiter-workspace/server/submission-candidates';

export async function GET(request: Request) {
  try {
    return json({ data: await searchSubmissionCandidates(prisma, await actorFor(prisma, request), submissionCandidateQuery(new URL(request.url).searchParams)) });
  } catch (error) { return failure(error); }
}
