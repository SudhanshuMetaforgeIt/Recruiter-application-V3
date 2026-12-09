import { prisma } from '@/server/database/prisma';
import { actorFor, failure } from '@/modules/api/server/common';
import { reportQuery } from '@/modules/reports/server/service';
import { collectReportTab, detailedExportData } from '@/modules/reports/server/export-data';
import { reportsWorkbook } from '@/modules/reports/server/excel';
export async function GET(request: Request) {
  try {
    const actor = await actorFor(prisma, request);
    const query = { ...reportQuery(new URL(request.url).searchParams), limit: 500, page: 1 };
    const { data, detail } = await prisma.$transaction(async tx => {
      const detail = await detailedExportData(tx, actor, query);
      const selected = await collectReportTab(tx, actor, query);
      for (const tab of ['submissions', 'interviews', 'analytics'] as const) {
        if (tab === query.tab) continue;
        const supporting = await collectReportTab(tx, actor, { ...query, tab, search: '', status: 'all', round: 'all' });
        if (tab === 'submissions') selected.submissionRows = supporting.submissionRows;
        if (tab === 'interviews') selected.interviewRows = supporting.interviewRows;
        if (tab === 'analytics') selected.timelineRows = supporting.timelineRows;
      }
      return { data: selected, detail };
    }, { isolationLevel: 'RepeatableRead', timeout: 120000 });
    const bytes = await reportsWorkbook(data, query, detail);
    return new Response(new Uint8Array(bytes), { headers: { 'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'Content-Disposition': `attachment; filename="metaforge-${query.tab}-${new Date().toISOString().slice(0,10)}.xlsx"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch (error) { return failure(error); }
}
