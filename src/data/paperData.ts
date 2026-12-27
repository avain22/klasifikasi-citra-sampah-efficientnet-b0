import type { SampleImageItem, WasteBin, WasteClass } from '../types/waste';

export interface BinMeta {
  id: WasteBin;
  label: string;
  shortLabel: string;
  colorName: string;
  accentHex: string;
  bgClass: string;
  borderClass: string;
  textClass: string;
  badgeClass: string;
  dotClass: string;
  description: string;
  classes: WasteClass[];
}

export const BIN_META: Record<WasteBin, BinMeta> = {
  organik: {
    id: 'organik',
    label: 'Tempat Sampah Organik',
    shortLabel: 'Organik',
    colorName: 'Hijau',
    accentHex: '#15803D',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-300',
    textClass: 'text-emerald-900',
    badgeClass: 'bg-emerald-700 text-white',
    dotClass: 'bg-emerald-600',
    description: 'Sampah hayati mudah terurai yang dapat diolah menjadi kompos atau biogas.',
    classes: ['organik'],
  },
  anorganik: {
    id: 'anorganik',
    label: 'Tempat Sampah Anorganik',
    shortLabel: 'Anorganik',
    colorName: 'Kuning',
    accentHex: '#B45309',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-300',
    textClass: 'text-amber-950',
    badgeClass: 'bg-amber-600 text-white',
    dotClass: 'bg-amber-500',
    description: 'Material yang berpotensi didaur ulang atau dimanfaatkan kembali bila dipilah dalam kondisi bersih.',
    classes: ['kaca', 'kardus', 'kertas', 'logam', 'plastik', 'tekstil'],
  },
  B3: {
    id: 'B3',
    label: 'Tempat Sampah B3',
    shortLabel: 'B3 (Berbahaya)',
    colorName: 'Merah',
    accentHex: '#B91C1C',
    bgClass: 'bg-red-50',
    borderClass: 'border-red-300',
    textClass: 'text-red-950',
    badgeClass: 'bg-red-700 text-white',
    dotClass: 'bg-red-600',
    description: 'Bahan Berbahaya dan Beracun (UU No. 18/2008) yang memerlukan penanganan khusus agar tidak mencemari lingkungan.',
    classes: ['baterai'],
  },
  residu: {
    id: 'residu',
    label: 'Tempat Sampah Residu',
    shortLabel: 'Residu',
    colorName: 'Abu-abu',
    accentHex: '#334155',
    bgClass: 'bg-slate-100',
    borderClass: 'border-slate-300',
    textClass: 'text-slate-900',
    badgeClass: 'bg-slate-700 text-white',
    dotClass: 'bg-slate-600',
    description: 'Sampah campuran atau material yang sulit didaur ulang dan dikirim ke pengolahan akhir.',
    classes: ['residu'],
  },
};

export interface MaterialMeta {
  id: WasteClass;
  displayName: string;
  bin: WasteBin;
  examples: string;
  disposalTip: string;
}

