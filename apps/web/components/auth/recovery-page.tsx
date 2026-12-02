"use client";

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react';
import { authRequest } from './api';
import styles from './sign-in-page.module.css';

export function RecoveryPage({ reset = false }: { reset?: boolean }) {
  const token = useRef('');
  const initialized = useRef(false);
  const [ready, setReady] = useState(false);
  const [validToken, setValidToken] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [complete, setComplete] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const email = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const confirmation = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (reset && !initialized.current) {
      initialized.current = true;
      token.current = new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
      setValidToken(/^[a-f0-9]{64}$/.test(token.current));
      // Keep tokens out of copied links and browser history after reading them.
      window.history.replaceState(null, '', window.location.pathname);
    }
    setReady(true);
  }, [reset]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !ready) return;
    setError(''); setMessage('');
    const newPassword = password.current?.value ?? '';
    if (reset && ([...newPassword].length < 15 || [...newPassword].length > 128)) { setError('Use a password between 15 and 128 characters.'); password.current?.focus(); return; }
    if (reset && newPassword !== confirmation.current?.value) { setError('The passwords do not match.'); confirmation.current?.focus(); return; }
    setBusy(true);
    try {
      const data = await authRequest(reset ? 'reset-password' : 'forgot-password', reset ? { token: token.current, password: newPassword } : { email: email.current?.value.trim() });
      setMessage(data.message ?? 'Request completed.'); setComplete(true);
      if (reset) { token.current = ''; if (password.current) password.current.value = ''; if (confirmation.current) confirmation.current.value = ''; }
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Please try again.'); }
    finally { setBusy(false); }
  }

  return <div className={styles.page}>
    <aside className={styles.story}><Link href="/" className={styles.brand} aria-label="MetaForge home"><Image src="/metaforge-logo.png" alt="MetaForge" width={176} height={40} priority /><span>RECRUITER INTELLIGENCE</span></Link><div className={styles.storyContent}><span className={styles.eyebrow}><ShieldCheck size={14} /> YOUR WORKSPACE. PROTECTED.</span><h1>A fresh start.<br /><span>Same possibilities.</span></h1><p>Get back to your people and your pipeline. Reset your password to reconnect with your recruitment workspace.</p><div className={styles.storyFootnote}><ShieldCheck size={17} /> A private link. A password only you know.</div></div><div className={styles.storyBottom}><span>RECRUITMENT, WITH PURPOSE.</span><span>MRAP / V3</span></div></aside>
    <main className={styles.main}><div className={styles.topBar}><Link href="/sign-in"><ArrowLeft size={14} /> Back to sign in</Link></div><div className={styles.formWrap}><div className={styles.formHeading}><span className={styles.welcomeIcon}>{complete ? <CheckCircle2 /> : <LockKeyhole size={25} />}</span><span className={styles.eyebrow}>ACCOUNT RECOVERY</span><h2>{complete ? reset ? 'You’re ready to reconnect.' : 'Check your inbox.' : reset ? 'Choose a new password.' : 'Let’s get you back in.'}</h2><p>{reset ? 'Create a unique passphrase of 15–128 characters.' : 'Enter your work email to request a password reset link.'}</p></div>
      {reset && ready && !validToken && !complete ? <div className={styles.notice} role="alert">This link is missing or invalid. <Link href="/forgot-password">Request a new reset link.</Link></div> : !complete && <form className={styles.form} onSubmit={submit}>
        {!reset ? <div className={styles.field}><label htmlFor="recovery-email">Work email</label><div className={styles.inputWrap}><Mail size={17} /><input ref={email} id="recovery-email" type="email" autoComplete="username" autoCapitalize="none" placeholder="you@company.com" required maxLength={254} disabled={busy} /></div></div> : <>
          <div className={styles.field}><label htmlFor="new-password">New password</label><div className={styles.inputWrap}><LockKeyhole size={17} /><input ref={password} id="new-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required maxLength={256} aria-describedby="password-policy" disabled={busy} /><button className={styles.eyeButton} type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div><p id="password-policy" className={styles.sessionNote}>Use 15–128 characters. Spaces are welcome.</p></div>
          <div className={styles.field}><label htmlFor="confirm-password">Confirm password</label><div className={styles.inputWrap}><LockKeyhole size={17} /><input ref={confirmation} id="confirm-password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required maxLength={256} disabled={busy} /></div></div>
        </>}
        <button className={styles.submit} type="submit" disabled={!ready || busy || (reset && !validToken)}>{busy ? 'Please wait…' : reset ? 'Reset password' : 'Send reset link'}<ArrowRight size={17} /></button>
      </form>}
      {error && <p className={styles.error} role="alert">{error}</p>}
      {message && <p className={styles.notice} role="status">{message}</p>}
      {complete && <div className={styles.form}><Link className={styles.submit} href="/sign-in">Back to sign in <ArrowRight size={17} /></Link></div>}
      <div className={styles.sessionNote} style={{ marginTop: 25 }}><ShieldCheck size={15} /> {reset ? 'Resetting signs you out of all devices.' : 'Reset links expire after 30 minutes.'}</div>
    </div><footer className={styles.footer}><span>© 2026 MetaForge</span><span><ShieldCheck size={13} /> Recruiter Intelligence Platform</span></footer></main>
  </div>;
}
