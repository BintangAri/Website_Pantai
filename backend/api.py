import io
import logging
import os
import re
import threading
import time
from collections import deque
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

# Sembunyikan pesan INFO dan WARNING dari TensorFlow
os.environ["TF_CPP_MIN_LOG_LEVEL"] = "2"

import numpy as np
import tensorflow as tf
from fastapi import APIRouter, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image, ImageOps, UnidentifiedImageError

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("beachscan.api")

BASE_DIR = Path(__file__).resolve().parent
APP_ENV = os.getenv("APP_ENV", "development").lower()
IS_PRODUCTION = APP_ENV == "production"
ENABLE_DOCS = os.getenv("ENABLE_DOCS", "false" if IS_PRODUCTION else "true").lower() == "true"

MODEL_PATH = Path(
    os.getenv("MODEL_PATH", str(BASE_DIR / "modeljadi_1_lr0.0001_drop0.3_tf"))
)

# Batas keamanan upload & gambar (4 MB agar aman di bawah batas body 4,5 MB Vercel Functions)
MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024  # 4 MB
MAX_REQUEST_BODY_BYTES = MAX_FILE_SIZE_BYTES + (256 * 1024)  # +256 KB overhead multipart
MAX_IMAGE_DIMENSION = 6000  # maks lebar/tinggi piksel
Image.MAX_IMAGE_PIXELS = 25_000_000  # maks 25 megapiksel untuk cegah lonjakan RAM

CONFIDENCE_THRESHOLD = float(os.getenv("CONFIDENCE_THRESHOLD", "0.60"))
ALLOWED_CONTENT_TYPES = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_PIL_FORMATS = {"JPEG", "PNG", "WEBP"}

# Batas rate limit & konkurensi inferensi
RATE_LIMIT_MAX_REQUESTS = int(os.getenv("RATE_LIMIT_MAX_REQUESTS", "20"))
RATE_LIMIT_WINDOW_SECONDS = int(os.getenv("RATE_LIMIT_WINDOW_SECONDS", "60"))
MAX_CONCURRENT_INFERENCES = int(os.getenv("MAX_CONCURRENT_INFERENCES", "2"))
INFERENCE_ACQUIRE_TIMEOUT = float(os.getenv("INFERENCE_ACQUIRE_TIMEOUT", "15.0"))
TRUST_PROXY_HEADERS = os.getenv("TRUST_PROXY_HEADERS", "false").lower() == "true"

DEFAULT_CORS_ORIGINS = "http://localhost:3000,http://127.0.0.1:3000"
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",")
    if origin.strip()
]


class SlidingWindowRateLimiter:
    """Thread-safe in-memory rate limiter per IP dengan pembersihan otomatis."""

    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._lock = threading.Lock()
        self._hits: dict[str, deque[float]] = {}
        self._last_prune = time.monotonic()

    def check(self, client_key: str) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - self.window_seconds

        with self._lock:
            # Bersihkan key kedaluwarsa berkala agar memori tidak membengkak
            if now - self._last_prune > self.window_seconds:
                stale_keys = [
                    key
                    for key, stamps in self._hits.items()
                    if not stamps or stamps[-1] <= cutoff
                ]
                for key in stale_keys:
                    del self._hits[key]
                self._last_prune = now

            stamps = self._hits.setdefault(client_key, deque())
            while stamps and stamps[0] <= cutoff:
                stamps.popleft()

            if len(stamps) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - stamps[0])))
                return False, retry_after

            stamps.append(now)
            return True, 0


predict_rate_limiter = SlidingWindowRateLimiter(
    max_requests=RATE_LIMIT_MAX_REQUESTS,
    window_seconds=RATE_LIMIT_WINDOW_SECONDS,
)
inference_semaphore = threading.BoundedSemaphore(value=MAX_CONCURRENT_INFERENCES)

