import type { Metadata } from 'next';
import { RecoveryPage } from '@/components/auth/recovery-page';
export const metadata: Metadata = { title: 'Forgot password | MetaForge', robots: { index: false, follow: false } };
export default function Page() { return <RecoveryPage />; }
