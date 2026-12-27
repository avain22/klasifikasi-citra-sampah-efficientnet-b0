"""
Exact dataset preparation & cleaning pipeline reproducing Section 3 of:
'Klasifikasi Citra Sampah untuk Pemilahan Organik, Anorganik, B3, dan Residu
Menggunakan Transfer Learning EfficientNet-B0 pada Gabungan Dataset Kaggle dan RealWaste'
(Kelompok 14 — Juara 1 / TOP 1 Mini Paper FORTRAN 2026, Universitas Telkom).
"""

from __future__ import annotations

import argparse
import hashlib
import json
import zipfile
from collections import Counter, defaultdict
from pathlib import Path

import imagehash
import numpy as np
import pandas as pd
from PIL import Image
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, f1_score
from sklearn.model_selection import StratifiedGroupKFold, train_test_split
from tqdm import tqdm

from config import (
    CACHE_DIR,
    CLASS_TO_BIN,
    CLASSES,
    KAGGLE_FOLDER_MAP,
    MAX_PER_CLASS,
    OUTPUTS_DIR,
    PHASH_HAMMING_THRESHOLD,
    REALWASTE_FOLDER_MAP,
    SEED,
)

IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}


class UnionFind:
    def __init__(self, n: int) -> None:
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x: int) -> int:
        while self.parent[x] != x:
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a: int, b: int) -> None:
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return
        if self.rank[ra] < self.rank[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra
        if self.rank[ra] == self.rank[rb]:
            self.rank[ra] += 1


def extract_if_needed(zip_path: Path, target_dir: Path) -> Path:
    if not target_dir.exists() or not any(target_dir.iterdir()):
        target_dir.mkdir(parents=True, exist_ok=True)
        print(f"Extracting {zip_path.name} -> {target_dir} ...")
        with zipfile.ZipFile(zip_path, "r") as zf:
            zf.extractall(target_dir)
    return target_dir


def find_class_root(base_dir: Path, expected_folders: set[str]) -> Path:
    for candidate in [base_dir, *base_dir.rglob("*")]:
        if candidate.is_dir():
            sub_names = {p.name for p in candidate.iterdir() if p.is_dir()}
            if len(sub_names & expected_folders) >= min(5, len(expected_folders)):
                return candidate
    raise FileNotFoundError(f"Could not find class folders under {base_dir}")


def md5_file(path: Path) -> str:
    h = hashlib.md5()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def scan_source(root: Path, folder_map: dict[str, str], source_name: str) -> list[dict]:
    records: list[dict] = []
    for folder_name, target_class in sorted(folder_map.items()):
        folder = root / folder_name
        if not folder.exists():
            continue
        for p in sorted(folder.rglob("*")):
            if p.is_file() and p.suffix.lower() in IMAGE_EXTS:
                records.append(
                    {
                        "path": str(p.resolve()),
                        "source": source_name,
                        "raw_class": folder_name,
                        "label": target_class,
                        "bin": CLASS_TO_BIN[target_class],
                    }
                )
    return records


def scan_corrections(corrections_dir: Path | None) -> list[dict]:
    if not corrections_dir or not corrections_dir.exists():
        return []
    records: list[dict] = []
    for cls in CLASSES:
        folder = corrections_dir / cls
        if not folder.exists():
            continue
        for p in sorted(folder.rglob("*")):
            if p.is_file() and p.suffix.lower() in IMAGE_EXTS:
                records.append(
                    {
                        "path": str(p.resolve()),
                        "source": "corrections",
                        "raw_class": cls,
                        "label": cls,
                        "bin": CLASS_TO_BIN[cls],
                    }
                )
    return records


def inspect_images(records: list[dict]) -> tuple[pd.DataFrame, dict]:
    corrupted = 0
    png_paletted_as_jpg = 0
    rows: list[dict] = []

    for rec in tqdm(records, desc="Inspecting + MD5 + pHash"):
        p = Path(rec["path"])
        try:
            file_size = p.stat().st_size
            file_md5 = md5_file(p)
            with Image.open(p) as im:
                fmt = (im.format or "").upper()
                mode = im.mode
                if fmt == "PNG" and mode == "P" and p.suffix.lower() in {".jpg", ".jpeg"}:
                    png_paletted_as_jpg += 1
                rgb = im.convert("RGB")
                w, h = rgb.size
                ph = imagehash.phash(rgb, hash_size=8)
                ph_hex = str(ph)
        except Exception:
            corrupted += 1
            continue

        rows.append(
            {
                **rec,
                "width": w,
                "height": h,
                "short_side": min(w, h),
                "file_size": file_size,
                "md5": file_md5,
                "phash": ph_hex,
            }
        )

    df = pd.DataFrame(rows)
    kaggle_df = df[df["source"] == "kaggle"]

    # Shortcut test (Section 3.2): RandomForest on (width, height, file_size) only
    shortcut_metrics = {}
    if len(kaggle_df) > 100:
        X = kaggle_df[["width", "height", "file_size"]].values
        y = kaggle_df["raw_class"].values
        X_tr, X_te, y_tr, y_te = train_test_split(
            X, y, test_size=0.2, stratify=y, random_state=SEED
        )
        rf = RandomForestClassifier(n_estimators=100, random_state=SEED, n_jobs=-1)
        rf.fit(X_tr, y_tr)
        preds = rf.predict(X_te)
        clothes_f1 = f1_score(
            (y_te == "clothes").astype(int), (preds == "clothes").astype(int)
        )
        shortcut_metrics = {
            "accuracy": round(float(accuracy_score(y_te, preds)) * 100, 2),
            "clothes_f1": round(float(clothes_f1), 3),
        }

    audit = {
        "total_scanned": len(records),
        "kaggle_raw_count": int((df["source"] == "kaggle").sum()),
        "realwaste_raw_count": int((df["source"] == "realwaste").sum()),
        "corrupted_files": corrupted,
        "png_paletted_jpg_ext": png_paletted_as_jpg,
        "kaggle_short_side_lt_224_pct": round(
            float((kaggle_df["short_side"] < 224).mean()) * 100, 2
        )
        if len(kaggle_df)
        else 0.0,
        "kaggle_min_short_side": int(kaggle_df["short_side"].min())
        if len(kaggle_df)
        else 0,
        "shortcut_rf": shortcut_metrics,
    }
    return df, audit


def deduplicate_md5(df: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    exact_dup_groups = 0
    conflict_groups = 0
    keep_indices: list[int] = []

    # Priority order: realwaste > corrections > kaggle
    source_rank = {"realwaste": 0, "corrections": 1, "kaggle": 2}

    for _, group in df.groupby("md5", sort=False):
        if len(group) == 1:
            keep_indices.append(int(group.index[0]))
            continue
        exact_dup_groups += 1
        unique_labels = group["label"].unique()
        if len(unique_labels) > 1:
            # Drop all copies when labels conflict (Section 3.3)
            conflict_groups += 1
            continue
        # Keep 1 copy (prefer RealWaste)
        ordered = group.assign(_r=group["source"].map(source_rank)).sort_values("_r")
        keep_indices.append(int(ordered.index[0]))

    cleaned = df.loc[sorted(keep_indices)].reset_index(drop=True)
    stats = {
        "exact_duplicate_groups": exact_dup_groups,
        "conflicting_label_groups": conflict_groups,
        "removed_by_md5": int(len(df) - len(cleaned)),
    }
    return cleaned, stats


def group_phash_near_duplicates(df: pd.DataFrame, max_hamming: int = 4) -> tuple[pd.DataFrame, int]:
    """Group images with 64-bit pHash Hamming distance <= max_hamming via Union-Find."""
    hashes = np.array([int(h, 16) for h in df["phash"].tolist()], dtype=np.uint64)
    n = len(hashes)
    uf = UnionFind(n)

    # Precomputed popcount lookup table for 16-bit chunks
    pop16 = np.array([bin(i).count("1") for i in range(65536)], dtype=np.uint8)

    chunk = 512
    for i in tqdm(range(0, n, chunk), desc="pHash Union-Find grouping"):
        end = min(i + chunk, n)
        block = hashes[i:end, None]  # (B, 1)
        # Compare against j > i to avoid redundant work
        targets = hashes[i + 1 :]  # (M,)
        if len(targets) == 0:
            continue
        xor = block ^ targets[None, :]  # (B, M)
        dist = (
            pop16[xor & 0xFFFF]
            + pop16[(xor >> 16) & 0xFFFF]
            + pop16[(xor >> 32) & 0xFFFF]
            + pop16[(xor >> 48) & 0xFFFF]
        )
        rows_idx, cols_idx = np.where(dist <= max_hamming)
        for r, c in zip(rows_idx.tolist(), cols_idx.tolist()):
            a = i + r
            b = i + 1 + c
            if b > a:
                uf.union(a, b)

    roots = [uf.find(i) for i in range(n)]
    root_counts = Counter(roots)
    near_dup_groups = sum(1 for c in root_counts.values() if c > 1)
    df = df.copy()
    df["group_id"] = roots
    return df, near_dup_groups


def cap_per_class(df: pd.DataFrame, max_per_class: int = MAX_PER_CLASS) -> pd.DataFrame:
    """Cap each class at 2,000 images prioritizing RealWaste (and corrections) while keeping groups together."""
    rng = np.random.default_rng(SEED)
    kept_parts: list[pd.DataFrame] = []

    for cls in CLASSES:
        sub = df[df["label"] == cls]
        if len(sub) <= max_per_class:
            kept_parts.append(sub)
            continue

        # Always keep all RealWaste and user corrections first
        priority = sub[sub["source"].isin(["realwaste", "corrections"])]
        kaggle_only = sub[sub["source"] == "kaggle"]
        remaining = max_per_class - len(priority)

        if remaining <= 0:
            kept_parts.append(priority.iloc[:max_per_class])
            continue

        # Keep any Kaggle images sharing a near-dup group with kept RealWaste first
        priority_groups = set(priority["group_id"].tolist())
        linked = kaggle_only[kaggle_only["group_id"].isin(priority_groups)]
        unlinked = kaggle_only[~kaggle_only["group_id"].isin(priority_groups)]

        # Shuffle unlinked groups deterministically and accumulate until cap
        groups = list(unlinked.groupby("group_id"))
        order = rng.permutation(len(groups))
        chosen_frames = [priority, linked]
        current_count = len(priority) + len(linked)

        for idx in order:
            _, gdf = groups[idx]
            if current_count >= max_per_class:
                break
            if current_count + len(gdf) <= max_per_class:
                chosen_frames.append(gdf)
                current_count += len(gdf)
            elif len(gdf) == 1:
                chosen_frames.append(gdf)
                current_count += 1

        # Fill any tiny remaining gap with singleton rows if needed
        chosen = pd.concat(chosen_frames, ignore_index=True)
        if len(chosen) < max_per_class:
            chosen_paths = set(chosen["path"].tolist())
            extras = unlinked[~unlinked["path"].isin(chosen_paths)].iloc[
                : max_per_class - len(chosen)
            ]
            chosen = pd.concat([chosen, extras], ignore_index=True)

        kept_parts.append(chosen)

    return pd.concat(kept_parts, ignore_index=True)


def split_stratified_group(df: pd.DataFrame) -> pd.DataFrame:
    """Leakage-free 70% train / 10% val / 20% test split via 10-fold StratifiedGroupKFold."""
    df = df.copy().reset_index(drop=True)
    sgkf = StratifiedGroupKFold(n_splits=10, shuffle=True, random_state=SEED)
    fold_ids = np.zeros(len(df), dtype=int)
    for fold, (_, test_idx) in enumerate(
        sgkf.split(df, df["label"].values, df["group_id"].values)
    ):
        fold_ids[test_idx] = fold

    # Folds 0,1 -> test (20%); Fold 2 -> val (10%); Folds 3..9 -> train (70%)
    split = np.where(fold_ids <= 1, "test", np.where(fold_ids == 2, "val", "train"))
    df["split"] = split

    # Verify zero group leakage across splits
    split_per_group = df.groupby("group_id")["split"].nunique()
    assert int((split_per_group > 1).sum()) == 0, "Group leakage detected!"
    return df


def main() -> None:
    parser = argparse.ArgumentParser(description="Build cleaned Kaggle+RealWaste manifest")
    parser.add_argument("--corrections-dir", type=Path, default=None)
    args = parser.parse_args()

    OUTPUTS_DIR.mkdir(parents=True, exist_ok=True)
    kaggle_dir = extract_if_needed(
        CACHE_DIR / "kaggle_garbage.zip", CACHE_DIR / "kaggle_garbage"
    )
    realwaste_dir = extract_if_needed(
        CACHE_DIR / "realwaste.zip", CACHE_DIR / "realwaste"
    )

    kaggle_root = find_class_root(kaggle_dir, set(KAGGLE_FOLDER_MAP.keys()))
    realwaste_root = find_class_root(realwaste_dir, set(REALWASTE_FOLDER_MAP.keys()))

    records = (
        scan_source(kaggle_root, KAGGLE_FOLDER_MAP, "kaggle")
        + scan_source(realwaste_root, REALWASTE_FOLDER_MAP, "realwaste")
        + scan_corrections(args.corrections_dir)
    )
    print(f"Scanned {len(records)} images total.")

    df, audit = inspect_images(records)
    df, md5_stats = deduplicate_md5(df)
    df, phash_groups = group_phash_near_duplicates(df, PHASH_HAMMING_THRESHOLD)
    df_s2 = cap_per_class(df, MAX_PER_CLASS)
    df_s2 = split_stratified_group(df_s2)

    manifest_path = OUTPUTS_DIR / "manifest_s2.csv"
    df_s2.to_csv(manifest_path, index=False)

    # Class composition summary
    composition = {}
    for cls in CLASSES:
        sub = df_s2[df_s2["label"] == cls]
        composition[cls] = {
            "bin": CLASS_TO_BIN[cls],
            "kaggle": int((sub["source"] == "kaggle").sum()),
            "realwaste": int((sub["source"] == "realwaste").sum()),
            "total": int(len(sub)),
        }

    summary = {
        "audit": audit,
        "md5": md5_stats,
        "phash_near_duplicate_groups": phash_groups,
        "final_total": int(len(df_s2)),
        "splits": {
            s: int((df_s2["split"] == s).sum()) for s in ["train", "val", "test"]
        },
        "composition": composition,
    }
    audit_path = OUTPUTS_DIR / "data_audit.json"
    audit_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")

    print("\n=== Dataset Pipeline Summary (S2) ===")
    print(json.dumps(summary, indent=2))
    print(f"\nSaved manifest -> {manifest_path}")


if __name__ == "__main__":
    main()
