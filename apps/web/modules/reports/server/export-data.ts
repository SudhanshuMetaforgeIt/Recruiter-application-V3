import type { Prisma, PrismaClient } from '@prisma/client';
import type { Actor } from '../../api/server/common';
import { ConfigError } from '../../system-config/server/catalog';
import { getReports, reportScopes, type ReportQuery } from './service';
const user = { id: true, firstName: true, lastName: true, email: true } as const;
const candidateExportSelect = { id: true, candidateCode: true, firstName: true, lastName: true, email: true, phone: true, alternatePhone: true, currentCompany: true, currentDesignation: true,
        totalExperienceYears: true, relevantExperienceYears: true, primarySkill: true, skillsText: true, technologies: true, currentLocation: true, preferredLocation: true,
        currentCtc: true, expectedCtc: true, currency: true, noticePeriodDays: true, highestQualification: true, linkedinUrl: true, source: true, status: true,
        interviewAvailability: true, offerInHand: true, reasonForChange: true, summary: true, createdAt: true, updatedAt: true, createdById: true,
        createdBy: { select: user }, skills: { select: { skill: { select: { name: true } } } },
        education: { orderBy: { id: 'asc' }, select: { qualification: true, institution: true, startDate: true, endDate: true } },
        workExperience: { orderBy: { id: 'asc' }, select: { employer: true, designation: true, startDate: true, endDate: true, description: true } },
      } as const;
export async function collectReportTab(db: PrismaClient | Prisma.TransactionClient, actor: Actor, query: ReportQuery) {
  const first = await getReports(db, actor, { ...query, page: 1, limit: 500 });
  if (first.total > 10000) throw new ConfigError('REPORT_EXPORT_TOO_LARGE', 422);
  for (let page = 2; page <= first.pages; page++) {
    const next = await getReports(db, actor, { ...query, page, limit: 500 });
    first.submissionRows.push(...next.submissionRows); first.interviewRows.push(...next.interviewRows); first.timelineRows.push(...next.timelineRows);
  }
  return first;
}

export async function detailedExportData(db: PrismaClient | Prisma.TransactionClient, actor: Actor, query: ReportQuery) {
  const { recruiterId, requirement, submissions } = reportScopes(actor, query);
  const sourcedWhere: Prisma.CandidateWhereInput = { deletedAt: null, OR: [{ ...(recruiterId ? { createdById: recruiterId } : {}), ...(query.from || query.to ? { createdAt: { ...(query.from ? { gte: new Date(query.from + 'T00:00:00+05:30') } : {}), ...(query.to ? { lt: new Date(new Date(query.to + 'T00:00:00+05:30').getTime() + 86400000) } : {}) } } : {}), ...(query.clientId || query.requirementId ? { submissions: { some: submissions } } : {}) }, { submissions: { some: submissions } }] };
  const [submissionCount, interviewCount, offerCount, requirementsCount, sourcedCount] = await Promise.all([
    db.submission.count({ where: submissions }), db.interviewRound.count({ where: { deletedAt: null, submission: submissions } }),
    db.offer.count({ where: { deletedAt: null, submission: submissions } }), db.requirement.count({ where: requirement }), db.candidate.count({ where: sourcedWhere }),
  ]);
  if ([submissionCount, interviewCount, offerCount, requirementsCount, sourcedCount].some(count => count > 10000)) throw new ConfigError('REPORT_EXPORT_TOO_LARGE', 422);
  const [subject, generatedBy, profiles, requirements, interviews, offers, sourcedProfiles] = await Promise.all([
    recruiterId ? db.user.findUnique({ where: { id: recruiterId }, select: user }) : Promise.resolve(null),
    db.user.findUnique({ where: { id: actor.id }, select: user }),
    db.submission.findMany({ where: submissions, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: {
      id: true, candidateId: true, requirementId: true, recruiterId: true, status: true, origin: true, legacySourceId: true, historicalReadOnly: true,
      createdAt: true, updatedAt: true, submittedToClientAt: true, leadReviewedAt: true, leadReviewNotes: true, clientRejectedAt: true, clientRejectionReason: true,
      resubmissionCount: true, lastResubmittedAt: true, currency: true, proposedBillRate: true, proposedPayRate: true,
      recruiter: { select: user }, leadReviewedBy: { select: user }, submittedToClientBy: { select: user },
      requirement: { select: { requirementCode: true, title: true, clientId: true, client: { select: { name: true } } } },
      resume: { select: { id: true, version: true, fileName: true, mimeType: true, fileSizeBytes: true, createdAt: true, isCurrent: true } },
      candidate: { select: candidateExportSelect },
      statusHistory: { orderBy: [{ changedAt: 'asc' }, { id: 'asc' }], select: { id: true, fromStatus: true, toStatus: true, changedAt: true, notes: true, legacySourceId: true, changedBy: { select: user } } },
    } }),
    db.requirement.findMany({ where: requirement, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: {
      id: true, requirementCode: true, title: true, status: true, priority: true, numberOfPositions: true, filledPositionCount: true, createdAt: true, updatedAt: true,
      targetClosureDate: true, location: true, workMode: true, minExperienceYears: true, maxExperienceYears: true, qualification: true, department: true,
      minSalary: true, maxSalary: true, currency: true, client: { select: { id: true, name: true } }, lead: { select: user }, createdBy: { select: user },
      skills: { select: { classification: true, skill: { select: { name: true } } } },
      assignments: { orderBy: [{ assignedAt: 'asc' }, { id: 'asc' }], select: { userId: true, status: true, assignedAt: true, recruiter: { select: user } } },
    } }),
    db.interviewRound.findMany({ where: { deletedAt: null, submission: submissions }, orderBy: [{ scheduledAt: 'desc' }, { id: 'desc' }], select: {
      id: true, submissionId: true, roundNumber: true, roundType: true, status: true, isActive: true, scheduledAt: true, durationMinutes: true, meetingLink: true,
      interviewerNames: true, interviewerEmails: true, cancelledReason: true, cancelledAt: true, isReplacement: true, createdAt: true, updatedAt: true,
      scheduledBy: { select: user },
      feedback: { orderBy: [{ recordedAt: 'asc' }, { id: 'asc' }], select: { id: true, outcome: true, notes: true, score: true, isCurrent: true, recordedAt: true, recordedBy: { select: user } } },
    } }),
    db.offer.findMany({ where: { deletedAt: null, submission: submissions }, orderBy: [{ offerDate: 'desc' }, { id: 'desc' }], select: {
      id: true, submissionId: true, offerCode: true, version: true, isCurrent: true, status: true, offerDate: true, validityDate: true, joiningDate: true, actualJoiningDate: true,
      baseSalary: true, variableBonus: true, totalCtc: true, currency: true, offeredDesignation: true, offeredLocation: true, acceptedAt: true, declinedAt: true, declineReason: true, notes: true,
      createdBy: { select: user }, outcomeHistory: { orderBy: [{ eventDate: 'asc' }, { id: 'asc' }], select: { fromStatus: true, toStatus: true, eventDate: true, reason: true, recordedBy: { select: user } } },
    } }),
    db.candidate.findMany({ where: sourcedWhere, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], select: candidateExportSelect }),
  ]);
  return { subject, generatedBy, profiles, requirements, interviews, offers, sourcedProfiles, generatedAt: new Date().toISOString(), recruiterId: recruiterId ? String(recruiterId) : null };
}
export type DetailedExport = Awaited<ReturnType<typeof detailedExportData>>;