export const MATERIAL_META: Record<WasteClass, MaterialMeta> = {
  baterai: {
    id: 'baterai',
    displayName: 'Baterai',
    bin: 'B3',
    examples: 'Baterai AA/AAA, baterai kancing, baterai laptop/ponsel bekas',
    disposalTip:
      'Jangan campur dengan sampah rumah tangga atau dibakar. Tutup kutub baterai dengan selotip jika perlu dan masukkan ke dropbox B3 / e-waste khusus.',
  },
  kaca: {
    id: 'kaca',
    displayName: 'Kaca',
    bin: 'anorganik',
    examples: 'Botol kaca bening/hijau/cokelat, stoples selai, pecahan gelas',
    disposalTip:
      'Kosongkan cairan dan bilas singkat. Jika pecah, bungkus dengan kertas tebal atau kardus agar aman bagi petugas kebersihan sebelum masuk tempat anorganik.',
  },
  kardus: {
    id: 'kardus',
    displayName: 'Kardus',
    bin: 'anorganik',
    examples: 'Kotak paket, boks karton kemasan, kardus bergelombang',
    disposalTip:
      'Lipat dan pipihkan kardus untuk menghemat ruang, pastikan kering dan tidak terkontaminasi minyak berat agar mudah didaur ulang.',
  },
  kertas: {
    id: 'kertas',
    displayName: 'Kertas',
    bin: 'anorganik',
    examples: 'Kertas HVS, koran, majalah, buku catatan, kantong kertas',
    disposalTip:
      'Pisahkan dari klip logam/plastik jika memungkinkan dan jaga tetap kering sebelum dimasukkan ke tempat sampah anorganik.',
  },
  logam: {
    id: 'logam',
    displayName: 'Logam',
    bin: 'anorganik',
    examples: 'Kaleng minuman penyok, kaleng makanan, tutup botol logam, aluminium foil',
    disposalTip:
      'Kosongkan sisa isi dan bilas ringan. Kaleng aluminium dan baja sangat bernilai tinggi untuk didaur ulang berulang kali.',
  },
  organik: {
    id: 'organik',
    displayName: 'Organik',
    bin: 'organik',
    examples: 'Sisa makanan, kulit buah, potongan sayur, daun dan ranting kering',
    disposalTip:
      'Tiriskan cairan berlebih dan pisahkan dari bungkus plastik/karet. Cocok diolah menjadi kompos, eco-enzyme, atau pakan maggot BSF.',
  },
  plastik: {
    id: 'plastik',
    displayName: 'Plastik',
    bin: 'anorganik',
    examples: 'Botol PET, gelas plastik, wadah makanan plastik, kemasan HDPE/PP',
    disposalTip:
      'Kosongkan isi, bilas bila kotor, dan remukkan botol agar volume berkurang sebelum dimasukkan ke tempat sampah anorganik.',
  },
  residu: {
    id: 'residu',
    displayName: 'Residu',
    bin: 'residu',
    examples: 'Masker medis, tisu kotor, kemasan berlapis/kotor, sampah campuran non-daur ulang',
    disposalTip:
      'Masukkan ke tempat sampah residu agar tidak mencemari tumpukan sampah organik maupun anorganik yang layak daur ulang.',
  },
  tekstil: {
    id: 'tekstil',
    displayName: 'Tekstil',
    bin: 'anorganik',
    examples: 'Pakaian bekas, potongan kain, sepatu, tas kain',
    disposalTip:
      'Jika masih layak pakai, pertimbangkan donasi atau bank tekstil. Jika rusak dan kering, pisahkan ke jalur anorganik/daur ulang kain.',
  },
};

export const SAMPLE_IMAGES: SampleImageItem[] = [
  { id: 'organik', label: 'organik', title: 'Sisa Organik', bin: 'organik', source: 'RealWaste (CC BY 4.0)', image: 'samples/organik.jpg' },
  { id: 'plastik', label: 'plastik', title: 'Sampah Plastik', bin: 'anorganik', source: 'RealWaste (CC BY 4.0)', image: 'samples/plastik.jpg' },
  { id: 'logam', label: 'logam', title: 'Kaleng / Logam', bin: 'anorganik', source: 'RealWaste (CC BY 4.0)', image: 'samples/logam.jpg' },
  { id: 'kardus', label: 'kardus', title: 'Kardus Bekas', bin: 'anorganik', source: 'RealWaste (CC BY 4.0)', image: 'samples/kardus.jpg' },
  { id: 'kertas', label: 'kertas', title: 'Kertas Lecek', bin: 'anorganik', source: 'RealWaste (CC BY 4.0)', image: 'samples/kertas.jpg' },
  { id: 'kaca', label: 'kaca', title: 'Botol / Kaca', bin: 'anorganik', source: 'RealWaste (CC BY 4.0)', image: 'samples/kaca.jpg' },
  { id: 'tekstil', label: 'tekstil', title: 'Kain / Tekstil', bin: 'anorganik', source: 'RealWaste (CC BY 4.0)', image: 'samples/tekstil.jpg' },
  { id: 'baterai', label: 'baterai', title: 'Baterai Bekas', bin: 'B3', source: 'Kaggle Test Set', image: 'samples/baterai.jpg' },
  { id: 'residu', label: 'residu', title: 'Sampah Residu', bin: 'residu', source: 'RealWaste (CC BY 4.0)', image: 'samples/residu.jpg' },
];

// Tabel 5: Hasil pada data uji (%)
export interface BenchmarkConfig {
  id: string;
  name: string;
  shortName: string;
  acc9: number;
  macroF1: number;
  accBin: number;
  accKaggle: number;
  accRealWaste: number;
  highlight?: boolean;
  note: string;
}

