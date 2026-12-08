/** Lectova mark: a camera viewfinder around an "L", plus the wordmark. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="shrink-0 drop-shadow-sm">
      <defs>
        <linearGradient id="lectova-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7a6af5" />
          <stop offset="1" stopColor="#4936bf" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#lectova-logo)" />
      <path
        d="M14 22v-8h8M42 14h8v8M50 42v8h-8M22 50h-8v-8"
        stroke="#fff"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
        opacity=".55"
      />
      <path d="M27 21v22h12" stroke="#fff" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}

export default function Logo({ size = "md" }: { size?: "md" | "lg" }) {
  return (
    <span className="inline-flex items-center gap-2">
      <LogoMark size={size === "lg" ? 44 : 32} />
      <span className={`font-bold tracking-tight text-ink ${size === "lg" ? "text-2xl" : "text-lg"}`}>Lectova</span>
    </span>
  );
}
