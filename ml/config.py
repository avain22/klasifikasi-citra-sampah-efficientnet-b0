"""Shared configuration matching Kelompok 14 FORTRAN 2026 paper exactly."""

from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
CACHE_DIR = ROOT_DIR / ".cache" / "datasets"
ML_DIR = ROOT_DIR / "ml"
OUTPUTS_DIR = ML_DIR / "outputs"
CORRECTIONS_DIR = ML_DIR / "corrections"
PUBLIC_MODELS_DIR = ROOT_DIR / "public" / "models"
PUBLIC_SAMPLES_DIR = ROOT_DIR / "public" / "samples"

# 9 combined material classes (alphabetical order matching Table 3, Table 6 & Fig 5)
CLASSES = [
    "baterai",
    "kaca",
    "kardus",
    "kertas",
    "logam",
    "organik",
    "plastik",
    "residu",
    "tekstil",
]

CLASS_TO_IDX = {cls: idx for idx, cls in enumerate(CLASSES)}

# Exact 9-class -> 4-bin mapping (Section 3.4)
CLASS_TO_BIN = {
    "baterai": "B3",
    "kaca": "anorganik",
    "kardus": "anorganik",
    "kertas": "anorganik",
    "logam": "anorganik",
    "organik": "organik",
    "plastik": "anorganik",
    "residu": "residu",
    "tekstil": "anorganik",
}

BINS = ["organik", "anorganik", "B3", "residu"]

# Kaggle Garbage Classification (12 classes) -> 9 classes
KAGGLE_FOLDER_MAP = {
    "battery": "baterai",
    "biological": "organik",
    "brown-glass": "kaca",
    "cardboard": "kardus",
    "clothes": "tekstil",
    "green-glass": "kaca",
    "metal": "logam",
    "paper": "kertas",
    "plastic": "plastik",
    "shoes": "tekstil",
    "trash": "residu",
    "white-glass": "kaca",
}

# RealWaste (9 classes) -> 9 classes (no baterai class in RealWaste)
REALWASTE_FOLDER_MAP = {
    "Cardboard": "kardus",
    "Food Organics": "organik",
    "Glass": "kaca",
    "Metal": "logam",
    "Miscellaneous Trash": "residu",
    "Paper": "kertas",
    "Plastic": "plastik",
    "Textile Trash": "tekstil",
    "Vegetation": "organik",
}

IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)
INPUT_SIZE = 224
MAX_PER_CLASS = 2000
PHASH_HAMMING_THRESHOLD = 4
DEFAULT_CONFIDENCE_THRESHOLD = 0.50
STRICT_CONFIDENCE_THRESHOLD = 0.70
SEED = 42