export const BENCHMARK_TABLE5: BenchmarkConfig[] = [
  {
    id: 'frozen-kaggle',
    name: 'Fitur beku, latih Kaggle',
    shortName: 'Fitur beku (Kaggle)',
    acc9: 60.9,
    macroF1: 61.0,
    accBin: 82.1,
    accKaggle: 94.4,
    accRealWaste: 46.5,
    note: 'Baseline regresi logistik pada fitur EfficientNet-B0 tanpa fine-tuning.',
  },
  {
    id: 's1-kaggle',
    name: 'S1: fine-tune, latih Kaggle',
    shortName: 'S1: Fine-tune (Kaggle)',
    acc9: 67.2,
    macroF1: 66.7,
    accBin: 86.2,
    accKaggle: 96.8,
    accRealWaste: 54.5,
    note: 'Domain gap sangat besar: turun 42,3 poin dari foto produk (96,8%) ke sampah nyata (54,5%).',
  },
  {
    id: 'frozen-combined',
    name: 'Fitur beku, latih Kaggle+RealWaste',
    shortName: 'Fitur beku (Gabungan)',
    acc9: 90.2,
    macroF1: 90.0,
    accBin: 96.6,
    accKaggle: 93.0,
    accRealWaste: 84.4,
    note: 'Menambahkan RealWaste langsung melonjakkan performa sampah nyata, bahkan tanpa fine-tuning.',
  },
  {
    id: 's2-combined',
    name: 'S2: fine-tune, latih Kaggle+RealWaste',
    shortName: 'S2: Fine-tune (Gabungan)',
    acc9: 95.7,
    macroF1: 95.6,
    accBin: 98.5,
    accKaggle: 96.6,
    accRealWaste: 93.8,
    highlight: true,
    note: 'Model akhir: +39,2 poin pada sampah nyata (RealWaste 93,8%; bin RealWaste 97,4%) tanpa mengorbankan Kaggle (96,6%).',
  },
];

// Tabel 6: Presisi, recall, dan F1 per kelas pada skenario S2
export interface PerClassMetric {
  label: WasteClass;
  bin: WasteBin;
  precision: number;
  recall: number;
  f1: number;
  support: number;
}

export const PER_CLASS_TABLE6: PerClassMetric[] = [
  { label: 'baterai', bin: 'B3', precision: 94.9, recall: 98.9, f1: 96.9, support: 188 },
  { label: 'kaca', bin: 'anorganik', precision: 95.1, recall: 96.8, f1: 95.9, support: 400 },
  { label: 'kardus', bin: 'anorganik', precision: 96.2, recall: 95.1, f1: 95.7, support: 267 },
  { label: 'kertas', bin: 'anorganik', precision: 92.8, recall: 94.6, f1: 93.7, support: 312 },
  { label: 'logam', bin: 'anorganik', precision: 93.9, recall: 94.8, f1: 94.4, support: 309 },
  { label: 'organik', bin: 'organik', precision: 99.2, recall: 99.7, f1: 99.5, support: 365 },
  { label: 'plastik', bin: 'anorganik', precision: 93.5, recall: 91.4, f1: 92.4, support: 360 },
  { label: 'residu', bin: 'residu', precision: 96.1, recall: 91.0, f1: 93.5, support: 245 },
  { label: 'tekstil', bin: 'anorganik', precision: 98.5, recall: 98.0, f1: 98.2, support: 398 },
];

// Gambar 5: Exact 9x9 Confusion Matrix pada skenario S2 (2.844 citra uji)
// Order: ['baterai', 'kaca', 'kardus', 'kertas', 'logam', 'organik', 'plastik', 'residu', 'tekstil']
export const CONFUSION_MATRIX_FIG5: number[][] = [
  [186, 0, 0, 0, 2, 0, 0, 0, 0],
  [1, 387, 0, 0, 6, 1, 5, 0, 0],
  [0, 1, 254, 9, 0, 0, 2, 1, 0],
  [3, 0, 9, 295, 3, 0, 2, 0, 0],
  [3, 1, 0, 1, 293, 0, 8, 3, 0],
  [0, 0, 0, 0, 0, 364, 0, 1, 0],
  [0, 16, 0, 8, 5, 1, 329, 0, 1],
  [2, 2, 1, 3, 2, 1, 6, 223, 5],
  [1, 0, 0, 2, 1, 0, 0, 4, 390],
];

// Tabel 3: Komposisi data per kelas dan sumber setelah pembersihan dan pembatasan (skenario S2)
export interface DatasetRow {
  label: WasteClass;
  bin: WasteBin;
  kaggle: number;
  realwaste: number;
  total: number;
}

