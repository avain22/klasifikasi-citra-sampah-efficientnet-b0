import { mkdirSync, copyFileSync, existsSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const ortDist = resolve('node_modules/onnxruntime-web/dist');
const outDir = resolve('public/ort');

if (!existsSync(ortDist)) {
  console.warn('[copy-ort-wasm] onnxruntime-web/dist not found; skipping.');
  process.exit(0);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const wanted = ['ort-wasm-simd-threaded.wasm', 'ort-wasm-simd-threaded.mjs'];
for (const file of wanted) {
  const src = join(ortDist, file);
  if (existsSync(src)) {
    copyFileSync(src, join(outDir, file));
  }
}

console.log(`[copy-ort-wasm] Copied ${wanted.length} WASM runtime assets -> public/ort/`);
