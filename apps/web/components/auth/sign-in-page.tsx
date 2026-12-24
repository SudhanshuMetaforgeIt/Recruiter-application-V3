'use client';

import Link from 'next/link';
import { useRef, useState, useSyncExternalStore, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck, Users, X } from 'lucide-react';
import { authRequest } from './api';
import { AuthCard, AuthIconTile, AuthShell } from './auth-shell';

const subscribeHydration = () => () => {};
const hydrated = () => true;
const serverHydrated = () => false;

const INPUT_BASE =
  'w-full h-12 sm:h-13 pl-11 pr-4 text-sm font-medium text-slate-900 bg-slate-50/70 border rounded-xl placeholder:text-slate-400 outline-none transition-all';
const INPUT_OK =
  'border-slate-300 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10';
const INPUT_ERR =
  'border-rose-400 bg-rose-50/50 focus:border-rose-500 focus:ring-4 focus:ring-rose-500/10';

export function SignInPage() {
  const helpDialog = useRef<HTMLDialogElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const ready = useSyncExternalStore(subscribeHydration, hydrated, serverHydrated);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [notice, setNotice] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !ready) return;
    const email = emailInput.current?.value.trim() ?? '';
    const password = passwordInput.current?.value ?? '';
    const nextErrors = {
      ...(!email
        ? { email: 'Enter your work email.' }
        : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
          ? { email: 'Enter a valid email address.' }
          : {}),
      ...(!password ? { password: 'Enter your password.' } : {}),
    };
    setErrors(nextErrors);
    setNotice('');
    if (nextErrors.email) {
      emailInput.current?.focus();
      return;
    }
    if (nextErrors.password) {
      passwordInput.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const result = await authRequest('login', { email, password });
      window.location.replace(result.redirectTo ?? '/workspace');
    } catch (failure) {
      setNotice(
        failure instanceof Error
          ? failure.message
          : 'Sign-in could not be completed. Please try again.'
      );
      if (passwordInput.current) passwordInput.current.value = '';
      setShowPassword(false);
      setBusy(false);
    }
  }

  return (
    <AuthShell
      wide
      backHref="/"
      backLabel="Back to home"
      eyebrow="Secure Workspace Access"
      headline={
        <>
          Sign in to your
          <br />
          <span className="bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
            recruitment command centre.
          </span>
        </>
      }
      description="One sign-in for requirements, candidates, submissions, interviews and recruiter performance — scoped to your role the moment you land."
      bullets={[
        'Role-based access for Super Admin, Admin, Team Lead, Recruiter, and Dev Team',
        'Protected opaque session cookies scoped to your organization',
        'Every action captured in the platform audit trail',
      ]}
    >
      <AuthCard>
        <div className="flex items-center justify-between mb-5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 text-blue-700 text-[11px] font-bold font-mono tracking-wide border border-blue-200/70">
            <ShieldCheck className="w-3.5 h-3.5" />
            MRAP Console
          </div>
          <span className="text-[11px] font-mono text-slate-400">Password Auth</span>
        </div>

        <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight mb-1.5">
          Sign In
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mb-6 leading-relaxed">
          Enter your work email and password. Access is granted based on your assigned role.
        </p>

        <form id="sign-in-form" onSubmit={submit} noValidate className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-700"
            >
              Work Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={emailInput}
                id="email"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="you@company.com"
                required
                maxLength={254}
                disabled={busy}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                onInput={() => {
                  setErrors(prev => ({ ...prev, email: undefined }));
                  setNotice('');
                }}
                className={`${INPUT_BASE} ${errors.email ? INPUT_ERR : INPUT_OK}`}
              />
            </div>
            {errors.email && (
              <p id="email-error" className="text-xs font-mono text-rose-500">
                {errors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="password"
                className="block text-xs font-mono font-bold uppercase tracking-wider text-slate-700"
              >
                Account Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-blue-600 font-semibold hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={passwordInput}
                id="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                disabled={busy}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
                onInput={() => {
                  setErrors(prev => ({ ...prev, password: undefined }));
                  setNotice('');
                }}
                className={`${INPUT_BASE} pr-12 ${errors.password ? INPUT_ERR : INPUT_OK}`}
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
            {errors.password && (
              <p id="password-error" className="text-xs font-mono text-rose-500">
                {errors.password}
              </p>
            )}
          </div>

          <div role="status" aria-live="polite">
            {notice && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-start gap-2.5">
                <span className="w-2 h-2 rounded-full bg-rose-500 mt-1 shrink-0" />
                <span>{notice}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-500 pt-0.5">
            <ShieldCheck className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span>Access is managed by your organization.</span>
          </div>

          <button
            type="submit"
            disabled={!ready || busy}
            className="w-full h-12 sm:h-13 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 disabled:cursor-wait active:scale-[0.99] text-white text-sm font-semibold rounded-xl shadow-lg shadow-blue-600/25 transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {busy ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating &amp; loading workspace…</span>
              </>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-200/80">
          <p className="text-center text-xs text-slate-500">
            Don&apos;t have workspace access?{' '}
            <button
              type="button"
              onClick={() => helpDialog.current?.showModal()}
              className="text-blue-600 font-semibold hover:underline cursor-pointer"
            >
              Request an account →
            </button>
          </p>
        </div>
      </AuthCard>

      <dialog
        ref={helpDialog}
        aria-labelledby="help-title"
        onClick={event => {
          if (event.target === event.currentTarget) helpDialog.current?.close();
        }}
        className="m-auto p-0 bg-transparent backdrop:bg-slate-900/60 backdrop:backdrop-blur-xs max-w-md w-[calc(100%-2rem)]"
      >
        <div className="relative bg-white border border-slate-200/90 rounded-3xl p-7 sm:p-8 shadow-2xl">
          <button
            type="button"
            aria-label="Close dialog"
            onClick={() => helpDialog.current?.close()}
            className="absolute right-4 top-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <AuthIconTile icon={Users} tone="blue" />
          <h2 id="help-title" className="text-xl font-bold text-slate-900 tracking-tight mb-2">
            Your team is the starting point.
          </h2>
          <p className="text-sm text-slate-500 leading-relaxed mb-6">
            Ask your team lead or organization administrator to provision your account and assign your workspace role.
          </p>
          <button
            type="button"
            onClick={() => helpDialog.current?.close()}
            className="w-full h-11 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <span>Back to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </dialog>
    </AuthShell>
  );
}