# Urutan kelas sesuai output model SavedModel (alphabetical: family, snorkeling, surfing)
BEACH_CATEGORIES: list[dict[str, Any]] = [
    {
        "class_id": 0,
        "slug": "family",
        "name": "Pantai Keluarga",
        "tagline": "Ombak tenang, garis pantai landai & aman untuk semua usia",
        "description": (
            "Pantai dengan perairan dangkal dan ombak relatif tenang, ideal untuk "
            "bermain pasir, berenang santai bersama anak-anak, serta dilengkapi akses "
            "dan fasilitas umum yang nyaman."
        ),
        "characteristics": [
            "Ombak landai & arus tenang",
            "Pasir luas untuk piknik keluarga",
            "Fasilitas kuliner & jalur pejalan kaki lengkap",
        ],
        "best_time": "Pagi hari (06.30–10.00 WITA) atau sore menjelang matahari terbenam",
        "image": "/images/family.jpg",
        "recommendations": [
            {
                "name": "Pantai Sanur",
                "region": "Denpasar Selatan",
                "desc": (
                    "Ombak sangat tenang dan dangkal berkat karang pemecah ombak alami, "
                    "dilengkapi jalur sepeda pesisir yang ramah anak dan lansia."
                ),
                "highlights": ["Sunrise ikonik", "Jalur sepeda", "Air dangkal"],
                "map": "https://www.google.com/maps/search/?api=1&query=Pantai+Sanur+Bali",
            },
            {
                "name": "Pantai Nusa Dua",
                "region": "Badung Selatan",
                "desc": (
                    "Kawasan pantai terawat dengan pasir putih bersih dan perairan jernih "
                    "yang sangat aman untuk berenang bersama keluarga."
                ),
                "highlights": ["Pasir putih bersih", "Fasilitas lengkap", "Ramah anak"],
                "map": "https://www.google.com/maps/search/?api=1&query=Pantai+Nusa+Dua+Bali",
            },
            {
                "name": "Pantai Jimbaran",
                "region": "Badung Selatan",
                "desc": (
                    "Teluk berpasir landai dengan ombak lembut, terkenal akan suasana senja "
                    "dan deretan kuliner seafood tepi pantai untuk keluarga."
                ),
                "highlights": ["Sunset teluk", "Kuliner seafood", "Ombak lembut"],
                "map": "https://www.google.com/maps/search/?api=1&query=Pantai+Jimbaran+Bali",
            },
        ],
    },
    {
        "class_id": 1,
        "slug": "snorkeling",
        "name": "Pantai Snorkeling",
        "tagline": "Perairan jernih, terumbu karang dangkal & kaya biota laut",
        "description": (
            "Pantai dengan visibilitas air tinggi, terumbu karang dekat dari bibir pantai, "
            "dan arus bersahabat yang cocok untuk eksplorasi bawah laut bersama perahu jukung "
            "maupun langsung dari tepi pantai."
        ),
        "characteristics": [
            "Air laut bening bervisibilitas tinggi",
            "Terumbu karang & ikan tropis dekat pantai",
            "Banyak titik sewa alat snorkeling & jukung lokal",
        ],
        "best_time": "Pagi hingga tengah hari (08.00–12.00 WITA) saat air paling jernih",
        "image": "/images/snorkeling.jpg",
        "recommendations": [
            {
                "name": "Pantai Amed",
                "region": "Karangasem",
                "desc": (
                    "Surga bawah laut di timur Bali dengan taman karang dangkal yang sehat "
                    "serta titik selam bangkai kapal Jepang yang mudah dijangkau."
                ),
                "highlights": ["Kapal karam Jepang", "Terumbu karang sehat", "Air tenang"],
                "map": "https://www.google.com/maps/search/?api=1&query=Pantai+Amed+Bali",
            },
            {
                "name": "Blue Lagoon, Padangbai",
                "region": "Karangasem",
                "desc": (
                    "Teluk kecil berair biru jernih dengan koral warna-warni dan ikan tropis "
                    "yang jaraknya sangat dekat dari bibir pantai."
                ),
                "highlights": ["Teluk terlindung", "Cocok pemula", "Ikan karang beragam"],
                "map": "https://www.google.com/maps/search/?api=1&query=Blue+Lagoon+Beach+Padangbai",
            },
            {
                "name": "Pantai Pemuteran",
                "region": "Buleleng Barat",
                "desc": (
                    "Rumah bagi proyek konservasi terumbu karang Biorock terbesar di dunia "
                    "dengan arus sangat tenang untuk eksplorasi bawah laut."
                ),
                "highlights": ["Konservasi Biorock", "Arus sangat tenang", "Suasana hening"],
                "map": "https://www.google.com/maps/search/?api=1&query=Pantai+Pemuteran+Bali",
            },
        ],
    },
    {
        "class_id": 2,
        "slug": "surfing",
        "name": "Pantai Surfing",
        "tagline": "Gulungan ombak konsisten & karakter pesisir samudra",
        "description": (
            "Pantai menghadap samudra dengan ombak tinggi, gulungan panjang, dan arus "
            "dinamis yang digemari peselancar pemula hingga profesional serta komunitas "
            "surfing internasional."
        ),
        "characteristics": [
            "Ombak besar & swell konsisten",
            "Reef break atau beach break berkarakter",
            "Tersedia penyewaan papan & surf school lokal",
        ],
        "best_time": "Musim kemarau (April–Oktober) terutama pagi hari sebelum angin kencang",
        "image": "/images/surfing.jpg",
        "recommendations": [
            {
                "name": "Pantai Uluwatu",
                "region": "Bukit Peninsula, Badung",
                "desc": (
                    "Menawarkan ombak kiri kelas dunia yang panjang dan menantang dengan "
                    "latar belakang tebing kapur ikonik khas Bali selatan."
                ),
                "highlights": ["Reef break kelas dunia", "Tebing ikonik", "Level menengah–pro"],
                "map": "https://www.google.com/maps/search/?api=1&query=Pantai+Uluwatu+Bali",
            },
            {
                "name": "Pantai Canggu (Batu Bolong)",
                "region": "Badung",
                "desc": (
                    "Memiliki karakter ombak panjang dan konsisten yang ramah untuk longboard "
                    "serta peselancar pemula hingga tingkat menengah."
                ),
                "highlights": ["Ramah longboard", "Surf school lengkap", "Ombak konsisten"],
                "map": "https://www.google.com/maps/search/?api=1&query=Pantai+Batu+Bolong+Canggu",
            },
            {
                "name": "Pantai Padang Padang",
                "region": "Uluwatu, Badung",
                "desc": (
                    "Terkenal dengan gulungan ombak barrel yang cepat di sisi utama serta "
                    "area 'Baby Padang' yang cocok untuk belajar berselancar."
                ),
                "highlights": ["Ombak barrel", "Lokasi kompetisi", "Ada area pemula"],
                "map": "https://www.google.com/maps/search/?api=1&query=Pantai+Padang+Padang+Bali",
            },
        ],
    },
]


