"""Export trained EfficientNet-B0 PyTorch checkpoint to self-contained browser-ready ONNX."""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np
import onnx
import onnxruntime as ort
import torch
import torch.nn as nn
from torchvision import models

from config import (
    CLASS_TO_BIN,
    CLASSES,
    DEFAULT_CONFIDENCE_THRESHOLD,
    IMAGENET_MEAN,
    IMAGENET_STD,
    INPUT_SIZE,
    OUTPUTS_DIR,
    PUBLIC_MODELS_DIR,
)


def main() -> None:
    PUBLIC_MODELS_DIR.mkdir(parents=True, exist_ok=True)
    ckpt_path = OUTPUTS_DIR / "efficientnet_b0_s2_best.pth"
    onnx_path = PUBLIC_MODELS_DIR / "efficientnet_b0_waste.onnx"
    meta_path = PUBLIC_MODELS_DIR / "model_meta.json"

    if not ckpt_path.exists():
        raise FileNotFoundError(f"Checkpoint not found: {ckpt_path}. Run ml/train.py first.")

    model = models.efficientnet_b0(weights=None)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features, len(CLASSES))
    ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=True)
    model.load_state_dict(ckpt["model_state_dict"])
    model.eval()

    dummy = torch.randn(1, 3, INPUT_SIZE, INPUT_SIZE, dtype=torch.float32)

    # Export using legacy TorchScript exporter (single self-contained file, maximum onnxruntime-web compatibility)
    torch.onnx.export(
        model,
        dummy,
        str(onnx_path),
        export_params=True,
        opset_version=17,
        do_constant_folding=True,
        input_names=["input"],
        output_names=["logits"],
        dynamic_axes={"input": {0: "batch"}, "logits": {0: "batch"}},
        dynamo=False,
    )

    # Ensure single file (no external .data sidecar)
    proto = onnx.load(str(onnx_path))
    onnx.checker.check_model(proto)
    onnx.save(proto, str(onnx_path), save_as_external_data=False)

    # Verify numerical parity between PyTorch and ONNX Runtime on batch=2 (original + mirror TTA)
    test_batch = torch.randn(2, 3, INPUT_SIZE, INPUT_SIZE, dtype=torch.float32)
    with torch.no_grad():
        pt_out = model(test_batch).numpy()

    sess = ort.InferenceSession(str(onnx_path), providers=["CPUExecutionProvider"])
    ort_out = sess.run(["logits"], {"input": test_batch.numpy()})[0]
    max_diff = float(np.max(np.abs(pt_out - ort_out)))
    pt_probs = torch.softmax(torch.from_numpy(pt_out), dim=1).numpy()
    ort_probs = torch.softmax(torch.from_numpy(ort_out), dim=1).numpy()
    max_prob_diff = float(np.max(np.abs(pt_probs - ort_probs)))
    size_mb = onnx_path.stat().st_size / (1024 * 1024)

    metrics_file = OUTPUTS_DIR / "metrics_s2.json"
    repro_metrics = json.loads(metrics_file.read_text(encoding="utf-8")) if metrics_file.exists() else {}

    meta = {
        "model_file": "/models/efficientnet_b0_waste.onnx",
        "architecture": "EfficientNet-B0",
        "parameters": 5288548,
        "input_name": "input",
        "output_name": "logits",
        "input_size": INPUT_SIZE,
        "mean": list(IMAGENET_MEAN),
        "std": list(IMAGENET_STD),
        "classes": CLASSES,
        "class_to_bin": CLASS_TO_BIN,
        "default_threshold": DEFAULT_CONFIDENCE_THRESHOLD,
        "tta": "average(original, horizontal_flip)",
        "size_mb": round(size_mb, 2),
        "onnx_max_logit_diff": round(max_diff, 6),
        "onnx_max_prob_diff": round(max_prob_diff, 6),
        "reproduced_metrics": repro_metrics.get("test_tta", {}),
        "samples": repro_metrics.get("samples", []),
    }
    meta_path.write_text(json.dumps(meta, indent=2), encoding="utf-8")

    print(f"Exported ONNX -> {onnx_path} ({size_mb:.2f} MB)")
    print(f"PyTorch vs ONNX max logit diff: {max_diff:.2e} | max prob diff: {max_prob_diff:.2e}")
    assert max_prob_diff < 5e-3, f"ONNX probability parity check failed: {max_prob_diff}"
    print(f"Saved model metadata -> {meta_path}")


if __name__ == "__main__":
    main()
