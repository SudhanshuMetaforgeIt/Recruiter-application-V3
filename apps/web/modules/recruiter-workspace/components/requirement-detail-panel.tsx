'use client';

import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  Eye,
  Mail,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { DirectoryDetail } from '../server/directory';
import { RequirementBrief } from './requirement-brief';
import { RequirementStatusControl, statusLabel } from './requirement-status-control';
import ui from '../../admin-workspace/components/admin-dashboard.module.css';
import styles from './requirement-detail-panel.module.css';

type Tab = 'overview' | 'pipeline' | 'interviews' | 'offers' | 'activity';

const fmtDate = (iso: string | null, withTime = false) =>
  iso
    ? new Intl.DateTimeFormat('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
        timeZone: 'Asia/Kolkata',
      }).format(new Date(iso))
    : 'Not provided';

const safeLink = (value: string | null) => {
  try {
    const u = new URL(value ?? '');
    return ['http:', 'https:'].includes(u.protocol) && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
};

export function RequirementDetailPanel({
  detail,
  saving,
  onBack,
  onAssignSelf,
  onOpenWorkspace,
  onStatusChanged,
}: {
  detail: DirectoryDetail;
  saving: boolean;
  onBack: () => void;
  onAssignSelf: () => void;
  onOpenWorkspace: () => void;
  onStatusChanged: () => void;
}) {
  const [tab, setTab] = useState<Tab>('overview');
  const [originalOpen, setOriginalOpen] = useState(false);

  const isUnassigned = detail.assigned.length === 0;
  const assignedNames = isUnassigned ? 'Unassigned' : detail.assigned.map(a => a.name).join(', ');
  const expText = detail.minExperience || detail.maxExperience
    ? `${detail.minExperience ?? '0'}–${detail.maxExperience ?? 'Any'} yrs`
    : 'Not provided';

  const priorityClass =
    detail.priority === 'HIGH' || detail.priority === 'URGENT'
      ? styles.prioHigh
      : detail.priority === 'MEDIUM'
        ? styles.prioMed
        : styles.prioLow;

  const mandatorySkills = detail.skills.filter(s => s.classification === 'MANDATORY');
  const preferredSkills = detail.skills.filter(s => s.classification !== 'MANDATORY');

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'overview', label: 'Overview' },
    { key: 'pipeline', label: 'Pipeline', count: detail.pipeline.length },
    { key: 'interviews', label: 'Interviews', count: detail.interviews.length },
    { key: 'offers', label: 'Offers', count: detail.offers.length },
    { key: 'activity', label: 'Activity', count: detail.history.length },
  ];

  return (
    <div className={styles.wrap}>
      {/* 1. Top bar matching v2 ReqDetailTop */}
      <div className={styles.topBar}>
        <button type="button" className={styles.backBtn} onClick={onBack}>
          <ArrowLeft size={15} />
          Back to Requirements
        </button>

        <div className={styles.topActions}>
          {detail.canAssignSelf && (
            <button type="button" className={styles.assignBtn} disabled={saving} onClick={onAssignSelf}>
              <UserPlus size={14} />
              <span>{saving ? 'Assigning…' : 'Self Assign'}</span>
            </button>
          )}
          <button type="button" className={styles.outlineBtn} onClick={() => setOriginalOpen(true)}>
            <Mail size={14} />
            <span>Original Requirement</span>
          </button>
          {detail.assignedToMe && (
            <button type="button" className={ui.primary} onClick={onOpenWorkspace}>
              Open in My workspace
              <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* 2. Header banner */}
      <section className={styles.heroCard}>
        <div className={styles.badgeRow}>
          <span className={styles.codePill}>
            <Briefcase size={15} />
            <strong>{detail.code}</strong>
          </span>
          <span className={`${styles.pill} ${priorityClass}`}>{detail.priority}</span>
          <span className={`${styles.pill} ${isUnassigned ? styles.assignEmpty : styles.assignActive}`}>
            {isUnassigned ? 'Unassigned' : statusLabel(detail.status)}
          </span>
          <div className={styles.statusControl}>
            <RequirementStatusControl
              id={detail.id}
              code={detail.code}
              status={detail.status}
              updatedAt={detail.updatedAt}
              canUpdate={detail.canUpdateStatus}
              onSaved={onStatusChanged}
            />
          </div>
        </div>

        <h1 className={styles.title}>{detail.title}</h1>

        <div className={styles.metaRow}>
          <span><strong>{detail.client}</strong></span>
          {detail.email && (
            <>
              <span>•</span>
              <span>{detail.email}</span>
            </>
          )}
          <span>•</span>
          <span className={styles.metaIcon}>
            <Calendar size={14} />
            Open: <strong>{detail.metrics.openDays} days</strong>
          </span>
          <span>•</span>
          <span className={styles.recruiterPill}>
            <User size={13} />
            Assigned Recruiter: <strong>{assignedNames}</strong>
          </span>
        </div>
      </section>

      {/* 3. View-only banner when not assigned as recruiter */}
      {!detail.canWork && (
        <div className={styles.viewOnly}>
          <Eye size={16} />
          <div>
            <strong>View only</strong>{' '}
            <span>
              {isUnassigned
                ? 'This requirement is not assigned. Candidates cannot be added or submitted until it is assigned to you.'
                : 'You are not assigned to this requirement. You can view details and submissions, but cannot modify work belonging to other recruiters.'}
            </span>
          </div>
        </div>
      )}

      {/* 4. 7-Card Metrics Row (exact v2 ReqDetailMetrics grid) */}
      <section className={styles.metricsGrid} aria-label="Requirement metrics">
        <div className={styles.metricCard}>
          <span>TOTAL CANDIDATES</span>
          <strong>{detail.metrics.candidates}</strong>
        </div>
        <div className={styles.metricCard}>
          <span>SUBMITTED</span>
          <strong className={styles.cBlue}>{detail.metrics.submitted}</strong>
        </div>
        <div className={styles.metricCard}>
          <span>INTERVIEWING</span>
          <strong className={styles.cAmber}>{detail.metrics.interviewing}</strong>
        </div>
        <div className={styles.metricCard}>
          <span>SELECTED</span>
          <strong className={styles.cEmerald}>{detail.metrics.selected}</strong>
        </div>
        <div className={styles.metricCard}>
          <span>REJECTED</span>
          <strong className={styles.cRed}>{detail.metrics.rejected}</strong>
        </div>
        <div className={styles.metricCard}>
          <span>OFFER RELEASED</span>
          <strong className={styles.cIndigo}>{detail.metrics.offers}</strong>
        </div>
        <div className={styles.metricCard}>
          <span>OPEN POSITIONS</span>
          <strong className={styles.cBlue}>{detail.positions}</strong>
        </div>
      </section>

      {/* 5. Recruitment Progress 5-step stepper */}
      <section className={styles.card}>
        <h3 className={styles.cardTitle}>Recruitment Progress</h3>
        <div className={styles.stepper}>
          {detail.milestones.map((step, i) => {
            const isInterview = i === 4;
            const circleClass = step.done
              ? isInterview
                ? styles.stepAmber
                : styles.stepDone
              : i === 1 && detail.milestones[0]?.done
                ? styles.stepCurrent
                : styles.stepIdle;
            return (
              <div className={styles.stepWrap} key={step.label}>
                {i > 0 && <div className={`${styles.stepLine} ${step.done ? (isInterview ? styles.lineAmber : styles.lineDone) : ''}`} />}
                <div className={styles.stepItem}>
                  <span className={`${styles.stepCircle} ${circleClass}`}>
                    {step.done ? <CheckCircle2 size={16} /> : i + 1}
                  </span>
                  <span className={`${styles.stepLabel} ${step.done ? (isInterview ? styles.textAmber : styles.textDone) : ''}`}>
                    {step.label}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* 6. Tab Navigation Bar */}
      <div className={styles.tabs} role="tablist" aria-label="Requirement details tabs">
        {tabs.map(t => (
          <button
            key={t.key}
            type="button"
            role="tab"
            aria-selected={tab === t.key}
            className={`${styles.tabBtn} ${tab === t.key ? styles.tabActive : ''}`}
            onClick={() => setTab(t.key)}
          >
            {t.label}
            {typeof t.count === 'number' && <small>{t.count}</small>}
          </button>
        ))}
      </div>

      {/* 7. Tab Content */}
      <section className={styles.card}>
        {tab === 'overview' && (
          <div className={styles.overviewBody}>
            <dl className={styles.infoGrid}>
              {[
                ['Requirement ID', detail.code],
                ['Client', detail.client],
                ['Client email', detail.email],
                ['Assigned to', assignedNames],
                ['Owner', detail.owner],
                ['Lead', detail.lead],
                ['Location', detail.location],
                ['Work mode', statusLabel(detail.workMode)],
                ['Positions', String(detail.positions)],
                ['Experience', expText],
                ['Priority', statusLabel(detail.priority)],
                ['Department', detail.department],
                ['Qualification', detail.qualification],
                ['Arrived · IST', fmtDate(detail.createdAt, true)],
                ['Target closure', fmtDate(detail.target)],
              ].map(([label, val]) => (
                <div key={label} className={styles.infoCell}>
                  <dt>{label}</dt>
                  <dd>{val || 'Not provided'}</dd>
                </div>
              ))}
            </dl>

            {(mandatorySkills.length > 0 || preferredSkills.length > 0) && (
              <div className={styles.skillsBlock}>
                {mandatorySkills.length > 0 && (
                  <div>
                    <h4>Mandatory Skills</h4>
                    <div className={styles.skillChips}>
                      {mandatorySkills.map(s => (
                        <span key={`m-${s.name}`} className={styles.chipMandatory}>{s.name}</span>
                      ))}
                    </div>
                  </div>
                )}
                {preferredSkills.length > 0 && (
                  <div>
                    <h4>Preferred / Core Skills</h4>
                    <div className={styles.skillChips}>
                      {preferredSkills.map(s => (
                        <span key={`p-${s.name}`} className={styles.chipPreferred}>{s.name}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className={styles.briefBlock}>
              <h4>Job Description</h4>
              <RequirementBrief description={detail.description} />
            </div>
          </div>
        )}

        {tab === 'pipeline' && (
          detail.pipeline.length === 0 ? (
            <p className={styles.empty}>No candidate submissions yet for this requirement.</p>
          ) : (
            <div className={ui.tableScroll}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Experience / Company</th>
                    <th>Recruiter</th>
                    <th>Stage</th>
                    <th>L1 / L2 / Final</th>
                    <th>Date · IST</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.pipeline.map(s => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.name}</strong>
                        <small>{s.code}{s.legacy ? ' · V2 history' : ''}</small>
                      </td>
                      <td>
                        {s.experience ? `${s.experience} yrs` : '—'}
                        <small>{s.company || '—'}</small>
                      </td>
                      <td>{s.recruiter}</td>
                      <td>
                        <span className={ui.status}>{statusLabel(s.status)}</span>
                        {s.note && <small>{s.note}</small>}
                      </td>
                      <td>
                        <small>{s.rounds.map((r, idx) => `${['L1', 'L2', 'Final'][idx]}: ${r ? statusLabel(r) : '—'}`).join(' · ')}</small>
                      </td>
                      <td>{fmtDate(s.date, true)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {tab === 'interviews' && (
          detail.interviews.length === 0 ? (
            <p className={styles.empty}>No interview rounds scheduled yet for this requirement.</p>
          ) : (
            <div className={ui.tableScroll}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Round</th>
                    <th>Scheduled · IST</th>
                    <th>Status</th>
                    <th>Feedback</th>
                    <th>Meeting</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.interviews.map(i => (
                    <tr key={i.id}>
                      <td>
                        <strong>{i.candidate}</strong>
                        {i.legacy && <small>V2 history · Read-only</small>}
                      </td>
                      <td>
                        {i.round}
                        {i.duration && <small>{i.duration} min</small>}
                      </td>
                      <td>{fmtDate(i.date, true)}</td>
                      <td><span className={ui.status}>{statusLabel(i.status)}</span></td>
                      <td>
                        {i.outcome ? statusLabel(i.outcome) : 'Awaiting feedback'}
                        {i.notes && <small>{i.notes}</small>}
                      </td>
                      <td>
                        {safeLink(i.meetingLink) ? (
                          <a className={styles.link} href={safeLink(i.meetingLink)!} target="_blank" rel="noopener noreferrer">
                            Join meeting
                          </a>
                        ) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {tab === 'offers' && (
          detail.offers.length === 0 ? (
            <p className={styles.empty}>No offers recorded yet for this requirement.</p>
          ) : (
            <div className={ui.tableScroll}>
              <table className={styles.dataTable}>
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Designation</th>
                    <th>Status</th>
                    <th>Issued</th>
                    <th>Joining</th>
                    <th>Actual Joining</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.offers.map(o => (
                    <tr key={o.id}>
                      <td><strong>{o.candidate}</strong><small>{o.code}</small></td>
                      <td>{o.designation}</td>
                      <td><span className={ui.status}>{statusLabel(o.status)}</span></td>
                      <td>{fmtDate(o.date)}</td>
                      <td>{fmtDate(o.joining)}</td>
                      <td>{fmtDate(o.joined)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        )}

        {tab === 'activity' && (
          detail.history.length === 0 ? (
            <p className={styles.empty}>No status changes recorded yet.</p>
          ) : (
            <ol className={styles.timeline}>
              {detail.history.map(h => (
                <li key={h.id}>
                  <span className={styles.dot} />
                  <div>
                    <strong>{h.from ? statusLabel(h.from) : 'Created'} → {statusLabel(h.to)}</strong>
                    <p>{h.actor} ({h.email}) · {fmtDate(h.date, true)} IST</p>
                    {h.reason && <small>{h.reason}</small>}
                  </div>
                </li>
              ))}
            </ol>
          )
        )}
      </section>

      {/* Original Requirement Mail / Raw JD Modal */}
      {originalOpen && (
        <div className={styles.modalScrim} role="dialog" aria-modal="true" aria-label="Original requirement" onClick={() => setOriginalOpen(false)}>
          <div className={styles.modalCard} onClick={e => e.stopPropagation()}>
            <div className={styles.modalHead}>
              <div>
                <span className={styles.modalEyebrow}>ORIGINAL REQUIREMENT</span>
                <h3>{detail.code} — {detail.title}</h3>
              </div>
              <button type="button" className={styles.modalClose} aria-label="Close modal" onClick={() => setOriginalOpen(false)}>
                <X size={18} />
              </button>
            </div>
            <div className={styles.modalBody}>
              <pre>{detail.description || 'No original job description or email text saved for this requirement.'}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
