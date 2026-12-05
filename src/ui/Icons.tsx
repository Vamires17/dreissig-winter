/** Kleine Holzschnitt-Icons (Style Guide 7.3): Ruß-Kontur, ein Motiv pro Ressource. */
const common = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

export function IconPeople() {
  return (
    <svg {...common}>
      <circle cx="8" cy="7" r="2.6" />
      <circle cx="16" cy="7.5" r="2.3" />
      <path d="M3.5 20c0-4 2-7 4.5-7s4.5 3 4.5 7" />
      <path d="M12.5 19.5c.3-3.5 1.8-6 3.5-6s3.5 2.5 3.8 6" />
    </svg>
  );
}

export function IconBread() {
  return (
    <svg {...common}>
      <path d="M3 15c0-5 4-8.5 9-8.5s9 3.5 9 8.5c0 1.8-1.4 3-3 3H6c-1.6 0-3-1.2-3-3z" />
      <path d="M8 10.5l1.5 2.5M12 9.5l1.5 2.5M16 10.5l1.5 2.5" />
    </svg>
  );
}

export function IconMaterial() {
  return (
    <svg {...common}>
      <path d="M3 17h15v3H3z" />
      <path d="M5 14h15v3" />
      <path d="M14 3l5 5-2 2-5-5z" />
      <path d="M12.5 8.5L8 13" />
    </svg>
  );
}

export function IconFirewood() {
  return (
    <svg {...common}>
      <circle cx="7" cy="16" r="3" />
      <circle cx="13" cy="16" r="3" />
      <circle cx="10" cy="11" r="3" />
      <path d="M16 16h4M15.5 11.5L19 9" />
    </svg>
  );
}

export function IconCandle() {
  return (
    <svg {...common}>
      <path d="M9 10h6v10H9z" />
      <path d="M12 3c1.6 2 1.8 3.6 0 5-1.8-1.4-1.6-3 0-5z" />
      <path d="M6 20h12" />
    </svg>
  );
}

export function IconWarn() {
  return (
    <svg {...common} width={16} height={16}>
      <path d="M12 3c3 4.5 5 7.5 5 10.5a5 5 0 0 1-10 0C7 10.5 9 7.5 12 3z" fill="currentColor" stroke="none" />
      <path d="M12 9v4M12 15.5v.5" stroke="#E8DCC0" />
    </svg>
  );
}
