/** Eigen lijniconen van AmbuBambu (geen emoji). */
const PADEN = {
  home: <path d="M4 11.5 12 5l8 6.5V19h-5v-5H9v5H4z" />,
  quiz: (
    <>
      <circle cx="5.5" cy="6.5" r="2" />
      <circle cx="5.5" cy="12" r="2" fill="currentColor" />
      <circle cx="5.5" cy="17.5" r="2" />
      <path d="M11 6.5h9M11 12h9M11 17.5h6" />
    </>
  ),
  ambu: (
    <>
      <path d="M2 16V7h12v9M14 10h4l3 3.5V16h-2M9 16h5M2 16h2M8 9v4M6 11h4" />
      <circle cx="6.5" cy="17" r="2" />
      <circle cx="16.5" cy="17" r="2" />
    </>
  ),
  boek: <path d="M12 6c-2-1.5-5-1.8-8-1v13c3-.8 6-.5 8 1 2-1.5 5-1.8 8-1V5c-3-.8-6-.5-8 1zM12 6v13" />,
  ampul: <path d="M10 3h4v3l1.5 3v11a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V9L10 6zM8.5 13h7" />,
  klok: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l3 2M10 2h4" />
    </>
  ),
  persoon: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5" />
    </>
  ),
  praat: <path d="M4 5h16v11H11l-5 4v-4H4z" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  kruis: <path d="M6 6l12 12M18 6 6 18" />,
  min: <path d="M6 12h12" />,
  lijst: <path d="M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1" />,
  pil: <path d="M10.5 20.5a4.6 4.6 0 0 1-6.5-6.5l10-10a4.6 4.6 0 0 1 6.5 6.5zM9 9l6 6" />,
  kompas: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m15.5 8.5-2 5-5 2 2-5z" />
    </>
  ),
  schaar: (
    <>
      <circle cx="6" cy="6" r="2.5" />
      <circle cx="6" cy="18" r="2.5" />
      <path d="M8 7.5 20 17M8 16.5 20 7" />
    </>
  ),
  puls: <path d="M3 12h4l2.5-6 4 12L16 12h5" />,
  deur: <path d="M6 21V3h12v18M3 21h18M14 12h1" />,
  map: <path d="M3 6h6l2 2h10v11H3z" />,
  letters: <path d="m3 18 5-12 5 12M5 14h6M15 9h5l-5 9h5" />,
  radio: <path d="M5 9h14v11H5zM8 9l8-6M8 13h3M8 16h3M16 15h.01" />,
  blad: <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h7" />,
} as const;

export type IconNaam = keyof typeof PADEN;

export function Icon({ naam, size = 20, dik = 2, className = "" }: { naam: IconNaam; size?: number; dik?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={dik}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block shrink-0 align-[-0.2em] ${className}`}
    >
      {PADEN[naam]}
    </svg>
  );
}

/** Resultaat bovenaan een afgeronde ronde, casus of inzet. */
export function Uitslag({ goed }: { goed: boolean }) {
  return (
    <span className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${goed ? "bg-green-100 text-green-800" : "bg-ambu-blauw/10 text-ambu-blauw"}`}>
      <Icon naam={goed ? "check" : "boek"} size={34} dik={2.4} />
    </span>
  );
}
