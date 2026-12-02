import { clientSubmission } from '../../client-submission/server/service';
import type { PrismaClient } from '@prisma/client';
import './relations';
import './integrations';
import { runAction } from './actions';
import { actorFor, assertOrigin, failure, json } from './common';
import { crud } from './crud';
import { files } from './files';
import { ingestEmail } from './integrations';
import { candidateEntry } from '../../candidate-entry/server';
export function createApplicationHttp(db: PrismaClient) {
  return async (request: Request, segments: string[]) => {
    try {
      if (request.method === 'GET' && segments.join('/') === 'health/live') return json({ status: 'ok', service: 'metaforge-web' });
      if (segments.join('/') === 'requirements/ingest-email' && request.method === 'POST') return await ingestEmail(db, request);
      const actor = await actorFor(db, request);
      if (!['GET', 'HEAD'].includes(request.method)) assertOrigin(request);
      return await clientSubmission(db,request,actor,segments) ?? await candidateEntry(db, request, actor, segments) ?? await files(db, request, actor, segments) ?? await runAction(db, request, actor, segments) ?? await crud(db, request, actor, segments) ?? json({ error: { code: 'NOT_FOUND' } }, 404);
    } catch (error) { return failure(error); }
  };
}
