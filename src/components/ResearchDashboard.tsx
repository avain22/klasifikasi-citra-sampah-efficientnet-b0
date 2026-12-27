import { useState } from 'react';
import { BarChart3, Grid3X3, ShieldAlert, TrendingUp } from 'lucide-react';
import {
  AUDIT_TABLE2,
  BENCHMARK_TABLE5,
  BIN_META,
  CONFUSION_MATRIX_FIG5,
  DATASET_TABLE3,
  PER_CLASS_TABLE6,
  TRAINING_CURVE_FIG4,
} from '../data/paperData';
import { CLASS_TO_BIN, WASTE_CLASSES } from '../lib/wasteModel';

type ResearchTab = 'domain-gap' | 'confusion' | 'per-class' | 'audit';

export function ResearchDashboard() {
  const [activeTab, setActiveTab] = useState<ResearchTab>('domain-gap');
  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>({
    row: 6,
    col: 1,
  });

  const tabs: { id: ResearchTab; label: string; icon: typeof BarChart3 }[] = [
    { id: 'domain-gap', label: 'Domain Gap (Tabel 5)', icon: BarChart3 },
    { id: 'confusion', label: 'Confusion Matrix 9×9', icon: Grid3X3 },
    { id: 'per-class', label: 'Per Kelas & Kurva Latih', icon: TrendingUp },
    { id: 'audit', label: 'Audit Data & Shortcut', icon: ShieldAlert },
  ];

  const hoveredInfo = (() => {
    if (!hoveredCell) return null;
    const { row, col } = hoveredCell;
    const count = CONFUSION_MATRIX_FIG5[row][col];
    const rowSum = CONFUSION_MATRIX_FIG5[row].reduce((a, b) => a + b, 0);
    const pct = (count / rowSum) * 100;
    const trueCls = WASTE_CLASSES[row];
    const predCls = WASTE_CLASSES[col];
    const sameBin = CLASS_TO_BIN[trueCls] === CLASS_TO_BIN[predCls];
    return { trueCls, predCls, count, rowSum, pct, isDiag: row === col, sameBin };
  })();

  // SVG Training Curve Geometry (Gambar 4)
  const lossPath = (key: 'trainLoss' | 'valLoss') =>
    TRAINING_CURVE_FIG4.map((d, i) => {
      const x = 36 + (i / (TRAINING_CURVE_FIG4.length - 1)) * 260;
      const y = 140 - ((d[key] - 0.5) / 1.05) * 116;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

  const accPath = (key: 'trainAcc' | 'valAcc' | 'valMacroF1') =>
    TRAINING_CURVE_FIG4.map((d, i) => {
      const x = 36 + (i / (TRAINING_CURVE_FIG4.length - 1)) * 260;
      const y = 140 - ((d[key] - 55) / 47) * 116;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

  // Vertical dashed divider at epoch 2.5 (boundary between Stage 1 frozen and Stage 2 full fine-tune)
  const stage2DividerX = 36 + (1.5 / (TRAINING_CURVE_FIG4.length - 1)) * 260;

  return (
    <section id="riset" className="border-y border-[#141E19]/10 bg-white py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#15803D]">
              02 · Evaluasi &amp; Temuan Ilmiah
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141E19] sm:text-3xl">
              Visualisasi Interaktif Hasil Paper
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[#4A5A52]">
              Seluruh metrik, tabel perbandingan skenario S1 vs S2, confusion matrix 2.844 citra uji,
              serta audit kualitas data dan uji <em>shortcut learning</em> dari mini paper Kelompok 14.
            </p>
          </div>

          {/* Segmented Tabs */}
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-[#141E19]/10 bg-[#F6F5F0] p-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-white text-[#141E19] shadow-2xs ring-1 ring-black/6'
                      : 'text-[#526058] hover:text-[#141E19]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: DOMAIN GAP & BENCHMARK (TABEL 5 + GAMBAR 3) */}
        {activeTab === 'domain-gap' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Grouped Bar Chart (Gambar 3) */}
            <div className="rounded-2xl border border-[#141E19]/10 bg-[#FAFAF7] p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#141E19]">
                    Gambar 3 · Akurasi 9 Kelas per Sumber Data (Kaggle vs RealWaste)
                  </h3>
                  <p className="text-xs text-[#526058]">
                    Perbandingan adil antar konfigurasi pada foto produk bersih vs foto sampah nyata TPA.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#526058]">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#9CA8A1]" /> Uji Kaggle
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#141E19]">
                    <span className="h-2.5 w-2.5 rounded-xs bg-[#14532D]" /> Uji RealWaste (Nyata)
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-5">
                {BENCHMARK_TABLE5.map((cfg) => {
                  const gap = Number((cfg.accKaggle - cfg.accRealWaste).toFixed(1));
                  return (
                    <div
                      key={cfg.id}
                      className={`rounded-xl border p-3.5 ${
                        cfg.highlight
                          ? 'border-emerald-300 bg-emerald-50/60'
                          : 'border-[#141E19]/8 bg-white'
                      }`}
                    >
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#141E19]">{cfg.name}</span>
                          {cfg.highlight && (
                            <span className="rounded-full bg-emerald-700 px-2 py-0.5 text-[10px] font-bold text-white">
                              Model Akhir
                            </span>
                          )}
                        </div>
                        <span
                          className={`font-mono text-[11px] font-bold ${
                            gap > 20 ? 'text-red-700' : 'text-emerald-800'
                          }`}
                        >
                          Selisih domain: {gap.toFixed(1)} pts
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2.5">
                          <span className="w-24 shrink-0 text-[11px] font-medium text-[#526058]">
                            Uji Kaggle
                          </span>
                          <div className="h-3.5 flex-1 overflow-hidden rounded-md bg-[#ECEAE2]">
                            <div
                              className="h-full rounded-md bg-[#9CA8A1]"
                              style={{ width: `${cfg.accKaggle}%` }}
                            />
                          </div>
                          <span className="w-12 text-right font-mono text-xs font-bold tabular-nums text-[#37463E]">
                            {cfg.accKaggle.toFixed(1)}%
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <span className="w-24 shrink-0 text-[11px] font-semibold text-[#141E19]">
                            Uji RealWaste
                          </span>
                          <div className="h-3.5 flex-1 overflow-hidden rounded-md bg-[#ECEAE2]">
                            <div
                              className={`h-full rounded-md ${
                                cfg.highlight ? 'bg-[#15803D]' : 'bg-[#1E2E26]'
                              }`}
                              style={{ width: `${cfg.accRealWaste}%` }}
                            />
                          </div>
                          <span className="w-12 text-right font-mono text-xs font-bold tabular-nums text-[#141E19]">
                            {cfg.accRealWaste.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      <p className="mt-2 text-[11px] text-[#526058]">{cfg.note}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Table 5 Summary + Threshold Trade-off */}
            <div className="space-y-4 lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-[#141E19]/10 bg-white">
                <div className="border-b border-[#141E19]/8 bg-[#FAFAF7] px-4 py-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                    Tabel 5 · Ringkasan Evaluasi Uji (%)
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#141E19]/8 text-[10px] font-bold uppercase text-[#526058]">
                        <th className="px-3 py-2.5">Konfigurasi</th>
                        <th className="px-2 py-2.5 text-right">9 Kelas</th>
                        <th className="px-2 py-2.5 text-right">Macro-F1</th>
                        <th className="px-3 py-2.5 text-right">4 Tempat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#141E19]/6 font-mono tabular-nums">
                      {BENCHMARK_TABLE5.map((row) => (
                        <tr
                          key={row.id}
                          className={row.highlight ? 'bg-emerald-50/70 font-bold' : ''}
                        >
                          <td className="px-3 py-2.5 font-sans font-semibold text-[#141E19]">
                            {row.shortName}
                          </td>
                          <td className="px-2 py-2.5 text-right">{row.acc9.toFixed(1)}</td>
                          <td className="px-2 py-2.5 text-right">{row.macroF1.toFixed(1)}</td>
                          <td className="px-3 py-2.5 text-right text-emerald-800">
                            {row.accBin.toFixed(1)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Confidence Threshold Trade-off */}
              <div className="rounded-2xl border border-[#141E19]/10 bg-[#FAFAF7] p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                  Trade-off Ambang Keyakinan (Bagian 5.1)
                </h3>
                <p className="mt-1 text-xs text-[#526058]">
                  Menolak foto ragu-ragu (&ldquo;belum yakin&rdquo;) meningkatkan ketepatan tempat sampah
                  pada kasus yang dijawab model.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-[#141E19]/10 bg-white p-3">
                    <div className="font-mono text-[11px] font-bold text-[#15803D]">
                      Ambang τ = 50% (Default)
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="text-[11px] text-[#526058]">Cakupan</span>
                      <span className="font-mono text-base font-bold text-[#141E19]">97,0%</span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] text-[#526058]">Akurasi</span>
                      <span className="font-mono text-base font-bold text-emerald-800">96,7%</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#141E19]/10 bg-white p-3">
                    <div className="font-mono text-[11px] font-bold text-amber-800">
                      Ambang τ = 70% (Ketat)
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between">
                      <span className="text-[11px] text-[#526058]">Cakupan</span>
                      <span className="font-mono text-base font-bold text-[#141E19]">89,7%</span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] text-[#526058]">Akurasi</span>
                      <span className="font-mono text-base font-bold text-emerald-800">98,4%</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: INTERACTIVE 9x9 CONFUSION MATRIX (GAMBAR 5) */}
        {activeTab === 'confusion' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="overflow-x-auto rounded-2xl border border-[#141E19]/10 bg-[#FAFAF7] p-4 sm:p-5 lg:col-span-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#141E19]">
                    Gambar 5 · Confusion Matrix 9 Kelas Skenario S2 (n = 2.844 citra uji)
                  </h3>
                  <p className="text-xs text-[#526058]">
                    Arahkan kursor atau klik sel mana saja untuk inspeksi detail. Warna dinormalisasi per baris.
                  </p>
                </div>
              </div>

              <div className="min-w-[520px]">
                <table className="w-full border-separate border-spacing-1 text-center font-mono text-[11px]">
                  <thead>
                    <tr>
                      <th className="p-1 text-left font-sans text-[10px] font-bold uppercase text-[#526058]">
                        Asli \ Pred
                      </th>
                      {WASTE_CLASSES.map((cls) => (
                        <th
                          key={cls}
                          className="p-1 font-sans text-[10px] font-bold capitalize text-[#37463E]"
                        >
                          {cls}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {CONFUSION_MATRIX_FIG5.map((rowVals, rIdx) => {
                      const rowSum = rowVals.reduce((a, b) => a + b, 0);
                      return (
                        <tr key={WASTE_CLASSES[rIdx]}>
                          <th className="pr-2 text-left font-sans text-[11px] font-bold capitalize text-[#141E19]">
                            {WASTE_CLASSES[rIdx]}
                          </th>
                          {rowVals.map((val, cIdx) => {
                            const ratio = val / rowSum;
                            const isDiag = rIdx === cIdx;
                            const isSelected =
                              hoveredCell?.row === rIdx && hoveredCell?.col === cIdx;
                            const bgStyle = isDiag
                              ? `rgba(20, 83, 45, ${0.25 + ratio * 0.75})`
                              : val > 0
                              ? `rgba(180, 83, 9, ${Math.min(0.65, 0.1 + ratio * 4.5)})`
                              : '#FFFFFF';
                            return (
                              <td key={cIdx} className="p-0">
                                <button
                                  type="button"
                                  onMouseEnter={() => setHoveredCell({ row: rIdx, col: cIdx })}
                                  onClick={() => setHoveredCell({ row: rIdx, col: cIdx })}
                                  style={{ backgroundColor: bgStyle }}
                                  className={`flex h-9 w-full items-center justify-center rounded-md tabular-nums transition ${
                                    isDiag
                                      ? 'font-bold text-white'
                                      : val > 0
                                      ? 'font-semibold text-[#141E19]'
                                      : 'text-[#B5BFB8]'
                                  } ${isSelected ? 'ring-2 ring-[#141E19]' : 'ring-1 ring-black/5'}`}
                                >
                                  {val > 0 ? val : '·'}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Right Inspector Panel */}
            <div className="space-y-4 lg:col-span-4">
              {hoveredInfo && (
                <div className="rounded-2xl border border-[#141E19]/12 bg-white p-5 shadow-xs">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                    Inspeksi Sel Confusion Matrix
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F6F5F0] p-3">
                    <div>
                      <div className="text-[10px] uppercase text-[#526058]">Label Sebenarnya</div>
                      <div className="text-sm font-extrabold capitalize text-[#141E19]">
                        {hoveredInfo.trueCls}
                      </div>
                      <div className="text-[11px] text-[#526058]">
                        Tong: {BIN_META[CLASS_TO_BIN[hoveredInfo.trueCls]].shortLabel}
                      </div>
                    </div>
                    <span className="font-mono text-lg text-[#68776E]">→</span>
                    <div className="text-right">
                      <div className="text-[10px] uppercase text-[#526058]">Prediksi Model</div>
                      <div className="text-sm font-extrabold capitalize text-[#141E19]">
                        {hoveredInfo.predCls}
                      </div>
                      <div className="text-[11px] text-[#526058]">
                        Tong: {BIN_META[CLASS_TO_BIN[hoveredInfo.predCls]].shortLabel}
                      </div>
                    </div>
                  </div>

                  <dl className="mt-4 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <dt className="text-[#526058]">Jumlah Citra</dt>
                      <dd className="font-mono font-bold text-[#141E19]">
                        {hoveredInfo.count} / {hoveredInfo.rowSum}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#526058]">Proporsi Baris</dt>
                      <dd className="font-mono font-bold text-[#141E19]">
                        {hoveredInfo.pct.toFixed(1)}%
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#526058]">Dampak Pemilahan</dt>
                      <dd
                        className={`font-semibold ${
                          hoveredInfo.isDiag
                            ? 'text-emerald-700'
                            : hoveredInfo.sameBin
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }`}
                      >
                        {hoveredInfo.isDiag
                          ? 'Tepat (Material & Tong)'
                          : hoveredInfo.sameBin
                          ? 'Salah material, TONG TETAP BENAR'
                          : 'Salah tong tempat sampah'}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              <div className="rounded-2xl border border-[#141E19]/10 bg-[#FAFAF7] p-4 text-xs leading-relaxed text-[#415048]">
                <h4 className="font-bold text-[#141E19]">
                  Mengapa Akurasi Tempat Sampah (98,5%) Lebih Tinggi dari 9 Kelas (95,7%)?
                </h4>
                <p className="mt-1.5">
                  Pasangan yang paling sering tertukar adalah <strong>plastik → kaca</strong> (16
                  citra, botol bening mirip kaca) dan <strong>kardus → kertas</strong> (9 citra,
                  kotak makanan tipis mirip kertas). Keduanya sama-sama bermuara ke tempat sampah{' '}
                  <strong>Anorganik</strong>, sehingga keputusan pembuangan pengguna tetap tepat!
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PER CLASS TABLE 6 + TRAINING CURVES FIG 4 */}
        {activeTab === 'per-class' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Table 6 */}
            <div className="overflow-hidden rounded-2xl border border-[#141E19]/10 bg-white lg:col-span-6">
              <div className="border-b border-[#141E19]/8 bg-[#FAFAF7] px-4 py-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                  Tabel 6 · Presisi, Recall, dan F1 per Kelas (Skenario S2)
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#141E19]/8 text-[10px] font-bold uppercase text-[#526058]">
                      <th className="px-4 py-2.5">Kelas</th>
                      <th className="px-2 py-2.5">Tong</th>
                      <th className="px-2 py-2.5 text-right">Presisi</th>
                      <th className="px-2 py-2.5 text-right">Recall</th>
                      <th className="px-2 py-2.5 text-right">F1</th>
                      <th className="px-4 py-2.5 text-right">Uji</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#141E19]/6 font-mono tabular-nums">
                    {PER_CLASS_TABLE6.map((row) => {
                      const b = BIN_META[row.bin];
                      return (
                        <tr key={row.label} className="hover:bg-[#FAFAF7]">
                          <td className="px-4 py-2.5 font-sans font-bold capitalize text-[#141E19]">
                            {row.label}
                          </td>
                          <td className="px-2 py-2.5 font-sans">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F5F0] px-2 py-0.5 text-[10px] font-semibold text-[#37463E]">
                              <span className={`h-1.5 w-1.5 rounded-full ${b.dotClass}`} />
                              {b.shortLabel}
                            </span>
                          </td>
                          <td className="px-2 py-2.5 text-right">{row.precision.toFixed(1)}%</td>
                          <td className="px-2 py-2.5 text-right">{row.recall.toFixed(1)}%</td>
                          <td className="px-2 py-2.5 text-right font-bold text-emerald-800">
                            {row.f1.toFixed(1)}%
                          </td>
                          <td className="px-4 py-2.5 text-right text-[#526058]">{row.support}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Figure 4: Loss & Accuracy Training Curves */}
            <div className="space-y-4 lg:col-span-6">
              <div className="rounded-2xl border border-[#141E19]/10 bg-[#FAFAF7] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                    Gambar 4a · Kurva Loss Latih &amp; Validasi (S2)
                  </h3>
                  <div className="flex items-center gap-3 text-[10px] font-semibold">
                    <span className="inline-flex items-center gap-1 text-[#7B8A81]">
                      <span className="h-0.5 w-3 bg-[#7B8A81]" /> Latih
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#141E19]">
                      <span className="h-0.5 w-3 bg-[#141E19]" /> Validasi
                    </span>
                  </div>
                </div>
                <svg viewBox="0 0 320 165" className="mt-2 w-full">
                  {[0.6, 0.9, 1.2, 1.5].map((tick) => {
                    const y = 140 - ((tick - 0.5) / 1.05) * 116;
                    return (
                      <g key={tick}>
                        <line x1={36} x2={300} y1={y} y2={y} stroke="#E4E2DA" strokeWidth={1} />
                        <text x={30} y={y + 3} textAnchor="end" fontSize={9} fill="#68776E" className="font-mono">
                          {tick.toFixed(1)}
                        </text>
                      </g>
                    );
                  })}
                  <line
                    x1={stage2DividerX}
                    x2={stage2DividerX}
                    y1={18}
                    y2={140}
                    stroke="#B45309"
                    strokeDasharray="3 3"
                    strokeWidth={1.2}
                  />
                  <text x={stage2DividerX + 4} y={28} fontSize={8.5} fill="#B45309" fontWeight={600}>
                    Awal Fine-tune Penuh
                  </text>
                  <path d={lossPath('trainLoss')} fill="none" stroke="#8C9991" strokeWidth={2} />
                  <path d={lossPath('valLoss')} fill="none" stroke="#141E19" strokeWidth={2.2} />
                  {[1, 3, 6, 9, 12].map((ep) => {
                    const x = 36 + ((ep - 1) / 11) * 260;
                    return (
                      <text key={ep} x={x} y={156} textAnchor="middle" fontSize={9} fill="#68776E" className="font-mono">
                        ep {ep}
                      </text>
                    );
                  })}
                </svg>
              </div>

              <div className="rounded-2xl border border-[#141E19]/10 bg-[#FAFAF7] p-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                    Gambar 4b · Kurva Akurasi &amp; Macro-F1 Validasi (S2)
                  </h3>
                  <div className="flex items-center gap-3 text-[10px] font-semibold">
                    <span className="inline-flex items-center gap-1 text-[#7B8A81]">
                      <span className="h-0.5 w-3 bg-[#7B8A81]" /> Akurasi Latih
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#15803D]">
                      <span className="h-0.5 w-3 bg-[#15803D]" /> Validasi / F1
                    </span>
                  </div>
                </div>
                <svg viewBox="0 0 320 165" className="mt-2 w-full">
                  {[60, 75, 90, 100].map((tick) => {
                    const y = 140 - ((tick - 55) / 47) * 116;
                    return (
                      <g key={tick}>
                        <line x1={36} x2={300} y1={y} y2={y} stroke="#E4E2DA" strokeWidth={1} />
                        <text x={30} y={y + 3} textAnchor="end" fontSize={9} fill="#68776E" className="font-mono">
                          {tick}%
                        </text>
                      </g>
                    );
                  })}
                  <line
                    x1={stage2DividerX}
                    x2={stage2DividerX}
                    y1={18}
                    y2={140}
                    stroke="#B45309"
                    strokeDasharray="3 3"
                    strokeWidth={1.2}
                  />
                  <path d={accPath('trainAcc')} fill="none" stroke="#8C9991" strokeWidth={2} />
                  <path d={accPath('valAcc')} fill="none" stroke="#15803D" strokeWidth={2.2} />
                  <path
                    d={accPath('valMacroF1')}
                    fill="none"
                    stroke="#B45309"
                    strokeDasharray="4 3"
                    strokeWidth={1.6}
                  />
                  {[1, 3, 6, 9, 12].map((ep) => {
                    const x = 36 + ((ep - 1) / 11) * 260;
                    return (
                      <text key={ep} x={x} y={156} textAnchor="middle" fontSize={9} fill="#68776E" className="font-mono">
                        ep {ep}
                      </text>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: DATA QUALITY AUDIT & DATASET COMPOSITION (TABEL 2 & 3) */}
        {activeTab === 'audit' && (
          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            {/* Tabel 2 */}
            <div className="space-y-3 lg:col-span-6">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                Tabel 2 · Temuan Audit Kualitas Data &amp; Uji Shortcut
              </h3>
              {AUDIT_TABLE2.map((item) => (
                <div
                  key={item.aspect}
                  className="rounded-xl border border-[#141E19]/10 bg-[#FAFAF7] p-3.5"
                >
                  <div className="text-xs font-bold text-[#141E19]">{item.aspect}</div>
                  <div className="mt-1 text-xs text-[#415048]">
                    <span className="font-semibold text-amber-800">Temuan:</span> {item.finding}
                  </div>
                  <div className="mt-1 text-xs text-[#2A3730]">
                    <span className="font-semibold text-emerald-800">Penanganan:</span> {item.action}
                  </div>
                </div>
              ))}
            </div>

            {/* Tabel 3 Stacked Composition */}
            <div className="rounded-2xl border border-[#141E19]/10 bg-[#FAFAF7] p-5 lg:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                    Tabel 3 · Komposisi Dataset S2 (14.213 Citra Bersih)
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#526058]">
                    Batas 2.000/kelas (prioritas RealWaste) · Split anti-bocor 70/10/20: 9.955 latih / 1.414 val / 2.844 uji
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-4 text-[11px] font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#526058]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#9CA8A1]" /> Kaggle (9.461)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#141E19]">
                  <span className="h-2.5 w-2.5 rounded-xs bg-[#15803D]" /> RealWaste (4.752)
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {DATASET_TABLE3.map((row) => {
                  const kaggleW = (row.kaggle / 2000) * 100;
                  const realW = (row.realwaste / 2000) * 100;
                  return (
                    <div key={row.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold capitalize text-[#141E19]">
                          {row.label}{' '}
                          <span className="font-normal text-[#68776E]">({BIN_META[row.bin].shortLabel})</span>
                        </span>
                        <span className="font-mono text-[11px] text-[#37463E]">
                          {row.kaggle.toLocaleString('id-ID')} + {row.realwaste.toLocaleString('id-ID')} ={' '}
                          <strong>{row.total.toLocaleString('id-ID')}</strong>
                        </span>
                      </div>
                      <div className="flex h-3 w-full overflow-hidden rounded-full bg-[#ECEAE2]">
                        <div style={{ width: `${kaggleW}%` }} className="bg-[#9CA8A1]" />
                        <div style={{ width: `${realW}%` }} className="bg-[#15803D]" />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
