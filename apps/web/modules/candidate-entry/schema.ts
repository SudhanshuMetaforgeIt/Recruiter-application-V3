import { z } from 'zod';
const optional = (max: number) => z.string().trim().max(max).nullable().optional();
export const candidateProfileSchema = z.object({
  firstName: z.string().trim().min(1).max(100), lastName: z.string().trim().min(1).max(100), email: z.email().max(254).transform(v => v.toLowerCase()), phone: z.string().trim().min(1).max(50),
  externalReference: optional(100), profileDate: z.iso.date().nullable().optional(), alternatePhone: optional(50), currentCompany: optional(200), currentDesignation: optional(200),
  linkedinUrl: z.url().max(500).refine(v => /^https?:\/\//i.test(v), 'Use an http or https URL').nullable().optional(), highestQualification: optional(255), skillsText: optional(2000), technologies: optional(2000),
  primarySkill: optional(150), totalExperienceYears: z.number().min(0).max(99.99).nullable().optional(), relevantExperienceYears: z.number().min(0).max(99.99).nullable().optional(),
  currentCtc: z.number().min(0).max(9999999999.99).multipleOf(.01).nullable().optional(), expectedCtc: z.number().min(0).max(9999999999.99).multipleOf(.01).nullable().optional(), currency: z.string().regex(/^[A-Z]{3}$/).optional(), noticePeriodDays: z.number().int().min(0).max(365).nullable().optional(),
  currentLocation: optional(150), preferredLocation: optional(150), interviewAvailability: optional(1000), offerInHand: z.boolean().nullable().optional(), reasonForChange: optional(2000), summary: optional(10000), source: optional(100),
}).strict();
export const candidateDraftSchema = candidateProfileSchema.partial().extend({ email: optional(254) }).strict();
export function validateExperience(profile: z.infer<typeof candidateDraftSchema>) { return profile.totalExperienceYears == null || profile.relevantExperienceYears == null || profile.relevantExperienceYears <= profile.totalExperienceYears; }