@asynccontextmanager
async def lifespan(application: FastAPI):
    if not MODEL_PATH.exists():
        application.state.model = None
        logger.error("Direktori model tidak ditemukan pada path: %s", MODEL_PATH)
    else:
        try:
            application.state.model = tf.keras.models.load_model(
                str(MODEL_PATH), compile=False
            )
            logger.info("Model TensorFlow berhasil dimuat.")
        except Exception:
            application.state.model = None
            logger.exception("Gagal memuat model TensorFlow saat startup.")
    yield
    application.state.model = None


app = FastAPI(
    title="BeachScan Bali API",
    description="API klasifikasi visual tipe pantai Bali berbasis MobileNetV2 & rekomendasi destinasi.",
    version="2.1.0",
    lifespan=lifespan,
    docs_url="/docs" if ENABLE_DOCS else None,
    redoc_url="/redoc" if ENABLE_DOCS else None,
    openapi_url="/openapi.json" if ENABLE_DOCS else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Accept", "Content-Type"],
)


@app.middleware("http")
async def security_and_size_middleware(request: Request, call_next):
    # Tolak payload terlalu besar sebelum FastAPI mem-parse multipart body
    content_length = request.headers.get("content-length")
    if content_length is not None:
        try:
            if int(content_length) > MAX_REQUEST_BODY_BYTES:
                return JSONResponse(
                    status_code=413,
                    content={"detail": "Ukuran request melebihi batas maksimal 4MB."},
                )
        except ValueError:
            return JSONResponse(
                status_code=400,
                content={"detail": "Header Content-Length tidak valid."},
            )

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    if request.url.path in {"/predict", "/health", "/api/predict", "/api/health"}:
        response.headers["Cache-Control"] = "no-store"
    return response


