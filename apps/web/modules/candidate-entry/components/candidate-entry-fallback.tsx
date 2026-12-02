'use client';
import { useRouter } from 'next/navigation';
import { CandidateEntry } from './candidate-entry';
import ui from '../../admin-workspace/components/admin-dashboard.module.css';
import styles from './candidate-entry.module.css';
const ignoreDirty = () => {};
export function CandidateEntryFallback({ today }: { today: string }) {
  const router = useRouter();
  return <div className={`${ui.dashboard} ${styles.standalone}`}><CandidateEntry dashboard="/workspace" today={today} onDirtyChange={ignoreDirty} onBack={() => router.push('/workspace')} /></div>;
}
