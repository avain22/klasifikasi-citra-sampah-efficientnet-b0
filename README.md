<div align="center">

<img src="public/favicon.svg" width="68" height="68" alt="PilahSampah AI Icon" />

# ♻️ PilahSampah AI — EfficientNet-B0

**Klasifikasi Citra Sampah untuk Pemilahan Organik, Anorganik, B3, dan Residu Menggunakan Transfer Learning EfficientNet-B0 pada Gabungan Dataset Kaggle dan RealWaste**

[![Award](https://img.shields.io/badge/FORTRAN%202026-Juara%201%20(TOP%201%20Mini%20Paper)-D97706?style=for-the-badge)](https://tubes-fortran-angkatan25.vercel.app)
[![Bin Accuracy](https://img.shields.io/badge/Akurasi%204%20Tempat%20Sampah-98.5%25-15803D?style=for-the-badge)](#hasil-evaluasi)
[![9-Class Accuracy](https://img.shields.io/badge/Akurasi%209%20Kelas-95.7%25-14532D?style=for-the-badge)](#hasil-evaluasi)
[![RealWaste Gain](https://img.shields.io/badge/RealWaste%20Gain-+39.2%20pts-0F766E?style=for-the-badge)](#hasil-evaluasi)

**Kelompok 14 · Bidang DSIS · Angkatan 25 · Fakultas Informatika, Universitas Telkom**  
[🚀 Live Web Demo (ONNX di Browser)](https://avain22.github.io/klasifikasi-citra-sampah-efficientnet-b0/) · [📄 Baca Paper Lengkap (PDF)](https://tubes-fortran-angkatan25.vercel.app/papers/kelompok-14.pdf) · [🏛️ Arsip Paper FORTRAN 2026](https://tubes-fortran-angkatan25.vercel.app)

</div>

---

## Ringkasan Proyek

Pemilahan sampah di sumber masih sering gagal karena masyarakat ragu menentukan tempat sampah yang tepat. Penelitian ini membangun sistem pemilah sampah berbasis citra tunggal yang memprediksi **9 kelas material** dan memetakannya ke **4 kategori tempat sampah** (**Organik**, **Anorganik**, **B3**, dan **Residu**), sekaligus mengatasi masalah kritis ***domain gap*** antara foto produk bersih di dataset publik dan foto sampah nyata yang kotor, lecek, serta berlatar beragam.

Repositori ini menyediakan **implementasi penuh yang sama persis dengan paper** dalam dua mode:

1. **Portfolio Web App & Live In-Browser Classifier (React + TypeScript + Tailwind + ONNX Runtime Web)**
   - Menjalankan model **EfficientNet-B0** langsung di browser (WASM, tanpa perlu server GPU berbayar — siap deploy 1-klik ke **Vercel** atau **GitHub Pages**).
   - Mendukung **unggah foto**, **kamera langsung (webcam/HP)**, serta **9 sampel foto sampah nyata**.
   - Implementasi identik dengan Bagian 4 paper: **Test-Time Augmentation (TTA: rata-rata citra asli + cermin horizontal)**, **ambang keyakinan interaktif** (default 50% / ketat 70% dengan respons *"Belum Yakin"*), **Top-3 kelas material**, dan **antrean koreksi pengguna (*human-in-the-loop*)** yang dapat diekspor untuk pelatihan ulang.
   - Dashboard interaktif seluruh hasil riset: perbandingan *domain gap* (Tabel 5 / Gambar 3), *confusion matrix* 9×9 interaktif (Gambar 5), metrik per kelas (Tabel 6), kurva pelatihan dua tahap (Gambar 4), serta audit kualitas data & uji *shortcut learning* (Tabel 2 & 3).
2. **Pipeline Reproduksi ML Lengkap & Demo Gradio (`ml/`)**
   - `ml/dataset_pipeline.py`: Konversi RGB (menangani 34 PNG berpalet berekstensi `.jpg`), deduplikasi eksak `MD5`, penghapusan grup berlabel bertentangan, pengelompokan hampir-duplikat `pHash` 64-bit (Hamming ≤ 4) via Union-Find, uji *shortcut* Random Forest, pembatasan 2.000 citra/kelas prioritas RealWaste, dan pembagian anti-bocor 70/10/20 `StratifiedGroupKFold`.
   - `ml/train.py`: Transfer learning **EfficientNet-B0** dua tahap (2 epoch fitur beku `lr=1e-3` → 10 epoch *fine-tune* penuh `lr=2e-4`), AdamW + OneCycleLR, *sqrt balanced class weights* + *label smoothing 0.1*, augmentasi tanpa ubah *hue* + `RandomErasing(p=0.25)`, dan evaluasi TTA.
   - `ml/export_onnx.py`: Ekspor bobot PyTorch ke ONNX mandiri untuk browser beserta verifikasi paritas numerik.
   - `ml/gradio_app.py`: Implementasi aplikasi demo Gradio sebagaimana dijelaskan pada Bagian 4 paper.

---

## Pemetaan 9 Kelas Material → 4 Tempat Sampah

| Kategori Tempat Sampah | Warna Tong | Kelas Material |
| :--- | :---: | :--- |
| **Organik** | 🟢 Hijau | `organik` (Food Organics, Vegetation, biological) |
| **Anorganik** | 🟡 Kuning | `kaca`, `kardus`, `kertas`, `logam`, `plastik`, `tekstil` |
| **B3 (Berbahaya & Beracun)** | 🔴 Merah | `baterai` |
| **Residu** | ⚫ Abu-abu | `residu` (Miscellaneous Trash, trash) |

---

## Hasil Evaluasi

### Perbandingan Skenario Uji (Tabel 5 Paper)

| Konfigurasi | Akurasi 9 Kelas | Macro-F1 | Akurasi 4 Tempat | Uji Kaggle | Uji RealWaste (Sampah Nyata) |
| :--- | :---: | :---: | :---: | :---: | :---: |
| Fitur beku, latih Kaggle | 60,9% | 61,0% | 82,1% | 94,4% | 46,5% |
| S1: *fine-tune*, latih Kaggle | 67,2% | 66,7% | 86,2% | 96,8% | 54,5% |
| Fitur beku, latih Kaggle + RealWaste | 90,2% | 90,0% | 96,6% | 93,0% | 84,4% |
| **S2: *fine-tune*, latih Kaggle + RealWaste** | **95,7%** | **95,6%** | **98,5%** | **96,6%** | **93,8%** |

- **Domain Gap S1:** Model yang hanya dilatih dengan foto produk Kaggle turun **42,3 poin** saat diuji pada foto sampah nyata RealWaste (`96,8% → 54,5%`).
- **Pemulihan S2:** Penambahan RealWaste menaikkan akurasi sampah nyata sebesar **+39,2 poin** menjadi **93,8%** (akurasi 4 tempat sampah khusus RealWaste: **97,4%**), sementara akurasi Kaggle tetap **96,6%**.
- **Ambang Keyakinan:** Pada ambang **50%**, model menjawab **97,0%** foto uji dengan akurasi **96,7%**. Pada ambang **70%**, cakupan **89,7%** dengan akurasi **98,4%**.

---

## Menjalankan Secara Lokal

### 1. Aplikasi Web Portfolio & Live Demo (React + ONNX Runtime Web)

```bash
npm install
npm run dev
```

Buka `http://localhost:5173`. Untuk produksi (Vercel / GitHub Pages):

```bash
npm run build
```

### 2. Reproduksi Pipeline Training & Demo Gradio (`ml/`)

```bash
# Buat environment Python 3.12 dan install dependensi
uv venv --python 3.12 ml/.venv
uv pip install --python ml/.venv/Scripts/python.exe -r ml/requirements.txt

# 1. Unduh Kaggle (mostafaabla/garbage-classification) & RealWaste (UCI #908) ke .cache/datasets/
# 2. Jalankan pembersihan MD5 + pHash + split anti-bocor 70/10/20
ml/.venv/Scripts/python.exe ml/dataset_pipeline.py

# 3. Latih EfficientNet-B0 2-tahap (S2) & evaluasi TTA
ml/.venv/Scripts/python.exe ml/train.py

# 4. Ekspor model ke ONNX untuk web browser
ml/.venv/Scripts/python.exe ml/export_onnx.py

# 5. (Opsional) Jalankan aplikasi demo Gradio (Bagian 4 paper)
ml/.venv/Scripts/python.exe ml/gradio_app.py
```

---

## Deployment ke Portfolio / GitHub

- **Vercel (Direkomendasikan — Zero Config):** Import repositori ini di [vercel.com](https://vercel.com); `vercel.json` sudah mengonfigurasi build Vite & header cache aset ONNX/WASM.
- **GitHub Pages:** Aktifkan *Settings → Pages → Source: GitHub Actions*. Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) akan otomatis mem-build dan menerbitkan web saat `push` ke branch `main`.

---

## Struktur Repositori

```text
├── src/                        # Aplikasi web React + TypeScript + Tailwind CSS
│   ├── components/             # Hero, ClassifierWorkbench, ResearchDashboard, Architecture, Team
│   ├── data/paperData.ts       # Seluruh data, tabel, & confusion matrix eksak dari paper
│   └── lib/
│       ├── wasteModel.ts       # Mesin inferensi EfficientNet-B0 ONNX + TTA di browser
│       └── correctionsStore.ts # Penyimpanan & ekspor koreksi pengguna (human-in-the-loop)
├── public/
│   ├── models/                 # Model EfficientNet-B0 ONNX terlatih & metadata
│   ├── samples/                # 9 sampel foto sampah nyata (RealWaste CC BY 4.0 + test set)
│   └── ort/                    # Aset WASM ONNX Runtime Web (otomatis disalin saat build)
├── ml/                         # Reproduksi penuh pipeline PyTorch & Gradio
│   ├── config.py               # Definisi 9 kelas, 4 tempat sampah, & konstanta paper
│   ├── dataset_pipeline.py     # Audit kualitas, uji shortcut, MD5, pHash Union-Find, split anti-bocor
│   ├── train.py                # Pelatihan EfficientNet-B0 2-tahap + evaluasi TTA
│   ├── export_onnx.py          # Konversi PyTorch → ONNX + cek paritas numerik
│   └── gradio_app.py           # Aplikasi demo Gradio (Bagian 4 paper)
├── vercel.json                 # Konfigurasi deployment Vercel
└── .github/workflows/deploy.yml# Pipeline otomatis GitHub Pages
```

---

## Tim Peneliti — Kelompok 14 (FORTRAN 2026)

| Nama | Institusi |
| :--- | :--- |
| Luthfi Ra'is Wiguna | Fakultas Informatika, Universitas Telkom |
| I Gede Ananda Bela Persada | Fakultas Informatika, Universitas Telkom |
| **Affan Mangi Layana** | Fakultas Informatika, Universitas Telkom |
| Fauzan Yusuf Habibie | Fakultas Informatika, Universitas Telkom |
| Aninda Marethaningtyas Cessary Putri Bellammy | Fakultas Informatika, Universitas Telkom |
| Tsara Naila Alfikri | Fakultas Informatika, Universitas Telkom |
| Farel Adsenov Situmorang | Fakultas Informatika, Universitas Telkom |
| *Pembimbing:* Sheva Ilham Ramadhan | Divisi Digital Service PT Telekomunikasi Indonesia |

## Sitasi

```bibtex
@inproceedings{wiguna2026klasifikasi,
  title        = {Klasifikasi Citra Sampah untuk Pemilahan Organik, Anorganik, B3, dan Residu Menggunakan Transfer Learning EfficientNet-B0 pada Gabungan Dataset Kaggle dan RealWaste},
  author       = {Wiguna, Luthfi Ra'is and Persada, I Gede Ananda Bela and Layana, Affan Mangi and Habibie, Fauzan Yusuf and Bellammy, Aninda Marethaningtyas Cessary Putri and Alfikri, Tsara Naila and Situmorang, Farel Adsenov},
  booktitle    = {Mini Paper Tugas Besar FORTRAN 2026 (TOP 1 Winner — Kelompok 14, DSIS)},
  organization = {Fakultas Informatika, Universitas Telkom},
  year         = {2026},
  url          = {https://tubes-fortran-angkatan25.vercel.app/papers/kelompok-14.pdf}
}
```
