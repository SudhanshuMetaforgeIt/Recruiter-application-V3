"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { gsap } from 'gsap';
import { Activity, ArrowDownToLine, ArrowRight, ArrowUpRight, Bell, BriefcaseBusiness, Building2, CalendarDays, Check, ChevronLeft, ChevronRight, CircleHelp, Clock3, Database, FileText, LayoutDashboard, LogOut, Menu, MoreHorizontal, RefreshCw, Search, Settings2, ShieldCheck, Sparkles, Target, Users, X } from 'lucide-react';
import { CandidateEntry } from '../../candidate-entry/components/candidate-entry';
import { RequirementsDirectory } from '../../recruiter-workspace/components/requirements-directory';
import { useCandidatePanel } from '../../candidate-entry/components/use-candidate-panel';
import { RecruiterReports } from '../../reports/components/recruiter-reports';
import { ClientEmailDialog } from '../../client-submission/components/client-email-dialog';
import { CandidateProfile } from '../../recruiter-workspace/components/candidate-profile';
import type { DashboardData, DashboardQuery, DashboardRecord, DashboardView } from '../server/service';
import { authRequest } from '@/components/auth/api';
import styles from './super-admin-dashboard.module.css';
import { requirementStatuses } from '../../requirements/status';

const navigation = [
  { id: 'requirements', title: 'Requirements', icon: BriefcaseBusiness },
  { id: 'candidates', title: 'Add Candidates', icon: Users },
  { id: 'people', title: 'User Management', icon: Users },
  { id: 'clients', title: 'Clients', icon: Building2 },
  { id: 'reports', title: 'Reports', icon: FileText },
  { id: 'activity', title: 'Audit Logs', icon: Activity },
] as const;
type NavId = (typeof navigation)[number]['id'];
const labels: Record<string, string> = { OPEN: 'Open', ASSIGNED: 'Assigned', SOURCING: 'Sourcing', SUBMISSION: 'Submission', INTERVIEWED: 'Interviewed', CLOSED: 'Closed', REOPENED: 'Reopened', ON_HOLD: 'On hold', CANCELLED: 'Cancelled', ACTIVE: 'Active', INACTIVE: 'Inactive', HIGH: 'High', URGENT: 'Urgent', MEDIUM: 'Medium', LOW: 'Low', SCHEDULED: 'Scheduled', RECORDED: 'Recorded', SUPER_ADMIN: 'Super Admin', TEAM_LEAD: 'Team Lead', RECRUITER: 'Recruiter', ADMIN: 'Admin', DEV_TEAM: 'Dev Team', CLIENT: 'Client' };
const humanize = (value: string) => labels[value] ?? value.toLowerCase().replaceAll('_', ' ').replace(/^./, letter => letter.toUpperCase());
const number = (value: number) => value.toLocaleString('en-IN');
const date = (value: string, includeTime = false) => new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', day: '2-digit', month: 'short', ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}) }).format(new Date(value));

