/** Twiggy's mascot: a classic blue genie rising from a golden lamp. */
export function Genie({
  size = 96,
  talking = false,
  variant = "blue",
}: {
  size?: number;
  talking?: boolean;
  variant?: "blue" | "amber";
}) {
  const isBlue = variant === "blue";
  const c0 = isBlue ? "#38bdf8" : "#ffb457";
  const c1 = isBlue ? "#1d4ed8" : "#f2542d";
  const glow = isBlue ? "#67e8f9" : "#fde68a";
  const accent = isBlue ? "#0284c7" : "#f2542d";

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Twiggy Genie"
      className="genie shrink-0 drop-shadow-[0_10px_24px_rgba(29,78,216,0.28)]"
    >
      <defs>
        <linearGradient id={`spirit-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c0} />
          <stop offset="0.55" stopColor={c1} />
          <stop offset="1" stopColor="#0f172a" />
        </linearGradient>
        <radialGradient id={`aura-${variant}`} cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor={glow} stopOpacity="0.45" />
          <stop offset="1" stopColor={c1} stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx="60" cy="54" r="46" fill={`url(#aura-${variant})`} className="animate-pulse" />

      <g className="genie-body">
        {/* Wispy tail */}
        <path
          d="M52 94c-10-8-14-18-6-26 6-6 18-6 24 0 5 5 2 14-6 22"
          fill={c0}
          opacity="0.7"
        />
        {/* Main genie silhouette */}
        <path
          d="M60 9c22 0 35 15 35 34 0 17-10 28-23 33-9 4-10 10-4 17-19-2-27-13-22-22C33 65 25 56 25 43 25 24 38 9 60 9z"
          fill={`url(#spirit-${variant})`}
        />
        {/* Topknot / turban plume */}
        <path d="M58 9c2-8 10-10 16-6-6 2-8 5-7 9z" fill={glow} />
        <circle cx="60" cy="24" r="3.2" fill="#fbbf24" />
        {/* Eyes */}
        <g className="genie-eyes" fill="#f8fafc">
          <ellipse cx="48" cy="40" rx="4.5" ry="5.5" />
          <ellipse cx="72" cy="40" rx="4.5" ry="5.5" />
          <circle cx="49" cy="40" r="2" fill="#0f172a" />
          <circle cx="73" cy="40" r="2" fill="#0f172a" />
        </g>
        {/* Mouth / beard accent */}
        {talking ? (
          <ellipse className="genie-mouth" cx="60" cy="55" rx="8" ry="6" fill="#0f172a" stroke={glow} strokeWidth="1.5" />
        ) : (
          <path
            d="M50 53q10 8 20 0"
            stroke="#f8fafc"
            strokeWidth="3"
            fill="none"
            strokeLinecap="round"
          />
        )}
        <path
          d="M44 61q16 12 32 0"
          stroke={accent}
          strokeWidth="2.2"
          fill="none"
          strokeLinecap="round"
          opacity="0.65"
        />
      </g>

      {/* Golden lamp */}
      <path d="M29 99h60c-4 11-16 16-30 16s-26-5-30-16z" fill="#1e293b" />
      <path d="M89 101c10-1 17-6 23-13-1 12-10 20-23 20z" fill="#0f172a" />
      <rect x="39" y="94" width="40" height="6" rx="3" fill="#f59e0b" />
      <circle cx="59" cy="106" r="2.5" fill="#fde68a" />
    </svg>
  );
}