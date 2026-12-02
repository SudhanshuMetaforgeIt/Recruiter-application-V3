import type { Metadata } from 'next';
import { RecoveryPage } from '@/components/auth/recovery-page';
export const metadata: Metadata = { title: 'Reset password | MetaForge', robots: { index: false, follow: false }, referrer: 'no-referrer' };
export default function Page() { return <RecoveryPage reset />; }
