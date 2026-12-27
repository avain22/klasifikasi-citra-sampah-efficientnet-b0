"""
Two-stage EfficientNet-B0 Transfer Learning reproducing Section 4 & 5 of:
'Klasifikasi Citra Sampah untuk Pemilahan Organik, Anorganik, B3, dan Residu
Menggunakan Transfer Learning EfficientNet-B0 pada Gabungan Dataset Kaggle dan RealWaste'
(Kelompok 14 — Juara 1 / TOP 1 Mini Paper FORTRAN 2026, Universitas Telkom).
"""

from __future__ import annotations

import argparse
import json
import random
import shutil
import time
from pathlib import Path

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
from PIL import Image
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix, f1_score
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms
from tqdm import tqdm

from config import (
    CLASS_TO_BIN,
    CLASS_TO_IDX,
    CLASSES,
    DEFAULT_CONFIDENCE_THRESHOLD,
    IMAGENET_MEAN,
    IMAGENET_STD,
    INPUT_SIZE,
    OUTPUTS_DIR,
    PUBLIC_SAMPLES_DIR,
    SEED,
    STRICT_CONFIDENCE_THRESHOLD,
)


def seed_everything(seed: int = SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)


class WasteDataset(Dataset):
    def __init__(self, df: pd.DataFrame, transform: transforms.Compose) -> None:
        self.paths = df["path"].tolist()
        self.labels = [CLASS_TO_IDX[c] for c in df["label"].tolist()]
        self.sources = df["source"].tolist()
        self.transform = transform

    def __len__(self) -> int:
        return len(self.paths)

    def __getitem__(self, idx: int):
        with Image.open(self.paths[idx]) as img:
            rgb = img.convert("RGB")
        x = self.transform(rgb)
        return x, self.labels[idx], self.sources[idx], self.paths[idx]


def build_transforms():
    # Exact Table 4 augmentations: RandomResizedCrop(0.5-1.0), H/V flip, +-15 deg,
    # brightness/contrast/saturation (NO hue!), RandomErasing(p=0.25)
    train_tf = transforms.Compose(
        [
            transforms.RandomResizedCrop(INPUT_SIZE, scale=(0.5, 1.0)),
            transforms.RandomHorizontalFlip(p=0.5),
            transforms.RandomVerticalFlip(p=0.5),
            transforms.RandomRotation(degrees=15),
            transforms.ColorJitter(brightness=0.2, contrast=0.2, saturation=0.2, hue=0.0),
            transforms.ToTensor(),
            transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
            transforms.RandomErasing(p=0.25),
        ]
    )
    eval_tf = transforms.Compose(
        [
            transforms.Resize((INPUT_SIZE, INPUT_SIZE)),
            transforms.ToTensor(),
            transforms.Normalize(mean=IMAGENET_MEAN, std=IMAGENET_STD),
        ]
    )
    return train_tf, eval_tf


def compute_sqrt_class_weights(train_df: pd.DataFrame) -> torch.Tensor:
    counts = np.array([(train_df["label"] == c).sum() for c in CLASSES], dtype=np.float64)
    total = counts.sum()
    balanced = total / (len(CLASSES) * counts)
    sqrt_weights = np.sqrt(balanced)
    sqrt_weights = sqrt_weights / sqrt_weights.mean()
    return torch.tensor(sqrt_weights, dtype=torch.float32)


def build_model() -> nn.Module:
    model = models.efficientnet_b0(weights=models.EfficientNet_B0_Weights.IMAGENET1K_V1)
    in_features = model.classifier[1].in_features
    model.classifier[1] = nn.Linear(in_features, len(CLASSES))
    return model


