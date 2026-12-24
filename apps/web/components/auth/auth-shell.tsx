'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { useEffect } from 'react';
import { ArrowLeft, CheckCircle2, ShieldCheck, Sparkles, type LucideIcon } from 'lucide-react';

interface AuthShellProps {
  eyebrow?: string;
  headline: ReactNode;
  description: string;
  bullets?: string[];
  backHref?: string;
  backLabel?: string;
  wide?: boolean;
  children: ReactNode;
}

export function AuthShell({
  eyebrow,
  headline,
  description,
  bullets = [],
  backHref = '/',
  backLabel = 'Back to home',
  wide = false,
  children,
}: AuthShellProps) {
  const shellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-auth="panel"]', {
          x: -24,
          opacity: 0,
          duration: 0.55,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
        gsap.from('[data-auth="form"]', {
          y: 18,
          opacity: 0,
          duration: 0.5,
          delay: 0.1,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
        });
      }, shellRef);
      return () => ctx.revert();
    });
    return () => media.revert();
  }, []);

  return (
    <div ref={shellRef} className="min-h-dvh lg:h-dvh lg:max-h-dvh lg:overflow-hidden flex bg-slate-50 font-sans">
      {/* Left panel — deep navy product showcase */}
      <aside
        data-auth="panel"
        aria-label="MetaForge recruitment intelligence"
        className="hidden lg:flex lg:w-[460px] xl:w-[500px] 2xl:w-[540px] flex-shrink-0 bg-[#0B1021] flex-col relative overflow-hidden min-h-0 text-white border-r border-slate-800/80"
      >
        {/* 40px blue grid */}
        <div
          className="absolute inset-0 opacity-[0.12] pointer-events-none"
          style={{
            backgroundImage:
              'linear-gradient(#3B82F6 1px, transparent 1px), linear-gradient(90deg, #3B82F6 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
        {/* Ambient glows */}
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-blue-600/25 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[420px] h-[420px] bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col justify-between h-full min-h-0 px-8 xl:px-10 py-6 xl:py-8 overflow-y-auto sidebar-scroll">
          <div>
            <Link
              href={backHref}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 hover:text-white text-xs font-mono transition-all mb-6 border border-white/10"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              {backLabel}
            </Link>

            <div className="flex items-center gap-3">
              <div>
                <Image
                  src="/metaforge-white-logo.png"
                  alt="MetaForge"
                  width={168}
                  height={38}
                  priority
                  className="h-9 w-auto object-contain object-left mix-blend-screen"
                />
                <p className="text-[9px] text-slate-400 font-mono tracking-widest mt-1.5 uppercase font-semibold">
                  Recruiter Intelligence Platform
                </p>
              </div>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center py-6">
            {eyebrow && (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-300 text-[11px] font-mono font-medium mb-4 w-max shadow-xs">
                <Sparkles className="w-3 h-3 text-blue-400" />
                <span>{eyebrow}</span>
              </div>
            )}

            <h1 className="text-2xl xl:text-3xl font-extrabold text-white leading-snug mb-3 tracking-tight">
              {headline}
            </h1>

            <p className="text-slate-300 text-xs xl:text-sm leading-relaxed max-w-md">
              {description}
            </p>

            {bullets.length > 0 && (
              <div className="mt-6 space-y-2.5">
                {bullets.map(item => (
                  <div key={item} className="flex items-start gap-2.5 text-xs text-slate-300 font-medium">
                    <div className="w-4 h-4 rounded-full bg-blue-500/15 border border-blue-500/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle2 className="w-3 h-3 text-blue-400" />
                    </div>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-slate-400 text-[11px] font-mono pt-3 border-t border-slate-800/60 mt-2">
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Enterprise Secured
            </span>
            <span>MRAP v3 Console</span>
          </div>
        </div>
      </aside>

      {/* Right panel — form column */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center p-4 sm:p-6 lg:p-8 bg-slate-50 relative overflow-y-auto">
        <div
          data-auth="form"
          className={`w-full my-auto ${wide ? 'max-w-lg xl:max-w-xl' : 'max-w-md xl:max-w-lg'}`}
        >
          {/* Mobile brand header */}
          <div className="flex items-center gap-3 mb-5 lg:hidden">
            <Image
              src="/metaforge-logo.png"
              alt="MetaForge"
              width={144}
              height={34}
              priority
              className="h-8 w-auto object-contain"
            />
            <div className="border-l border-slate-200 pl-3">
              <p className="text-[10px] font-mono text-slate-500 uppercase tracking-wider font-bold">
                Recruiter Intelligence Platform
              </p>
            </div>
          </div>

          <Link
            href={backHref}
            className="lg:hidden inline-flex items-center gap-2 text-xs font-mono text-slate-600 hover:text-slate-900 mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            {backLabel}
          </Link>

          {children}

          <footer className="mt-5 flex items-center justify-between text-[11px] font-mono text-slate-400 px-1">
            <span>© 2026 MetaForge</span>
            <span className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
              Recruiter Intelligence Platform
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export function AuthCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`bg-white border border-slate-200/90 rounded-3xl p-7 sm:p-10 lg:p-11 shadow-2xl shadow-slate-900/5 ${className}`}
    >
      {children}
    </div>
  );
}

export function AuthIconTile({
  icon: Icon,
  tone = 'blue',
}: {
  icon: LucideIcon;
  tone?: 'blue' | 'amber' | 'emerald' | 'indigo';
}) {
  const tones: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200 text-blue-600',
    amber: 'bg-amber-50 border-amber-200 text-amber-600',
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-600',
    indigo: 'bg-indigo-50 border-indigo-200 text-indigo-600',
  };
  return (
    <div className={`w-14 h-14 rounded-2xl border flex items-center justify-center mb-5 ${tones[tone]}`}>
      <Icon className="w-7 h-7" />
    </div>
  );
}
