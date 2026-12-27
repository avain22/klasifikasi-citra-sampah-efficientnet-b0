import type { CorrectionEntry, WasteClass } from '../types/waste';
import { CLASS_TO_BIN } from './wasteModel';

const STORAGE_KEY = 'pilahsampah_corrections_v1';

export function loadCorrections(): CorrectionEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCorrectionEntry(params: {
  imageDataUrl: string;
  predictedClass: WasteClass;
  predictedConfidence: number;
  correctedClass: WasteClass;
  note: string;
}): CorrectionEntry[] {
  const existing = loadCorrections();
  const entry: CorrectionEntry = {
    id: `corr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    imageDataUrl: params.imageDataUrl,
    predictedClass: params.predictedClass,
    predictedBin: CLASS_TO_BIN[params.predictedClass],
    predictedConfidence: Number(params.predictedConfidence.toFixed(4)),
    correctedClass: params.correctedClass,
    correctedBin: CLASS_TO_BIN[params.correctedClass],
    note: params.note.trim(),
  };
  const updated = [entry, ...existing].slice(0, 80);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Trim oldest entries if quota is reached
    const trimmed = updated.slice(0, 25);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
    return trimmed;
  }
  return updated;
}

export function deleteCorrectionEntry(id: string): CorrectionEntry[] {
  const updated = loadCorrections().filter((item) => item.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

export function clearAllCorrections(): CorrectionEntry[] {
  localStorage.removeItem(STORAGE_KEY);
  return [];
}

export function downloadCorrectionsBundle(entries: CorrectionEntry[]): void {
  const payload = {
    schema: 'pilahsampah-retraining-corrections-v1',
    project: 'Kelompok 14 — Juara 1 FORTRAN 2026 (EfficientNet-B0 Waste Classifier)',
    exportedAt: new Date().toISOString(),
    count: entries.length,
    retrainingInstructions:
      'Ekstrak base64 JPEG ke folder ml/corrections/<correctedClass>/ lalu jalankan: python ml/dataset_pipeline.py --corrections-dir ml/corrections && python ml/train.py',
    items: entries,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `koreksi-sampah-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
