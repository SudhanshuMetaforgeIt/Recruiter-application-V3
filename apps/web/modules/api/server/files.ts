import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, realpath, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { PrismaClient } from '@prisma/client';
import { ConfigError } from '../../system-config/server/catalog';
import { allow, audit, candidateReadScope, candidateScope, isManager, json, parseId, requirementFor, submissionFor, type Actor } from './common';

const roles = ['SUPER_ADMIN', 'ADMIN', 'TEAM_LEAD', 'LEAD', 'RECRUITER'];
const MAX = 10 * 1024 * 1024;
const mimeTypes: Record<string, string> = { 'application/pdf': '.pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx', 'text/plain': '.txt' };
// Uploads are runtime data on a mounted directory, never build-time dependencies.
const root = () => path.resolve(/* turbopackIgnore: true */ process.env.STORAGE_LOCAL_ROOT || 'storage/uploads');
async function candidateFor(db: PrismaClient, actor: Actor, id: bigint, readOnly = false) { if (!await db.candidate.findFirst({ where: { AND: [{ id }, readOnly ? candidateReadScope(actor) : candidateScope(actor)] } })) throw new ConfigError('NOT_FOUND', 404); }
async function entityFor(db: PrismaClient, actor: Actor, type: string, id: bigint, readOnly = false) {
  if (type === 'CANDIDATE') return candidateFor(db, actor, id, readOnly);
  if (type === 'REQUIREMENT') return requirementFor(db, actor, id);
  if (!isManager(actor)) throw new ConfigError('FORBIDDEN', 403);
  if (type === 'CLIENT' && await db.client.findFirst({ where: { id, deletedAt: null } })) return;
  if (type === 'OFFER') { const offer = await db.offer.findFirst({ where: { id, deletedAt: null } }); if (offer) return submissionFor(db, actor, offer.submissionId); }
  throw new ConfigError('INVALID_DOCUMENT_ENTITY', 422);
}
export async function readMultipart(request: Request) {
  if (!request.headers.get('content-type')?.startsWith('multipart/form-data')) throw new ConfigError('MULTIPART_REQUIRED', 415);
  const chunks: Uint8Array[] = []; let size = 0; const reader = request.body?.getReader();
  if (!reader) throw new ConfigError('FILE_REQUIRED', 400);
  while (true) { const next = await reader.read(); if (next.done) break; size += next.value.length; if (size > MAX + 65536) { await reader.cancel(); throw new ConfigError('FILE_TOO_LARGE', 413); } chunks.push(next.value); }
  try { return await new Request(request.url, { method: 'POST', headers: { 'Content-Type': request.headers.get('content-type')! }, body: Buffer.concat(chunks) }).formData(); }
  catch { throw new ConfigError('INVALID_MULTIPART', 400); }
}
export async function validateUpload(file: File) {
  if (!file.size || file.size > MAX) throw new ConfigError('FILE_REQUIRED_OR_TOO_LARGE', 400);
  const extension = mimeTypes[file.type]; if (!extension) throw new ConfigError('UNSUPPORTED_FILE_TYPE', 415);
  if (!file.name.toLowerCase().endsWith(extension)) throw new ConfigError('FILE_SIGNATURE_MISMATCH', 415);
  const buffer = Buffer.from(await file.arrayBuffer());
  if (extension === '.pdf' && buffer.subarray(0, 5).toString() !== '%PDF-' || extension === '.docx' && buffer.subarray(0, 2).toString() !== 'PK' || extension === '.txt' && buffer.includes(0)) throw new ConfigError('FILE_SIGNATURE_MISMATCH', 415);
  const fileName = path.basename(file.name.replaceAll('\\', '/')).replace(/[\x00-\x1f\x7f]/g, '').slice(0, 255) || `document${extension}`;
  return { buffer, fileName, mimeType: file.type, fileHash: createHash('sha256').update(buffer).digest('hex'), storageKey: `${randomUUID()}${extension}` };
}
async function uploadedFile(request: Request) {
  const form = await readMultipart(request); const file = form.get('file');
  if (!(file instanceof File)) throw new ConfigError('FILE_REQUIRED', 400);
  return { form, ...await validateUpload(file) };
}
export async function storeUpload(upload: Awaited<ReturnType<typeof validateUpload>>) {
  await mkdir(/* turbopackIgnore: true */ root(), { recursive: true });
  await writeFile(/* turbopackIgnore: true */ path.join(/* turbopackIgnore: true */ root(), upload.storageKey), upload.buffer, { flag: 'wx', mode: 0o600 });
}
export async function removeUpload(storageKey: string) {
  if (!/^[0-9a-f-]{36}\.(pdf|docx|txt)$/.test(storageKey)) return;
  await unlink(/* turbopackIgnore: true */ path.join(/* turbopackIgnore: true */ root(), storageKey)).catch(() => {});
}
export async function readStoredUpload(storageKey: string) {
  const base = await realpath(/* turbopackIgnore: true */ root()).catch(() => null);
  if (!base) throw new ConfigError('FILE_NOT_AVAILABLE', 404);
  const filePath = await realpath(/* turbopackIgnore: true */ path.resolve(/* turbopackIgnore: true */ base, storageKey)).catch(() => null);
  if (!filePath || !filePath.startsWith(base + path.sep)) throw new ConfigError('FILE_NOT_AVAILABLE', 404);
  return readFile(/* turbopackIgnore: true */ filePath);
}
export async function download(storageKey: string, fileName: string, mimeType: string) {
  const contents = await readStoredUpload(storageKey);
  return new Response(contents, { headers: { 'Content-Type': mimeType, 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" } });
}
export const filePaths = [
  { method: 'GET', path: '/candidates/{id}/resumes', tag: 'Files', summary: 'List immutable candidate resume versions' },
  { method: 'POST', path: '/candidates/{id}/resumes', tag: 'Files', summary: 'Upload a PDF, DOCX or TXT resume (10 MiB maximum)' },
  { method: 'GET', path: '/candidates/{id}/resumes/{resumeId}/download', tag: 'Files', summary: 'Download a candidate-owned resume version' },
  { method: 'POST', path: '/files', tag: 'Files', summary: 'Upload an attachment for a scoped entity' },
  { method: 'GET', path: '/files/{id}/download', tag: 'Files', summary: 'Download a scoped attachment' },
];
export async function files(db: PrismaClient, request: Request, actor: Actor, segments: string[]) {
  const resume = segments[0] === 'candidates' && segments[2] === 'resumes';
  const attachment = segments[0] === 'files';
  if (!resume && !attachment) return null;
  allow(actor, roles);
  if (resume) {
    const candidateId = parseId(segments[1]); await candidateFor(db, actor, candidateId, request.method === 'GET');
    if (request.method === 'GET' && segments.length === 3) return json({ data: await db.candidateResume.findMany({ where: { candidateId }, orderBy: { version: 'desc' }, take: 100, select: { id: true, candidateId: true, fileName: true, mimeType: true, fileSizeBytes: true, version: true, isCurrent: true, createdAt: true } }) });
    if (request.method === 'GET' && segments.length === 5 && segments[4] === 'download') { const row = await db.candidateResume.findFirst({ where: { id: parseId(segments[3]), candidateId } }); if (!row) throw new ConfigError('NOT_FOUND', 404); return download(row.storageKey, row.fileName, row.mimeType); }
    if (request.method !== 'POST' || segments.length !== 3) throw new ConfigError('METHOD_NOT_ALLOWED', 405);
    const upload = await uploadedFile(request); await mkdir(/* turbopackIgnore: true */ root(), { recursive: true }); const destination = path.join(/* turbopackIgnore: true */ root(), upload.storageKey); await writeFile(/* turbopackIgnore: true */ destination, upload.buffer, { flag: 'wx', mode: 0o600 });
    try {
      const row = await db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM candidate_profiles WHERE id = ${candidateId} FOR UPDATE`;
        const latest = await tx.candidateResume.aggregate({ where: { candidateId }, _max: { version: true } });
        await tx.candidateResume.updateMany({ where: { candidateId, isCurrent: true }, data: { isCurrent: false } });
        const record = await tx.candidateResume.create({ data: { candidateId, version: (latest._max.version ?? -1) + 1, storageKey: upload.storageKey, fileName: upload.fileName, mimeType: upload.mimeType, fileSizeBytes: BigInt(upload.buffer.length), fileHash: upload.fileHash, uploadedById: actor.id }, select: { id: true, candidateId: true, version: true, fileName: true, mimeType: true, fileSizeBytes: true, isCurrent: true, createdAt: true } });
        await audit(tx, actor, 'RESUME_UPLOADED', 'CANDIDATE', candidateId); return record;
      }); return json({ data: row }, 201);
    } catch (error) { await unlink(/* turbopackIgnore: true */ destination).catch(() => {}); throw error; }
  }
  if (request.method === 'GET' && segments.length === 3 && segments[2] === 'download') {
    const record = await db.documentAsset.findFirst({ where: { id: parseId(segments[1]), deletedAt: null } }); if (!record) throw new ConfigError('NOT_FOUND', 404);
    await entityFor(db, actor, record.entityType, record.entityId, true); return download(record.storageKey, record.originalFileName, record.mimeType);
  }
  if (request.method !== 'POST' || segments.length !== 1) throw new ConfigError('METHOD_NOT_ALLOWED', 405);
  const upload = await uploadedFile(request); const entityType = String(upload.form.get('entityType')); const entityId = parseId(upload.form.get('entityId')); await entityFor(db, actor, entityType, entityId);
  await mkdir(/* turbopackIgnore: true */ root(), { recursive: true }); const destination = path.join(/* turbopackIgnore: true */ root(), upload.storageKey); await writeFile(/* turbopackIgnore: true */ destination, upload.buffer, { flag: 'wx', mode: 0o600 });
  try { const record = await db.$transaction(async tx => { const row = await tx.documentAsset.create({ data: { entityType, entityId, originalFileName: upload.fileName, storageKey: upload.storageKey, mimeType: upload.mimeType, fileSizeBytes: BigInt(upload.buffer.length), fileHash: upload.fileHash, uploadedById: actor.id }, select: { id: true, originalFileName: true, entityType: true, entityId: true, mimeType: true, fileSizeBytes: true } }); await audit(tx, actor, 'DOCUMENT_UPLOADED', entityType, entityId); return row; }); return json({ data: record }, 201); }
  catch (error) { await unlink(/* turbopackIgnore: true */ destination).catch(() => {}); throw error; }
}
