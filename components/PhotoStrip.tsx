/** Original board photos. Tap one to open it full size (pinch to zoom). */
export default function PhotoStrip({ urls, altFor }: { urls: string[]; altFor: (n: number) => string }) {
  if (urls.length === 0) return null;
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 print:hidden">
      {urls.map((url, i) => (
        <a key={url} href={url} target="_blank" rel="noreferrer" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element -- signed Supabase URL */}
          <img
            src={url}
            alt={altFor(i + 1)}
            className="h-20 w-28 rounded-xl object-cover shadow-card ring-1 ring-black/5"
          />
        </a>
      ))}
    </div>
  );
}