function ActivityChart({ data }: { data: DashboardData }) {
  const [series, setSeries] = useState<'requirements' | 'candidates'>('requirements');
  const values = data.trend.map(bucket => bucket[series]);
  const maximum = Math.max(...values, 1);
  const ceiling = maximum < 5 ? 5 : Math.ceil(maximum / 5) * 5;
  const points = values.map((value, index) => [50 + index * 650 / Math.max(values.length - 1, 1), 190 - value * 155 / ceiling]);
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'} ${x} ${y}`).join(' ');
  const area = `${line} L 700 190 L 50 190 Z`;
  return <section className={`${styles.card} ${styles.chartCard}`} aria-labelledby="activity-chart-title"><div className={styles.cardHeader}><div><h2 id="activity-chart-title">Recruitment activity</h2><p>New records over the last {data.query.days} days</p></div><div className={styles.chartToggle}>{(['requirements', 'candidates'] as const).map(item => <button key={item} aria-pressed={series === item} onClick={() => setSeries(item)}>{humanize(item)}</button>)}</div></div><div className={styles.chartValue}><strong>{number(data.period[series])}</strong><span>new {series}</span><span className={styles.periodPill}>Last {data.query.days} days</span></div><svg className={styles.chart} viewBox="0 0 730 232" role="img" aria-label={`${number(data.period[series])} new ${series} in the last ${data.query.days} days`}><defs><linearGradient id="dashboard-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8b6acb" stopOpacity=".17" /><stop offset="100%" stopColor="#8b6acb" stopOpacity="0" /></linearGradient></defs>{[0, 1, 2, 3, 4].map(index => <g key={index}><line x1="50" x2="700" y1={190 - index * 38.75} y2={190 - index * 38.75} stroke="#eeeaf3" strokeDasharray="3 5" /><text x="34" y={194 - index * 38.75} textAnchor="end" className={styles.chartLabel}>{Math.round(index * ceiling / 4)}</text></g>)}<path d={area} fill="url(#dashboard-area)" /><path d={line} fill="none" stroke="#8b6acb" strokeWidth="2.5" strokeLinejoin="round" />{points.map(([x, y], index) => <g key={index}><circle cx={x} cy={y} r="3.5" fill="white" stroke="#8b6acb" strokeWidth="2"><title>{`${date(data.trend[index].date)}: ${values[index]} new ${series}`}</title></circle><text x={x} y="220" textAnchor="middle" className={styles.chartLabel}>{date(data.trend[index].date)}</text></g>)}</svg>{data.period[series] === 0 && <p className={styles.chartEmpty}>No new {series} were recorded in this period.</p>}<table className={styles.srOnly}><caption>New {series} by date bucket</caption><thead><tr><th>Date</th><th>Count</th></tr></thead><tbody>{data.trend.map(bucket => <tr key={bucket.date}><td>{date(bucket.date)}</td><td>{bucket[series]}</td></tr>)}</tbody></table><div className={styles.chartFooter}><span><i /> {humanize(series)}</span><span>Dates shown in IST · {data.query.days === 7 ? 'Daily' : data.query.days === 30 ? '5-day' : '15-day'} totals</span></div></section>;
}

