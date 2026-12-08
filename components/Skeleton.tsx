/** Placeholder blocks shown while per-user data streams in. */
export default function Skeleton({ rows = 2, tall = false, grid = false }: { rows?: number; tall?: boolean; grid?: boolean }) {
  return (
    <div className={`animate-pulse ${grid ? "grid grid-cols-2 gap-3" : "flex flex-col gap-3"}`} aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`rounded-2xl bg-black/[0.06] ${tall ? "h-36" : "h-16"}`} />
      ))}
    </div>
  );
}
