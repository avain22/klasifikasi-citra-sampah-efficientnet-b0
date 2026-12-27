"""
Gradio Web Demo reproducing Section 4 of Kelompok 14 FORTRAN 2026 paper:
- Upload or capture photo via webcam
- Runs EfficientNet-B0 with Test-Time Augmentation (original + horizontal mirror average)
- Displays Waste Bin Category (Organik / Anorganik / B3 / Residu), Top-3 Material Classes & Confidence
- Applies 50% confidence threshold ("Belum Yakin" + saran foto ulang)
- Human-in-the-Loop correction widget saving misclassified photos to ml/corrections/<label>/ for retraining
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import gradio as gr
import numpy as np
import onnxruntime as ort
from PIL import Image, ImageOps

from config import (
    CLASS_TO_BIN,
    CLASSES,
    CORRECTIONS_DIR,
    DEFAULT_CONFIDENCE_THRESHOLD,
    IMAGENET_MEAN,
    IMAGENET_STD,
    INPUT_SIZE,
    PUBLIC_MODELS_DIR,
)

ONNX_PATH = PUBLIC_MODELS_DIR / "efficientnet_b0_waste.onnx"

BIN_DISPLAY = {
    "organik": "🟢 ORGANIK (Tempat Sampah Hijau)",
    "anorganik": "🟡 ANORGANIK (Tempat Sampah Kuning)",
    "B3": "🔴 B3 — Bahan Berbahaya & Beracun (Tempat Sampah Merah)",
    "residu": "⚫ RESIDU (Tempat Sampah Abu-abu)",
}


def load_session() -> ort.InferenceSession:
    if not ONNX_PATH.exists():
        raise FileNotFoundError(
            f"Model ONNX belum tersedia di {ONNX_PATH}. Jalankan ml/train.py lalu ml/export_onnx.py terlebih dahulu."
        )
    return ort.InferenceSession(str(ONNX_PATH), providers=["CPUExecutionProvider"])


def preprocess(img: Image.Image) -> np.ndarray:
    rgb = img.convert("RGB").resize((INPUT_SIZE, INPUT_SIZE), Image.Resampling.BILINEAR)
    arr = np.asarray(rgb, dtype=np.float32) / 255.0
    mean = np.array(IMAGENET_MEAN, dtype=np.float32)
    std = np.array(IMAGENET_STD, dtype=np.float32)
    arr = (arr - mean) / std
    return np.transpose(arr, (2, 0, 1))  # CHW


def softmax(logits: np.ndarray) -> np.ndarray:
    shifted = logits - np.max(logits, axis=-1, keepdims=True)
    exp = np.exp(shifted)
    return exp / np.sum(exp, axis=-1, keepdims=True)


SESSION: ort.InferenceSession | None = None


def predict_waste(img: Image.Image | None, threshold_pct: float, use_tta: bool):
    global SESSION
    if img is None:
        return "Silakan unggah atau potret satu benda sampah terlebih dahulu.", {}, None

    if SESSION is None:
        SESSION = load_session()

    x_orig = preprocess(img)
    if use_tta:
        x_flip = preprocess(ImageOps.mirror(img))
        batch = np.stack([x_orig, x_flip], axis=0)
        logits = SESSION.run(["logits"], {"input": batch})[0]
        probs = softmax(logits).mean(axis=0)
    else:
        logits = SESSION.run(["logits"], {"input": x_orig[None, ...]})[0]
        probs = softmax(logits)[0]

    order = np.argsort(probs)[::-1]
    top_idx = int(order[0])
    top_cls = CLASSES[top_idx]
    top_prob = float(probs[top_idx])
    threshold = threshold_pct / 100.0

    top3 = {CLASSES[int(i)]: float(probs[int(i)]) for i in order[:3]}

    if top_prob < threshold:
        verdict = (
            f"### ⚠️ Belum Yakin ({top_prob * 100:.1f}% < ambang {threshold_pct:.0f}%)\n\n"
            "Model belum cukup yakin untuk menentukan tempat sampah secara pasti. "
            "**Disarankan memotret ulang** dengan pencahayaan lebih jelas dan fokus pada satu benda sampah."
        )
    else:
        bin_name = CLASS_TO_BIN[top_cls]
        verdict = (
            f"### {BIN_DISPLAY[bin_name]}\n\n"
            f"- **Material Terdeteksi:** `{top_cls}`\n"
            f"- **Tingkat Keyakinan:** **{top_prob * 100:.1f}%** (TTA: {'Aktif' if use_tta else 'Nonaktif'})\n"
            f"- **Ambang Keyakinan:** {threshold_pct:.0f}%"
        )

    state = {"predicted": top_cls, "confidence": round(top_prob, 4)}
    return verdict, top3, state


def save_correction(img: Image.Image | None, correct_label: str, pred_state: dict | None):
    if img is None:
        return "⚠️ Belum ada foto untuk dikoreksi."
    if not correct_label:
        return "⚠️ Pilih label material yang benar terlebih dahulu."

    target_dir = CORRECTIONS_DIR / correct_label
    target_dir.mkdir(parents=True, exist_ok=True)
    ts = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    img_path = target_dir / f"corr_{ts}.jpg"
    img.convert("RGB").save(img_path, format="JPEG", quality=92)

    log_path = CORRECTIONS_DIR / "corrections_log.jsonl"
    entry = {
        "timestamp": ts,
        "file": str(img_path),
        "correct_label": correct_label,
        "correct_bin": CLASS_TO_BIN[correct_label],
        "model_predicted": (pred_state or {}).get("predicted"),
        "model_confidence": (pred_state or {}).get("confidence"),
    }
    with log_path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")

    return (
        f"✅ Koreksi tersimpan ke `{img_path.relative_to(CORRECTIONS_DIR.parent)}` "
        f"(label: **{correct_label}** → tempat sampah **{CLASS_TO_BIN[correct_label]}**). "
        "Siap dimasukkan ke pelatihan ulang berikutnya!"
    )


def build_interface() -> gr.Blocks:
    with gr.Blocks(title="Pilah Sampah AI — EfficientNet-B0 (Kelompok 14 FORTRAN 2026)") as demo:
        gr.Markdown(
            "# ♻️ Klasifikasi Citra Sampah — EfficientNet-B0\n"
            "**Juara 1 (TOP 1 Mini Paper) FORTRAN 2026 · Kelompok 14 (DSIS) · Universitas Telkom**\n\n"
            "Unggah atau potret satu benda sampah untuk mengetahui **jenis material (9 kelas)** "
            "dan **kategori tempat sampah (Organik, Anorganik, B3, atau Residu)**."
        )

        pred_state = gr.State(value=None)

        with gr.Row():
            with gr.Column(scale=1):
                img_input = gr.Image(
                    type="pil",
                    sources=["upload", "webcam"],
                    label="Foto Sampah (1 objek)",
                )
                threshold_slider = gr.Slider(
                    minimum=30,
                    maximum=90,
                    value=int(DEFAULT_CONFIDENCE_THRESHOLD * 100),
                    step=5,
                    label="Ambang Keyakinan (%) — Default Paper: 50%",
                )
                tta_checkbox = gr.Checkbox(
                    value=True,
                    label="Aktifkan Test-Time Augmentation (rata-rata citra asli & cermin)",
                )
                run_btn = gr.Button("Klasifikasikan Sampah", variant="primary")

            with gr.Column(scale=1):
                verdict_md = gr.Markdown("### Menunggu foto sampah...")
                top3_out = gr.Label(num_top_classes=3, label="Top-3 Kelas Material")

                gr.Markdown("---\n#### Koreksi Pengguna (Pelatihan Ulang)")
                correct_dd = gr.Dropdown(
                    choices=CLASSES,
                    label="Jika tebakan salah, pilih label material yang benar:",
                )
                corr_btn = gr.Button("Simpan Koreksi ke Folder Latih")
                corr_status = gr.Markdown("")

        run_btn.click(
            fn=predict_waste,
            inputs=[img_input, threshold_slider, tta_checkbox],
            outputs=[verdict_md, top3_out, pred_state],
        )
        img_input.change(
            fn=predict_waste,
            inputs=[img_input, threshold_slider, tta_checkbox],
            outputs=[verdict_md, top3_out, pred_state],
        )
        corr_btn.click(
            fn=save_correction,
            inputs=[img_input, correct_dd, pred_state],
            outputs=[corr_status],
        )

    return demo


if __name__ == "__main__":
    app = build_interface()
    app.launch()