export const DATASET_TABLE3: DatasetRow[] = [
  { label: 'baterai', bin: 'B3', kaggle: 945, realwaste: 0, total: 945 },
  { label: 'kaca', bin: 'anorganik', kaggle: 1580, realwaste: 420, total: 2000 },
  { label: 'kardus', bin: 'anorganik', kaggle: 891, realwaste: 461, total: 1352 },
  { label: 'kertas', bin: 'anorganik', kaggle: 1050, realwaste: 500, total: 1550 },
  { label: 'logam', bin: 'anorganik', kaggle: 768, realwaste: 790, total: 1558 },
  { label: 'organik', bin: 'organik', kaggle: 985, realwaste: 847, total: 1832 },
  { label: 'plastik', bin: 'anorganik', kaggle: 863, realwaste: 921, total: 1784 },
  { label: 'residu', bin: 'residu', kaggle: 697, realwaste: 495, total: 1192 },
  { label: 'tekstil', bin: 'anorganik', kaggle: 1682, realwaste: 318, total: 2000 },
];

// Tabel 2: Temuan kualitas data pada dataset Kaggle
export const AUDIT_TABLE2 = [
  {
    aspect: 'Integritas Berkas',
    finding: '0 berkas rusak; 34 berkas PNG berpalet berekstensi .jpg',
    action: 'Semua citra dikonversi eksplisit ke RGB saat dimuat',
  },
  {
    aspect: 'Keseimbangan Kelas',
    finding: 'Kelas pakaian mencapai 34,3% total (8,8× kelas terkecil)',
    action: 'Batas 2.000 citra/kelas (prioritas RealWaste) & sqrt class weight',
  },
  {
    aspect: 'Resolusi Citra',
    finding: '33,8% citra bersisi pendek < 224 px (terkecil 51 px)',
    action: 'Augmentasi skala & resize terstandar ke 224×224 piksel',
  },
  {
    aspect: 'Duplikat & Label Konflik',
    finding: '18 grup duplikat persis (22 berkas dibuang), 3 grup berlabel bertentangan, 161 grup pHash',
    action: 'Duplikat & konflik dibuang; grup pHash (Hamming ≤ 4) dijaga dalam subset yang sama',
  },
  {
    aspect: 'Uji Shortcut Learning',
    finding: 'Random Forest hanya dari ukuran berkas & dimensi capai akurasi 48,5% (F1 pakaian 0,93)',
    action: 'Evaluasi wajib dipisah per sumber data (Kaggle vs RealWaste)',
  },
];

// Gambar 4: Kurva loss dan akurasi skenario S2 (12 epoch: Tahap 1 ep 1-2 beku, Tahap 2 ep 3-12 fine-tune penuh)
export const TRAINING_CURVE_FIG4 = [
  { epoch: 1, stage: 1, trainLoss: 1.48, valLoss: 1.13, trainAcc: 57.5, valAcc: 78.2, valMacroF1: 77.5 },
  { epoch: 2, stage: 1, trainLoss: 1.07, valLoss: 1.08, trainAcc: 75.8, valAcc: 79.4, valMacroF1: 78.8 },
  { epoch: 3, stage: 2, trainLoss: 0.90, valLoss: 0.85, trainAcc: 83.2, valAcc: 87.6, valMacroF1: 87.2 },
  { epoch: 4, stage: 2, trainLoss: 0.77, valLoss: 0.74, trainAcc: 89.6, valAcc: 92.2, valMacroF1: 92.0 },
  { epoch: 5, stage: 2, trainLoss: 0.70, valLoss: 0.69, trainAcc: 92.9, valAcc: 93.8, valMacroF1: 93.6 },
  { epoch: 6, stage: 2, trainLoss: 0.66, valLoss: 0.67, trainAcc: 94.8, valAcc: 94.4, valMacroF1: 94.2 },
  { epoch: 7, stage: 2, trainLoss: 0.64, valLoss: 0.65, trainAcc: 96.0, valAcc: 95.3, valMacroF1: 95.2 },
  { epoch: 8, stage: 2, trainLoss: 0.62, valLoss: 0.65, trainAcc: 96.9, valAcc: 95.1, valMacroF1: 95.0 },
  { epoch: 9, stage: 2, trainLoss: 0.60, valLoss: 0.64, trainAcc: 97.9, valAcc: 95.4, valMacroF1: 95.3 },
  { epoch: 10, stage: 2, trainLoss: 0.59, valLoss: 0.63, trainAcc: 98.4, valAcc: 95.7, valMacroF1: 95.6 },
  { epoch: 11, stage: 2, trainLoss: 0.58, valLoss: 0.63, trainAcc: 98.7, valAcc: 95.8, valMacroF1: 95.7 },
  { epoch: 12, stage: 2, trainLoss: 0.58, valLoss: 0.63, trainAcc: 98.8, valAcc: 95.7, valMacroF1: 95.6 },
];

