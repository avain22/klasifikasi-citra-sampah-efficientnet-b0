export type WasteClass =
  | 'baterai'
  | 'kaca'
  | 'kardus'
  | 'kertas'
  | 'logam'
  | 'organik'
  | 'plastik'
  | 'residu'
  | 'tekstil';

export type WasteBin = 'organik' | 'anorganik' | 'B3' | 'residu';

export interface ClassProbability {
  label: WasteClass;
  bin: WasteBin;
  probability: number;
  origProbability: number;
  mirrorProbability: number | null;
}

export interface ClassificationResult {
  topClass: WasteClass;
  topConfidence: number;
  bin: WasteBin;
  top3: ClassProbability[];
  allClasses: ClassProbability[];
  useTTA: boolean;
  latencyMs: number;
  preview224Url: string;
}

export interface CorrectionEntry {
  id: string;
  timestamp: string;
  imageDataUrl: string;
  predictedClass: WasteClass;
  predictedBin: WasteBin;
  predictedConfidence: number;
  correctedClass: WasteClass;
  correctedBin: WasteBin;
  note: string;
}

export interface SampleImageItem {
  id: WasteClass;
  label: WasteClass;
  title: string;
  bin: WasteBin;
  source: string;
  image: string;
}
