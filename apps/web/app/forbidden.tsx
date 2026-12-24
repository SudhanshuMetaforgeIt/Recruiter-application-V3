import Link from 'next/link';
import { ShieldAlert, ArrowLeft } from 'lucide-react';

export default function Forbidden() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center p-6 bg-[#F5F7FA]">
      <main className="w-full max-w-md bg-white border border-[#E4E8EF] rounded-3xl p-8 shadow-2xl shadow-slate-900/5 text-center space-y-5">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-[#D97706] flex items-center justify-center">
          <ShieldAlert className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <span className="inline-block px-3 py-1 rounded-full bg-[#F4EFFE] border border-[#E9D8FD] text-[#6B3BF6] text-[11px] font-bold uppercase tracking-wider">
            MRAP · Restricted Workspace
          </span>
          <h1 className="text-2xl font-bold text-[#111827] tracking-tight">
            Super Admin access required
          </h1>
          <p className="text-sm text-[#6B7280] leading-relaxed">
            Your current session cannot access this area. Sign in through your organization&apos;s authentication flow with an authorized account.
          </p>
        </div>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 w-full h-11 px-5 rounded-xl bg-[#6B3BF6] hover:bg-[#5833E0] text-white text-sm font-semibold shadow-md shadow-[#6B3BF6]/20 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Return to the application
        </Link>
      </main>
    </div>
  );
}
