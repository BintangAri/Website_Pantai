'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, ScanSearch, Home } from "lucide-react";
import { SunWaveEmblem } from "./RetroOrnament";

export function Navbar() {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const isKlasifikasi = pathname === "/klasifikasi";

  return (
    <header className="sticky top-0 z-40 bg-[#F6F1E7]/95 backdrop-blur-sm border-b-[2.5px] border-[#243442]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link
          href="/"
          className="flex items-center gap-2.5 group focus:outline-none"
        >
          <SunWaveEmblem className="w-9 h-9 transition-transform duration-300 group-hover:rotate-6 shrink-0" />
          <span className="font-serif text-xl sm:text-2xl font-black tracking-tight text-[#243442] leading-none">
            Beach<span className="text-[#C26B52]">Scan</span>
          </span>
        </Link>

        {/* Navigation Links */}
        <nav aria-label="Navigasi utama" className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs sm:text-sm font-bold border-2 transition-all ${
              isHome
                ? "bg-[#243442] text-[#F6F1E7] border-[#243442]"
                : "bg-transparent text-[#243442] border-transparent hover:border-[#243442] hover:bg-[#E9E0C9]"
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span>Beranda</span>
          </Link>

          <Link
            href="/#kategori"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold text-[#243442] border-2 border-transparent hover:border-[#243442] hover:bg-[#E9E0C9] transition-all"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>3 Kategori</span>
          </Link>

          <Link
            href="/klasifikasi"
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-extrabold border-2 border-[#243442] transition-all ${
              isKlasifikasi
                ? "bg-[#C26B52] text-[#F6F1E7] shadow-[2px_2px_0px_0px_#243442]"
                : "bg-[#DCA77D] text-[#243442] shadow-[3px_3px_0px_0px_#243442] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0px_0px_#243442]"
            }`}
          >
            <ScanSearch className="w-3.5 h-3.5" />
            <span>Klasifikasi</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t-[2.5px] border-[#243442] bg-[#F6F1E7]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#4E7282]">
        <div className="flex items-center gap-2 font-mono uppercase tracking-wider text-[#243442] font-bold">
          <span>BeachScan Bali</span>
          <span aria-hidden="true">•</span>
          <span className="text-[#C26B52]">MobileNetV2 Coastal Classifier</span>
        </div>
        <p className="font-medium text-center sm:text-right">
          Penelitian Ilmiah Rekomendasi Destinasi Pantai Bali · 8°24&apos;S 115°11&apos;E
        </p>
      </div>
    </footer>
  );
}
