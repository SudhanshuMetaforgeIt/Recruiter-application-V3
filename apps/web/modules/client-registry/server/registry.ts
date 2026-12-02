import type { PrismaClient } from '@prisma/client';

export function normalizeSenderEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length > 254) return null;
  const [local, domain, extra] = email.split('@');
  if (extra !== undefined || !local || local.length > 64 || !domain) return null;
  const atom = /^[a-z0-9!#$%&'*+/=?^_`{|}~-]+$/;
  const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
  if (!local.split('.').every(part => atom.test(part))) return null;
  const labels = domain.split('.');
  return labels.length >= 2 && labels.every(part => label.test(part)) ? email : null;
}

/** Pass the bare provider sender address, never an extracted display name. */
export async function lookupApprovedSender(db: PrismaClient, sender: unknown) {
  const senderEmail = normalizeSenderEmail(sender);
  if (!senderEmail) return null;
  return db.clientSenderRule.findFirst({
    where: { senderEmail, isActive: true, client: { status: 'ACTIVE', deletedAt: null } },
    select: { id: true, senderEmail: true, clientId: true, client: { select: { name: true } } },
  });
}