def _get_client_ip(request: Request) -> str:
    if TRUST_PROXY_HEADERS:
        forwarded_for = request.headers.get("x-forwarded-for")
        if forwarded_for:
            return forwarded_for.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _sanitize_filename(filename: str) -> str:
    clean = Path(filename).name
    clean = re.sub(r"[\x00-\x1f\x7f<>\"'`\\]", "", clean).strip()
    return (clean or "upload.jpg")[:120]


def _validate_upload_metadata(file: UploadFile) -> str:
    if not file.filename:
        raise HTTPException(status_code=400, detail="Nama file tidak ditemukan.")

    safe_name = _sanitize_filename(file.filename)
    ext = Path(safe_name).suffix.lower()
    content_type = (file.content_type or "").lower()

    if content_type and content_type not in ALLOWED_CONTENT_TYPES:
        if not (content_type == "application/octet-stream" and ext in ALLOWED_EXTENSIONS):
            raise HTTPException(
                status_code=400,
                detail="Format file tidak didukung. Unggah gambar berformat JPG, PNG, atau WEBP.",
            )
    elif ext and ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Ekstensi file tidak didukung. Gunakan file JPG, PNG, atau WEBP.",
        )

    return safe_name


def _preprocess_image(contents: bytes) -> np.ndarray:
    try:
        with Image.open(io.BytesIO(contents)) as raw_img:
            # Validasi format aktual dari magic bytes gambar, bukan hanya MIME header
            if (raw_img.format or "").upper() not in ALLOWED_PIL_FORMATS:
                raise HTTPException(
                    status_code=400,
                    detail="Format konten gambar tidak didukung. Gunakan JPG, PNG, atau WEBP.",
                )

            width, height = raw_img.size
            if width <= 0 or height <= 0:
                raise HTTPException(
                    status_code=400,
                    detail="Dimensi gambar tidak valid.",
                )
            if width > MAX_IMAGE_DIMENSION or height > MAX_IMAGE_DIMENSION:
                raise HTTPException(
                    status_code=400,
                    detail=f"Resolusi gambar terlalu besar (maksimal {MAX_IMAGE_DIMENSION}x{MAX_IMAGE_DIMENSION} piksel).",
                )

            img = ImageOps.exif_transpose(raw_img).convert("RGB")
            img = img.resize((224, 224), Image.Resampling.BILINEAR)
            img_array = np.asarray(img, dtype=np.float32) / 255.0
    except HTTPException:
        raise
    except Image.DecompressionBombError as exc:
        raise HTTPException(
            status_code=400,
            detail="Resolusi gambar melebihi batas keamanan server.",
        ) from exc
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=400,
            detail="File yang diunggah bukan gambar yang valid atau rusak.",
        ) from exc

    return np.expand_dims(img_array, axis=0)


router = APIRouter()


