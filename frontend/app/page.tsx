import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock, MapPin } from "lucide-react";
import { Footer, Navbar } from "@/components/Navbar";
import { BaliSunburstStamp, VintageWaveDivider } from "@/components/RetroOrnament";
import { SAMPLE_BEACHES } from "@/lib/api";

const WORKFLOW_STEPS = [
  {
    number: "01",
    title: "Unggah Foto Pantai",
    desc: "Pilih atau seret foto pesisir berformat JPG, PNG, atau WEBP hingga 5 MB, atau uji langsung dengan foto sampel Bali.",
  },
  {
    number: "02",
    title: "Klasifikasi MobileNetV2",
    desc: "Model deep learning membaca tekstur ombak, garis pantai, dan suasana perairan lalu menghitung probabilitas ketiga kategori.",
  },
  {
    number: "03",
    title: "Rekomendasi Destinasi",
    desc: "Dapatkan 3 pantai Bali paling cocok lengkap dengan karakter lokasi, keunggulan, dan rute langsung ke Google Maps.",
  },
];

export default function HomePage() {
  return (
    <div className="min-h-screen flex flex-col retro-paper">
      <Navbar />

      <main className="flex-1">
        {/* HERO: Editorial Vintage Bali Travel Poster Split */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-16 md:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Kolom Kiri: Tipografi & CTA */}
            <div className="lg:col-span-6 space-y-6">
              <div className="inline-flex items-center gap-2.5 bg-[#F6F1E7] border-2 border-[#243442] shadow-[3px_3px_0px_0px_#243442] px-3.5 py-1.5 rounded-md">
                <span className="w-2.5 h-2.5 rounded-full bg-[#C26B52] border border-[#243442]" />
                <span className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-[#243442]">
                  Edisi Bali • MobileNetV2 Vision
                </span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.5rem] font-black leading-[1.06] tracking-tight text-[#243442]">
                Kenali Karakter{" "}
                <span className="text-[#C26B52] underline decoration-[#DCA77D] decoration-4 underline-offset-4">
                  Pantai Bali
                </span>{" "}
                dari Satu Foto.
              </h1>

              <p className="text-base sm:text-lg text-[#3D5262] leading-relaxed max-w-xl font-medium">
                Punya foto pantai impian tapi belum tahu lokasi serupa di Bali?
                Unggah gambarnya dan biarkan model klasifikasi visual kami
                memetakan tipe pantai (<strong>Keluarga</strong>,{" "}
                <strong>Snorkeling</strong>, atau <strong>Surfing</strong>) beserta
                destinasi terbaiknya.
              </p>

              {/* CTA */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/klasifikasi"
                  className="group inline-flex items-center gap-3 bg-[#C26B52] text-[#F6F1E7] px-7 py-4 border-[2.5px] border-[#243442] rounded-xl font-extrabold text-sm sm:text-base uppercase tracking-wider shadow-[5px_5px_0px_0px_#243442] hover:bg-[#AE5941] hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-[2px_2px_0px_0px_#243442] active:translate-x-[4px] active:translate-y-[4px] active:shadow-none transition-all"
                >
                  <span>Mulai Analisis Foto</span>
                  <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1 stroke-[2.5]" />
                </Link>

                <Link
                  href="#kategori"
                  className="inline-flex items-center gap-2 bg-[#F6F1E7] text-[#243442] px-5 py-4 border-[2.5px] border-[#243442] rounded-xl font-bold text-sm sm:text-base shadow-[4px_4px_0px_0px_#243442] hover:bg-[#DCA77D]/40 hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[2px_2px_0px_0px_#243442] transition-all"
                >
                  <span>Pelajari 3 Kategori</span>
                </Link>
              </div>

              {/* Strip Spesifikasi Singkat Gaya Katalog Cetak */}
              <div className="grid grid-cols-3 gap-3 pt-4 border-t-2 border-dashed border-[#243442]/30 max-w-md">
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#243442]">
                    03
                  </p>
                  <p className="text-xs font-semibold text-[#4E7282]">
                    Kategori Pesisir
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#C26B52]">
                    09
                  </p>
                  <p className="text-xs font-semibold text-[#4E7282]">
                    Pantai Terkurasi
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xl sm:text-2xl font-bold text-[#4E7282]">
                    224px
                  </p>
                  <p className="text-xs font-semibold text-[#4E7282]">
                    Input MobileNetV2
                  </p>
                </div>
              </div>
            </div>

            {/* Kolom Kanan: Kolase Kartu Pos Vintage Bali */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-lg lg:max-w-none">
                {/* Stempel Sunburst Bali di pojok kanan atas */}
                <div className="hidden sm:block absolute -top-7 -right-4 z-20 rotate-12 pointer-events-none">
                  <BaliSunburstStamp className="w-24 h-24 drop-shadow-sm" />
                </div>

                {/* Kartu Pos Utama (Surfing) */}
                <div className="retro-card rounded-2xl p-3 sm:p-4 bg-[#F6F1E7]">
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border-2 border-[#243442]">
                    <Image
                      src="/images/showcase-surfing.jpg"
                      alt="Peselancar menuju ombak di pantai Bali"
                      fill
                      priority
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      className="object-cover vintage-photo"
                    />
                    <div className="absolute top-3 left-3 bg-[#F6F1E7] border-2 border-[#243442] px-2.5 py-1 rounded-md shadow-[2px_2px_0px_0px_#243442]">
                      <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#243442]">
                        POSTCARD • BALI SELATAN
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 px-1">
                    <div>
                      <p className="font-serif font-bold text-base text-[#243442]">
                        Pantai Surfing, Ombak Samudra
                      </p>
                      <p className="font-mono text-[11px] text-[#4E7282]">
                        ULUWATU • CANGGU • PADANG PADANG
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded bg-[#5B7C8C] text-[#F6F1E7] border border-[#243442]">
                      8°49&apos;S
                    </span>
                  </div>
                </div>

                {/* Dua Kartu Pos Mini di bawahnya */}
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <div className="retro-card-sm rounded-xl p-2.5 bg-[#F6F1E7] -rotate-1 hover:rotate-0 transition-transform">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border-2 border-[#243442]">
                      <Image
                        src="/images/showcase-family.jpg"
                        alt="Suasana santai keluarga di tepi pantai Bali"
                        fill
                        sizes="(max-width: 1024px) 50vw, 25vw"
                        className="object-cover vintage-photo"
                      />
                    </div>
                    <div className="mt-2 px-0.5 flex items-center justify-between gap-1">
                      <span className="font-serif font-bold text-sm text-[#243442]">
                        Pantai Keluarga
                      </span>
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#DCA77D] text-[#243442] border border-[#243442]">
                        01
                      </span>
                    </div>
                  </div>

                  <div className="retro-card-sm rounded-xl p-2.5 bg-[#F6F1E7] rotate-1 hover:rotate-0 transition-transform">
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border-2 border-[#243442]">
                      <Image
                        src="/images/showcase-snorkeling.jpg"
                        alt="Perahu jukung dan perairan jernih pantai snorkeling Bali"
                        fill
                        sizes="(max-width: 1024px) 50vw, 25vw"
                        className="object-cover vintage-photo"
                      />
                    </div>
                    <div className="mt-2 px-0.5 flex items-center justify-between gap-1">
                      <span className="font-serif font-bold text-sm text-[#243442]">
                        Pantai Snorkeling
                      </span>
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#8BA88E] text-[#243442] border border-[#243442]">
                        02
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STRIP CARA KERJA: Tipografi Editorial Bernomor */}
        <section className="border-y-[2.5px] border-[#243442] bg-[#F6F1E7]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 md:py-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#C26B52]">
                  Alur Analisis Visual
                </p>
                <h2 className="font-serif text-2xl sm:text-3xl font-black text-[#243442] mt-1">
                  Tiga Langkah Menemukan Pantai Serupa
                </h2>
              </div>
              <p className="text-sm text-[#4E7282] font-medium max-w-md">
                Seluruh pemrosesan gambar dijalankan oleh FastAPI dan model
                TensorFlow SavedModel secara real-time.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6 md:gap-0 md:divide-x-2 md:divide-[#243442]/20">
              {WORKFLOW_STEPS.map((step, index) => (
                <div
                  key={step.number}
                  className={`${
                    index === 0
                      ? "md:pr-7"
                      : index === 1
                        ? "md:px-7"
                        : "md:pl-7"
                  }`}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <span className="font-mono text-sm font-bold px-2.5 py-1 rounded-md bg-[#E9E0C9] border-2 border-[#243442] text-[#243442]">
                      {step.number}
                    </span>
                    <div className="h-[2px] flex-1 bg-[#243442]/15" />
                  </div>
                  <h3 className="font-serif text-xl font-bold text-[#243442] mb-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-[#3D5262] leading-relaxed">
                    {step.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* PANDUAN 3 KATEGORI PANTAI BALI (Mengembalikan fitur edukasi dengan gaya kartu pos retro) */}
        <section
          id="kategori"
          className="max-w-6xl mx-auto px-4 sm:px-6 py-14 md:py-20 scroll-mt-20"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-[0.18em] text-[#4E7282]">
                Panduan Lapangan Pesisir
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-black text-[#243442] mt-1">
                Mengenal 3 Kategori Pantai Bali
              </h2>
            </div>
            <Link
              href="/klasifikasi"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-[#C26B52] hover:text-[#243442] transition-colors"
            >
              <span>Buka Halaman Klasifikasi</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          <VintageWaveDivider className="w-full h-4 mb-10" />

          <div className="grid md:grid-cols-3 gap-7">
            {SAMPLE_BEACHES.map((cat) => (
              <article
                key={cat.slug}
                className="retro-card rounded-2xl overflow-hidden flex flex-col justify-between transition-transform duration-200 hover:-translate-y-1"
              >
                <div>
                  {/* Foto Kartu Pos */}
                  <div className="p-3 pb-0">
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border-2 border-[#243442]">
                      <Image
                        src={cat.showcaseImage}
                        alt={cat.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover vintage-photo"
                      />
                      <span
                        className={`absolute top-2.5 left-2.5 ${cat.accentBg} text-[#243442] font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border-[1.5px] border-[#243442]`}
                      >
                        {cat.stamp}
                      </span>
                    </div>
                  </div>

                  {/* Isi Kartu */}
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <h3 className="font-serif text-2xl font-black text-[#243442]">
                        {cat.title}
                      </h3>
                    </div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C26B52] mb-3">
                      {cat.subtitle}
                    </p>
                    <p className="text-sm text-[#3D5262] leading-relaxed mb-4">
                      {cat.description}
                    </p>

                    <ul className="space-y-1.5 mb-4 border-t border-dashed border-[#243442]/25 pt-3">
                      {cat.characteristics.map((item) => (
                        <li
                          key={item}
                          className="text-xs font-semibold text-[#243442] flex items-start gap-2"
                        >
                          <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#4E7282] shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="flex items-center gap-2 text-[11px] font-medium text-[#4E7282] bg-[#E9E0C9]/70 px-3 py-2 rounded-lg border border-[#243442]/20">
                      <Clock className="w-3.5 h-3.5 shrink-0 text-[#C26B52]" />
                      <span>{cat.bestTime}</span>
                    </div>
                  </div>
                </div>

                {/* Footer Kartu: Uji Langsung */}
                <div className="px-5 pb-5 pt-2 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#4E7282]">
                    <MapPin className="w-3.5 h-3.5" />
                    {cat.coords}
                  </span>
                  <Link
                    href={`/klasifikasi?sample=${cat.slug}`}
                    className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#243442] bg-[#E9E0C9] hover:bg-[#DCA77D] border-2 border-[#243442] px-3 py-1.5 rounded-lg shadow-[2px_2px_0px_0px_#243442] transition-colors"
                  >
                    <span>Uji Sampel</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
