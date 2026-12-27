import { ArrowRight, Check, Copy, Database, Filter, GitBranch, Layers, RefreshCw, Terminal } from 'lucide-react';
import { useState } from 'react';
import { BIN_META, TRAINING_SPECS_TABLE4 } from '../data/paperData';

const PIPELINE_STEPS = [
  {
    icon: Database,
    step: '01',
    title: 'Sumber Data Gabungan',
    desc: 'Kaggle Garbage (15.515 citra produk) + RealWaste TPA (4.752 citra nyata) + foto koreksi pengguna.',
  },
  {
    icon: Filter,
    step: '02',
    title: 'Pembersihan & Anti-Bocor',
    desc: 'Konversi RGB, deduplikasi MD5 (buang 22 duplikat & 3 konflik label), pHash 64-bit (Hamming ≤ 4) Union-Find.',
  },
  {
    icon: GitBranch,
    step: '03',
    title: 'Pemetaan & Split 70/10/20',
    desc: '9 kelas material → 4 tempat sampah, batas 2.000/kelas prioritas RealWaste, Stratified Group K-Fold.',
  },
  {
    icon: Layers,
    step: '04',
    title: 'EfficientNet-B0 2 Tahap',
    desc: '2 epoch fitur beku (lr 10⁻³) + 10 epoch fine-tune penuh (lr 2×10⁻⁴), AdamW One-Cycle, sqrt class weight.',
  },
  {
    icon: RefreshCw,
    step: '05',
    title: 'Inferensi TTA + Loop Koreksi',
    desc: 'Rata-rata citra asli & cermin, ambang keyakinan 50% ("belum yakin"), koreksi masuk ke pelatihan ulang.',
  },
];

const REPRO_COMMANDS = `# 1. Jalankan pipeline pembersihan (MD5 + pHash + StratifiedGroupKFold)
python ml/dataset_pipeline.py

# 2. Latih EfficientNet-B0 dua tahap (S2) & evaluasi TTA
python ml/train.py

# 3. Ekspor ke ONNX untuk inferensi web lokal + jalankan demo Gradio
python ml/export_onnx.py
python ml/gradio_app.py`;

export function ArchitectureSection() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    void navigator.clipboard.writeText(REPRO_COMMANDS);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section id="arsitektur" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <div>
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#15803D]">
          03 · Arsitektur &amp; Reproduksibilitas
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141E19] sm:text-3xl">
          Alur Sistem Tertutup &amp; Pemetaan 9 Kelas → 4 Tempat Sampah
        </h2>
        <p className="mt-1.5 max-w-2xl text-sm text-[#4A5A52]">
          Seluruh alur dari Gambar 1 dan pengaturan pelatihan Tabel 4 diimplementasikan secara identik
          di repositori GitHub ini — baik untuk demo web ONNX maupun pipeline Python/PyTorch &amp; Gradio.
        </p>
      </div>

      {/* Closed-loop Pipeline Diagram (Gambar 1) */}
      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {PIPELINE_STEPS.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div
              key={s.step}
              className="relative flex flex-col justify-between rounded-2xl border border-[#141E19]/10 bg-white p-4 shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-[#15803D]">
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <span className="font-mono text-xs font-bold text-[#8A9890]">{s.step}</span>
                </div>
                <h3 className="mt-3 text-sm font-bold text-[#141E19]">{s.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#526058]">{s.desc}</p>
              </div>
              {idx < PIPELINE_STEPS.length - 1 && (
                <ArrowRight className="pointer-events-none absolute -right-3 top-1/2 z-10 hidden h-5 w-5 -translate-y-1/2 rounded-full border border-[#141E19]/12 bg-[#F6F5F0] p-0.5 text-[#15803D] lg:block" />
              )}
            </div>
          );
        })}
      </div>

      {/* Feedback loop callout */}
      <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-dashed border-amber-400/70 bg-amber-50/70 px-4 py-2 text-center text-xs font-semibold text-amber-950">
        <RefreshCw className="h-3.5 w-3.5 text-amber-700" />
        <span>
          Loop Berkelanjutan (Gambar 1): koreksi pengguna dari aplikasi web otomatis masuk kembali ke
          data latih pada siklus pelatihan berikutnya.
        </span>
      </div>

      {/* 4-Bin Mapping Grid */}
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {(['organik', 'anorganik', 'B3', 'residu'] as const).map((binKey) => {
          const bin = BIN_META[binKey];
          return (
            <div
              key={binKey}
              className={`rounded-2xl border p-4 ${bin.bgClass} ${bin.borderClass}`}
            >
              <div className="flex items-center justify-between">
                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${bin.badgeClass}`}>
                  Tong {bin.colorName}
                </span>
                <span className="font-mono text-[11px] font-bold text-[#37463E]">
                  {bin.classes.length} kelas
                </span>
              </div>
              <h3 className={`mt-2.5 text-base font-extrabold ${bin.textClass}`}>{bin.shortLabel}</h3>
              <p className="mt-1 text-xs leading-relaxed text-[#37463E]">{bin.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {bin.classes.map((cls) => (
                  <span
                    key={cls}
                    className="rounded-md bg-white/85 px-2 py-0.5 font-mono text-[11px] font-semibold capitalize text-[#141E19] ring-1 ring-black/6"
                  >
                    {cls}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom 2 columns: Tabel 4 Hyperparameters + Reproducible CLI */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="overflow-hidden rounded-2xl border border-[#141E19]/10 bg-white lg:col-span-7">
          <div className="border-b border-[#141E19]/8 bg-[#FAFAF7] px-5 py-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
              Tabel 4 · Pengaturan Pelatihan EfficientNet-B0
            </h3>
          </div>
          <dl className="divide-y divide-[#141E19]/6 text-xs">
            {TRAINING_SPECS_TABLE4.map((spec) => (
              <div key={spec.key} className="grid gap-1 px-5 py-3 sm:grid-cols-12 sm:gap-4">
                <dt className="font-bold text-[#141E19] sm:col-span-4">{spec.key}</dt>
                <dd className="text-[#415048] sm:col-span-8">{spec.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#141E19]/15 bg-[#121B16] text-[#E6ECE8] lg:col-span-5">
          <div>
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-emerald-300">
                <Terminal className="h-3.5 w-3.5" />
                Reproduksi Pipeline ML (ml/)
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2 py-1 text-[11px] font-semibold text-white/85 transition hover:bg-white/10"
              >
                {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                {copied ? 'Disalin' : 'Salin'}
              </button>
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-[#D7E4DC]">
              <code>{REPRO_COMMANDS}</code>
            </pre>
          </div>
          <div className="border-t border-white/10 bg-white/4 px-4 py-3 text-[11px] text-[#A4B5AC]">
            Termasuk skrip lengkap PyTorch CUDA/MPS, verifikasi paritas numerik ONNX, serta aplikasi{' '}
            <code className="text-emerald-300">ml/gradio_app.py</code> persis seperti Bagian 4 paper.
          </div>
        </div>
      </div>
    </section>
  );
}
