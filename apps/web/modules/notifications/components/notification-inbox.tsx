'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, Bell, CheckCheck, RefreshCw, Search, FileCheck2, CalendarDays, ShieldAlert, ArrowUpRight } from 'lucide-react';
import type { InboxData } from '../server/inbox';
import styles from './notification-inbox.module.css';
const categories = [{ key: 'ALL', label: 'All updates', icon: Bell }, { key: 'REQUIREMENTS', label: 'Requirements', icon: FileCheck2 }, { key: 'INTERVIEWS', label: 'Interviews', icon: CalendarDays }, { key: 'SYSTEM', label: 'System & alerts', icon: ShieldAlert }] as const;
const date = (value: string) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).format(new Date(value));
function safeLink(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//') || /[\\\s\u0000-\u001f]/.test(value)) return null;
  return value;
}
export function NotificationInbox({ initialData }: { initialData: InboxData }) {
  const [data, setData] = useState(initialData);
  const [query, setQuery] = useState({ category: 'ALL', status: 'all', search: '', page: 1 });
  const [revision, setRevision] = useState(0);
  const [loaded, setLoaded] = useState('ALL|all||1|0');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const key = `${query.category}|${query.status}|${query.search}|${query.page}|${revision}`;
  const loading = loaded !== key;
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(`/api/v1/notifications/inbox?${new URLSearchParams({ ...query, page: String(query.page) })}`, { credentials: 'same-origin', cache: 'no-store', signal: controller.signal });
        if (!response.ok) throw new Error(response.status === 401 ? 'Your session expired. Please sign in again.' : 'Could not load notifications. Please retry.');
        const result = await response.json();
        if (!controller.signal.aborted) { setData(result.data); setLoaded(key); setError(''); }
      } catch (reason) { if (!controller.signal.aborted) { setError(reason instanceof Error ? reason.message : 'Could not load notifications.'); setLoaded(key); } }
    }, 250);
    return () => { controller.abort(); clearTimeout(timer); };
  }, [query, revision, key]);
  useEffect(() => { const timer = setInterval(() => { if (document.visibilityState === 'visible') setRevision(n => n + 1); }, 30000); return () => clearInterval(timer); }, []);
  async function markRead(id?: string) {
    if (saving) return; setSaving(true); setError('');
    try {
      const response = await fetch(`/api/v1/notifications/${id ? `${id}/read` : 'read-all'}`, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      if (!response.ok) throw new Error('Could not update notifications. Please retry.');
      setQuery(q => ({ ...q, page: 1 }));
      setRevision(n => n + 1);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not update notifications.'); }
    finally { setSaving(false); }
  }
  return <div className={styles.page}><header className={styles.topbar}><Link href="/workspace" className={styles.brand}>metaforge<span>RECRUITER INTELLIGENCE</span></Link><Link href="/workspace"><ArrowLeft size={16} /> Back to workspace</Link></header>
    <main className={styles.main}><div className={styles.heading}><div><span className={styles.eyebrow}>YOUR WORKSPACE, IN THE LOOP</span><h1><Bell size={28} /> Notifications</h1><p>Requirement updates, team activity and the next steps that need your attention.</p></div><div className={styles.actions}><button disabled={loading} onClick={() => setRevision(n => n + 1)}><RefreshCw size={16} /> Refresh</button><button className={styles.primary} disabled={saving || loading || data.unread === 0} onClick={() => markRead()}><CheckCheck size={17} /> Mark all as read</button></div></div>
      <section className={styles.summary} aria-label="Notification summary"><div><strong>{data.categories.ALL}</strong><span>Total updates</span></div><div><strong>{data.unread}</strong><span>Unread notifications</span></div><p>{data.unread ? 'You have updates to catch up on.' : 'You’re all caught up.'}<small>Only notifications sent to your account appear here.</small></p></section>
      <section className={styles.inbox} aria-label="Notifications inbox"><nav className={styles.tabs} aria-label="Notification categories">{categories.map(c => <button key={c.key} aria-pressed={query.category === c.key} onClick={() => setQuery(q => ({ ...q, category: c.key, page: 1 }))}><c.icon size={17} />{c.label}<span>{data.categories[c.key]}</span></button>)}</nav>
        <div className={styles.filters}><label><Search size={18} /><input type="search" aria-label="Search notifications" placeholder="Search notifications…" maxLength={100} value={query.search} onChange={event => setQuery(q => ({ ...q, search: event.target.value, page: 1 }))} /></label><select aria-label="Read status" value={query.status} onChange={event => setQuery(q => ({ ...q, status: event.target.value, page: 1 }))}><option value="all">All notifications</option><option value="unread">Unread only</option><option value="read">Read only</option></select></div>
        {error && <div className={styles.error} role="alert">{error}<button onClick={() => setRevision(n => n + 1)}>Retry</button></div>}
        <div aria-live="polite" className={styles.resultStatus}>{loading ? 'Updating notifications…' : `${data.total} matching updates · Times shown in IST`}</div>
        <div aria-busy={loading}>{!loading && !error && data.rows.length === 0 ? <div className={styles.empty}><CheckCheck size={36} /><h2>{query.status === 'unread' ? 'You’re all caught up' : 'No notifications found'}</h2><p>{query.search ? 'Try another search or category.' : 'New updates will appear here when there is activity for you.'}</p></div> : <ul className={styles.list}>{data.rows.map(n => { const action = safeLink(n.actionUrl); return <li key={n.id} className={n.isRead ? '' : styles.unread}><span className={styles.noticeIcon}>{n.type === 'INTERVIEW' ? <CalendarDays size={21} /> : n.type === 'ALERT' || n.type === 'SYSTEM' ? <ShieldAlert size={21} /> : <FileCheck2 size={21} />}</span><article><div className={styles.meta}><span>{n.type.replaceAll('_', ' ')}</span>{!n.isRead && <b>Unread</b>}{n.severity !== 'INFO' && <span>{n.severity}</span>}<time dateTime={n.createdAt}>{date(n.createdAt)}</time></div><h2>{n.title}</h2><p>{n.message}</p><div className={styles.rowActions}>{action && <Link href={action} onClick={() => { if (!n.isRead) void markRead(n.id); }}>View details <ArrowUpRight size={15} /></Link>}{!n.isRead && <button disabled={saving || loading} onClick={() => markRead(n.id)}>Mark as read</button>}</div></article></li>; })}</ul>}</div>
        <footer className={styles.pagination}><span>Page {data.pages ? query.page : 0} of {data.pages}</span><div><button disabled={loading || query.page <= 1} onClick={() => setQuery(q => ({ ...q, page: q.page - 1 }))}>Previous</button><button disabled={loading || query.page >= data.pages} onClick={() => setQuery(q => ({ ...q, page: q.page + 1 }))}>Next</button></div></footer>
      </section></main></div>;
}
