import { Award, Check, Copy, ExternalLink, FileText, GraduationCap, Users } from 'lucide-react';
import { useState } from 'react';
import { PAPER_META } from '../data/paperData';

export function TeamAndCitationSection() {
  const [copiedBib, setCopiedBib] = useState(false);

  const handleCopyBib = () => {
    void navigator.clipboard.writeText(PAPER_META.bibtex);
    setCopiedBib(true);
    setTimeout(() => setCopiedBib(false), 1800);
  };

  return (
    <section id="tim" className="border-t border-[#141E19]/10 bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left: Award + Team Roster */}
          <div className="lg:col-span-7">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#15803D]">
              04 · Tim Peneliti &amp; Prestasi
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141E19] sm:text-3xl">
              Kelompok 14 · Juara 1 FORTRAN 2026
            </h2>

            {/* Award Banner */}
            <div className="mt-5 flex items-start gap-3.5 rounded-2xl border border-amber-300/90 bg-amber-50/75 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500 text-white shadow-xs">
                <Award className="h-6 w-6" />
              </span>
              <div>
                <div className="text-sm font-extrabold text-amber-950">
                  Pemenang TOP 1 Mini Paper · Kaderisasi FORTRAN 2026 (Angkatan 25)
                </div>
                <p className="mt-0.5 text-xs leading-relaxed text-amber-900/90">
                  Bidang DSIS (Data Science &amp; Intelligent Systems) · Fakultas Informatika,
                  Universitas Telkom, Bandung. Terpilih sebagai karya terbaik dan penerima apresiasi
                  Company Visit FORTRAN 2026.
                </p>
              </div>
            </div>

            {/* Authors Grid */}
            <div className="mt-5">
              <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#37463E]">
                <Users className="h-3.5 w-3.5 text-[#15803D]" />
                Anggota Kelompok 14
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {PAPER_META.authors.map((author, i) => (
                  <div
                    key={author.email}
                    className={`rounded-xl border p-3 ${
                      author.highlight
                        ? 'border-emerald-300 bg-emerald-50/60'
                        : 'border-[#141E19]/10 bg-[#FAFAF7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#141E19]">{author.name}</span>
                      <span className="font-mono text-[10px] text-[#68776E]">#{i + 1}</span>
                    </div>
                    <div className="mt-0.5 truncate font-mono text-[10px] text-[#526058]">
                      {author.email}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mentor */}
            <div className="mt-4 flex items-center gap-3 rounded-xl border border-[#141E19]/10 bg-[#FAFAF7] p-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#14532D]/10 text-[#15803D]">
                <GraduationCap className="h-4.5 w-4.5" />
              </span>
              <div className="text-xs">
                <div className="font-bold text-[#141E19]">
                  Pembimbing: {PAPER_META.mentor.name}
                </div>
                <div className="text-[#526058]">{PAPER_META.mentor.affiliation}</div>
              </div>
            </div>
          </div>

          {/* Right: Paper Links & BibTeX */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-2xl border border-[#141E19]/12 bg-[#FAFAF7] p-5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                Publikasi &amp; Arsip Resmi
              </div>
              <p className="mt-2 text-sm font-bold leading-snug text-[#141E19]">
                {PAPER_META.title}
              </p>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <a
                  href={PAPER_META.paperPdfUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#166534]"
                >
                  <FileText className="h-3.5 w-3.5" />
                  Baca Paper Lengkap (PDF)
                  <ExternalLink className="h-3 w-3 opacity-80" />
                </a>
                <a
                  href={PAPER_META.archiveUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#141E19]/15 bg-white px-4 py-2 text-xs font-semibold text-[#141E19] transition hover:bg-[#F6F5F0]"
                >
                  Arsip FORTRAN 2026
                  <ExternalLink className="h-3 w-3 opacity-60" />
                </a>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-[#141E19]/12 bg-white">
              <div className="flex items-center justify-between border-b border-[#141E19]/8 bg-[#FAFAF7] px-4 py-2.5">
                <span className="font-mono text-xs font-bold text-[#37463E]">Sitasi BibTeX</span>
                <button
                  type="button"
                  onClick={handleCopyBib}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#141E19]/12 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#141E19] hover:bg-[#F6F5F0]"
                >
                  {copiedBib ? (
                    <Check className="h-3 w-3 text-emerald-700" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {copiedBib ? 'Tersalin' : 'Salin BibTeX'}
                </button>
              </div>
              <pre className="overflow-x-auto p-4 font-mono text-[10.5px] leading-relaxed text-[#37463E]">
                <code>{PAPER_META.bibtex}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