@torch.no_grad()
def evaluate(
    model: nn.Module,
    loader: DataLoader,
    criterion: nn.Module,
    device: torch.device,
    use_tta: bool = True,
) -> dict:
    model.eval()
    total_loss = 0.0
    total_samples = 0
    all_probs: list[np.ndarray] = []
    all_labels: list[int] = []
    all_sources: list[str] = []
    all_paths: list[str] = []

    amp_enabled = device.type == "cuda"
    for x, y, sources, paths in loader:
        x = x.to(device, non_blocking=True)
        y = y.to(device, non_blocking=True)
        with torch.amp.autocast(device_type=device.type, enabled=amp_enabled):
            logits = model(x)
            loss = criterion(logits, y)
            probs = torch.softmax(logits, dim=1)
            if use_tta:
                logits_flip = model(torch.flip(x, dims=[3]))
                probs = 0.5 * (probs + torch.softmax(logits_flip, dim=1))

        total_loss += float(loss.item()) * x.size(0)
        total_samples += x.size(0)
        all_probs.append(probs.float().cpu().numpy())
        all_labels.extend(y.cpu().tolist())
        all_sources.extend(list(sources))
        all_paths.extend(list(paths))

    probs_arr = np.concatenate(all_probs, axis=0)
    y_true = np.array(all_labels, dtype=int)
    y_pred = probs_arr.argmax(axis=1)
    max_conf = probs_arr.max(axis=1)

    acc_9 = float(accuracy_score(y_true, y_pred))
    macro_f1 = float(f1_score(y_true, y_pred, average="macro"))

    bin_true = [CLASS_TO_BIN[CLASSES[i]] for i in y_true]
    bin_pred = [CLASS_TO_BIN[CLASSES[i]] for i in y_pred]
    acc_bin = float(accuracy_score(bin_true, bin_pred))

    sources_arr = np.array(all_sources)
    kaggle_mask = sources_arr == "kaggle"
    real_mask = sources_arr == "realwaste"

    acc_kaggle = float(accuracy_score(y_true[kaggle_mask], y_pred[kaggle_mask])) if kaggle_mask.any() else 0.0
    acc_real = float(accuracy_score(y_true[real_mask], y_pred[real_mask])) if real_mask.any() else 0.0
    acc_real_bin = (
        float(
            accuracy_score(
                [bin_true[i] for i in np.where(real_mask)[0]],
                [bin_pred[i] for i in np.where(real_mask)[0]],
            )
        )
        if real_mask.any()
        else 0.0
    )

    thresholds = {}
    for th in [DEFAULT_CONFIDENCE_THRESHOLD, STRICT_CONFIDENCE_THRESHOLD]:
        answered = max_conf >= th
        cov = float(answered.mean())
        acc_ans = float(accuracy_score(y_true[answered], y_pred[answered])) if answered.any() else 0.0
        thresholds[f"{int(th * 100)}"] = {
            "coverage_pct": round(cov * 100, 2),
            "accuracy_pct": round(acc_ans * 100, 2),
        }

    report = classification_report(
        y_true, y_pred, target_names=CLASSES, output_dict=True, zero_division=0
    )
    per_class = {
        cls: {
            "precision": round(report[cls]["precision"] * 100, 1),
            "recall": round(report[cls]["recall"] * 100, 1),
            "f1": round(report[cls]["f1-score"] * 100, 1),
            "support": int(report[cls]["support"]),
        }
        for cls in CLASSES
    }

    cm = confusion_matrix(y_true, y_pred, labels=list(range(len(CLASSES)))).tolist()

    return {
        "loss": round(total_loss / max(1, total_samples), 4),
        "accuracy_9_class_pct": round(acc_9 * 100, 2),
        "macro_f1_pct": round(macro_f1 * 100, 2),
        "accuracy_4_bin_pct": round(acc_bin * 100, 2),
        "accuracy_kaggle_pct": round(acc_kaggle * 100, 2),
        "accuracy_realwaste_pct": round(acc_real * 100, 2),
        "accuracy_realwaste_bin_pct": round(acc_real_bin * 100, 2),
        "thresholds": thresholds,
        "per_class": per_class,
        "confusion_matrix": cm,
        "_probs": probs_arr,
        "_y_true": y_true,
        "_y_pred": y_pred,
        "_sources": all_sources,
        "_paths": all_paths,
    }


def export_curated_samples(eval_res: dict) -> list[dict]:
    """Export 9 representative real test images (1 per class, preferring RealWaste CC BY 4.0) for the live web demo."""
    PUBLIC_SAMPLES_DIR.mkdir(parents=True, exist_ok=True)
    probs = eval_res["_probs"]
    y_true = eval_res["_y_true"]
    y_pred = eval_res["_y_pred"]
    sources = eval_res["_sources"]
    paths = eval_res["_paths"]

    manifest: list[dict] = []
    for idx, cls in enumerate(CLASSES):
        # Prefer RealWaste (CC BY 4.0) correctly classified with crisp confidence (~0.85-0.98)
        candidates = []
        for i in range(len(y_true)):
            if y_true[i] == idx and y_pred[i] == idx:
                src_priority = 0 if sources[i] == "realwaste" else 1
                conf = float(probs[i, idx])
                candidates.append((src_priority, -conf, i))
        candidates.sort()
        if not candidates:
            continue
        # Pick a clean, confident sample (top candidate)
        _, _, best_i = candidates[0]
        src_path = Path(paths[best_i])
        out_name = f"{cls}.jpg"
        out_path = PUBLIC_SAMPLES_DIR / out_name

        with Image.open(src_path) as im:
            rgb = im.convert("RGB")
            rgb.thumbnail((448, 448), Image.Resampling.LANCZOS)
            rgb.save(out_path, format="JPEG", quality=88, optimize=True)

        manifest.append(
            {
                "id": cls,
                "label": cls,
                "bin": CLASS_TO_BIN[cls],
                "source": "RealWaste (CC BY 4.0)" if sources[best_i] == "realwaste" else "Kaggle Test Set",
                "image": f"/samples/{out_name}",
            }
        )
    return manifest


