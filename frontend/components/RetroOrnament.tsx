export function SunWaveEmblem({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Bingkai stempel bulat retro */}
      <circle cx="24" cy="24" r="22" fill="#F6F1E7" stroke="#243442" strokeWidth="2.5" />
      {/* Matahari terbit terakota */}
      <path d="M11 26 A13 13 0 0 1 37 26 Z" fill="#D26448" stroke="#243442" strokeWidth="2" />
      {/* Sinar matahari bergaya cetak vintage */}
      <line x1="24" y1="7" x2="24" y2="10.5" stroke="#243442" strokeWidth="2" strokeLinecap="round" />
      <line x1="13" y1="11.5" x2="15.5" y2="14" stroke="#243442" strokeWidth="2" strokeLinecap="round" />
      <line x1="35" y1="11.5" x2="32.5" y2="14" stroke="#243442" strokeWidth="2" strokeLinecap="round" />
      {/* Garis ombak laut berlapis */}
      <path
        d="M8 29.5 C12 27, 16 32, 20 29.5 C24 27, 28 32, 32 29.5 C35 27.8, 38 29.5, 40 29.5"
        stroke="#4E7282"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M10.5 35 C14.5 32.8, 18.5 37, 23 35 C27 33, 31 37, 37.5 34.5"
        stroke="#243442"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VintageWaveDivider({ className = "w-full h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 400 16"
      preserveAspectRatio="none"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M0 8 Q 12.5 2, 25 8 T 50 8 T 75 8 T 100 8 T 125 8 T 150 8 T 175 8 T 200 8 T 225 8 T 250 8 T 275 8 T 300 8 T 325 8 T 350 8 T 375 8 T 400 8"
        stroke="#243442"
        strokeWidth="2"
        strokeOpacity="0.35"
      />
    </svg>
  );
}

export function BaliSunburstStamp({ className = "w-24 h-24" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="60" cy="60" r="56" stroke="#243442" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx="60" cy="60" r="46" stroke="#243442" strokeWidth="1.5" />
      <circle cx="60" cy="60" r="18" fill="#D26448" stroke="#243442" strokeWidth="2" />
      <text
        x="60"
        y="31"
        textAnchor="middle"
        fill="#243442"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="2.2"
        fontFamily="monospace"
      >
        BALI COAST
      </text>
      <text
        x="60"
        y="96"
        textAnchor="middle"
        fill="#243442"
        fontSize="8.5"
        fontWeight="700"
        letterSpacing="2.2"
        fontFamily="monospace"
      >
        ED. 2026
      </text>
    </svg>
  );
}