export function SuperAdminDashboard({ initialData, initialCandidateEntry = false }: { initialData: DashboardData; initialCandidateEntry?: boolean }) {
  const candidatePanel = useCandidatePanel(initialCandidateEntry);
  const [data, setData] = useState(initialData);
  const [query, setQuery] = useState(initialData.query);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(initialData.query.search);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [detail, setDetail] = useState<DashboardRecord | null>(null);
  const [reportsOpen, setReportsOpen] = useState(false);
  const [reportsTab, setReportsTab] = useState<'submissions' | 'interviews' | 'analytics'>('submissions');
  const [clientEmailId, setClientEmailId] = useState<string | null>(null);
  const [profileCandidate, setProfileCandidate] = useState<{ id: string; name: string } | null>(null);
  const profileDialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (profileCandidate) profileDialog.current?.showModal(); else profileDialog.current?.close(); }, [profileCandidate]);
  const [helpOpen, setHelpOpen] = useState(false);
  const first = useRef(true);
  const root = useRef<HTMLDivElement>(null);
  const detailDialog = useRef<HTMLDialogElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const showReports = reportsOpen || query.view === 'interviews';
  const activeNavId: NavId = showReports ? 'reports' : query.view === 'overview' ? 'requirements' : (query.view as NavId);
  const selected = navigation.find(item => item.id === activeNavId)!;
  const headerTitle = showReports ? 'Reports' : query.view === 'overview' ? 'Overview' : query.view === 'candidates' && !candidatePanel.isOpen ? 'Candidate Repository' : selected.title;

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => { gsap.from('[data-dashboard-enter]', { y: 15, opacity: 0, duration: .55, stagger: .06, ease: 'power2.out', clearProps: 'all' }); }, root);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const abort = new AbortController();
    setBusy(true); setError('');
    const params = new URLSearchParams({ view: query.view, days: String(query.days), page: String(query.page) });
    if (query.search) params.set('search', query.search);
    fetch(`/api/v1/admin/dashboard?${params}`, { signal: abort.signal, cache: 'no-store', credentials: 'same-origin' }).then(async response => {
      if (response.status === 401) { window.location.replace('/sign-in'); return; }
      if (!response.ok) throw new Error(response.status === 403 ? 'Super Admin access is required.' : 'The dashboard could not be loaded. Please try again.');
      const result = await response.json();
      if (!abort.signal.aborted) { setData(result.data); window.history.replaceState(null, '', `/admin?${params}`); }
    }).catch(failure => { if (!abort.signal.aborted) setError(failure instanceof Error ? failure.message : 'Unable to load the dashboard.'); }).finally(() => { if (!abort.signal.aborted) setBusy(false); });
    return () => abort.abort();
  }, [query, revision]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setMobileOpen(false); menuButton.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  function navigate(view: DashboardView, opts?: { openCandidateEntry?: boolean }) {
    if (!candidatePanel.canLeave()) return;
    setReportsOpen(false);
    if (opts?.openCandidateEntry) {
      setQuery(previous => ({ ...previous, view: 'candidates', page: 1, search: '' })); setSearch(''); setMobileOpen(false); candidatePanel.show(); return;
    }
    candidatePanel.close(); setQuery(previous => ({ ...previous, view, page: 1, search: '' })); setSearch(''); setMobileOpen(false);
  }
  function openReports(tab: 'submissions' | 'interviews' | 'analytics' = 'submissions') {
    if (!candidatePanel.canLeave()) return;
    candidatePanel.close(); setReportsTab(tab); setReportsOpen(true); setMobileOpen(false);
  }
  function submitSearch(event: FormEvent) { event.preventDefault(); if (!candidatePanel.canLeave()) return; candidatePanel.close(); setQuery(previous => ({ ...previous, view: previous.view === 'overview' ? 'requirements' : previous.view, search: search.trim(), page: 1 })); }
  function openDetails(row: DashboardRecord) { setDetail(row); detailDialog.current?.showModal(); }
  function exportPage() {
    const escape = (value: string) => `"${(/^[=+@\-\t\r]/.test(value) ? "'" + value : value).replaceAll('"', '""')}"`;
    const rows = [['Name', 'Reference', 'Status', 'Details', 'Date', 'Additional information'], ...data.records.map(row => [row.title, row.subtitle, row.status, row.detail, row.date, `${row.meta} · ${row.extra}`])];
    const url = URL.createObjectURL(new Blob(['\uFEFF' + rows.map(row => row.map(escape).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `metaforge-${data.query.view}-page-${data.query.page}.csv`; anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const countFor = (view: string) => view === 'requirements' ? data.totals.requirements : view === 'candidates' ? data.totals.candidates : view === 'clients' ? data.totals.clients : view === 'people' ? data.totals.users : null;
  const recordView = data.query.view === 'overview' ? 'requirements' : data.query.view;
  const columns = recordView === 'requirements' ? ['Requirement', 'Client', 'Priority', 'Status', 'Created'] : recordView === 'candidates' ? ['Candidate', 'Primary skill', 'Location', 'Status', 'Added'] : recordView === 'people' ? ['Team member', 'Role', 'Team', 'Status', 'Joined'] : recordView === 'clients' ? ['Client', 'Industry', 'Requirements', 'Status', 'Added'] : recordView === 'interviews' ? ['Candidate / role', 'Client', 'Round', 'Status', 'Scheduled'] : ['Event', 'Performed by', 'Reference', 'Status', 'Time'];
  const totalPages = Math.max(1, Math.ceil(data.total / data.pageSize));

  return <div className={styles.dashboard} ref={root}>
    <a className={styles.skipLink} href={candidatePanel.isOpen ? '#candidate-entry-main' : '#dashboard-main'}>Skip to dashboard</a>
    {mobileOpen && <button className={styles.scrim} aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
    <aside className={`${styles.sidebar} ${mobileOpen ? styles.sidebarOpen : ''}`} id="dashboard-navigation"><Link href="/admin?view=overview" className={styles.brand} aria-label="MetaForge dashboard overview" onClick={event => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); navigate('overview'); }}><Image src="/metaforge-white-logo.png" width={151} height={35} alt="MetaForge" priority /><span>RECRUITER INTELLIGENCE</span></Link><div className={styles.workspaceName}><span className={styles.workspaceIcon}><ShieldCheck size={17} /></span><div>Administration<span>Super Admin workspace</span></div><span className={styles.smallDot} /></div><div className={styles.navLabel}>OPERATIONS</div><nav aria-label="Dashboard navigation">{navigation.map(item => <button key={item.id} aria-current={activeNavId === item.id ? 'page' : undefined} className={activeNavId === item.id ? styles.selectedNav : ''} onClick={() => item.id === 'reports' ? openReports('submissions') : navigate(item.id, item.id === 'candidates' ? { openCandidateEntry: true } : undefined)}><item.icon size={17} /><span>{item.title}</span>{countFor(item.id) !== null && <small>{number(countFor(item.id)!)}</small>}</button>)}</nav><div className={styles.navLabel}>SYSTEM</div><nav aria-label="Administration"><Link href="/admin/system-config"><Settings2 size={17} /><span>System Configuration</span><ArrowUpRight size={13} /></Link></nav><div className={styles.sidebarBottom}><div className={styles.governanceCard}><ShieldCheck size={20} /><strong>A workspace you can trust.</strong><p>Keep your platform aligned with your team.</p><Link href="/admin/system-config">Manage configuration <ArrowUpRight size={13} /></Link></div><div className={styles.profile}><span className={styles.avatar}>{data.actor.firstName[0]}{data.actor.lastName[0]}</span><div><strong>{data.actor.firstName} {data.actor.lastName}</strong><span>Super Admin</span></div><button title="Sign out" aria-label="Sign out" disabled={signingOut} onClick={async () => { setSigningOut(true); try { await authRequest('logout'); window.location.replace('/sign-in'); } catch { setError('Sign out failed. Please try again.'); setSigningOut(false); } }}><LogOut size={16} /></button></div></div></aside>

    <div className={styles.workspace}><header className={styles.topbar}><div className={styles.breadcrumb}><button ref={menuButton} className={styles.mobileMenu} aria-label="Open dashboard navigation" aria-expanded={mobileOpen} aria-controls="dashboard-navigation" onClick={() => setMobileOpen(!mobileOpen)}><Menu size={20} /></button><span>Workspace</span><ChevronRight size={13} /><strong>{headerTitle}</strong></div><form className={styles.topSearch} onSubmit={submitSearch} role="search"><Search size={16} /><input aria-label={query.view === 'overview' ? 'Search requirements' : `Search ${selected.title.toLowerCase()}`} placeholder={query.view === 'overview' ? 'Search requirements…' : `Search ${selected.title.toLowerCase()}…`} value={search} maxLength={100} onChange={event => setSearch(event.target.value)} /><button type="submit" aria-label="Search"><ArrowRight size={14} /></button></form><div className={styles.headerRight}><span className={styles.roleBadge}><ShieldCheck size={12} /> Super Admin</span><Link href="/notifications" className={styles.iconButton} aria-label="Open notifications"><Bell size={18} /></Link><span className={styles.headerAvatar}>{data.actor.firstName[0]}{data.actor.lastName[0]}</span></div></header>
    {candidatePanel.isOpen ? <CandidateEntry dashboard="/admin" today={new Date(new Date(data.generatedAt).getTime() + 330 * 60000).toISOString().slice(0, 10)} onDirtyChange={candidatePanel.setDirty} onBack={() => { candidatePanel.close(); setSearch(''); setQuery(previous => ({ ...previous, view: 'candidates', page: 1, search: '' })); setMobileOpen(false); }} /> : showReports ? <RecruiterReports key={query.view === 'interviews' ? 'interviews' : reportsTab} initialTab={query.view === 'interviews' ? 'interviews' : reportsTab} revision={revision} initialFilter="all" onNew={() => navigate('candidates', { openCandidateEntry: true })} onSend={row => { if (['APPROVED', 'SUBMITTED_TO_CLIENT'].includes(row.status)) setClientEmailId(row.id); }} onProfile={(id, name) => setProfileCandidate({ id, name })} /> : query.view === 'requirements' ? <RequirementsDirectory onStatusChanged={() => setRevision(n => n + 1)} onOpenWorkspace={() => {}} headerAction={<button className={styles.secondaryButton} onClick={() => navigate('overview')}><LayoutDashboard size={14} /><span>Overview</span></button>} /> : <main id="dashboard-main" className={styles.main} aria-busy={busy}><div className={styles.heading} data-dashboard-enter><div><span className={styles.eyebrow}>YOUR RECRUITMENT OPERATIONS, CONNECTED</span><h1>{query.view === 'overview' ? `Welcome back, ${data.actor.firstName}` : headerTitle}<span className={styles.headingDot}>.</span></h1><p>{query.view === 'overview' ? 'Here’s the bigger picture. Let’s make the next connection count.' : query.view === 'people' ? `${number(data.totals.users)} active users across ${number(data.totals.teams)} active teams. Review current access and ownership.` : `A shared view of your ${headerTitle.toLowerCase()}. Search, explore, and stay in sync.`}</p></div><div className={styles.headingActions}><button className={styles.secondaryButton} onClick={() => setRevision(previous => previous + 1)} disabled={busy} aria-label="Refresh dashboard"><RefreshCw size={14} className={busy ? styles.spinning : ''} /><span>Refresh</span></button><button className={styles.primaryButton} onClick={exportPage} disabled={busy || !data.records.length}><ArrowDownToLine size={14} /> Export page</button></div></div>
      <div className={styles.filterBar}><div className={styles.liveLabel}><span /> Current database snapshot <small>Updated {date(data.generatedAt, true)} IST</small></div><label className={styles.range}><CalendarDays size={14} /><span>Activity period</span><select aria-label="Activity period" value={query.days} onChange={event => setQuery(previous => ({ ...previous, days: Number(event.target.value) as DashboardQuery['days'] }))}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></label></div>
      {error && <div role="alert" className={styles.error}>{error}<button onClick={() => setRevision(previous => previous + 1)}>Try again</button></div>}
      <div role="status" className={styles.srOnly}>{busy ? 'Loading dashboard…' : `${selected.title} loaded. ${number(data.total)} records available.`}</div>

      {query.view === 'overview' && <><div className={styles.stats} data-dashboard-enter>{[
        { title: 'Active requirements', value: data.totals.activeRequirements, icon: BriefcaseBusiness, note: `${number(data.period.requirements)} new in ${data.query.days} days`, badge: `${number(data.totals.priorityRequirements)} high priority`, tone: 'purple', view: 'requirements' },
        { title: 'Candidate pool', value: data.totals.candidates, icon: Users, note: `${number(data.period.candidates)} added in ${data.query.days} days`, badge: 'Centralized profiles', tone: 'blue', view: 'candidates' },
        { title: 'Active clients', value: data.totals.clients, icon: Building2, note: 'Current active client accounts', badge: 'Connected partnerships', tone: 'amber', view: 'clients' },
        { title: 'Upcoming interviews', value: data.totals.interviews, icon: CalendarDays, note: `${number(data.period.submissions)} submissions in ${data.query.days} days`, badge: 'Active scheduled rounds', tone: 'green', view: 'interviews' },
      ].map(item => <button className={styles.statCard} key={item.title} onClick={() => navigate(item.view as DashboardView)}><div className={styles.statTop}><span>{item.title}</span><span className={`${styles.statIcon} ${styles[item.tone]}`}><item.icon size={18} /></span></div><strong>{number(item.value)}</strong><span className={styles.statNote}>{item.note}</span><div className={styles.statBottom}><span>{item.badge}</span><ArrowUpRight size={13} /></div></button>)}</div>
      <div className={styles.chartGrid} data-dashboard-enter><ActivityChart data={data} /><section className={`${styles.card} ${styles.pipelineCard}`}><div className={styles.cardHeader}><div><h2>Requirement pipeline</h2><p>Every requirement. A clear next step.</p></div><GitBranchIcon /></div><div className={styles.pipelineTotal}><strong>{number(data.totals.requirements)}</strong><span>total requirements</span></div><div className={styles.segmentBar} aria-hidden="true">{requirementStatuses.map((status, index) => { const count = data.pipeline.find(item => item.status === status)?.count ?? 0; return count > 0 ? <span key={status} style={{ flex: count, background: ['#9677cd', '#af96dc', '#c8b8e6', '#e7cf9b', '#9fb5d8', '#a2c9b7', '#d3a9c5', '#e2dfe8'][index] }} /> : null; })}</div><div className={styles.pipelineRows}>{requirementStatuses.map((status, index) => <div key={status}><span><i style={{ background: ['#9677cd', '#af96dc', '#c8b8e6', '#e7cf9b', '#9fb5d8', '#a2c9b7', '#d3a9c5', '#e2dfe8'][index] }} />{humanize(status)}</span><strong>{number(data.pipeline.find(item => item.status === status)?.count ?? 0)}</strong></div>)}</div><button className={styles.panelLink} onClick={() => navigate('requirements')}>Explore requirements <ArrowRight size={14} /></button></section></div>
      <div className={styles.attentionStrip} data-dashboard-enter><span className={styles.attentionIcon}><Clock3 size={18} /></span><div><strong>A little attention goes a long way.</strong><p>{number(data.totals.unassigned)} active requirements need a recruiter · {number(data.totals.overdue)} are past their target date.</p></div><button onClick={() => navigate('requirements')}>Review requirements <ArrowRight size={14} /></button></div></>}

      <section className={`${styles.card} ${styles.recordsCard}`} data-dashboard-enter><div className={styles.cardHeader}><div><h2>{data.query.view === 'overview' ? 'Active requirements' : `${navigation.find(item => item.id === data.query.view)?.title} directory`}</h2><p>{query.search ? `Results for “${data.query.search}”` : data.query.view === 'overview' ? 'Recently updated roles across your clients' : 'Current records from your connected workspace'}</p></div>{data.query.view === 'overview' ? <button className={styles.textButton} onClick={() => navigate('requirements')}>View all <ArrowUpRight size={14} /></button> : <span className={styles.recordCount}>{number(data.total)} records</span>}</div><div className={styles.tableScroll}><table><thead><tr>{columns.map(column => <th key={column}>{column}</th>)}<th><span className={styles.srOnly}>Details</span></th></tr></thead><tbody>{busy ? <tr><td colSpan={6} className={styles.emptyState}>Loading your workspace…</td></tr> : data.records.length ? data.records.map(row => <tr key={row.id}><td><button className={styles.recordTitle} onClick={() => openDetails(row)}><span className={styles.recordIcon}>{recordView === 'people' || recordView === 'candidates' ? <Users size={15} /> : recordView === 'clients' ? <Building2 size={15} /> : recordView === 'activity' ? <Activity size={15} /> : <BriefcaseBusiness size={15} />}</span><span><strong>{recordView === 'activity' ? humanize(row.title) : row.title}</strong><small>{row.subtitle}</small></span></button></td><td>{recordView === 'people' ? row.detail.split(', ').map(humanize).join(', ') : row.detail}</td><td><span className={row.meta === 'HIGH' || row.meta === 'URGENT' ? styles.priority : styles.meta}>{recordView === 'requirements' ? <><i />{humanize(row.meta)}</> : row.meta}</span></td><td><span className={`${styles.statusBadge} ${['ACTIVE', 'CLOSED', 'JOINED'].includes(row.status) ? styles.positive : ['REOPENED', 'ON_HOLD'].includes(row.status) ? styles.caution : ''}`}><i />{humanize(row.status)}</span></td><td className={styles.dateCell}>{date(row.date, recordView === 'activity' || recordView === 'interviews')}</td><td><button className={styles.iconButton} aria-label={`View details for ${row.title}`} onClick={() => openDetails(row)}><MoreHorizontal size={17} /></button></td></tr>) : <tr><td colSpan={6}><div className={styles.emptyState}><FileText size={27} /><strong>{query.search ? 'No matching records.' : `No ${recordView === 'people' ? 'users' : recordView} yet.`}</strong><p>{query.search ? 'Try a different name, reference, or keyword.' : 'Records will appear here as your team starts working in the platform.'}</p>{query.search && <button className={styles.textButton} onClick={() => { setSearch(''); setQuery(previous => ({ ...previous, search: '', page: 1 })); }}>Clear search</button>}</div></td></tr>}</tbody></table></div><div className={styles.tableFooter}><span>{data.total === 0 ? 'No records' : `Showing ${number((data.query.page - 1) * data.pageSize + 1)}–${number(Math.min(data.query.page * data.pageSize, data.total))} of ${number(data.total)} records`}</span>{data.query.view === 'overview' ? <span>Active excludes Closed and On Hold</span> : <div className={styles.pagination}><button aria-label="Previous page" disabled={busy || query.page <= 1} onClick={() => setQuery(previous => ({ ...previous, page: previous.page - 1 }))}><ChevronLeft size={15} /></button><span>{data.query.page} / {number(totalPages)}</span><button aria-label="Next page" disabled={busy || query.page >= totalPages} onClick={() => setQuery(previous => ({ ...previous, page: previous.page + 1 }))}><ChevronRight size={15} /></button></div>}</div></section>

      {query.view === 'overview' && <div className={styles.bottomGrid} data-dashboard-enter><section className={`${styles.card} ${styles.activityCard}`}><div className={styles.cardHeader}><div><h2>Recent activity</h2><p>The latest across your workspace</p></div><button className={styles.textButton} onClick={() => navigate('activity')}>View log <ArrowUpRight size={14} /></button></div><div className={styles.timeline}>{data.activity.length ? data.activity.map(item => <div key={item.id}><span className={styles.timelineIcon}><Activity size={13} /></span><div><strong>{humanize(item.action)}</strong><span>{item.actor} <i>·</i> {humanize(item.entity)}</span></div><time dateTime={item.at}>{date(item.at, true)}</time></div>) : <p>No activity has been recorded yet.</p>}</div></section><section className={`${styles.card} ${styles.systemCard}`}><div className={styles.cardHeader}><div><h2>Platform at a glance</h2><p>Access, configuration, and connections</p></div><ShieldCheck size={19} /></div><div className={styles.systemRows}><div><span><Database size={15} /> Database</span><strong className={styles.connected}><i /> Connected</strong></div><div><span><Users size={15} /> Active users / sessions</span><strong>{number(data.totals.users)} / {number(data.totals.sessions)}</strong></div><div><span><Target size={15} /> Confirmed placements</span><strong>{number(data.totals.placements)}</strong></div><div><span><Settings2 size={15} /> Settings / enabled features</span><strong>{number(data.totals.settings)} / {number(data.totals.features)}</strong></div><div><span><ShieldCheck size={15} /> Password reset email</span><strong className={data.integrations.resetEmailConfigured ? styles.connected : styles.notConfigured}>{data.integrations.resetEmailConfigured ? 'Configured' : 'Not configured'}</strong></div><div><span><Sparkles size={15} /> AI service</span><strong>{data.integrations.aiConfigured ? 'Configured' : 'Not configured'}</strong></div></div><Link className={styles.panelLink} href="/admin/system-config">Open system configuration <ArrowRight size={14} /></Link></section></div>}
      <footer className={styles.footer}><span>© 2026 MetaForge · Recruiter Intelligence Platform</span><span><ShieldCheck size={12} /> Governed by design <span>V3.0</span></span></footer>
    </main>}</div>
    {clientEmailId && <ClientEmailDialog submissionId={clientEmailId} onClose={() => setClientEmailId(null)} onChanged={() => setRevision(n => n + 1)} />}
    <dialog ref={profileDialog} className={styles.dialog} style={{ width: 'min(1240px, calc(100vw - 48px))', maxWidth: 'none' }} aria-label="Candidate profile" onCancel={() => setProfileCandidate(null)}><div className={styles.dialogInner}><button className={styles.dialogClose} aria-label="Close candidate profile" onClick={() => setProfileCandidate(null)}><X size={19} /></button><span className={styles.eyebrow}>CANDIDATE PROFILE</span><h2>{profileCandidate?.name || 'Candidate details'}</h2>{profileCandidate && <CandidateProfile key={profileCandidate.id} id={profileCandidate.id} />}</div></dialog>
    <dialog ref={detailDialog} className={styles.dialog} aria-labelledby="record-detail-title" onClick={event => { if (event.target === event.currentTarget) detailDialog.current?.close(); }}><div className={styles.dialogInner}><button className={styles.dialogClose} aria-label="Close record details" onClick={() => detailDialog.current?.close()}><X size={19} /></button><span className={styles.eyebrow}>WORKSPACE RECORD</span><h2 id="record-detail-title">{detail?.title}</h2><p>{detail?.subtitle}</p><dl><dt>Status</dt><dd>{detail && humanize(detail.status)}</dd><dt>{columns[1]}</dt><dd>{detail?.detail}</dd><dt>{columns[2]}</dt><dd>{detail?.meta}</dd><dt>{columns[4]}</dt><dd>{detail && date(detail.date, true)} IST</dd><dt>Additional information</dt><dd>{detail?.extra}</dd></dl><button className={styles.primaryButton} onClick={() => detailDialog.current?.close()}>Done <Check size={15} /></button></div></dialog>
  </div>;
}

function GitBranchIcon() { return <Activity size={19} className={styles.mutedIcon} />; }
