import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { allow, candidateReadScope, parseId, requirementFor, type Actor } from '../../api/server/common';
import { aiRequest } from '../../api/server/integrations';
import { ConfigError } from '../../system-config/server/catalog';
import { candidateSearch } from './candidate-search';
import { id } from '../../api/server/resources';
export const matchingInput = z.object({ requirementId: id, search: z.string().trim().max(100).default(''), page: z.number().int().min(1).max(100000).default(1) }).strict();
const matchResult = z.object({ mode: z.literal('explainable-v1'), candidates: z.array(z.object({
  id, score: z.number().min(0).max(100), matchedSkills: z.array(z.string()), missingSkills: z.array(z.string()), preferredMatches: z.array(z.string()), experienceKnown: z.boolean(), meetsMinimumExperience: z.boolean().nullable(),
})) });
const names = (values: (string | null)[]) => [...new Set(values.flatMap(v => v?.split(/[,;\n|]+/).map(s => s.trim()).filter(Boolean) ?? []))];
export async function matchRequirementCandidates(db: PrismaClient, actor: Actor, input: z.infer<typeof matchingInput>, scoreBatch: (input: unknown) => Promise<unknown> = input => aiRequest('match/candidates', input)) {
  allow(actor, ['RECRUITER', 'ADMIN', 'SUPER_ADMIN']);
  const requirementId = parseId(input.requirementId);
  const requirement = await requirementFor(db, actor, requirementId);
  if (['CLOSED', 'ON_HOLD'].includes(requirement.status)) throw new ConfigError('REQUIREMENT_NOT_ACTIVE', 409);
  const skills = await db.requirementSkill.findMany({ where: { requirementId }, select: { classification: true, skill: { select: { name: true } } } });
  const requiredSkills = names(skills.filter(s => s.classification === 'MANDATORY').map(s => s.skill.name));
  const preferredSkills = names(skills.filter(s => s.classification !== 'MANDATORY').map(s => s.skill.name));
  if (!requiredSkills.length && !preferredSkills.length) throw new ConfigError('MATCHING_REQUIREMENT_SKILLS_REQUIRED', 422);
  if (requiredSkills.length > 200 || preferredSkills.length > 200) throw new ConfigError('MATCHING_CRITERIA_TOO_LARGE', 422);
  const minimumExperience = requirement.minExperienceYears === null ? null : Number(requirement.minExperienceYears);
  const where = { AND: [candidateReadScope(actor), candidateSearch(input.search), {
    status: { notIn: ['BLACKLISTED', 'DO_NOT_CONTACT', 'INACTIVE', 'PLACED'] as ('BLACKLISTED' | 'DO_NOT_CONTACT' | 'INACTIVE' | 'PLACED')[] }, resumes: { some: {} },
    submissions: { none: { requirementId } },
  }] };
  const ranked = [];
  let cursor: bigint | undefined;
  while (true) {
    const rows = await db.candidate.findMany({ where, take: 500, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}), orderBy: { id: 'asc' },
      select: { id: true, candidateCode: true, firstName: true, lastName: true, email: true, phone: true, primarySkill: true, skillsText: true, technologies: true, currentLocation: true, totalExperienceYears: true, currentCompany: true, skills: { select: { skill: { select: { name: true } } } } } });
    if (!rows.length) break;
    const candidates = rows.map(row => ({ id: String(row.id), skills: names([row.primarySkill, row.skillsText, row.technologies, ...row.skills.map(s => s.skill.name)]).filter(s => s.length <= 100), experience: row.totalExperienceYears === null ? null : Number(row.totalExperienceYears) }));
    if (candidates.some(c => c.skills.length > 1000)) throw new ConfigError('MATCHING_CANDIDATE_SKILLS_TOO_LARGE', 422);
    const scores = matchResult.parse(await scoreBatch({ requiredSkills, preferredSkills, minimumExperience, candidates }));
    const byId = new Map(scores.candidates.map(s => [s.id, s]));
    if (scores.candidates.length !== rows.length || byId.size !== rows.length || rows.some(row => !byId.has(String(row.id)))) throw new ConfigError('MATCHING_RESPONSE_INVALID', 502);
    for (const row of rows) ranked.push({ id: String(row.id), name: `${row.firstName} ${row.lastName}`.trim(), code: row.candidateCode, email: row.email, phone: row.phone, skill: row.primarySkill, location: row.currentLocation, experience: row.totalExperienceYears === null ? null : String(row.totalExperienceYears), company: row.currentCompany, match: byId.get(String(row.id))! });
    cursor = rows.at(-1)!.id;
  }
  ranked.sort((a, b) => b.match.score - a.match.score || (BigInt(a.id) < BigInt(b.id) ? -1 : 1));
  return { total: ranked.length, page: input.page, pages: Math.ceil(ranked.length / 12), candidates: ranked.slice((input.page - 1) * 12, input.page * 12), criteria: { title: requirement.title, requiredSkills, preferredSkills, minimumExperience }, mode: 'explainable-v1' as const };
}
