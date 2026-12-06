const rawApiUrl = process.env.NEXT_PUBLIC_API_URL?.trim();

export const API_BASE_URL =
  rawApiUrl !== undefined && rawApiUrl !== ""
    ? rawApiUrl.replace(/\/$/, "")
    : process.env.NODE_ENV === "production"
      ? "/api"
      : "http://localhost:8000";

export const MAX_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB (aman di bawah limit 4,5 MB Vercel)
export const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const HEALTH_TIMEOUT_MS = 8_000;
const PREDICT_TIMEOUT_MS = 30_000;

export interface BeachRecommendation {
  name: string;
  region: string;
  desc: string;
  highlights: string[];
  map: string;
}

export interface CategoryInfo {
  tagline: string;
  description: string;
  characteristics: string[];
  best_time: string;
  image: string;
}

export interface ProbabilityItem {
  class_id: number;
  label: string;
  slug: "family" | "snorkeling" | "surfing";
  score: number;
}

export interface PredictionResponse {
  filename: string;
  prediction: number;
  class_name: string;
  slug: "family" | "snorkeling" | "surfing";
  confidence: number;
  is_confident: boolean;
  warning: string | null;
  probabilities: ProbabilityItem[];
  category_info: CategoryInfo;
  recommendations: BeachRecommendation[];
}

export interface HealthResponse {
  status: "ok" | "degraded";
  model_loaded: boolean;
  classes: string[];
  max_file_size_mb: number;
  confidence_threshold: number;
}

export interface SampleBeachItem {
  slug: "family" | "snorkeling" | "surfing";
  title: string;
  subtitle: string;
  stamp: string;
  coords: string;
  image: string;
  showcaseImage: string;
  filename: string;
  accentBg: string;
  description: string;
  characteristics: string[];
  bestTime: string;
}

export const SAMPLE_BEACHES: SampleBeachItem[] = [
  {
    slug: "family",
    title: "Pantai Keluarga",
    subtitle: "Tenang, Landai & Ramah Anak",
    stamp: "KATEGORI 01",
    coords: "8°41'S 115°15'E",
    image: "/images/family.jpg",
    showcaseImage: "/images/showcase-family.jpg",
    filename: "sampel-pantai-keluarga.jpg",
    accentBg: "bg-[#DCA77D]",
    description:
      "Garis pantai berpasir luas dengan ombak yang sangat bersahabat, ideal untuk piknik santai, bermain air bersama anak-anak, dan menikmati senja tanpa arus deras.",
    characteristics: [
      "Ombak dangkal & arus relatif tenang",
      "Akses mudah dengan area duduk & kuliner",
      "Cocok untuk keluarga, anak-anak, dan lansia",
    ],
    bestTime: "06.30–10.00 WITA & 16.30–18.30 WITA",
  },
  {
    slug: "snorkeling",
    title: "Pantai Snorkeling",
    subtitle: "Air Bening & Terumbu Karang",
    stamp: "KATEGORI 02",
    coords: "8°20'S 115°38'E",
    image: "/images/snorkeling.jpg",
    showcaseImage: "/images/showcase-snorkeling.jpg",
    filename: "sampel-pantai-snorkeling.jpg",
    accentBg: "bg-[#8BA88E]",
    description:
      "Teluk terlindung dengan visibilitas air jernih dan taman karang dangkal yang dapat dijangkau langsung dari bibir pantai atau menggunakan perahu jukung tradisional.",
    characteristics: [
      "Visibilitas perairan tinggi & warna toska jernih",
      "Ekosistem karang & ikan tropis dekat pesisir",
      "Tersedia jukung lokal dan sewa alat snorkeling",
    ],
    bestTime: "08.00–12.00 WITA saat cahaya matahari optimal",
  },
  {
    slug: "surfing",
    title: "Pantai Surfing",
    subtitle: "Ombak Samudra & Swell Konsisten",
    stamp: "KATEGORI 03",
    coords: "8°49'S 115°05'E",
    image: "/images/surfing.jpg",
    showcaseImage: "/images/showcase-surfing.jpg",
    filename: "sampel-pantai-surfing.jpg",
    accentBg: "bg-[#5B7C8C]",
    description:
      "Pesisir terbuka menghadap Samudra Hindia dengan gulungan ombak panjang, reef break maupun beach break menantang bagi peselancar pemula hingga profesional.",
    characteristics: [
      "Swell konsisten dengan gulungan ombak besar",
      "Pemandangan tebing kapur & cakrawala terbuka",
      "Komunitas peselancar & penyewaan papan aktif",
    ],
    bestTime: "April–Oktober, terutama pagi sebelum angin kencang",
  },
];

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.includes(file.type.toLowerCase())) {
    return "Format file tidak didukung. Gunakan foto berformat JPG, PNG, atau WEBP.";
  }
  if (file.size === 0) {
    return "File gambar kosong. Silakan pilih file foto lain.";
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    return `Ukuran gambar (${sizeMb} MB) melebihi batas maksimal 4 MB.`;
  }
  return null;
}

export function getSafeExternalUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export async function checkBackendHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  const onParentAbort = () => controller.abort();
  signal?.addEventListener("abort", onParentAbort, { once: true });

  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Status server backend: HTTP ${response.status}`);
    }
    return (await response.json()) as HealthResponse;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onParentAbort);
  }
}

export async function classifyBeachImage(file: File): Promise<PredictionResponse> {
  const formData = new FormData();
  formData.append("file", file);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PREDICT_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/predict`, {
      method: "POST",
      body: formData,
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error(
        "Waktu analisis habis (timeout). Server backend sedang sibuk, coba lagi sebentar."
      );
    }
    throw new Error(
      `Tidak dapat terhubung ke server backend (${API_BASE_URL}). Pastikan FastAPI sedang berjalan.`
    );
  } finally {
    clearTimeout(timer);
  }

  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");

  if (!response.ok) {
    if (isJson) {
      const errorBody = (await response.json()) as { detail?: string };
      throw new Error(
        errorBody.detail || `Gagal memproses gambar (HTTP ${response.status}).`
      );
    }
    throw new Error(`Terjadi kesalahan pada server backend (HTTP ${response.status}).`);
  }

  if (!isJson) {
    throw new Error("Respons server tidak valid (bukan JSON).");
  }

  return (await response.json()) as PredictionResponse;
}