@router.get("/health")
def health_check() -> dict[str, Any]:
    model_loaded = getattr(app.state, "model", None) is not None
    return {
        "status": "ok" if model_loaded else "degraded",
        "model_loaded": model_loaded,
        "classes": [cat["name"] for cat in BEACH_CATEGORIES],
        "max_file_size_mb": MAX_FILE_SIZE_BYTES // (1024 * 1024),
        "confidence_threshold": CONFIDENCE_THRESHOLD,
    }


@router.get("/categories")
def get_categories() -> dict[str, Any]:
    return {"categories": BEACH_CATEGORIES}


@router.post("/predict")
def predict(request: Request, file: UploadFile = File(...)) -> dict[str, Any]:
    """
    Endpoint synchronous (def) agar FastAPI otomatis menjalankannya di threadpool
    dan tidak memblokir event loop saat TensorFlow melakukan inferensi.
    """
    client_ip = _get_client_ip(request)
    allowed, retry_after = predict_rate_limiter.check(client_ip)
    if not allowed:
        raise HTTPException(
            status_code=429,
            detail=f"Terlalu banyak permintaan. Coba lagi dalam {retry_after} detik.",
            headers={"Retry-After": str(retry_after)},
        )

    model = getattr(app.state, "model", None)
    if model is None:
        raise HTTPException(
            status_code=503,
            detail="Layanan klasifikasi sedang tidak siap. Coba beberapa saat lagi.",
        )

    safe_filename = _validate_upload_metadata(file)

    contents = file.file.read(MAX_FILE_SIZE_BYTES + 1)
    if not contents:
        raise HTTPException(status_code=400, detail="File gambar kosong.")
    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=413,
            detail="Ukuran gambar melebihi batas maksimal 4MB.",
        )

    img_batch = _preprocess_image(contents)

    acquired = inference_semaphore.acquire(timeout=INFERENCE_ACQUIRE_TIMEOUT)
    if not acquired:
        raise HTTPException(
            status_code=503,
            detail="Server sedang sibuk memproses gambar lain. Silakan coba lagi sebentar.",
        )

    try:
        predictions = model.predict(img_batch, verbose=0)
    finally:
        inference_semaphore.release()

    scores = predictions[0].astype(float)
    if len(scores) != len(BEACH_CATEGORIES):
        raise HTTPException(
            status_code=500,
            detail="Terjadi ketidaksesuaian konfigurasi output model.",
        )

    predicted_class = int(np.argmax(scores))
    confidence = float(scores[predicted_class])
    is_confident = confidence >= CONFIDENCE_THRESHOLD

    matched_category = BEACH_CATEGORIES[predicted_class]
    probabilities = [
        {
            "class_id": cat["class_id"],
            "label": cat["name"],
            "slug": cat["slug"],
            "score": round(float(scores[cat["class_id"]]), 4),
        }
        for cat in BEACH_CATEGORIES
    ]
    probabilities.sort(key=lambda item: item["score"], reverse=True)

    warning = None
    if not is_confident:
        warning = (
            "Tingkat keyakinan model masih rendah (< 60%). Pastikan foto menampilkan "
            "pemandangan garis pantai, ombak, atau perairan dengan jelas agar rekomendasi akurat."
        )

    return {
        "filename": safe_filename,
        "prediction": predicted_class,
        "class_name": matched_category["name"],
        "slug": matched_category["slug"],
        "confidence": round(confidence, 4),
        "is_confident": is_confident,
        "warning": warning,
        "probabilities": probabilities,
        "category_info": {
            "tagline": matched_category["tagline"],
            "description": matched_category["description"],
            "characteristics": matched_category["characteristics"],
            "best_time": matched_category["best_time"],
            "image": matched_category["image"],
        },
        "recommendations": matched_category["recommendations"],
    }


# Daftarkan router pada root ("") untuk lokal & "/api" untuk Vercel Services
app.include_router(router)
app.include_router(router, prefix="/api")
