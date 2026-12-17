export function SiteLogo({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      role="img"
      aria-label="C.A CHRIST NIG. LIMITED logo — letter A and C forming a drawing compass"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Navy brand tile with red base rule */}
      <rect x="0" y="0" width="48" height="46" rx="4" fill="#0A2240" />
      <rect x="0" y="44" width="48" height="4" rx="1" fill="#C81E1E" />

      {/* Letter A as a drafting compass: hinge, two legs, crossbar and needle points */}
      <circle cx="24" cy="13.5" r="2.6" fill="#FFFFFF" />
      <path
        d="M24 13.5 L13.5 35.5 L24 13.5 L34.5 35.5"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17.2 27.2 H30.8"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M13.5 35.5 L11.2 38.2 L16.2 36.8 Z" fill="#FFFFFF" />
      <path d="M34.5 35.5 L36.8 38.2 L31.8 36.8 Z" fill="#C81E1E" />

      {/* Letter C rotated to open upward, drawn over the compass A so it cuts across the legs */}
      <path
        d="M12 25 A12 12 0 0 0 36 25"
        fill="none"
        stroke="#C81E1E"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}
