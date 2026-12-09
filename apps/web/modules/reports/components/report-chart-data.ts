import type { ReportData } from '../server/service';

export function reportChartData(data: ReportData) {
  const funnel = [
    { name: 'Connected', count: data.summary.profiles },
    { name: 'Sent to lead / client', count: data.summary.submitted },
    { name: 'Client submitted', count: data.summary.clientSubmitted },
    { name: 'Selected / joined', count: data.summary.selected },
    { name: 'Joined offers', count: data.summary.joined },
  ];
  const categories = [
    { name: 'Draft', statuses: ['DRAFT'], fill: '#7c83d6' },
    { name: 'Awaiting lead', statuses: ['SUBMITTED_TO_LEAD'], fill: '#4266c7' },
    { name: 'Approved', statuses: ['APPROVED'], fill: '#2596a4' },
    { name: 'Client / interviews', statuses: ['SUBMITTED_TO_CLIENT', 'INTERVIEW_L1', 'INTERVIEW_L2', 'INTERVIEW_FINAL'], fill: '#8055c7' },
    { name: 'Selected / joined', statuses: ['SELECTED', 'JOINED'], fill: '#278362' },
    { name: 'Changes / rejected / closed', statuses: ['LEAD_REJECTED', 'CLIENT_REJECTED', 'CLOSED_NOT_PLACED'], fill: '#bd5364' },
    { name: 'V2 historical stages', statuses: ['LEGACY_SUBMITTED', 'LEGACY_REJECTED', 'LEGACY_OFFERED'], fill: '#a27339' },
  ];
  const distribution = categories.map(c => ({ name: c.name, fill: c.fill, count: data.groups.filter(g => c.statuses.includes(g.status)).reduce((sum, g) => sum + g.count, 0) })).filter(c => c.count > 0);
  const rounds = ['L1', 'L2', 'FINAL'].map(round => {
    const count = (statuses: string[]) => data.interviewGroups.filter(g => g.round === round && statuses.includes(g.status)).reduce((sum, g) => sum + g.count, 0);
    return { round, Passed: count(['PASS']), Failed: count(['FAIL']), Hold: count(['HOLD']), 'Feedback pending': count(['COMPLETED_FEEDBACK_PENDING']), Scheduled: count(['SCHEDULED', 'RESCHEDULED']), Cancelled: count(['CANCELLED']) };
  });
  const timing = data.timelineRows.filter(r => r.toAssignMinutes !== null || r.toFirstMinutes !== null).map(r => ({
    code: r.code, title: r.title,
    'Arrival → assignment': r.toAssignMinutes === null ? null : r.toAssignMinutes / 60,
    'Assignment → first send': r.toFirstMinutes === null ? null : r.toFirstMinutes / 60,
  }));
  return { funnel, distribution, rounds, timing };
}
