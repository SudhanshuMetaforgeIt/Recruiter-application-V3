"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { gsap } from "gsap";
import { ArrowLeft, ArrowRight, ArrowUpRight, BriefcaseBusiness, Check, Eye, EyeOff, Fingerprint, LockKeyhole, Mail, Network, ShieldCheck, Sparkles, Users, X } from "lucide-react";
import styles from "./sign-in-page.module.css";
import { authRequest } from "./api";

const subscribeHydration = () => () => {};
const hydrated = () => true;
const serverHydrated = () => false;

export function SignInPage() {
  const root = useRef<HTMLDivElement>(null);
  const helpDialog = useRef<HTMLDialogElement>(null);
  const emailInput = useRef<HTMLInputElement>(null);
  const passwordInput = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const ready = useSyncExternalStore(subscribeHydration, hydrated, serverHydrated);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const context = gsap.context(() => {
        gsap.from("[data-enter]", { y: 20, opacity: 0, duration: .8, stagger: .08, ease: "power3.out", clearProps: "all" });
        gsap.utils.toArray<HTMLElement>("[data-float]").forEach((element, index) => gsap.to(element, { y: index % 2 ? 7 : -7, duration: 3 + index * .4, repeat: -1, yoyo: true, ease: "sine.inOut" }));
        gsap.to("[data-flow]", { strokeDashoffset: -100, duration: 9, repeat: -1, ease: "none" });
      }, root);
      return () => context.revert();
    });
    return () => media.revert();
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !ready) return;
    const email = emailInput.current?.value.trim() ?? "";
    const password = passwordInput.current?.value ?? "";
    const nextErrors = {
      ...(!email ? { email: "Enter your work email." } : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? { email: "Enter a valid email address." } : {}),
      ...(!password ? { password: "Enter your password." } : {}),
    };
    setErrors(nextErrors);
    setNotice("");
    if (nextErrors.email) { emailInput.current?.focus(); return; }
    if (nextErrors.password) { passwordInput.current?.focus(); return; }
    setBusy(true);
    try {
      const result = await authRequest("login", { email, password });
      window.location.replace(result.redirectTo ?? "/workspace");
    } catch (failure) {
      setNotice(failure instanceof Error ? failure.message : "Sign-in could not be completed. Please try again.");
      if (passwordInput.current) passwordInput.current.value = "";
      setShowPassword(false);
      setBusy(false);
    }
  }

  function openHelp() {
    helpDialog.current?.showModal();
  }

  return <div ref={root} className={styles.page}>
    <a className={styles.skipLink} href="#sign-in-form">Skip to sign-in form</a>
    <aside className={styles.story} aria-label="MetaForge recruitment intelligence">
      <Link href="/" className={styles.brand} aria-label="MetaForge home"><Image src="/metaforge-logo.png" alt="MetaForge" width={176} height={40} priority /><span>RECRUITER INTELLIGENCE</span></Link>
      <div className={styles.storyContent}>
        <span className={styles.eyebrow} data-enter><Sparkles size={14} /> YOUR PEOPLE. YOUR POSSIBILITIES.</span>
        <h1 data-enter>Great people.<br />Smarter connections.<br /><span>Welcome back.</span></h1>
        <p data-enter>Your next great hire starts here. Bring your people, pipelines, and intelligence back into focus.</p>
        <div className={styles.visual} aria-hidden="true" data-enter>
          <svg viewBox="0 0 480 280" fill="none"><ellipse cx="240" cy="140" rx="174" ry="106" stroke="#d8cce9" strokeDasharray="3 7" /><ellipse cx="240" cy="140" rx="116" ry="71" stroke="#e0d6ec" /><path data-flow d="M66 86 Q240 45 240 140 T417 203 M99 214 Q120 140 240 140 T395 69" stroke="#b4a0d2" strokeDasharray="5 7" /></svg>
          <div className={styles.engine}><Network size={39} strokeWidth={1.3} /><Image src="/metaforge-white-logo.png" alt="" width={82} height={28} /><span>CONNECTED BY INTELLIGENCE</span></div>
          <div className={`${styles.node} ${styles.people}`} data-float><span className={styles.nodeIcon}><Users size={17} /></span><div>Your people<small>One shared workspace</small></div><Check size={13} /></div>
          <div className={`${styles.node} ${styles.pipeline}`} data-float><span className={styles.nodeIcon}><BriefcaseBusiness size={17} /></span><div>Your pipeline<small>Every step connected</small></div><span className={styles.liveDot} /></div>
          <div className={styles.intelligence} data-float><Sparkles size={14} /> A little less busywork. A lot more possibility.</div>
        </div>
        <div className={styles.storyFootnote}><ShieldCheck size={17} /><span>Human centered. Enterprise governed.</span></div>
      </div>
      <div className={styles.storyBottom}><span>RECRUITMENT, WITH PURPOSE.</span><span>MRAP / V3</span></div>
    </aside>

    <main className={styles.main}>
      <div className={styles.topBar}><Link href="/"><ArrowLeft size={14} /> Back to the platform</Link><span>WORKSPACE ACCESS</span></div>
      <div className={styles.formWrap}>
        <div className={styles.formHeading} data-enter><span className={styles.welcomeIcon}><Fingerprint size={27} strokeWidth={1.4} /></span><span className={styles.eyebrow}>YOUR WORKSPACE IS WAITING</span><h2>Good to see you again.</h2><p>Sign in to your MetaForge workspace.</p></div>
        <form id="sign-in-form" onSubmit={submit} noValidate className={styles.form} data-enter>
          <div className={styles.field}><label htmlFor="email">Work email</label><div className={`${styles.inputWrap} ${errors.email ? styles.invalid : ""}`}><Mail size={17} /><input ref={emailInput} id="email" type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder="you@company.com" required maxLength={254} aria-invalid={Boolean(errors.email)} aria-describedby={errors.email ? "email-error" : undefined} onInput={() => { setErrors(previous => ({ ...previous, email: undefined })); setNotice(""); }} /></div>{errors.email && <p id="email-error" className={styles.error}>{errors.email}</p>}</div>
          <div className={styles.field}><div className={styles.labelRow}><label htmlFor="password">Password</label><Link href="/forgot-password">Forgot password?</Link></div><div className={`${styles.inputWrap} ${errors.password ? styles.invalid : ""}`}><LockKeyhole size={17} /><input ref={passwordInput} id="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" required aria-invalid={Boolean(errors.password)} aria-describedby={errors.password ? "password-error" : undefined} onInput={() => { setErrors(previous => ({ ...previous, password: undefined })); setNotice(""); }} /><button className={styles.eyeButton} type="button" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div>{errors.password && <p id="password-error" className={styles.error}>{errors.password}</p>}</div>
          <div className={styles.sessionNote}><ShieldCheck size={14} /> Access is managed by your organization.</div>
          <button type="submit" disabled={!ready || busy} className={styles.submit}>{busy ? "Signing in…" : "Sign in to your workspace"} <ArrowRight size={17} /></button>
          <div role="status" aria-live="polite">{notice && <p className={styles.notice}>{notice}</p>}</div>
        </form>
        <div className={styles.accessPrompt} data-enter><span>New to your team’s workspace?</span><button onClick={() => openHelp()}>Request access <ArrowUpRight size={14} /></button></div>
        <div className={styles.previewNote}><span /> YOUR WORKSPACE. PROTECTED.<p>Sign in with your organization’s account.</p></div>
      </div>
      <footer className={styles.footer}><span>© 2026 MetaForge</span><span><ShieldCheck size={13} /> Recruiter Intelligence Platform</span></footer>
    </main>

    <dialog ref={helpDialog} className={styles.dialog} aria-labelledby="help-title" onClick={event => { if (event.target === event.currentTarget) helpDialog.current?.close(); }}><div className={styles.dialogInner}><button className={styles.closeDialog} aria-label="Close dialog" onClick={() => helpDialog.current?.close()}><X size={20} /></button><span className={styles.welcomeIcon}><Users /></span><h2 id="help-title">Your team is the starting point.</h2><p>Ask your team lead or administrator to provision your account and assign your workspace role.</p><button className={styles.submit} onClick={() => helpDialog.current?.close()}>Back to sign in <ArrowRight size={16} /></button></div></dialog>
  </div>;
}


