'use client';

import {
  ChangeEvent,
  DragEvent,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  RefreshCw,
  ScanSearch,
  UploadCloud,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { Footer, Navbar } from "@/components/Navbar";
import { VintageWaveDivider } from "@/components/RetroOrnament";
import {
  checkBackendHealth,
  classifyBeachImage,
  getSafeExternalUrl,
  PredictionResponse,
  SAMPLE_BEACHES,
  SampleBeachItem,
  validateImageFile,
} from "@/lib/api";

const SLUG_THEME: Record<
  PredictionResponse["slug"],
  { headerBg: string; badgeBg: string; barBg: string }
> = {
  family: {
    headerBg: "bg-[#DCA77D]",
    badgeBg: "bg-[#F6F1E7] text-[#243442]",
    barBg: "bg-[#C26B52]",
  },
  snorkeling: {
    headerBg: "bg-[#8BA88E]",
    badgeBg: "bg-[#F6F1E7] text-[#243442]",
    barBg: "bg-[#4E7282]",
  },
  surfing: {
    headerBg: "bg-[#5B7C8C]",
    badgeBg: "bg-[#F6F1E7] text-[#243442]",
    barBg: "bg-[#C26B52]",
  },
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function KlasifikasiContent() {
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const loadedSampleParamRef = useRef<string | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [loadingSample, setLoadingSample] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<
    "checking" | "online" | "offline"
  >("checking");

  // Cek kesehatan server backend saat halaman dimuat
  useEffect(() => {
    const controller = new AbortController();
    checkBackendHealth(controller.signal)
      .then((health) => {
        setBackendStatus(health.model_loaded ? "online" : "offline");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setBackendStatus("offline");
        }
      });
    return () => controller.abort();
  }, []);

  const retryBackendCheck = useCallback(async () => {
    setBackendStatus("checking");
    try {
      const health = await checkBackendHealth();
      setBackendStatus(health.model_loaded ? "online" : "offline");
    } catch {
      setBackendStatus("offline");
    }
  }, []);

  // Bersihkan Object URL saat komponen unmount untuk mencegah memory leak
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  const updatePreviewUrl = useCallback((file: File | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    if (file) {
      const nextUrl = URL.createObjectURL(file);
      previewUrlRef.current = nextUrl;
      setPreviewUrl(nextUrl);
    } else {
      setPreviewUrl(null);
    }
  }, []);

  const applySelectedFile = useCallback(
    (file: File) => {
      const validationError = validateImageFile(file);
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }
      setErrorMessage(null);
      setPrediction(null);
      setSelectedFile(file);
      updatePreviewUrl(file);
    },
    [updatePreviewUrl]
  );

  const handleLoadSample = useCallback(
    async (sample: SampleBeachItem) => {
      setLoadingSample(sample.slug);
      setErrorMessage(null);
      try {
        const res = await fetch(sample.image);
        if (!res.ok) {
          throw new Error("Gagal memuat foto sampel.");
        }
        const blob = await res.blob();
        const file = new File([blob], sample.filename, {
          type: blob.type || "image/jpeg",
        });
        applySelectedFile(file);
      } catch {
        setErrorMessage(
          "Foto sampel gagal dimuat. Silakan unggah foto dari perangkat Anda."
        );
      } finally {
        setLoadingSample(null);
      }
    },
    [applySelectedFile]
  );

  // Jika pengguna datang dari link /klasifikasi?sample=family|snorkeling|surfing
  useEffect(() => {
    const sampleSlug = searchParams.get("sample");
    if (!sampleSlug || loadedSampleParamRef.current === sampleSlug) return;
    const matched = SAMPLE_BEACHES.find((item) => item.slug === sampleSlug);
    if (!matched) return;

    loadedSampleParamRef.current = sampleSlug;
    let cancelled = false;

    fetch(matched.image)
      .then((res) => {
        if (!res.ok) throw new Error("Gagal memuat foto sampel.");
        return res.blob();
      })
      .then((blob) => {
        if (cancelled) return;
        const file = new File([blob], matched.filename, {
          type: blob.type || "image/jpeg",
        });
        applySelectedFile(file);
      })
      .catch(() => {
        if (!cancelled) {
          setErrorMessage(
            "Foto sampel gagal dimuat. Silakan unggah foto dari perangkat Anda."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams, applySelectedFile]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      applySelectedFile(file);
    }
    // Reset value agar pengguna bisa memilih file yang sama kembali jika perlu
    e.target.value = "";
  };

  const handleDragOver = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      applySelectedFile(file);
    }
  };

  const clearSelection = () => {
    setSelectedFile(null);
    updatePreviewUrl(null);
    setPrediction(null);
    setErrorMessage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || loading) return;

    const validationError = validateImageFile(selectedFile);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setLoading(true);
    setErrorMessage(null);

    try {
      const result = await classifyBeachImage(selectedFile);
      setPrediction(result);
      setBackendStatus("online");
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat menganalisis gambar.";
      setErrorMessage(message);
    } finally {
      setLoading(false);
    }
  };

  const resultTheme = prediction ? SLUG_THEME[prediction.slug] : null;

  return (
    <div className="min-h-screen flex flex-col retro-paper">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 md:py-12">
        {/* Header Halaman & Status Server */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#4E7282] hover:text-[#243442] mb-2 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Beranda</span>
            </Link>
            <h1 className="font-serif text-3xl sm:text-4xl font-black text-[#243442] tracking-tight">
              Studio Klasifikasi Pantai
            </h1>
            <p className="text-sm sm:text-base text-[#3D5262] font-medium mt-1">
              Unggah foto pantai untuk mendeteksi kategori pesisir dan menerima
              top 3 rekomendasi lokasi di Bali.
            </p>
          </div>

          {/* Indikator Koneksi Backend */}
          <div className="flex items-center gap-2 self-start md:self-auto">
            <div
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border-2 border-[#243442] font-mono text-xs font-bold shadow-[2px_2px_0px_0px_#243442] ${
                backendStatus === "online"
                  ? "bg-[#8BA88E] text-[#243442]"
                  : backendStatus === "offline"
                    ? "bg-[#C26B52] text-[#F6F1E7]"
                    : "bg-[#F6F1E7] text-[#4E7282]"
              }`}
            >
              {backendStatus === "online" ? (
                <>
                  <Wifi className="w-3.5 h-3.5" />
                  <span>API FastAPI Aktif</span>
                </>
              ) : backendStatus === "offline" ? (
                <>
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>API FastAPI Offline</span>
                </>
              ) : (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Memeriksa API...</span>
                </>
              )}
            </div>

            {backendStatus === "offline" && (
              <button
                type="button"
                onClick={() => void retryBackendCheck()}
                className="p-2 rounded-lg bg-[#F6F1E7] border-2 border-[#243442] text-[#243442] hover:bg-[#DCA77D] shadow-[2px_2px_0px_0px_#243442] cursor-pointer"
                title="Periksa ulang koneksi backend"
                aria-label="Periksa ulang koneksi backend"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <VintageWaveDivider className="w-full h-3.5 mb-8" />

        {/* Banner Error Inline (menggantikan alert browser) */}
        {errorMessage && (
          <div
            role="alert"
            className="mb-6 bg-[#FCECE7] border-2 border-[#243442] shadow-[4px_4px_0px_0px_#243442] rounded-xl p-4 flex items-start justify-between gap-3 animate-retro-rise"
          >
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B4472D] shrink-0 mt-0.5" />
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#B4472D]">
                  Gagal Memproses
                </p>
                <p className="text-sm font-semibold text-[#243442] mt-0.5">
                  {errorMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setErrorMessage(null)}
              className="p-1 rounded-md hover:bg-[#243442]/10 text-[#243442] cursor-pointer"
              aria-label="Tutup pesan error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Grid 2 Kolom: Panel Unggah (Kiri) & Laporan Hasil (Kanan) */}
        <div className="grid lg:grid-cols-12 gap-7 items-start">
          {/* KOLOM KIRI: Area Upload & Foto Sampel */}
          <section className="lg:col-span-5 retro-card rounded-2xl overflow-hidden">
            <div className="bg-[#4E7282] text-[#F6F1E7] px-5 py-4 border-b-[2.5px] border-[#243442] flex items-center justify-between">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#E9E0C9]">
                  Langkah 01 • Input Gambar
                </p>
                <h2 className="font-serif text-xl font-bold mt-0.5">
                  Unggah Foto Pantai
                </h2>
              </div>
              <ScanSearch className="w-6 h-6 text-[#DCA77D]" />
            </div>

            <div className="p-5 space-y-5">
              {/* Dropzone / Preview */}
              {!previewUrl ? (
                <label
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  className={`flex flex-col items-center justify-center w-full h-60 border-[2.5px] border-dashed rounded-xl transition-all cursor-pointer px-4 text-center ${
                    isDragging
                      ? "border-[#C26B52] bg-[#DCA77D]/30 scale-[0.99]"
                      : "border-[#243442]/50 bg-[#E9E0C9]/70 hover:bg-[#DCA77D]/20 hover:border-[#243442]"
                  }`}
                >
                  <div className="w-12 h-12 rounded-xl bg-[#F6F1E7] border-2 border-[#243442] shadow-[3px_3px_0px_0px_#243442] flex items-center justify-center mb-3">
                    <UploadCloud className="w-6 h-6 text-[#C26B52]" />
                  </div>
                  <p className="font-serif text-lg font-bold text-[#243442]">
                    {isDragging
                      ? "Lepaskan foto di sini"
                      : "Seret foto atau klik untuk memilih"}
                  </p>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E7282] mt-1.5">
                    JPG • PNG • WEBP (Maks. 4 MB)
                  </p>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="hidden"
                    accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                    onChange={handleImageChange}
                  />
                </label>
              ) : (
                <div className="space-y-3">
                  <div className="relative w-full aspect-[16/11] rounded-xl overflow-hidden border-[2.5px] border-[#243442] shadow-[4px_4px_0px_0px_#243442] bg-[#E9E0C9]">
                    <Image
                      src={previewUrl}
                      alt="Pratinjau foto pantai yang diunggah"
                      fill
                      unoptimized
                      className="object-cover"
                    />
                    <button
                      type="button"
                      onClick={clearSelection}
                      className="absolute top-2.5 right-2.5 p-2 rounded-lg bg-[#F6F1E7] border-2 border-[#243442] text-[#C26B52] hover:bg-[#C26B52] hover:text-[#F6F1E7] transition-colors shadow-[2px_2px_0px_0px_#243442] cursor-pointer"
                      title="Hapus foto"
                      aria-label="Hapus foto yang dipilih"
                    >
                      <X className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>

                  {selectedFile && (
                    <div className="flex items-center justify-between gap-2 bg-[#E9E0C9]/80 px-3 py-2 rounded-lg border border-[#243442]/30 text-xs">
                      <span className="font-mono font-bold text-[#243442] truncate">
                        {selectedFile.name}
                      </span>
                      <span className="font-mono text-[#4E7282] shrink-0">
                        {formatFileSize(selectedFile.size)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Tombol Analisis */}
              <button
                type="button"
                onClick={() => void handleUpload()}
                disabled={!selectedFile || loading}
                className="w-full bg-[#C26B52] text-[#F6F1E7] py-3.5 px-5 border-[2.5px] border-[#243442] rounded-xl font-extrabold text-sm uppercase tracking-widest shadow-[4px_4px_0px_0px_#243442] hover:bg-[#AE5941] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_0px_#243442] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:bg-[#B8B0A0] disabled:text-[#5B656D] disabled:border-[#6E7780] disabled:shadow-none disabled:translate-x-0 disabled:translate-y-0 disabled:cursor-not-allowed cursor-pointer transition-all flex items-center justify-center gap-2.5"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Menganalisis Foto...</span>
                  </>
                ) : (
                  <>
                    <ScanSearch className="w-5 h-5" />
                    <span>Analisis Foto Pantai</span>
                  </>
                )}
              </button>

              {/* Coba Cepat dengan Foto Sampel Bali */}
              <div className="pt-4 border-t-2 border-dashed border-[#243442]/25">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#4E7282] mb-2.5">
                  Atau uji cepat dengan foto sampel:
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {SAMPLE_BEACHES.map((sample) => {
                    const isBusy = loadingSample === sample.slug;
                    return (
                      <button
                        key={sample.slug}
                        type="button"
                        onClick={() => void handleLoadSample(sample)}
                        disabled={loading || Boolean(loadingSample)}
                        className="group text-left bg-[#E9E0C9]/80 hover:bg-[#DCA77D]/40 border-2 border-[#243442] rounded-lg p-1.5 shadow-[2px_2px_0px_0px_#243442] transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden rounded border border-[#243442]">
                          <Image
                            src={sample.image}
                            alt={sample.title}
                            fill
                            sizes="120px"
                            className="object-cover vintage-photo group-hover:scale-105 transition-transform"
                          />
                        </div>
                        <span className="block font-mono text-[10px] font-bold text-[#243442] mt-1.5 truncate">
                          {isBusy
                            ? "Memuat..."
                            : sample.title.replace("Pantai ", "")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* KOLOM KANAN: Hasil Klasifikasi & Rekomendasi */}
          <section className="lg:col-span-7">
            {!prediction ? (
              <div className="retro-card rounded-2xl p-6 sm:p-8">
                <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#C26B52]">
                  Menunggu Foto Pantai
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-black text-[#243442] mt-1">
                  Hasil Klasifikasi & Rekomendasi Destinasi
                </h2>
                <p className="text-sm text-[#3D5262] leading-relaxed mt-3">
                  Setelah Anda mengunggah foto dan menekan{" "}
                  <strong>Analisis Foto Pantai</strong>, panel ini akan
                  menampilkan:
                </p>

                <div className="grid sm:grid-cols-3 gap-4 mt-6">
                  <div className="bg-[#E9E0C9]/70 border-2 border-[#243442] rounded-xl p-4">
                    <p className="font-mono text-xs font-bold text-[#C26B52]">
                      01 / KATEGORI
                    </p>
                    <p className="font-serif font-bold text-base text-[#243442] mt-1">
                      Prediksi Utama
                    </p>
                    <p className="text-xs text-[#4E7282] mt-1">
                      Keluarga, Snorkeling, atau Surfing sesuai karakter visual.
                    </p>
                  </div>
                  <div className="bg-[#E9E0C9]/70 border-2 border-[#243442] rounded-xl p-4">
                    <p className="font-mono text-xs font-bold text-[#4E7282]">
                      02 / SKOR MODEL
                    </p>
                    <p className="font-serif font-bold text-base text-[#243442] mt-1">
                      Distribusi 3 Kelas
                    </p>
                    <p className="text-xs text-[#4E7282] mt-1">
                      Transparansi probabilitas MobileNetV2 pada seluruh kategori.
                    </p>
                  </div>
                  <div className="bg-[#E9E0C9]/70 border-2 border-[#243442] rounded-xl p-4">
                    <p className="font-mono text-xs font-bold text-[#5D7B61]">
                      03 / BALI MAPS
                    </p>
                    <p className="font-serif font-bold text-base text-[#243442] mt-1">
                      Top 3 Pantai
                    </p>
                    <p className="text-xs text-[#4E7282] mt-1">
                      Daftar destinasi terkurasi lengkap dengan tautan Google Maps.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-6 animate-retro-rise">
                {/* Peringatan jika confidence < threshold */}
                {!prediction.is_confident && prediction.warning && (
                  <div className="bg-[#FFF4D6] border-2 border-[#243442] shadow-[4px_4px_0px_0px_#243442] rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-[#B4690E] shrink-0 mt-0.5" />
                    <div>
                      <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#8F5208]">
                        Keyakinan Model Rendah
                      </p>
                      <p className="text-sm font-medium text-[#243442] mt-0.5">
                        {prediction.warning}
                      </p>
                    </div>
                  </div>
                )}

                {/* Kartu Ringkasan Kategori Terdeteksi */}
                <div className="retro-card rounded-2xl overflow-hidden">
                  <div
                    className={`${resultTheme?.headerBg || "bg-[#8BA88E]"} px-6 py-5 border-b-[2.5px] border-[#243442]`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-[#F6F1E7] text-[#243442] border-2 border-[#243442]">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#5D7B61]" />
                        Kategori Terdeteksi
                      </span>
                      <span className="font-mono text-sm font-bold px-3 py-1 rounded-md bg-[#243442] text-[#F6F1E7]">
                        Confidence {(prediction.confidence * 100).toFixed(1)}%
                      </span>
                    </div>

                    <h2
                      className={`font-serif text-3xl sm:text-4xl font-black mt-3 ${
                        prediction.slug === "surfing"
                          ? "text-[#F6F1E7]"
                          : "text-[#243442]"
                      }`}
                    >
                      {prediction.class_name}
                    </h2>
                    <p
                      className={`text-sm font-semibold mt-1 ${
                        prediction.slug === "surfing"
                          ? "text-[#E9E0C9]"
                          : "text-[#243442]/85"
                      }`}
                    >
                      {prediction.category_info.tagline}
                    </p>
                  </div>

                  {/* Distribusi Probabilitas Ketiga Kelas */}
                  <div className="p-6 space-y-5">
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-[#4E7282]">
                          Distribusi Probabilitas Model
                        </h3>
                        <span className="font-mono text-[11px] text-[#4E7282]">
                          MobileNetV2 Softmax
                        </span>
                      </div>
                      <div className="space-y-3">
                        {prediction.probabilities.map((prob) => {
                          const pct = Math.max(0, Math.min(100, prob.score * 100));
                          const isTop = prob.class_id === prediction.prediction;
                          return (
                            <div key={prob.class_id} className="space-y-1">
                              <div className="flex items-center justify-between text-xs font-bold">
                                <span
                                  className={
                                    isTop ? "text-[#243442]" : "text-[#4E7282]"
                                  }
                                >
                                  {prob.label}
                                  {isTop && (
                                    <span className="ml-2 font-mono text-[10px] uppercase px-1.5 py-0.5 rounded bg-[#DCA77D] text-[#243442] border border-[#243442]">
                                      Terpilih
                                    </span>
                                  )}
                                </span>
                                <span className="font-mono text-[#243442]">
                                  {pct.toFixed(1)}%
                                </span>
                              </div>
                              <div className="h-3 w-full bg-[#E9E0C9] border-[1.5px] border-[#243442] rounded-full overflow-hidden">
                                <div
                                  className={`h-full transition-all duration-500 ${
                                    isTop
                                      ? resultTheme?.barBg || "bg-[#C26B52]"
                                      : "bg-[#243442]/35"
                                  }`}
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Waktu Kunjungan Terbaik */}
                    <div className="flex items-start gap-2.5 bg-[#E9E0C9]/70 px-4 py-3 rounded-xl border border-[#243442]/25 text-xs sm:text-sm">
                      <Clock className="w-4 h-4 text-[#C26B52] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-[#243442]">
                          Waktu Kunjungan Ideal:{" "}
                        </span>
                        <span className="text-[#3D5262]">
                          {prediction.category_info.best_time}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Daftar Top 3 Rekomendasi Destinasi */}
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <h3 className="font-serif text-2xl font-black text-[#243442] flex items-center gap-2.5">
                      <span className="font-mono text-xs uppercase tracking-wider bg-[#243442] text-[#F6F1E7] px-2.5 py-1 rounded-md">
                        Top 3
                      </span>
                      <span>Rekomendasi Pantai di Bali</span>
                    </h3>
                  </div>

                  <div className="grid gap-4">
                    {prediction.recommendations.map((pantai, idx) => {
                      const safeMapUrl = getSafeExternalUrl(pantai.map);
                      return (
                      <article
                        key={pantai.name}
                        className="retro-card-sm rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:-translate-y-0.5 transition-transform"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-[#DCA77D] text-[#243442] border border-[#243442]">
                              #0{idx + 1}
                            </span>
                            <h4 className="font-serif text-xl font-black text-[#243442]">
                              {pantai.name}
                            </h4>
                            <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#4E7282]">
                              <MapPin className="w-3 h-3 text-[#C26B52]" />
                              {pantai.region}
                            </span>
                          </div>

                          <p className="text-sm text-[#3D5262] leading-relaxed">
                            {pantai.desc}
                          </p>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {pantai.highlights.map((tag) => (
                              <span
                                key={tag}
                                className="font-mono text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded bg-[#E9E0C9] text-[#243442] border border-[#243442]/40"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>

                        {safeMapUrl && (
                          <a
                            href={safeMapUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="shrink-0 inline-flex items-center justify-center gap-2 bg-[#243442] text-[#F6F1E7] hover:bg-[#4E7282] px-4 py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider border-2 border-[#243442] shadow-[3px_3px_0px_0px_#C26B52] transition-colors"
                          >
                            <span>Google Maps</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </article>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default function KlasifikasiPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center retro-paper font-mono text-sm font-bold text-[#243442]">
          Memuat Studio Klasifikasi...
        </div>
      }
    >
      <KlasifikasiContent />
    </Suspense>
  );
}
