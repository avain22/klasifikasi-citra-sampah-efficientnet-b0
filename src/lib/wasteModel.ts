import * as ort from 'onnxruntime-web/wasm';
import type { ClassificationResult, ClassProbability, WasteBin, WasteClass } from '../types/waste';

export const WASTE_CLASSES: WasteClass[] = [
  'baterai',
  'kaca',
  'kardus',
  'kertas',
  'logam',
  'organik',
  'plastik',
  'residu',
  'tekstil',
];

export const CLASS_TO_BIN: Record<WasteClass, WasteBin> = {
  baterai: 'B3',
  kaca: 'anorganik',
  kardus: 'anorganik',
  kertas: 'anorganik',
  logam: 'anorganik',
  organik: 'organik',
  plastik: 'anorganik',
  residu: 'residu',
  tekstil: 'anorganik',
};

const INPUT_SIZE = 224;
const IMAGENET_MEAN = [0.485, 0.456, 0.406] as const;
const IMAGENET_STD = [0.229, 0.224, 0.225] as const;

let sessionPromise: Promise<ort.InferenceSession> | null = null;
let loadedSession: ort.InferenceSession | null = null;

export function isModelLoaded(): boolean {
  return loadedSession !== null;
}

export async function getWasteModelSession(): Promise<ort.InferenceSession> {
  if (loadedSession) return loadedSession;
  if (sessionPromise) return sessionPromise;

  const baseUrl = import.meta.env.BASE_URL || '/';
  ort.env.wasm.wasmPaths = `${baseUrl}ort/`;
  ort.env.wasm.numThreads =
    typeof self !== 'undefined' && self.crossOriginIsolated
      ? Math.min(4, navigator.hardwareConcurrency || 2)
      : 1;

  const modelUrl = `${baseUrl}models/efficientnet_b0_waste.onnx`;

  sessionPromise = ort.InferenceSession.create(modelUrl, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'all',
  })
    .then((session) => {
      loadedSession = session;
      return session;
    })
    .catch((err) => {
      sessionPromise = null;
      throw err;
    });

  return sessionPromise;
}

function softmax(logits: Float32Array, offset: number, length: number): number[] {
  let maxVal = -Infinity;
  for (let i = 0; i < length; i++) {
    const v = logits[offset + i];
    if (v > maxVal) maxVal = v;
  }
  const exps = new Array<number>(length);
  let sum = 0;
  for (let i = 0; i < length; i++) {
    const e = Math.exp(logits[offset + i] - maxVal);
    exps[i] = e;
    sum += e;
  }
  for (let i = 0; i < length; i++) {
    exps[i] /= sum;
  }
  return exps;
}

function preprocessImageToCHW(source: CanvasImageSource): {
  orig: Float32Array;
  mirror: Float32Array;
  preview224Url: string;
} {
  const canvas = document.createElement('canvas');
  canvas.width = INPUT_SIZE;
  canvas.height = INPUT_SIZE;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Gagal membuat konteks Canvas 2D untuk praproses citra.');
  }

  // Exact match to PIL.Image.convert('RGB').resize((224, 224))
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, INPUT_SIZE, INPUT_SIZE);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, INPUT_SIZE, INPUT_SIZE);

  const imageData = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE).data;
  const preview224Url = canvas.toDataURL('image/jpeg', 0.88);

  const planeSize = INPUT_SIZE * INPUT_SIZE;
  const orig = new Float32Array(3 * planeSize);
  const mirror = new Float32Array(3 * planeSize);

  for (let y = 0; y < INPUT_SIZE; y++) {
    const rowOffset = y * INPUT_SIZE;
    for (let x = 0; x < INPUT_SIZE; x++) {
      const srcPixelIdx = (rowOffset + x) * 4;
      const r = (imageData[srcPixelIdx] / 255 - IMAGENET_MEAN[0]) / IMAGENET_STD[0];
      const g = (imageData[srcPixelIdx + 1] / 255 - IMAGENET_MEAN[1]) / IMAGENET_STD[1];
      const b = (imageData[srcPixelIdx + 2] / 255 - IMAGENET_MEAN[2]) / IMAGENET_STD[2];

      const dstIdx = rowOffset + x;
      orig[dstIdx] = r;
      orig[planeSize + dstIdx] = g;
      orig[2 * planeSize + dstIdx] = b;

      const mirrorIdx = rowOffset + (INPUT_SIZE - 1 - x);
      mirror[mirrorIdx] = r;
      mirror[planeSize + mirrorIdx] = g;
      mirror[2 * planeSize + mirrorIdx] = b;
    }
  }

  return { orig, mirror, preview224Url };
}

export async function classifyWasteImage(
  source: CanvasImageSource,
  useTTA = true
): Promise<ClassificationResult> {
  const session = await getWasteModelSession();
  const t0 = performance.now();

  const { orig, mirror, preview224Url } = preprocessImageToCHW(source);
  const numClasses = WASTE_CLASSES.length;

  let origProbs: number[];
  let mirrorProbs: number[] | null = null;
  let finalProbs: number[];

  if (useTTA) {
    const batch = new Float32Array(orig.length + mirror.length);
    batch.set(orig, 0);
    batch.set(mirror, orig.length);
    const inputTensor = new ort.Tensor('float32', batch, [2, 3, INPUT_SIZE, INPUT_SIZE]);
    const outputs = await session.run({ input: inputTensor });
    const logits = outputs.logits.data as Float32Array;
    origProbs = softmax(logits, 0, numClasses);
    mirrorProbs = softmax(logits, numClasses, numClasses);
    finalProbs = origProbs.map((p, i) => 0.5 * (p + mirrorProbs![i]));
  } else {
    const inputTensor = new ort.Tensor('float32', orig, [1, 3, INPUT_SIZE, INPUT_SIZE]);
    const outputs = await session.run({ input: inputTensor });
    const logits = outputs.logits.data as Float32Array;
    origProbs = softmax(logits, 0, numClasses);
    finalProbs = origProbs;
  }

  const latencyMs = Math.max(1, Math.round(performance.now() - t0));

  const allClasses: ClassProbability[] = WASTE_CLASSES.map((label, i) => ({
    label,
    bin: CLASS_TO_BIN[label],
    probability: finalProbs[i],
    origProbability: origProbs[i],
    mirrorProbability: mirrorProbs ? mirrorProbs[i] : null,
  })).sort((a, b) => b.probability - a.probability);

  const top = allClasses[0];

  return {
    topClass: top.label,
    topConfidence: top.probability,
    bin: top.bin,
    top3: allClasses.slice(0, 3),
    allClasses,
    useTTA,
    latencyMs,
    preview224Url,
  };
}
