/** Shown while the AI reads the board photos. */
export default function LoadingBoard() {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-sm">
      <div className="relative h-16 w-24 rounded-lg border-4 border-gray-700 bg-emerald-800">
        <div className="absolute inset-x-3 top-3 h-1 animate-pulse rounded bg-white/80" />
        <div className="absolute inset-x-3 top-6 h-1 w-2/3 animate-pulse rounded bg-white/60 [animation-delay:150ms]" />
        <div className="absolute inset-x-3 top-9 h-1 w-1/2 animate-pulse rounded bg-white/40 [animation-delay:300ms]" />
      </div>
      <p className="text-lg font-semibold">Reading the board…</p>
      <p className="text-sm text-gray-500">This usually takes 10–30 seconds. You can leave this page.</p>
    </div>
  );
}
