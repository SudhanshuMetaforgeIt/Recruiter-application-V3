export default function Forbidden() {
  return <main style={{ maxWidth: 600, margin: '15vh auto', padding: 32 }}><p>MRAP · Restricted workspace</p><h1>Super Admin access required</h1><p>Your current session cannot access system configuration. Sign in through your organization’s authentication flow with an authorized account.</p><Link href="/">Return to the application</Link></main>;
}
import Link from 'next/link';
