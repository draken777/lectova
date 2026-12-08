/** Grey placeholder blocks shown while per-user data streams in. */
export default function Skeleton({ rows = 2, tall = false }: { rows?: number; tall?: boolean }) {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`rounded-2xl bg-gray-200 ${tall ? "h-28" : "h-14"}`} />
      ))}
    </div>
  );
}
