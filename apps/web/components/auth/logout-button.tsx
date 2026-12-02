"use client";
import { useState } from 'react';
import { authRequest } from './api';
import styles from './sign-in-page.module.css';
export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  return <div><button className={styles.submit} disabled={busy} onClick={async () => {
    setBusy(true); setError('');
    try { await authRequest('logout'); window.location.replace('/sign-in'); }
    catch { setError('Sign out could not be completed. Please try again.'); setBusy(false); }
  }}>{busy ? 'Signing out…' : 'Sign out'}</button>{error && <p role="alert" className={styles.error}>{error}</p>}</div>;
}
