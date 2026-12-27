import { ArrowDownRight, Award, Cpu, ExternalLink, Layers, Sparkles } from 'lucide-react';
import { PAPER_META } from '../data/paperData';

export function HeroSection() {
  return (
    <section id="beranda" className="paper-grid-bg relative border-b border-[#141E19]/10">
      <div className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14">
        {/* Award & Affiliation Strip */}
        <div className="mb-6 flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/70 bg-amber-100/80 px-3 py-1 text-xs font-bold tracking-wide text-amber-950 shadow-2xs">
            <Award className="h-3.5 w-3.5 text-amber-700" />
            JUARA 1 (TOP 1 MINI PAPER) · FORTRAN 2026
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#141E19]/12 bg-white/80 px-3 py-1 text-xs font-medium text-[#37463E]">
            {PAPER_META.cohort} · {PAPER_META.institution}
          </span>
        </div>

        {/* Headline + Summary */}
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <h1 className="text-3xl font-extrabold tracking-tight text-[#111A15] sm:text-5xl sm:leading-[1.12]">
              Klasifikasi Citra Sampah untuk Pemilahan{' '}
              <span className="text-[#15803D]">Organik</span>,{' '}
              <span className="text-[#B45309]">Anorganik</span>,{' '}
              <span className="text-[#B91C1C]">B3</span> &amp;{' '}
              <span className="text-[#334155]">Residu</span>
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#415048] sm:text-lg">
              Implementasi langsung sistem transfer learning{' '}
              <strong className="font-semibold text-[#141E19]">EfficientNet-B0</strong> dua tahap pada
              gabungan dataset <strong className="font-semibold text-[#141E19]">Kaggle + RealWaste</strong>{' '}
              yang mengatasi <em>domain gap</em> antara foto produk bersih dan foto sampah nyata — berjalan
              langsung di browser via ONNX Runtime Web dengan Test-Time Augmentation &amp; koreksi pengguna.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#demo"
                className="inline-flex items-center gap-2 rounded-xl bg-[#14532D] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#166534]"
              >
                <Sparkles className="h-4 w-4" />
                Coba Klasifikasi Langsung
                <ArrowDownRight className="h-4 w-4" />
              </a>
              <a
                href="#riset"
                className="inline-flex items-center gap-2 rounded-xl border border-[#141E19]/15 bg-white px-4 py-3 text-sm font-semibold text-[#141E19] transition hover:border-[#141E19]/30 hover:bg-[#FAFAF7]"
              >
                <Layers className="h-4 w-4 text-[#15803D]" />
                Eksplorasi Hasil Riset
              </a>
              <a
                href={PAPER_META.archiveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-[#37463E] underline decoration-[#141E19]/25 underline-offset-4 transition hover:text-[#141E19]"
              >
                Arsip FORTRAN 2026
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>

          {/* Right compact technical badge card */}
          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-[#141E19]/12 bg-white/95 p-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-[#141E19]/8 pb-2.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#15803D]">
                  <Cpu className="h-3.5 w-3.5" />
                  Spesifikasi Model S2
                </span>
                <span className="font-mono text-[11px] text-[#526058]">ONNX · 224×224</span>
              </div>
              <dl className="mt-3 space-y-2 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526058]">Backbone</dt>
                  <dd className="font-mono font-semibold text-[#141E19]">EfficientNet-B0 (5,3M)</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526058]">Dataset Bersih</dt>
                  <dd className="font-mono font-semibold text-[#141E19]">14.213 citra (anti-bocor)</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526058]">Pemetaan</dt>
                  <dd className="font-mono font-semibold text-[#141E19]">9 Material → 4 Tempat</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#526058]">Inferensi</dt>
                  <dd className="font-mono font-semibold text-[#141E19]">TTA (Asli + Cermin) · τ=50%</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* 4 Key Research Metrics (Paper S2) */}
        <div className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            {
              value: '98,5%',
              label: 'Akurasi 4 Tempat Sampah',
              sub: '97,4% khusus sampah nyata RealWaste',
              tone: 'border-emerald-200/90 bg-white',
              valTone: 'text-emerald-800',
            },
            {
              value: '95,7%',
              label: 'Akurasi 9 Kelas Material',
              sub: 'Macro-F1 95,6% (2.844 citra uji)',
              tone: 'border-[#141E19]/10 bg-white',
              valTone: 'text-[#141E19]',
            },
            {
              value: '+39,2 pts',
              label: 'Pemulihan Domain Gap',
              sub: 'RealWaste naik 54,5% → 93,8%',
              tone: 'border-amber-200/90 bg-white',
              valTone: 'text-amber-800',
            },
            {
              value: '2,8 pts',
              label: 'Selisih Antar Sumber',
              sub: 'Menyusut dari 42,3 pts (Kaggle 96,6%)',
              tone: 'border-[#141E19]/10 bg-white',
              valTone: 'text-[#141E19]',
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className={`rounded-2xl border p-4 shadow-2xs transition hover:shadow-sm ${kpi.tone}`}
            >
              <div className={`font-mono text-2xl font-bold tracking-tight tabular-nums sm:text-3xl ${kpi.valTone}`}>
                {kpi.value}
              </div>
              <div className="mt-1 text-xs font-bold text-[#141E19] sm:text-sm">{kpi.label}</div>
              <div className="mt-0.5 text-[11px] leading-snug text-[#526058]">{kpi.sub}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