def run_stage(
    stage_name: str,
    model: nn.Module,
    train_loader: DataLoader,
    val_loader: DataLoader,
    criterion: nn.Module,
    device: torch.device,
    epochs: int,
    max_lr: float,
    best_f1: float,
    ckpt_path: Path,
    history: list[dict],
    epoch_offset: int,
) -> float:
    params = [p for p in model.parameters() if p.requires_grad]
    optimizer = torch.optim.AdamW(params, lr=max_lr, weight_decay=1e-4)
    scheduler = torch.optim.lr_scheduler.OneCycleLR(
        optimizer,
        max_lr=max_lr,
        epochs=epochs,
        steps_per_epoch=len(train_loader),
    )
    amp_enabled = device.type == "cuda"
    scaler = torch.amp.GradScaler("cuda", enabled=amp_enabled)

    for ep in range(1, epochs + 1):
        t0 = time.time()
        model.train()
        running_loss = 0.0
        correct = 0
        total = 0

        pbar = tqdm(train_loader, desc=f"{stage_name} Ep {ep}/{epochs}", leave=False)
        for x, y, _, _ in pbar:
            x = x.to(device, non_blocking=True)
            y = y.to(device, non_blocking=True)
            optimizer.zero_grad(set_to_none=True)
            with torch.amp.autocast(device_type=device.type, enabled=amp_enabled):
                logits = model(x)
                loss = criterion(logits, y)
            scaler.scale(loss).backward()
            scaler.step(optimizer)
            scaler.update()
            scheduler.step()

            running_loss += float(loss.item()) * x.size(0)
            correct += int((logits.argmax(dim=1) == y).sum().item())
            total += x.size(0)
            pbar.set_postfix(loss=f"{running_loss / total:.3f}", acc=f"{100 * correct / total:.1f}%")

        train_loss = round(running_loss / max(1, total), 4)
        train_acc = round(100.0 * correct / max(1, total), 2)
        val_res = evaluate(model, val_loader, criterion, device, use_tta=False)
        elapsed = round(time.time() - t0, 1)

        val_f1 = val_res["macro_f1_pct"]
        record = {
            "epoch": epoch_offset + ep,
            "stage": stage_name,
            "train_loss": train_loss,
            "val_loss": val_res["loss"],
            "train_acc": train_acc,
            "val_acc": val_res["accuracy_9_class_pct"],
            "val_macro_f1": val_f1,
            "elapsed_sec": elapsed,
        }
        history.append(record)
        print(
            f"[{stage_name} {ep}/{epochs}] "
            f"train_loss={train_loss:.4f} val_loss={val_res['loss']:.4f} "
            f"train_acc={train_acc:.2f}% val_acc={val_res['accuracy_9_class_pct']:.2f}% "
            f"val_macro_f1={val_f1:.2f}% ({elapsed}s)"
        )

        if val_f1 > best_f1:
            best_f1 = val_f1
            torch.save(
                {
                    "model_state_dict": model.state_dict(),
                    "classes": CLASSES,
                    "class_to_bin": CLASS_TO_BIN,
                    "input_size": INPUT_SIZE,
                    "val_macro_f1": best_f1,
                },
                ckpt_path,
            )
    return best_f1


