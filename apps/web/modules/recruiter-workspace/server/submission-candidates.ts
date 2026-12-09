import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { allow, candidateReadScope, type Actor } from '../../api/server/common';
import { candidateSearch } from './candidate-search';

export const submissionCandidateQuery = (params: URLSearchParams) => z.object({
  search: z.string().trim().max(100).default(''),
  page: z.coerce.number().int().min(1).max(100000).default(1),
}).parse(Object.fromEntries(params));

export async function searchSubmissionCandidates(db: PrismaClient, actor: Actor, query: ReturnType<typeof submissionCandidateQuery>) {
  allow(actor, ['RECRUITER', 'ADMIN', 'SUPER_ADMIN']);
  const where = { AND: [candidateReadScope(actor), candidateSearch(query.search), {
    status: { notIn: ['BLACKLISTED', 'DO_NOT_CONTACT', 'INACTIVE', 'PLACED'] as ('BLACKLISTED' | 'DO_NOT_CONTACT' | 'INACTIVE' | 'PLACED')[] },
    resumes: { some: {} },
  }] };
  const take = 12;
  const [total, rows] = await Promise.all([
    db.candidate.count({ where }),
    db.candidate.findMany({ where, take, skip: (query.page - 1) * take, orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      select: { id: true, candidateCode: true, firstName: true, lastName: true, email: true, phone: true,
        primarySkill: true, currentLocation: true, totalExperienceYears: true, currentCompany: true } }),
  ]);
  return { total, page: query.page, pages: Math.ceil(total / take), candidates: rows.map(row => ({
    id: String(row.id), name: `${row.firstName} ${row.lastName}`.trim(), code: row.candidateCode,
    email: row.email, phone: row.phone, skill: row.primarySkill, location: row.currentLocation,
    experience: row.totalExperienceYears === null ? null : String(row.totalExperienceYears), company: row.currentCompany,
  })) };
}