// Tabel 4: Pengaturan pelatihan
export const TRAINING_SPECS_TABLE4 = [
  { key: 'Arsitektur', value: 'EfficientNet-B0, pralatih ImageNet-1K (5,3 juta parameter), masukan 224×224 RGB' },
  {
    key: 'Augmentasi',
    value: 'RandomResizedCrop (0,5–1,0), flip H & V, rotasi ±15°, brightness/contrast/saturation, RandomErasing (p=0,25); hue tidak diubah',
  },
  { key: 'Loss Function', value: 'Cross-Entropy + sqrt(balanced class weight) + label smoothing 0,1' },
  { key: 'Optimizer & Scheduler', value: 'AdamW (weight decay 10⁻⁴), jadwal One-Cycle LR' },
  { key: 'Pelatihan 2 Tahap', value: 'Tahap 1: 2 epoch lr 10⁻³ (fitur beku) → Tahap 2: 10 epoch lr 2×10⁻⁴ (semua lapisan)' },
  { key: 'Batch & Inferensi', value: 'Batch size 64 · Test-Time Augmentation (rata-rata citra asli & cermin horizontal)' },
  { key: 'Ambang Keyakinan', value: 'Default 50% (cakupan 97,0%, akurasi 96,7%) · Ketat 70% (cakupan 89,7%, akurasi 98,4%)' },
];

export const PAPER_META = {
  title:
    'Klasifikasi Citra Sampah untuk Pemilahan Organik, Anorganik, B3, dan Residu Menggunakan Transfer Learning EfficientNet-B0 pada Gabungan Dataset Kaggle dan RealWaste',
  shortTitle: 'PilahSampah AI — EfficientNet-B0',
  award: 'Juara 1 (TOP 1 Mini Paper) FORTRAN 2026',
  cohort: 'Angkatan 25 · Kelompok 14 · Bidang DSIS',
  institution: 'Fakultas Informatika, Universitas Telkom, Bandung',
  archiveUrl: 'https://tubes-fortran-angkatan25.vercel.app',
  paperPdfUrl: 'https://tubes-fortran-angkatan25.vercel.app/papers/kelompok-14.pdf',
  mentor: {
    name: 'Sheva Ilham Ramadhan',
    affiliation: 'Divisi Digital Service PT Telekomunikasi Indonesia',
    email: 'shevailhamramadhan@student.telkomuniversity.ac.id',
  },
  authors: [
    { name: "Luthfi Ra'is Wiguna", email: 'luthfiraiswiguna@student.telkomuniversity.ac.id' },
    { name: 'I Gede Ananda Bela Persada', email: 'igedeanandabela@student.telkomuniversity.ac.id' },
    { name: 'Affan Mangi Layana', email: 'affanmangil@student.telkomuniversity.ac.id', highlight: true },
    { name: 'Fauzan Yusuf Habibie', email: 'fauzanyusufhabibie@student.telkomuniversity.ac.id' },
    { name: 'Aninda Marethaningtyas Cessary Putri Bellammy', email: 'aninda@student.telkomuniversity.ac.id' },
    { name: 'Tsara Naila Alfikri', email: 'tsaranailaa@student.telkomuniversity.ac.id' },
    { name: 'Farel Adsenov Situmorang', email: 'fareladsenov@student.telkomuniversity.ac.id' },
  ],
  bibtex: `@inproceedings{wiguna2026klasifikasi,
  title     = {Klasifikasi Citra Sampah untuk Pemilahan Organik, Anorganik, B3, dan Residu Menggunakan Transfer Learning EfficientNet-B0 pada Gabungan Dataset Kaggle dan RealWaste},
  author    = {Wiguna, Luthfi Ra'is and Persada, I Gede Ananda Bela and Layana, Affan Mangi and Habibie, Fauzan Yusuf and Bellammy, Aninda Marethaningtyas Cessary Putri and Alfikri, Tsara Naila and Situmorang, Farel Adsenov},
  booktitle = {Mini Paper Tugas Besar FORTRAN 2026 (TOP 1 Winner — Kelompok 14, DSIS)},
  organization = {Fakultas Informatika, Universitas Telkom},
  year      = {2026},
  url       = {https://tubes-fortran-angkatan25.vercel.app/papers/kelompok-14.pdf}
}`,
};
