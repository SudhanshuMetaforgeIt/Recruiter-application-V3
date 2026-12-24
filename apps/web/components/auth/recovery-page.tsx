'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { authRequest } from './api';
import { AuthCard, AuthIconTile, AuthShell } from './auth-shell';

const INPUT_BASE =
  'w-full h-12 sm:h-13 pl-11 pr-4 text-sm font-medium text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 outline-none focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 transition-all disabled:opacity-60';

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
      window.history.replaceState(null, '', window.location.pathname);
    }
    setReady(true);
  }, [reset]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !ready) return;
    setError('');
    setMessage('');
    const newPassword = password.current?.value ?? '';
    if (reset && ([...newPassword].length < 15 || [...newPassword].length > 128)) {
      setError('Use a password between 15 and 128 characters.');
      password.current?.focus();
      return;
    }
    if (reset && newPassword !== confirmation.current?.value) {
      setError('The passwords do not match.');
      confirmation.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const data = await authRequest(
        reset ? 'reset-password' : 'forgot-password',
        reset
          ? { token: token.current, password: newPassword }
          : { email: email.current?.value.trim() }
      );
      setMessage(data.message ?? 'Request completed.');
      setComplete(true);
      if (reset) {
        token.current = '';
        if (password.current) password.current.value = '';
        if (confirmation.current) confirmation.current.value = '';
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell
      backHref="/sign-in"
      backLabel="Back to sign in"
      eyebrow="Account Recovery"
      headline={
        <>
          A fresh start.
          <br />
          <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
            Same possibilities.
          </span>
        </>
      }
      description="Get back to your people and your pipeline. Reset your password securely to reconnect with your MetaForge recruitment workspace."
      bullets={[
        'Private one-time reset link sent to your work email',
        'Reset links automatically expire after 30 minutes',
        'Updating your password signs out all active sessions',
      ]}
    >
      <AuthCard>
        <AuthIconTile
          icon={complete ? CheckCircle2 : reset ? LockKeyhole : KeyRound}
          tone={complete ? 'emerald' : reset ? 'indigo' : 'amber'}
        />

        <span className="inline-block px-2.5 py-0.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-mono font-bold uppercase tracking-wider mb-3">
          Account Recovery
        </span>

        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mb-1.5">
          {complete
            ? reset
              ? 'You’re ready to reconnect.'
              : 'Check your inbox.'
            : reset
              ? 'Choose a new password.'
              : 'Forgot password'}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mb-6 leading-relaxed">
          {reset
            ? 'Create a unique passphrase of 15–128 characters.'
            : 'Enter your work email to request a password reset link.'}
        </p>

        {reset && ready && !validToken && !complete ? (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium space-y-2"
          >
            <p>This reset link is missing or invalid.</p>
            <Link
              href="/forgot-password"
              className="inline-flex items-center gap-1 font-bold text-rose-800 hover:underline"
            >
              Request a new reset link →
            </Link>
          </div>
        ) : (
          !complete && (
            <form onSubmit={submit} className="space-y-4">
              {!reset ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="recovery-email"
                    className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-700"
                  >
                    Work Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      ref={email}
                      id="recovery-email"
                      type="email"
                      autoComplete="username"
                      autoCapitalize="none"
                      placeholder="you@company.com"
                      required
                      maxLength={254}
                      disabled={busy}
                      className={INPUT_BASE}
                    />
                  </div>
                </div>
              ) : (
                <>
                  <div className="space-y-1.5">
                    <label
                      htmlFor="new-password"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-700"
                    >
                      New Password
                    </label>
                    <div className="relative">
                      <LockKeyhole className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        ref={password}
                        id="new-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        maxLength={256}
                        aria-describedby="password-policy"
                        disabled={busy}
                        className={`${INPUT_BASE} pr-12`}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword(v => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p
                      id="password-policy"
                      className="text-[11px] font-mono text-slate-500 pt-0.5"
                    >
                      Use 15–128 characters. Spaces are welcome.
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="confirm-password"
                      className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-700"
                    >
                      Confirm Password
                    </label>
                    <div className="relative">
                      <LockKeyhole className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        ref={confirmation}
                        id="confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        required
                        maxLength={256}
                        disabled={busy}
                        className={INPUT_BASE}
                      />
                    </div>
                  </div>
                </>
              )}

              <button
                type="submit"
                disabled={!ready || busy || (reset && !validToken)}
                className="w-full h-12 sm:h-13 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 active:scale-[0.99] text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {busy ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Please wait…</span>
                  </>
                ) : (
                  <>
                    <span>{reset ? 'Reset Password' : 'Send Reset Link'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5"
          >
            <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {message && (
          <div
            role="status"
            className="mt-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-start gap-2.5"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 mt-1 shrink-0" />
            <span>{message}</span>
          </div>
        )}

        {complete && (
          <div className="mt-6">
            <Link
              href="/sign-in"
              className="w-full h-12 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2"
            >
              <span>Continue to Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between gap-3 text-[11px] font-mono text-slate-500">
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            {reset
              ? 'Resetting signs you out of all devices.'
              : 'Reset links expire after 30 minutes.'}
          </span>
          <Link href="/sign-in" className="text-blue-600 font-semibold hover:underline shrink-0">
            Sign in →
          </Link>
        </div>
      </AuthCard>
    </AuthShell>
  );
}
