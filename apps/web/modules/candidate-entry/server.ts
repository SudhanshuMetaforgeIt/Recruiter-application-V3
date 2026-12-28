import { refreshCandidateSearchIndex } from '../recruiter-workspace/server/candidate-search';
import { Prisma, type PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ConfigError } from '../system-config/server/catalog';
import { allow, audit, json, parseId, type Actor } from '../api/server/common';
import { download, readMultipart, validateUpload, storeUpload, removeUpload, readStoredUpload } from '../api/server/files';
import { aiRequest } from '../api/server/integrations';
import { candidateDraftSchema, candidateProfileSchema, validateExperience } from './schema';
import { findDuplicateCandidate, formatDuplicateMessage, type DuplicateCandidateMatch } from './duplicate';
import { nextCandidateCode } from './code';

class DuplicateCandidateError extends Error {
  constructor(public matches: DuplicateCandidateMatch[]) {
    super(formatDuplicateMessage(matches));
  }
}

export const candidateEntryPaths = [
  { method: 'POST', path: '/candidate-entry', summary: 'Create a complete candidate and optional resume in one transaction' },
  { method: 'GET', path: '/candidate-entry/check-duplicate', summary: 'Check if a candidate already exists by email, phone, or resume SHA-256 hash' },
  { method: 'POST', path: '/candidate-entry/parse', summary: 'Extract fields from a resume for human review; does not create a candidate' },
  { method: 'GET', path: '/candidate-entry/drafts', summary: 'List your saved candidate drafts (page size 30)' },
  { method: 'POST', path: '/candidate-entry/drafts', summary: 'Save an incomplete candidate draft and optional resume' },
  { method: 'GET', path: '/candidate-entry/drafts/{id}', summary: 'Load your own candidate draft' },
  { method: 'GET', path: '/candidate-entry/drafts/{id}/resume', summary: 'Download the resume attached to your own draft' },
];
const roles = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER'];
const metaSchema = z.object({ draftId: z.string().optional(), expectedUpdatedAt: z.iso.datetime({ offset: true }).optional() });
export async function candidateEntry(db: PrismaClient, request: Request, actor: Actor, segments: string[]) {
  if (segments[0] !== 'candidate-entry') return null;
  allow(actor, roles);
  if (request.method === 'GET' && segments.length === 2 && segments[1] === 'check-duplicate') {
    const sp = new URL(request.url).searchParams;
    const result = await findDuplicateCandidate(db, {
      email: sp.get('email'),
      phone: sp.get('phone'),
      fileHash: sp.get('fileHash'),
    });
    return json({ data: result });
  }
  if (request.method === 'GET' && segments[1] === 'drafts') {
    if (segments.length === 2) {
      const page = z.coerce.number().int().min(1).max(10000).parse(new URL(request.url).searchParams.get('page') ?? 1);
      const where = { userId: actor.id }; const [data, total] = await Promise.all([db.candidateEntryDraft.findMany({ where, take: 30, skip: (page - 1) * 30, orderBy: { updatedAt: 'desc' }, select: { id: true, profile: true, resumeFileName: true, updatedAt: true } }), db.candidateEntryDraft.count({ where })]);
      return json({ data, pagination: { page, pages: Math.ceil(total / 30), total } });
    }
    const draft = await db.candidateEntryDraft.findFirst({ where: { id: parseId(segments[2]), userId: actor.id } });
    if (!draft) throw new ConfigError('DRAFT_NOT_FOUND', 404);
    if (segments.length === 4 && segments[3] === 'resume') {
      if (!draft.resumeStorageKey || !draft.resumeFileName || !draft.resumeMimeType) throw new ConfigError('FILE_NOT_AVAILABLE', 404);
      return download(draft.resumeStorageKey, draft.resumeFileName, draft.resumeMimeType);
    }
    if (segments.length !== 3) throw new ConfigError('NOT_FOUND', 404);
    return json({ data: { id: draft.id, profile: draft.profile, updatedAt: draft.updatedAt, resumeFileName: draft.resumeFileName, resumeFileSize: draft.resumeFileSize } });
  }
  if (request.method !== 'POST' || segments.length > 2 || segments[1] && !['drafts', 'parse'].includes(segments[1])) throw new ConfigError('METHOD_NOT_ALLOWED', 405);
  const form = await readMultipart(request);
  for (const key of form.keys()) if (!['profile', 'file', 'draftId', 'expectedUpdatedAt', 'removeResume'].includes(key) || form.getAll(key).length !== 1) throw new ConfigError('INVALID_FORM_FIELD', 400);
  const meta = metaSchema.parse({ draftId: form.get('draftId') || undefined, expectedUpdatedAt: form.get('expectedUpdatedAt') || undefined });
  const draftId = meta.draftId ? parseId(meta.draftId) : undefined;
  const previous = draftId ? await db.candidateEntryDraft.findFirst({ where: { id: draftId, userId: actor.id } }) : null;
  if (draftId && !previous) throw new ConfigError('DRAFT_NOT_FOUND', 404);
  const incoming = form.get('file'); const upload = incoming instanceof File && incoming.size ? await validateUpload(incoming) : null;
  if (segments[1] === 'parse') {
    const bytes = upload?.buffer ?? (previous?.resumeStorageKey ? await readStoredUpload(previous.resumeStorageKey) : null);
    if (!bytes) throw new ConfigError('FILE_REQUIRED', 400);
    const fileHash = upload?.fileHash ?? previous?.resumeHash ?? null;
    const document = new FormData(); document.set('file', new File([new Uint8Array(bytes)], upload?.fileName ?? previous!.resumeFileName!, { type: upload?.mimeType ?? previous!.resumeMimeType! }));
    const parsed = await aiRequest('resumes/parse-file', document) as { data?: Record<string, unknown> } & Record<string, unknown>;
    const extracted = parsed?.data ?? {};
    const duplicateCheck = await findDuplicateCandidate(db, {
      fileHash,
      email: typeof extracted.email === 'string' ? extracted.email : null,
      phone: typeof extracted.phone === 'string' ? extracted.phone : null,
    });
    return json({ data: { ...parsed, fileHash, duplicateCheck } });
  }
  let raw: unknown; try { raw = JSON.parse(String(form.get('profile'))); } catch { throw new ConfigError('INVALID_PROFILE_JSON', 400); }
  const savingDraft = segments[1] === 'drafts'; const profile = (savingDraft ? candidateDraftSchema : candidateProfileSchema).parse(raw);
  if (!savingDraft && !validateExperience(profile)) throw new ConfigError('RELEVANT_EXPERIENCE_EXCEEDS_TOTAL', 400);
  if (previous && (!meta.expectedUpdatedAt || previous.updatedAt.toISOString() !== meta.expectedUpdatedAt)) throw new ConfigError('STALE_DRAFT', 409);
  const retained = previous && form.get('removeResume') !== 'true' ? previous : null;
  const resume = upload ? { key: upload.storageKey, name: upload.fileName, mime: upload.mimeType, size: BigInt(upload.buffer.length), hash: upload.fileHash } : retained?.resumeStorageKey ? { key: retained.resumeStorageKey, name: retained.resumeFileName!, mime: retained.resumeMimeType!, size: retained.resumeFileSize!, hash: retained.resumeHash! } : null;
  if (upload) await storeUpload(upload);
  try {
    const result = await db.$transaction(async tx => {
      if (draftId) {
        await tx.$queryRaw`SELECT id FROM candidate_entry_drafts WHERE id = ${draftId} AND user_id = ${actor.id} FOR UPDATE`;
        const current = await tx.candidateEntryDraft.findFirst({ where: { id: draftId, userId: actor.id } });
        if (!current || current.updatedAt.toISOString() !== meta.expectedUpdatedAt) throw new ConfigError('STALE_DRAFT', 409);
      }
      if (savingDraft) {
        const data = { profile: profile as Prisma.InputJsonValue, resumeStorageKey: resume?.key ?? null, resumeFileName: resume?.name ?? null, resumeMimeType: resume?.mime ?? null, resumeFileSize: resume?.size ?? null, resumeHash: resume?.hash ?? null };
        const row = draftId ? await tx.candidateEntryDraft.update({ where: { id: draftId }, data }) : await tx.candidateEntryDraft.create({ data: { ...data, userId: actor.id } });
        await audit(tx, actor, 'CANDIDATE_DRAFT_SAVED', 'CANDIDATE_DRAFT', row.id);
        return { id: row.id, updatedAt: row.updatedAt, resumeFileName: row.resumeFileName, savedDraft: true };
      }
      const validated = candidateProfileSchema.parse(profile);
      const dupCheck = await findDuplicateCandidate(tx, { email: validated.email, phone: validated.phone, fileHash: resume?.hash ?? null });
      if (dupCheck.duplicate) throw new DuplicateCandidateError(dupCheck.matches);
      const candidateCode = await nextCandidateCode(tx);
      const row = await tx.candidate.create({ data: { ...validated, profileDate: validated.profileDate ? new Date(validated.profileDate) : undefined, primarySkill: validated.primarySkill || validated.skillsText?.split(',')[0]?.trim().slice(0, 150), candidateCode, createdById: actor.id }, select: { id: true, candidateCode: true, firstName: true, lastName: true } });
      await refreshCandidateSearchIndex(tx,row.id);
      if (resume) await tx.candidateResume.create({ data: { candidateId: row.id, version: 1, storageKey: resume.key, fileName: resume.name, mimeType: resume.mime, fileSizeBytes: resume.size, fileHash: resume.hash, uploadedById: actor.id } });
      if (draftId) await tx.candidateEntryDraft.delete({ where: { id: draftId } });
      await audit(tx, actor, 'CANDIDATE_CREATED', 'CANDIDATE', row.id, { entry: 'COMPLETE_PROFILE', resumeAttached: !!resume }); return row;
    });
    if (previous?.resumeStorageKey && previous.resumeStorageKey !== resume?.key) await removeUpload(previous.resumeStorageKey);
    return json({ data: result }, savingDraft && previous ? 200 : 201);
  } catch (error) {
    if (upload) await removeUpload(upload.storageKey);
    if (error instanceof DuplicateCandidateError) {
      return json({ error: { code: 'DUPLICATE_CANDIDATE', message: error.message, matches: error.matches } }, 409);
    }
    throw error;
  }
}
