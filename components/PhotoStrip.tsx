/** Original board photos. Tap one to open it full size (pinch to zoom). */
export default function PhotoStrip({ urls }: { urls: string[] }) {
  if (urls.length === 0) return null;
  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {urls.map((url, i) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL */}
          <img src={url} alt={`Board photo ${i + 1}`} className="h-20 w-28 rounded-lg object-cover shadow-sm" />
        </a>
      ))}
    </div>
  );
}
