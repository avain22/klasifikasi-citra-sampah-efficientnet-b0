import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  FlipHorizontal2,
  Image as ImageIcon,
  Info,
  Loader2,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { BIN_META, MATERIAL_META, SAMPLE_IMAGES } from '../data/paperData';
import {
  clearAllCorrections,
  deleteCorrectionEntry,
  downloadCorrectionsBundle,
  loadCorrections,
  saveCorrectionEntry,
} from '../lib/correctionsStore';
import {
  classifyWasteImage,
  getWasteModelSession,
  WASTE_CLASSES,
} from '../lib/wasteModel';
import type { ClassificationResult, CorrectionEntry, SampleImageItem, WasteClass } from '../types/waste';

type InputMode = 'upload' | 'camera';
type EngineState = 'idle' | 'loading' | 'ready' | 'error';

interface ModelMetaFile {
  size_mb?: number;
  reproduced_metrics?: {
    accuracy_9_class_pct?: number;
    accuracy_4_bin_pct?: number;
    accuracy_realwaste_pct?: number;
  };
}

export function ClassifierWorkbench() {
  const [inputMode, setInputMode] = useState<InputMode>('upload');
  const [engineState, setEngineState] = useState<EngineState>('loading');
  const [engineError, setEngineError] = useState<string | null>(null);
  const [modelMeta, setModelMeta] = useState<ModelMetaFile | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [activeSampleId, setActiveSampleId] = useState<WasteClass | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isClassifying, setIsClassifying] = useState(false);
  const [result, setResult] = useState<ClassificationResult | null>(null);
  const [showAllClasses, setShowAllClasses] = useState(false);

  // Paper controls: default threshold 50%, TTA ON (original + horizontal mirror)
  const [thresholdPct, setThresholdPct] = useState<number>(50);
  const [useTTA, setUseTTA] = useState<boolean>(true);

  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastImageRef = useRef<HTMLImageElement | null>(null);

  // Human-in-the-loop correction queue (exact Section 4 feature)
  const [correctionLabel, setCorrectionLabel] = useState<WasteClass>('plastik');
  const [correctionNote, setCorrectionNote] = useState('');
  const [correctionSavedMsg, setCorrectionSavedMsg] = useState<string | null>(null);
  const [corrections, setCorrections] = useState<CorrectionEntry[]>(() => loadCorrections());
  const [showCorrectionsDrawer, setShowCorrectionsDrawer] = useState(false);

  // Preload ONNX model + model_meta.json on mount
  useEffect(() => {
    let cancelled = false;
    const baseUrl = import.meta.env.BASE_URL || '/';

    fetch(`${baseUrl}models/model_meta.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) setModelMeta(data);
      })
      .catch(() => {});

    setEngineState('loading');
    getWasteModelSession()
      .then(() => {
        if (!cancelled) {
          setEngineState('ready');
          setEngineError(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setEngineState('error');
          setEngineError(
            err instanceof Error
              ? err.message
              : 'Model ONNX belum dapat dimuat di browser.'
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => stopCamera();
  }, [stopCamera]);

  const runClassificationOnImage = useCallback(
    async (img: HTMLImageElement, ttaFlag: boolean) => {
      setIsClassifying(true);
      setCorrectionSavedMsg(null);
      try {
        const res = await classifyWasteImage(img, ttaFlag);
        setResult(res);
        setCorrectionLabel(res.topClass);
        setEngineState('ready');
      } catch (err) {
        setEngineState('error');
        setEngineError(
          err instanceof Error ? err.message : 'Terjadi kesalahan saat inferensi ONNX.'
        );
      } finally {
        setIsClassifying(false);
      }
    },
    []
  );

  const loadAndClassifySrc = useCallback(
    (src: string, sampleId: WasteClass | null = null) => {
      setPreviewUrl(src);
      setActiveSampleId(sampleId);
      setCorrectionSavedMsg(null);

      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        lastImageRef.current = img;
        void runClassificationOnImage(img, useTTA);
      };
      img.onerror = () => {
        setEngineError('Gagal memuat citra masukan. Coba format JPG/PNG/WebP lain.');
      };
      img.src = src;
    },
    [runClassificationOnImage, useTTA]
  );

  // Re-run classification when user toggles TTA on an already-loaded image
  const handleToggleTTA = (nextTTA: boolean) => {
    setUseTTA(nextTTA);
    if (lastImageRef.current) {
      void runClassificationOnImage(lastImageRef.current, nextTTA);
    }
  };

  const handleFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setEngineError('Berkas harus berupa gambar (JPG, PNG, WebP).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        loadAndClassifySrc(reader.result, null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSampleClick = (sample: SampleImageItem) => {
    stopCamera();
    setInputMode('upload');
    const baseUrl = import.meta.env.BASE_URL || '/';
    loadAndClassifySrc(`${baseUrl}${sample.image}`, sample.id);
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError(
        'Kamera tidak dapat diakses. Pastikan izin kamera di browser aktif atau gunakan mode Unggah Foto.'
      );
    }
  };

  const captureCameraFrame = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    setInputMode('upload');
    loadAndClassifySrc(dataUrl, null);
  };

  const handleSaveCorrection = () => {
    if (!result) return;
    const updated = saveCorrectionEntry({
      imageDataUrl: result.preview224Url,
      predictedClass: result.topClass,
      predictedConfidence: result.topConfidence,
      correctedClass: correctionLabel,
      note: correctionNote,
    });
    setCorrections(updated);
    setCorrectionNote('');
    setCorrectionSavedMsg(
      `Tersimpan ke antrean pelatihan ulang sebagai "${MATERIAL_META[correctionLabel].displayName}" → ${BIN_META[MATERIAL_META[correctionLabel].bin].shortLabel}.`
    );
  };

  const thresholdRatio = thresholdPct / 100;
  const isUncertain = result !== null && result.topConfidence < thresholdRatio;
  const binInfo = result ? BIN_META[result.bin] : null;
  const materialInfo = result ? MATERIAL_META[result.topClass] : null;

  return (
    <section id="demo" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      {/* Section Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-[#15803D]">
            01 · Implementasi Sistem Live
          </p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-[#141E19] sm:text-3xl">
            Demo Klasifikasi Sampah EfficientNet-B0
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[#4A5A52]">
            Unggah foto, potret dengan kamera, atau klik salah satu sampel sampah nyata di bawah.
            Model berjalan <strong>100% lokal di browser Anda</strong> (ONNX Runtime Web) dengan
            alur inferensi persis seperti paper (TTA + ambang keyakinan + koreksi pengguna).
          </p>
        </div>

        {/* Live Engine Status Pill + Corrections Button */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              engineState === 'ready'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : engineState === 'loading'
                ? 'border-amber-300 bg-amber-50 text-amber-900'
                : 'border-red-300 bg-red-50 text-red-900'
            }`}
          >
            {engineState === 'loading' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {engineState === 'ready' && <Cpu className="h-3.5 w-3.5 text-emerald-700" />}
            {engineState === 'error' && <AlertTriangle className="h-3.5 w-3.5 text-red-600" />}
            <span>
              {engineState === 'loading' && 'Memuat bobot EfficientNet-B0 ONNX...'}
              {engineState === 'ready' &&
                `Model Siap${modelMeta?.size_mb ? ` (${modelMeta.size_mb} MB)` : ''}${
                  result ? ` · ${result.latencyMs} ms` : ''
                }`}
              {engineState === 'error' && 'Gagal memuat model'}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setShowCorrectionsDrawer((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#141E19]/15 bg-white px-3 py-1.5 text-xs font-semibold text-[#141E19] transition hover:bg-[#FAFAF7]"
          >
            <Download className="h-3.5 w-3.5 text-[#15803D]" />
            <span>Antrean Koreksi</span>
            <span className="rounded-full bg-[#14532D] px-1.5 py-0.5 font-mono text-[10px] text-white">
              {corrections.length}
            </span>
          </button>
        </div>
      </div>

      {engineError && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3.5 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold">Kendala inferensi</p>
            <p className="text-xs opacity-90">{engineError}</p>
          </div>
        </div>
      )}

      {/* Main 2-column Workbench */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Input + Samples + Inference Controls */}
        <div className="space-y-4 lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-[#141E19]/12 bg-white shadow-xs">
            {/* Mode Switcher Tabs */}
            <div className="flex items-center justify-between border-b border-[#141E19]/10 bg-[#FAFAF7] px-3 py-2">
              <div className="inline-flex rounded-lg bg-[#ECEAE2] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setInputMode('upload');
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    inputMode === 'upload'
                      ? 'bg-white text-[#141E19] shadow-2xs'
                      : 'text-[#526058] hover:text-[#141E19]'
                  }`}
                >
                  <Upload className="h-3.5 w-3.5" />
                  Unggah Foto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInputMode('camera');
                    void startCamera();
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                    inputMode === 'camera'
                      ? 'bg-white text-[#141E19] shadow-2xs'
                      : 'text-[#526058] hover:text-[#141E19]'
                  }`}
                >
                  <Camera className="h-3.5 w-3.5" />
                  Kamera Langsung
                </button>
              </div>

              {previewUrl && inputMode === 'upload' && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#15803D] transition hover:bg-emerald-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Ganti Foto
                </button>
              )}
            </div>

            {/* Dropzone / Preview / Camera Viewport */}
            <div className="p-4">
              {inputMode === 'camera' ? (
                <div className="space-y-3">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-[#111A15]">
                    {cameraError ? (
                      <div className="flex h-full flex-col items-center justify-center p-6 text-center text-sm text-white/80">
                        <AlertTriangle className="mb-2 h-8 w-8 text-amber-400" />
                        <p>{cameraError}</p>
                      </div>
                    ) : (
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        className="h-full w-full object-cover"
                      />
                    )}
                    {cameraActive && (
                      <div className="pointer-events-none absolute inset-4 rounded-xl border-2 border-dashed border-white/40" />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={captureCameraFrame}
                      disabled={!cameraActive}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#14532D] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#166534] disabled:opacity-40"
                    >
                      <Camera className="h-4 w-4" />
                      Potret &amp; Klasifikasikan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        stopCamera();
                        setInputMode('upload');
                      }}
                      className="rounded-xl border border-[#141E19]/15 px-3.5 py-2.5 text-sm font-semibold text-[#37463E] hover:bg-[#F6F5F0]"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) handleFile(file);
                  }}
                  onClick={() => !previewUrl && fileInputRef.current?.click()}
                  className={`relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition ${
                    isDragging
                      ? 'border-[#15803D] bg-emerald-50/70'
                      : previewUrl
                      ? 'border-[#141E19]/12 bg-[#111A15]'
                      : 'cursor-pointer border-[#141E19]/20 bg-[#FAFAF7] hover:border-[#15803D]/60 hover:bg-emerald-50/30'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFile(file);
                      e.target.value = '';
                    }}
                  />

                  {previewUrl ? (
                    <>
                      <img
                        src={previewUrl}
                        alt="Pratinjau citra sampah"
                        className="h-full w-full object-contain"
                      />
                      {isClassifying && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#111A15]/60 text-white backdrop-blur-xs">
                          <Loader2 className="h-8 w-8 animate-spin text-emerald-300" />
                          <span className="mt-2 text-xs font-semibold">
                            Menjalankan EfficientNet-B0 {useTTA ? '(TTA 2× pass)' : ''}...
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center p-6 text-center">
                      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100/80 text-[#15803D]">
                        <ImageIcon className="h-6 w-6" />
                      </span>
                      <p className="mt-3 text-sm font-bold text-[#141E19]">
                        Seret foto sampah ke sini atau klik untuk memilih
                      </p>
                      <p className="mt-1 text-xs text-[#526058]">
                        Asumsi sistem: 1 objek sampah per foto (JPG, PNG, WebP) · otomatis diubah ke RGB 224×224
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Quick Sample Waste Picker (9 Real Test Samples) */}
              <div className="mt-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-[#141E19]">
                    Contoh Sampah Nyata (1 klik untuk uji model)
                  </span>
                  <span className="font-mono text-[10px] text-[#526058]">RealWaste + Test Set</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {SAMPLE_IMAGES.map((sample) => {
                    const b = BIN_META[sample.bin];
                    const isActive = activeSampleId === sample.id;
                    return (
                      <button
                        key={sample.id}
                        type="button"
                        onClick={() => handleSampleClick(sample)}
                        className={`group flex items-center gap-2 rounded-xl border p-1.5 text-left transition ${
                          isActive
                            ? 'border-[#15803D] bg-emerald-50/70 ring-1 ring-[#15803D]/30'
                            : 'border-[#141E19]/10 bg-[#FAFAF7] hover:border-[#141E19]/25 hover:bg-white'
                        }`}
                      >
                        <img
                          src={`${import.meta.env.BASE_URL || '/'}${sample.image}`}
                          alt={sample.title}
                          loading="lazy"
                          className="h-9 w-9 shrink-0 rounded-lg object-cover bg-[#ECEAE2]"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-[11px] font-bold capitalize text-[#141E19]">
                            {sample.label}
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-[#526058]">
                            <span className={`h-1.5 w-1.5 rounded-full ${b.dotClass}`} />
                            <span className="truncate">{b.shortLabel}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Inference Parameters Card (Exact Paper Controls) */}
          <div className="rounded-2xl border border-[#141E19]/12 bg-white p-4 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#37463E]">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#15803D]" />
              Pengaturan Inferensi (Sesuai Paper Bagian 4 &amp; 5)
            </div>

            {/* Confidence Threshold Slider */}
            <div className="mt-3.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="threshold-slider" className="font-semibold text-[#141E19]">
                  Ambang Keyakinan (<em>Confidence Threshold</em>)
                </label>
                <span className="rounded-md bg-[#ECEAE2] px-2 py-0.5 font-mono font-bold text-[#141E19]">
                  {thresholdPct}%
                </span>
              </div>
              <input
                id="threshold-slider"
                type="range"
                min={30}
                max={90}
                step={5}
                value={thresholdPct}
                onChange={(e) => setThresholdPct(Number(e.target.value))}
                className="mt-2 h-2 w-full cursor-pointer accent-[#14532D]"
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setThresholdPct(50)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    thresholdPct === 50
                      ? 'border-[#15803D] bg-emerald-50 text-emerald-900'
                      : 'border-[#141E19]/12 text-[#526058] hover:bg-[#FAFAF7]'
                  }`}
                >
                  50% Default Paper (97,0% cakupan · 96,7% akurasi)
                </button>
                <button
                  type="button"
                  onClick={() => setThresholdPct(70)}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                    thresholdPct === 70
                      ? 'border-[#15803D] bg-emerald-50 text-emerald-900'
                      : 'border-[#141E19]/12 text-[#526058] hover:bg-[#FAFAF7]'
                  }`}
                >
                  70% Ketat (89,7% cakupan · 98,4% akurasi)
                </button>
              </div>
            </div>

            {/* TTA Toggle */}
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#141E19]/8 pt-3.5">
              <div className="flex items-start gap-2">
                <FlipHorizontal2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                <div>
                  <div className="text-xs font-semibold text-[#141E19]">
                    Test-Time Augmentation (TTA)
                  </div>
                  <div className="text-[11px] text-[#526058]">
                    Merata-ratakan probabilitas citra asli dan cermin horizontalnya (Tabel 4).
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={useTTA}
                onClick={() => handleToggleTTA(!useTTA)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition ${
                  useTTA ? 'bg-[#15803D]' : 'bg-[#CBD5CE]'
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 translate-y-0.5 rounded-full bg-white shadow-xs transition ${
                    useTTA ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Prediction Verdict + Top-3 + Disposal Guide + User Correction */}
        <div className="space-y-4 lg:col-span-6">
          {!result ? (
            <div className="flex h-full min-h-[420px] flex-col items-center justify-center rounded-2xl border border-[#141E19]/12 bg-white p-8 text-center shadow-xs">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F6F5F0] text-[#15803D]">
                <Cpu className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[#141E19]">
                Siap Mengklasifikasikan Sampah Anda
              </h3>
              <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#526058]">
                Pilih salah satu dari 9 contoh foto sampah nyata di sebelah kiri, unggah foto dari
                perangkat Anda, atau gunakan kamera langsung untuk melihat kategori tempat sampah
                beserta distribusi probabilitas Top-3 material.
              </p>
              <div className="mt-5 grid w-full max-w-sm grid-cols-2 gap-2 text-left text-[11px]">
                {(['organik', 'anorganik', 'B3', 'residu'] as const).map((bKey) => {
                  const meta = BIN_META[bKey];
                  return (
                    <div
                      key={bKey}
                      className={`rounded-xl border p-2.5 ${meta.bgClass} ${meta.borderClass}`}
                    >
                      <div className="flex items-center gap-1.5 font-bold text-[#141E19]">
                        <span className={`h-2 w-2 rounded-full ${meta.dotClass}`} />
                        {meta.shortLabel}
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#4A5A52]">
                        {meta.classes.join(', ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Primary Bin Verdict Card */}
              {isUncertain ? (
                <div className="rounded-2xl border-2 border-dashed border-slate-400 bg-slate-50 p-5 shadow-xs">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-200 text-slate-700">
                        <AlertTriangle className="h-6 w-6" />
                      </span>
                      <div>
                        <span className="inline-block rounded-full bg-slate-700 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          Belum Yakin (&lt; {thresholdPct}%)
                        </span>
                        <h3 className="mt-1 text-xl font-extrabold text-slate-900">
                          Disarankan Foto Ulang
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">
                          Keyakinan tertinggi hanya{' '}
                          <strong className="font-mono text-slate-900">
                            {(result.topConfidence * 100).toFixed(1)}%
                          </strong>{' '}
                          (tebakan terdekat: <strong>{materialInfo?.displayName}</strong>). Sesuai
                          aturan ambang keyakinan paper, sistem menolak memaksakan tempat sampah
                          agar tidak salah pilah.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                binInfo &&
                materialInfo && (
                  <div
                    className={`rounded-2xl border-2 p-5 shadow-xs ${binInfo.bgClass} ${binInfo.borderClass}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider ${binInfo.badgeClass}`}
                          >
                            Tong {binInfo.colorName}
                          </span>
                          <span className="font-mono text-xs font-semibold text-[#37463E]">
                            {result.useTTA ? 'TTA Aktif' : 'Single Pass'} · {result.latencyMs} ms
                          </span>
                        </div>
                        <h3 className={`mt-2 text-2xl font-extrabold tracking-tight ${binInfo.textClass}`}>
                          {binInfo.label}
                        </h3>
                        <p className="mt-1 text-sm font-medium text-[#2A3730]">
                          Material terdeteksi:{' '}
                          <span className="font-bold underline decoration-current/30 underline-offset-4">
                            {materialInfo.displayName}
                          </span>
                        </p>
                      </div>
                      <div className="rounded-xl bg-white/85 px-3.5 py-2 text-right shadow-2xs ring-1 ring-black/6">
                        <div className="text-[10px] font-semibold uppercase tracking-wider text-[#526058]">
                          Keyakinan
                        </div>
                        <div className="font-mono text-2xl font-extrabold tabular-nums text-[#141E19]">
                          {(result.topConfidence * 100).toFixed(1)}%
                        </div>
                      </div>
                    </div>

                    {/* Practical disposal advice */}
                    <div className="mt-4 flex items-start gap-2 rounded-xl bg-white/80 p-3 text-xs leading-relaxed text-[#2A3730] ring-1 ring-black/5">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                      <div>
                        <strong className="font-semibold text-[#141E19]">Panduan Pembuangan:</strong>{' '}
                        {materialInfo.disposalTip}
                      </div>
                    </div>
                  </div>
                )
              )}

              {/* Top-3 Material Classes Card (Exact Section 4 Gradio spec) */}
              <div className="rounded-2xl border border-[#141E19]/12 bg-white p-5 shadow-xs">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                    Top-3 Kelas Material
                  </h4>
                  <button
                    type="button"
                    onClick={() => setShowAllClasses((v) => !v)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] hover:underline"
                  >
                    {showAllClasses ? (
                      <>
                        Ringkas (Top-3) <ChevronUp className="h-3.5 w-3.5" />
                      </>
                    ) : (
                      <>
                        Lihat 9 Kelas &amp; TTA <ChevronDown className="h-3.5 w-3.5" />
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-3.5 space-y-3">
                  {(showAllClasses ? result.allClasses : result.top3).map((item, idx) => {
                    const meta = BIN_META[item.bin];
                    const pct = item.probability * 100;
                    return (
                      <div key={item.label}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[10px] font-bold text-[#68776E]">
                              #{idx + 1}
                            </span>
                            <span className="font-bold capitalize text-[#141E19]">
                              {MATERIAL_META[item.label].displayName}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F6F5F0] px-2 py-0.5 text-[10px] font-semibold text-[#4A5A52]">
                              <span className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`} />
                              {meta.shortLabel}
                            </span>
                          </div>
                          <span className="font-mono font-bold tabular-nums text-[#141E19]">
                            {pct.toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#ECEAE2]">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(1.5, pct)}%`,
                              backgroundColor: idx === 0 ? meta.accentHex : '#7B8A81',
                            }}
                          />
                        </div>
                        {showAllClasses && item.mirrorProbability !== null && (
                          <div className="mt-1 flex gap-3 font-mono text-[10px] text-[#68776E]">
                            <span>Asli: {(item.origProbability * 100).toFixed(1)}%</span>
                            <span>Cermin: {(item.mirrorProbability * 100).toFixed(1)}%</span>
                            <span>Rata-rata TTA: {pct.toFixed(1)}%</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {showAllClasses && (
                  <div className="mt-4 flex items-center gap-3 border-t border-[#141E19]/8 pt-3">
                    <img
                      src={result.preview224Url}
                      alt="Input 224x224"
                      className="h-14 w-14 rounded-lg border border-[#141E19]/12 object-cover"
                    />
                    <div className="text-[11px] leading-snug text-[#526058]">
                      <div className="font-semibold text-[#141E19]">
                        Tensor Masukan 224×224 RGB (Normalisasi ImageNet)
                      </div>
                      Citra di atas adalah masukan eksak yang dilihat EfficientNet-B0 setelah
                      konversi RGB dan <em>resize</em> 224×224 piksel.
                    </div>
                  </div>
                )}
              </div>

              {/* Human-in-the-Loop Correction Card (Exact Section 4 Feature) */}
              <div className="rounded-2xl border border-[#141E19]/12 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#37463E]">
                      Koreksi Pengguna (Loop Pelatihan Ulang)
                    </h4>
                    <p className="mt-0.5 text-[11px] text-[#526058]">
                      Jika tebakan model meleset, pilih label material yang benar. Foto &amp; label
                      disimpan ke antrean koreksi untuk dimasukkan ke data latih berikutnya (Gambar 1).
                    </p>
                  </div>
                </div>

                <div className="mt-3 grid gap-2.5 sm:grid-cols-12">
                  <select
                    aria-label="Pilih label material yang benar"
                    value={correctionLabel}
                    onChange={(e) => setCorrectionLabel(e.target.value as WasteClass)}
                    className="rounded-xl border border-[#141E19]/15 bg-[#FAFAF7] px-3 py-2 text-xs font-semibold text-[#141E19] focus:border-[#15803D] focus:outline-none sm:col-span-5"
                  >
                    {WASTE_CLASSES.map((cls) => (
                      <option key={cls} value={cls}>
                        {MATERIAL_META[cls].displayName} ({BIN_META[MATERIAL_META[cls].bin].shortLabel})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={correctionNote}
                    onChange={(e) => setCorrectionNote(e.target.value)}
                    placeholder="Catatan opsional (mis. lokasi/pencahayaan)"
                    className="rounded-xl border border-[#141E19]/15 bg-[#FAFAF7] px-3 py-2 text-xs text-[#141E19] placeholder:text-[#7B8A81] focus:border-[#15803D] focus:outline-none sm:col-span-4"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCorrection}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#141E19] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#23322A] sm:col-span-3"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Simpan
                  </button>
                </div>

                {correctionSavedMsg && (
                  <div className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{correctionSavedMsg}</span>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Collapsible Corrections Queue Drawer */}
      {showCorrectionsDrawer && (
        <div className="mt-6 rounded-2xl border border-[#141E19]/15 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#141E19]/10 pb-3">
            <div>
              <h3 className="text-sm font-bold text-[#141E19]">
                Antrean Koreksi untuk Pelatihan Ulang ({corrections.length} sampel)
              </h3>
              <p className="text-xs text-[#526058]">
                Disimpan lokal di browser. Ekspor bundel JSON untuk dimasukkan ke pipeline{' '}
                <code className="font-mono text-[#141E19]">ml/dataset_pipeline.py --corrections-dir</code>.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {corrections.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={() => downloadCorrectionsBundle(corrections)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#14532D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Ekspor JSON
                  </button>
                  <button
                    type="button"
                    onClick={() => setCorrections(clearAllCorrections())}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Hapus Semua
                  </button>
                </>
              )}
              <button
                type="button"
                aria-label="Tutup panel koreksi"
                onClick={() => setShowCorrectionsDrawer(false)}
                className="rounded-lg p-1.5 text-[#526058] hover:bg-[#F6F5F0]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {corrections.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#68776E]">
              Belum ada koreksi tersimpan. Uji sebuah foto dan klik <strong>Simpan</strong> pada
              kotak Koreksi Pengguna untuk menambah data latih baru.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {corrections.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center gap-3 rounded-xl border border-[#141E19]/10 bg-[#FAFAF7] p-2.5"
                >
                  <img
                    src={entry.imageDataUrl}
                    alt={entry.correctedClass}
                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <div className="truncate font-bold text-[#141E19]">
                      Benar: <span className="capitalize">{entry.correctedClass}</span> (
                      {BIN_META[entry.correctedBin].shortLabel})
                    </div>
                    <div className="truncate text-[11px] text-[#526058]">
                      Prediksi: {entry.predictedClass} ({(entry.predictedConfidence * 100).toFixed(0)}%)
                    </div>
                    {entry.note && (
                      <div className="truncate text-[10px] italic text-[#68776E]">"{entry.note}"</div>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Hapus koreksi"
                    onClick={() => setCorrections(deleteCorrectionEntry(entry.id))}
                    className="rounded-lg p-1.5 text-[#68776E] hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
