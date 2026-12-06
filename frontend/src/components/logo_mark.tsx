export function LogoMark() {
  return (
    <svg className="logo_mark" width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="logo_mark_fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b3a9ff" />
          <stop offset="0.5" stopColor="#8b7bff" />
          <stop offset="1" stopColor="#4fb7ff" />
        </linearGradient>
      </defs>
      <rect width="28" height="28" rx="8" fill="url(#logo_mark_fill)" />
      <g fill="#0b0820">
        <rect x="6" y="12" width="3" height="8" rx="1.5" />
        <rect x="11" y="7" width="3" height="13" rx="1.5" />
        <rect x="16" y="10" width="3" height="10" rx="1.5" />
        <rect x="21" y="14" width="2" height="6" rx="1" />
      </g>
    </svg>
  );
}
