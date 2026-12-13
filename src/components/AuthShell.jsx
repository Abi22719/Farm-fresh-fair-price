import { Link } from 'react-router-dom';
import { Sprout, ShieldCheck } from 'lucide-react';
import BackButton from './BackButton';

export default function AuthShell({ badge, title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#F6FAF7] flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-[#E5EFE8] px-4 sm:px-8 py-4">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="w-9 h-9 rounded-xl bg-[#1B4332] text-white flex items-center justify-center group-hover:bg-[#143627] transition-colors">
              <Sprout className="w-5 h-5 text-[#95D5B2]" />
            </span>
            <div className="leading-tight">
              <span className="block font-display font-bold text-base text-[#143627]">
                Farm Fresh
              </span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2D6A4F]">
                Fair Price
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="text-xs sm:text-sm font-semibold text-[#1B4332] hover:underline"
          >
            Marketplace Home
          </Link>
        </div>
      </header>

      {/* Main Layout */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8 sm:py-12">
        <div className="max-w-5xl w-full mb-4 flex items-center justify-start">
          <BackButton fallbackPath="/" />
        </div>
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 bg-white rounded-2xl shadow-sm border border-[#D9E5DD] overflow-hidden">
          {/* Left Editorial Forest Green Panel */}
          <div className="lg:col-span-5 bg-[#143627] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
            <div
              className="absolute inset-0 opacity-20 bg-cover bg-center"
              style={{ backgroundImage: "url('/images/hero-farm.jpg')" }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(170deg, rgba(20,54,39,0.94) 0%, rgba(11,34,24,0.97) 100%)',
              }}
            />

            <div className="relative z-10">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[#95D5B2] text-xs font-bold uppercase tracking-wider mb-5">
                <ShieldCheck className="w-3.5 h-3.5" />
                {badge}
              </span>
              <h1 className="font-display font-bold text-2xl sm:text-3xl tracking-tight text-white leading-snug">
                {title}
              </h1>
              <p className="text-sm text-[#D8F3DC]/90 leading-relaxed mt-3">
                {subtitle}
              </p>
            </div>

            <div className="relative z-10 mt-10 pt-6 border-t border-white/15 space-y-3 text-xs text-[#CBE6D3]">
              <div className="flex items-center justify-between">
                <span>Settlement Transparency</span>
                <strong className="text-white">Itemized Payout Ledger</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Authentication Security</span>
                <strong className="text-white">bcrypt + JWT Protected</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Harvest Window</span>
                <strong className="text-white">&lt; 18h Field to Door</strong>
              </div>
            </div>
          </div>

          {/* Right Form Container */}
          <div className="lg:col-span-7 p-6 sm:p-10">{children}</div>
        </div>
      </main>
    </div>
  );
}
