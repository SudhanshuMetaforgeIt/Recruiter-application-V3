import type { Prisma } from '@prisma/client';

/**
 * Generates the next sequential numeric candidate code (e.g. 124207 -> 124208),
 * continuing seamlessly from imported V2 numeric candidate codes.
 */
export async function nextCandidateCode(tx: Prisma.TransactionClient): Promise<string> {
  const rows = await tx.$queryRaw<{ candidateCode: string }[]>`
    SELECT candidate_code AS candidateCode
    FROM candidate_profiles
    WHERE candidate_code REGEXP '^[0-9]+$'
    ORDER BY CHAR_LENGTH(candidate_code) DESC, candidate_code DESC
    LIMIT 1
    FOR UPDATE
  `;
  const current = rows[0]?.candidateCode ? BigInt(rows[0].candidateCode) : BigInt(0);
  return (current + BigInt(1)).toString();
}
