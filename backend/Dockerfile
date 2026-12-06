# Base image Python 3.9 ramping (kompatibel dengan TensorFlow 2.12)
FROM python:3.9-slim

# Hindari file .pyc, aktifkan log real-time, dan rapikan log TensorFlow
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    TF_CPP_MIN_LOG_LEVEL=2 \
    PIP_NO_CACHE_DIR=1 \
    PORT=7860

# Buat user non-root UID 1000 (wajib untuk keamanan & standar Hugging Face Spaces)
RUN useradd -m -u 1000 user
ENV HOME=/home/user \
    PATH="/home/user/.local/bin:${PATH}"

WORKDIR /app

# Instal dependensi sistem minimal yang dibutuhkan Pillow & TensorFlow
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Salin & instal dependensi Python terlebih dahulu agar memanfaatkan Docker layer cache
COPY --chown=user:user requirements.prod.txt ./requirements.prod.txt
RUN pip install --upgrade pip && pip install -r requirements.prod.txt

# Salin kode API dan folder model SavedModel
COPY --chown=user:user api.py ./api.py
COPY --chown=user:user modeljadi_1_lr0.0001_drop0.3_tf ./modeljadi_1_lr0.0001_drop0.3_tf

# Jalankan container sebagai user non-root
USER user

# Hugging Face Spaces memakai port 7860; Railway/Render otomatis mengisi variabel $PORT
EXPOSE 7860

# 1 worker agar model TensorFlow hanya dimuat sekali ke RAM (konkurensi dijaga threadpool + semaphore)
CMD ["sh", "-c", "uvicorn api:app --host 0.0.0.0 --port ${PORT:-7860} --workers 1"]
