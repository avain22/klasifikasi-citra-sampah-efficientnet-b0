import { Award, ExternalLink, FileText, Recycle } from 'lucide-react';
import { PAPER_META } from '../data/paperData';

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#141E19]/10 bg-[#F6F5F0]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <a href="#beranda" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#14532D] text-[#DCFCE7] shadow-sm">
            <Recycle className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-sm font-bold tracking-tight text-[#141E19]">
              PilahSampah<span className="text-[#15803D]">AI</span>
            </span>
            <span className="hidden text-[11px] font-medium text-[#526058] sm:block">
              EfficientNet-B0 · Kelompok 14 DSIS
            </span>
          </div>
        </a>

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {[
            { href: '#demo', label: 'Demo Klasifikasi' },
            { href: '#riset', label: 'Hasil Riset' },
            { href: '#arsitektur', label: 'Arsitektur & Data' },
            { href: '#tim', label: 'Tim & Paper' },
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-[#37463E] transition hover:bg-[#141E19]/6 hover:text-[#141E19]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 rounded-full border border-amber-300/80 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 lg:inline-flex">
            <Award className="h-3.5 w-3.5 text-amber-600" />
            Juara 1 FORTRAN 2026
          </span>
          <a
            href={PAPER_META.paperPdfUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#141E19]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#141E19] shadow-xs transition hover:border-[#141E19]/30 hover:bg-[#FAFAF7]"
          >
            <FileText className="h-3.5 w-3.5 text-[#15803D]" />
            <span>Paper PDF</span>
            <ExternalLink className="h-3 w-3 opacity-60" />
          </a>
        </div>
      </div>
    </header>
  );
}
