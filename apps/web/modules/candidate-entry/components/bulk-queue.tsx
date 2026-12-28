'use client';

import { AlertTriangle, CheckCircle2, FileText, LoaderCircle, Trash2, X } from 'lucide-react';
import type { DuplicateCandidateMatch } from '../duplicate';
import styles from './candidate-entry.module.css';

export type BulkQueueStatus = 'queued' | 'parsing' | 'parsed' | 'duplicate' | 'failed' | 'submitted';

export type BulkQueueItem = {
  id: string;
  file: File;
  fileHash: string | null;
  status: BulkQueueStatus;
  values: Record<string, string>;
  duplicates: DuplicateCandidateMatch[];
  batchDuplicateOf: string | null;
  error?: string;
  createdCode?: string;
};

const STATUS_BADGE: Record<BulkQueueStatus, string> = {
  queued: 'qQueued',
  parsing: 'qParsing',
  parsed: 'qParsed',
  duplicate: 'qDuplicate',
  failed: 'qFailed',
  submitted: 'qSubmitted',
};

export function BulkSummary({ queue }: { queue: BulkQueueItem[] }) {
  const count = (s: BulkQueueStatus) => queue.filter(q => q.status === s).length;
  const activeCount = queue.filter(q => q.status !== 'submitted').length;
  const busy = count('queued') + count('parsing');
  return (
    <div className={styles.v2BulkSummary}>
      {queue.length === 0 ? (
        <p>Drop up to 5 resumes to start. Each one is parsed, then you review and submit it.</p>
      ) : (
        <>
          <p className={styles.v2BulkSummaryMain}>
            {activeCount}/5 active in queue • {count('submitted')} submitted
          </p>
          <p>
            {count('parsed')} ready to review
            {busy > 0 && <> • {busy} parsing</>}
            {count('duplicate') > 0 && <span className={styles.v2SummaryDup}> • {count('duplicate')} duplicate</span>}
            {count('failed') > 0 && <span className={styles.v2SummaryFail}> • {count('failed')} failed</span>}
          </p>
        </>
      )}
    </div>
  );
}

export function BulkQueueList({
  queue,
  activeId,
  onReview,
  onRetry,
  onRemove,
  onClearSubmitted,
  onClearAll,
}: {
  queue: BulkQueueItem[];
  activeId: string | null;
  onReview: (id: string) => void;
  onRetry: (id: string) => void;
  onRemove: (id: string) => void;
  onClearSubmitted: () => void;
  onClearAll: () => void;
}) {
  const activeCount = queue.filter(q => q.status !== 'submitted').length;
  const hasSubmitted = queue.some(q => q.status === 'submitted');
  return (
    <div className={styles.v2Queue}>
      <div className={styles.v2QueueHead}>
        <p>Bulk import queue ({activeCount}/5 max)</p>
        <div>
          {hasSubmitted && (
            <button type="button" className={styles.v2ClearSub} onClick={onClearSubmitted}>
              Clear submitted
            </button>
          )}
          <button type="button" className={styles.v2ClearAll} onClick={onClearAll} title="Clear all resumes from the queue">
            <Trash2 size={12} />
            <span>Clear all</span>
          </button>
        </div>
      </div>

      {queue.map(q => {
        const isActive = q.id === activeId;
        const displayName = [q.values.firstName, q.values.lastName].filter(Boolean).join(' ') || q.file.name;
        const subtitle = q.status === 'failed' || q.status === 'duplicate'
          ? q.error || q.file.name
          : q.status === 'submitted' && q.createdCode
            ? `Saved as ${q.createdCode} • ${q.file.name}`
            : [q.values.technologies, q.values.totalExperienceYears ? `${q.values.totalExperienceYears} yrs` : '', q.values.currentLocation, q.file.name].filter(Boolean).join(' • ');

        return (
          <div key={q.id} className={`${styles.v2QueueRow} ${isActive ? styles.v2QueueRowActive : ''}`}>
            <FileText size={16} className={styles.v2QueueIcon} />
            <div className={styles.v2QueueInfo}>
              <p className={styles.v2QueueTitle}>
                <span>{displayName}</span>
                {isActive && <em>(in the form below)</em>}
              </p>
              <p className={`${styles.v2QueueSub} ${q.status === 'duplicate' || q.status === 'failed' ? styles.v2QueueErr : ''}`}>
                {subtitle}
              </p>
            </div>
            <span className={`${styles.v2QueueBadge} ${styles[STATUS_BADGE[q.status]]}`}>
              {q.status === 'parsing' && <LoaderCircle size={11} className={styles.spinInline} />}
              {q.status === 'submitted' && <CheckCircle2 size={11} />}
              {q.status === 'duplicate' && <AlertTriangle size={11} />}
              {q.status}
            </span>
            <div className={styles.v2QueueActions}>
              {(q.status === 'parsed' || q.status === 'duplicate') && !isActive && (
                <button
                  type="button"
                  className={q.status === 'duplicate' ? styles.v2RetryBtn : styles.v2ReviewBtn}
                  onClick={() => onReview(q.id)}
                >
                  {q.status === 'duplicate' ? 'View' : 'Review'}
                </button>
              )}
              {q.status === 'failed' && (
                <button type="button" className={styles.v2RetryBtn} onClick={() => onRetry(q.id)}>
                  Retry
                </button>
              )}
              {q.status !== 'parsing' && q.status !== 'submitted' && (
                <button type="button" className={styles.v2RemoveBtn} onClick={() => onRemove(q.id)} title="Remove from queue" aria-label={`Remove ${q.file.name}`}>
                  <X size={14} />
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
