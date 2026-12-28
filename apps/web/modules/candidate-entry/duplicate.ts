import { Prisma, type PrismaClient } from '@prisma/client';

export type DuplicateMatchReason = 'resume' | 'email' | 'phone';

export type DuplicateCandidateMatch = {
  id: string;
  candidateCode: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  matchedBy: DuplicateMatchReason[];
};

export type DuplicateCheckResult = {
  duplicate: boolean;
  matches: DuplicateCandidateMatch[];
};

type DbClient = PrismaClient | Prisma.TransactionClient;

/** Extract normalized phone key (last 10 digits when >= 10 digits). */
export function normalizePhoneKey(raw: string | null | undefined): string | null {
  const digits = String(raw ?? '').replace(/\D+/g, '');
  if (digits.length < 7 || /^0+$/.test(digits)) return null;
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function normalizeEmailKey(raw: string | null | undefined): string | null {
  const s = String(raw ?? '').trim().toLowerCase();
  return s && s.includes('@') ? s : null;
}

export function normalizeHashKey(raw: string | null | undefined): string | null {
  const s = String(raw ?? '').trim().toLowerCase();
  return /^[0-9a-f]{64}$/.test(s) ? s : null;
}

/**
 * Checks whether an active (non-deleted) candidate already matches by:
 * - resume SHA-256 hash (`candidate_resume_versions.file_hash`)
 * - email (case-insensitive)
 * - phone (normalized digits / last 10 digits via MySQL REGEXP_REPLACE)
 */
export async function findDuplicateCandidate(
  db: DbClient,
  input: { email?: string | null; phone?: string | null; fileHash?: string | null },
): Promise<DuplicateCheckResult> {
  const email = normalizeEmailKey(input.email);
  const phoneKey = normalizePhoneKey(input.phone);
  const fileHash = normalizeHashKey(input.fileHash);

  const byId = new Map<string, DuplicateCandidateMatch>();
  const addMatch = (
    row: { id: bigint; candidateCode: string; firstName: string; lastName: string; email: string; phone: string },
    reason: DuplicateMatchReason,
  ) => {
    const key = row.id.toString();
    const existing = byId.get(key);
    if (existing) {
      if (!existing.matchedBy.includes(reason)) existing.matchedBy.push(reason);
      return;
    }
    byId.set(key, {
      id: key,
      candidateCode: row.candidateCode,
      firstName: row.firstName,
      lastName: row.lastName,
      email: row.email,
      phone: row.phone,
      matchedBy: [reason],
    });
  };

  if (fileHash) {
    const resumeRows = await db.candidateResume.findMany({
      where: { fileHash, candidate: { deletedAt: null } },
      take: 5,
      select: {
        candidate: {
          select: { id: true, candidateCode: true, firstName: true, lastName: true, email: true, phone: true },
        },
      },
    });
    for (const r of resumeRows) addMatch(r.candidate, 'resume');
  }

  if (email) {
    const emailRows = await db.candidate.findMany({
      where: { email, deletedAt: null },
      take: 5,
      select: { id: true, candidateCode: true, firstName: true, lastName: true, email: true, phone: true },
    });
    for (const r of emailRows) addMatch(r, 'email');
  }

  if (phoneKey) {
    const phoneRows = await db.$queryRaw<
      { id: bigint; candidateCode: string; firstName: string; lastName: string; email: string; phone: string }[]
    >(Prisma.sql`
      SELECT id, candidate_code AS candidateCode, first_name AS firstName, last_name AS lastName, email, phone
      FROM candidate_profiles
      WHERE deleted_at IS NULL
        AND (
          RIGHT(REGEXP_REPLACE(phone, '[^0-9]', ''), 10) = ${phoneKey}
          OR (alternate_phone IS NOT NULL AND RIGHT(REGEXP_REPLACE(alternate_phone, '[^0-9]', ''), 10) = ${phoneKey})
        )
      LIMIT 5
    `);
    for (const r of phoneRows) addMatch(r, 'phone');
  }

  const matches = [...byId.values()];
  return { duplicate: matches.length > 0, matches };
}

export function formatDuplicateMessage(matches: DuplicateCandidateMatch[]): string {
  const first = matches[0];
  if (!first) return 'A matching candidate already exists in the database.';
  const name = [first.firstName, first.lastName].filter(Boolean).join(' ').trim() || first.email;
  const reasons = first.matchedBy.map(r => (r === 'resume' ? 'resume file' : r)).join(', ');
  const extra = matches.length > 1 ? ` (+${matches.length - 1} more match${matches.length > 2 ? 'es' : ''})` : '';
  return `Duplicate candidate detected: ${name} (${first.candidateCode}) already exists in the database — matched by ${reasons}${extra}.`;
}
