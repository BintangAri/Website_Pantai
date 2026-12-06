# BeachScan Bali — Klasifikasi & Rekomendasi Pantai Bali

Aplikasi web **Next.js + FastAPI** yang memanfaatkan model deep learning (**MobileNetV2**, format TensorFlow SavedModel) untuk mengklasifikasikan foto pantai ke dalam 3 kategori pesisir Bali dan menampilkan rekomendasi destinasi terbaik lengkap dengan tautan Google Maps:

1. **Pantai Keluarga** — ombak tenang, pasir landai, ramah anak & lansia
2. **Pantai Snorkeling** — perairan jernih, terumbu karang dangkal, kaya biota laut
3. **Pantai Surfing** — ombak besar konsisten & karakter pesisir samudra

## Struktur Proyek

```text
├── backend/
│   ├── api.py                              # FastAPI server (/health, /categories, /predict)
│   ├── requirements.txt                    # Dependensi Python backend
│   └── modeljadi_1_lr0.0001_drop0.3_tf/    # TensorFlow SavedModel
├── frontend/
│   ├── app/                                # Next.js App Router (Landing & Klasifikasi)
│   ├── components/                         # Komponen UI retro bersama
│   ├── lib/                                # Tipe data & konfigurasi API
│   └── public/images/                      # Foto sampel kategori pantai Bali
└── _arsip_migrasi_lama/                    # Arsip file sisa versi Streamlit (untuk ditinjau)
```

## Menjalankan Proyek Secara Lokal

### 1. Backend (FastAPI)

```powershell
cd backend
.\tfenv\Scripts\python.exe -m uvicorn api:app --host 127.0.0.1 --port 8000 --reload
```

- Health check: `http://127.0.0.1:8000/health`
- Dokumentasi Swagger: `http://127.0.0.1:8000/docs`

### 2. Frontend (Next.js)

```powershell
cd frontend
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

> Foto testing tambahan: https://drive.google.com/drive/folders/1gmJNCtacweUUoto1n6NETXo3fYlht_je