def main() -> None:
    parser = argparse.ArgumentParser(description="Train EfficientNet-B0 (S2) exact reproduction")
    parser.add_argument("--manifest", type=Path, default=OUTPUTS_DIR / "manifest_s2.csv")
    parser.add_argument("--batch-size", type=int, default=64)
    parser.add_argument("--stage1-epochs", type=int, default=2)
    parser.add_argument("--stage2-epochs", type=int, default=10)
    parser.add_argument("--num-workers", type=int, default=4)
    parser.add_argument("--eval-only", action="store_true", help="Skip training and evaluate saved checkpoint")
    args = parser.parse_args()

    seed_everything(SEED)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Using device: {device}" + (f" ({torch.cuda.get_device_name(0)})" if device.type == "cuda" else ""))

    df = pd.read_csv(args.manifest)
    train_df = df[df["split"] == "train"].reset_index(drop=True)
    val_df = df[df["split"] == "val"].reset_index(drop=True)
    test_df = df[df["split"] == "test"].reset_index(drop=True)
    print(f"Split sizes -> train={len(train_df)}, val={len(val_df)}, test={len(test_df)}")

    train_tf, eval_tf = build_transforms()
    class_weights = compute_sqrt_class_weights(train_df).to(device)
    criterion = nn.CrossEntropyLoss(weight=class_weights, label_smoothing=0.1)

    model = build_model().to(device)
    ckpt_path = OUTPUTS_DIR / "efficientnet_b0_s2_best.pth"
    history: list[dict] = []
    best_f1 = -1.0

    if not args.eval_only:
        train_loader = DataLoader(
            WasteDataset(train_df, train_tf),
            batch_size=args.batch_size,
            shuffle=True,
            num_workers=args.num_workers,
            pin_memory=(device.type == "cuda"),
            persistent_workers=(args.num_workers > 0),
        )
        val_loader = DataLoader(
            WasteDataset(val_df, eval_tf),
            batch_size=args.batch_size,
            shuffle=False,
            num_workers=args.num_workers,
            pin_memory=(device.type == "cuda"),
            persistent_workers=(args.num_workers > 0),
        )

        # Stage 1: Freeze feature extractor, train linear classifier (2 epochs, lr=1e-3)
        for p in model.features.parameters():
            p.requires_grad = False
        best_f1 = run_stage(
            "Stage1-Frozen",
            model,
            train_loader,
            val_loader,
            criterion,
            device,
            epochs=args.stage1_epochs,
            max_lr=1e-3,
            best_f1=best_f1,
            ckpt_path=ckpt_path,
            history=history,
            epoch_offset=0,
        )

        # Stage 2: Unfreeze all layers, fine-tune (10 epochs, lr=2e-4)
        for p in model.parameters():
            p.requires_grad = True
        best_f1 = run_stage(
            "Stage2-FullFineTune",
            model,
            train_loader,
            val_loader,
            criterion,
            device,
            epochs=args.stage2_epochs,
            max_lr=2e-4,
            best_f1=best_f1,
            ckpt_path=ckpt_path,
            history=history,
            epoch_offset=args.stage1_epochs,
        )
        del train_loader, val_loader

    # Load best checkpoint & evaluate on test set with TTA (original + horizontal flip)
    ckpt = torch.load(ckpt_path, map_location=device, weights_only=True)
    model.load_state_dict(ckpt["model_state_dict"])
    if best_f1 < 0:
        best_f1 = float(ckpt.get("val_macro_f1", 0.0))

    test_loader = DataLoader(
        WasteDataset(test_df, eval_tf),
        batch_size=args.batch_size,
        shuffle=False,
        num_workers=0,
        pin_memory=(device.type == "cuda"),
    )
    test_res = evaluate(model, test_loader, criterion, device, use_tta=True)
    samples_manifest = export_curated_samples(test_res)

    # Strip internal numpy arrays before JSON serialization
    public_test_metrics = {k: v for k, v in test_res.items() if not k.startswith("_")}
    result_payload = {
        "architecture": "EfficientNet-B0 (ImageNet-1K -> 9 classes -> 4 bins)",
        "best_val_macro_f1_pct": best_f1,
        "test_tta": public_test_metrics,
        "history": history,
        "samples": samples_manifest,
    }

    metrics_path = OUTPUTS_DIR / "metrics_s2.json"
    metrics_path.write_text(json.dumps(result_payload, indent=2), encoding="utf-8")

    print("\n=== Final Test Evaluation (S2 with TTA) ===")
    print(f"  9-Class Accuracy : {public_test_metrics['accuracy_9_class_pct']}%")
    print(f"  Macro-F1         : {public_test_metrics['macro_f1_pct']}%")
    print(f"  4-Bin Accuracy   : {public_test_metrics['accuracy_4_bin_pct']}%")
    print(f"  Kaggle Test Acc  : {public_test_metrics['accuracy_kaggle_pct']}%")
    print(f"  RealWaste Acc    : {public_test_metrics['accuracy_realwaste_pct']}%")
    print(f"  RealWaste Bin Acc: {public_test_metrics['accuracy_realwaste_bin_pct']}%")
    print(f"  Thresholds       : {public_test_metrics['thresholds']}")
    print(f"Saved checkpoint -> {ckpt_path}")
    print(f"Saved metrics    -> {metrics_path}")
    print(f"Exported {len(samples_manifest)} sample test images -> {PUBLIC_SAMPLES_DIR}")


if __name__ == "__main__":
    main()
