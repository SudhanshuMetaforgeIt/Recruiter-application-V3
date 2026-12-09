'use client';
import { Bar, BarChart, CartesianGrid, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { ReportData } from '../server/service';
import { reportChartData } from './report-chart-data';
import styles from './report-charts.module.css';

const tick = { fill: '#46546b', fontSize: 12 };
const tooltipStyle = { border: '1px solid #dce3ed', borderRadius: 8, color: '#17243b', backgroundColor: '#fff', fontSize: 14 };
const outcomes = [{ key: 'Passed', color: '#278362' }, { key: 'Failed', color: '#bd5364' }, { key: 'Hold', color: '#b78125' }, { key: 'Feedback pending', color: '#8055c7' }, { key: 'Scheduled', color: '#4266c7' }, { key: 'Cancelled', color: '#798497' }];

export function ReportCharts({ data }: { data: ReportData }) {
  const { funnel, distribution, rounds, timing } = reportChartData(data);
  return <section className={styles.grid} aria-label="Recruitment analytics charts">
    <article className={styles.card}><h2>Submission funnel</h2><p>Recorded milestones in the selected report cohort. Stages can overlap.</p>
      {data.summary.profiles ? <div className={styles.chart} role="group" aria-label="Submission milestones by profile count"><ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={funnel} layout="vertical" margin={{ top: 12, right: 24, left: 4, bottom: 8 }} accessibilityLayer><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e4e9f2" /><XAxis type="number" allowDecimals={false} tick={tick} /><YAxis type="category" dataKey="name" width={138} tick={tick} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#eef1fb' }} /><Bar dataKey="count" name="Profiles" fill="#605bd4" radius={[0, 5, 5, 0]} maxBarSize={32} isAnimationActive={false} /></BarChart></ResponsiveContainer></div> : <Empty />}
      <details className={styles.values}><summary>View chart values</summary><ul>{funnel.map(r => <li key={r.name}>{r.name}<b>{r.count}</b></li>)}</ul></details>
    </article>
    <article className={styles.card}><h2>Current profile status</h2><p>Each connected profile appears in one status group.</p>
      {distribution.length ? <><div className={styles.donut} role="group" aria-label="Profile status distribution"><ResponsiveContainer width="100%" height="100%" minWidth={0}><PieChart accessibilityLayer><Pie data={distribution} dataKey="count" nameKey="name" innerRadius={64} outerRadius={100} paddingAngle={2} stroke="#fff" isAnimationActive={false} /><Tooltip contentStyle={tooltipStyle} /></PieChart></ResponsiveContainer><div className={styles.donutTotal} aria-hidden="true"><strong>{data.summary.profiles.toLocaleString('en-IN')}</strong><span>profiles</span></div></div><ul className={styles.legend}>{distribution.map(r => <li key={r.name}><i style={{ background: r.fill }} /><span>{r.name}</span><b>{r.count.toLocaleString('en-IN')}</b></li>)}</ul></> : <Empty />}
    </article>
    <article className={styles.card}><h2>Interview outcomes by round</h2><p>All recorded interview rounds, including scheduled and cancelled rounds.</p>
      {data.summary.interviews ? <div className={styles.chart} role="group" aria-label="Interview outcomes grouped by round"><ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={rounds} margin={{ top: 12, right: 12, left: -16, bottom: 8 }} accessibilityLayer><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e9f2" /><XAxis dataKey="round" tick={tick} /><YAxis allowDecimals={false} tick={tick} /><Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#eef1fb' }} /><Legend wrapperStyle={{ fontSize: 12 }} />{outcomes.map(o => <Bar key={o.key} dataKey={o.key} stackId="outcomes" fill={o.color} maxBarSize={64} isAnimationActive={false} />)}</BarChart></ResponsiveContainer></div> : <Empty />}
      <details className={styles.values}><summary>View chart values</summary><div className={styles.tableWrap}><table><thead><tr><th>Round</th>{outcomes.map(o => <th key={o.key}>{o.key}</th>)}</tr></thead><tbody>{rounds.map(r => <tr key={r.round}><td>{r.round}</td>{outcomes.map(o => <td key={o.key}>{r[o.key as keyof typeof r]}</td>)}</tr>)}</tbody></table></div></details>
    </article>
    <article className={styles.card}><h2>Requirement response times</h2><p>Current timeline page only · elapsed hours. Unknown intervals are omitted, not treated as zero.</p>
      {timing.length ? <div className={styles.timingScroll}><div style={{ height: Math.max(280, timing.length * 58 + 65) }} role="group" aria-label="Requirement arrival to assignment and first submission times"><ResponsiveContainer width="100%" height="100%" minWidth={0}><BarChart data={timing} layout="vertical" margin={{ top: 12, right: 24, left: 0, bottom: 8 }} accessibilityLayer><CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e4e9f2" /><XAxis type="number" tick={tick} tickFormatter={value => `${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 1 })}h`} /><YAxis type="category" dataKey="code" tick={{ ...tick, fontSize: 11 }} width={142} tickLine={false} axisLine={false} /><Tooltip contentStyle={tooltipStyle} formatter={value => `${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })} hours`} labelFormatter={label => { const row = timing.find(r => r.code === label); return row ? `${row.code} · ${row.title}` : String(label); }} cursor={{ fill: '#eef1fb' }} /><Legend wrapperStyle={{ fontSize: 12 }} /><Bar dataKey="Arrival → assignment" fill="#605bd4" maxBarSize={16} radius={[0, 3, 3, 0]} isAnimationActive={false} /><Bar dataKey="Assignment → first send" fill="#2596a4" maxBarSize={16} radius={[0, 3, 3, 0]} isAnimationActive={false} /></BarChart></ResponsiveContainer></div></div> : <Empty text="No recorded timing intervals on this timeline page." />}
      <span className={styles.footnote}>Exact durations and each recruiter’s assignment history remain in the timeline below and in Excel.</span>
    </article>
  </section>;
}
function Empty({ text = 'No records in the selected report cohort.' }: { text?: string }) { return <div className={styles.empty}>{text}</div>; }
