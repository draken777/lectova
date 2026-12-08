"use client";

import { useRef, useState } from "react";
import { MAX_INPUT_BYTES, MAX_PHOTOS, PhotoReadError, compressImage } from "@/lib/image";
import { errorText } from "@/components/ui";

export type PickedPhoto = {
  id: string;
  blob: Blob; // compressed JPEG
  url: string; // preview
  takenAt: number; // File.lastModified (ms)
};

type Props = {
  photos: PickedPhoto[];
  onChange: (photos: PickedPhoto[]) => void;
};

/** Unique id for a picked photo. crypto.randomUUID only exists on https/localhost, not on http://192.168.x.x. */
function localId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

/** Take photos with the camera or pick from the gallery (1–5), compressed, with previews. */
export default function PhotoPicker({ photos, onChange }: Props) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function addFiles(list: FileList | null) {
    if (!list || list.length === 0) return;
    setError(null);
    const room = MAX_PHOTOS - photos.length;
    const files = Array.from(list).slice(0, room);
    if (list.length > room) setError(`You can add up to ${MAX_PHOTOS} photos per note.`);

    setBusy(true);
    const added: PickedPhoto[] = [];
    for (const file of files) {
      if (file.type && !file.type.startsWith("image/")) {
        setError("That file isn't a photo.");
        continue;
      }
      if (file.size > MAX_INPUT_BYTES) {
        setError("One photo is bigger than 30 MB, so it was skipped.");
        continue;
      }
      try {
        const blob = await compressImage(file);
        added.push({
          id: localId(),
          blob,
          url: URL.createObjectURL(blob),
          takenAt: file.lastModified || Date.now(),
        });
      } catch (err) {
        console.error("[photo] failed", file.name, file.type, file.size, err);
        setError(
          err instanceof PhotoReadError
            ? err.message
            : `Couldn't read one of the photos. Try taking it again. (${file.type || "unknown type"}, ${Math.round(file.size / 1024)} KB: ${err instanceof Error ? err.message : String(err)})`,
        );
      }
    }
    setBusy(false);
    onChange([...photos, ...added]);
  }

  function remove(id: string) {
    const p = photos.find((x) => x.id === id);
    if (p) URL.revokeObjectURL(p.url);
    onChange(photos.filter((x) => x.id !== id));
  }

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className="flex flex-col gap-3">
      {/* Opens the back camera directly on phones */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p, i) => (
            <div key={p.id} className="relative aspect-square overflow-hidden rounded-2xl bg-black/[0.07] shadow-card ring-1 ring-black/5">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={p.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(p.id)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      <button
        type="button"
        onClick={() => cameraRef.current?.click()}
        disabled={busy || full}
        className={`relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl bg-board font-semibold text-white shadow-card ring-4 ring-[#c9a46a]/80 transition active:scale-[0.98] disabled:opacity-60 ${photos.length === 0 ? "py-12 text-lg" : "flex-row py-4"}`}
      >
        <span
          className={`flex items-center justify-center rounded-full bg-white/15 ${photos.length === 0 ? "h-16 w-16" : "h-9 w-9"}`}
        >
          <svg
            width={photos.length === 0 ? 30 : 18}
            height={photos.length === 0 ? 30 : 18}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
          >
            <path
              d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.6A1.5 1.5 0 0 1 10 3.8h4a1.5 1.5 0 0 1 1.2.6L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle cx="12" cy="12.5" r="3.4" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        </span>
        {busy ? "Preparing photo…" : photos.length === 0 ? "Take a photo of the board" : "Take another photo"}
        {photos.length === 0 && !busy && (
          <span className="text-sm font-normal text-white/70">Up to {MAX_PHOTOS} photos per note</span>
        )}
      </button>
      <button
        type="button"
        onClick={() => galleryRef.current?.click()}
        disabled={busy || full}
        className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-black/10 bg-white font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="9" cy="10" r="1.6" fill="currentColor" />
          <path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
        Choose from gallery
      </button>
      {photos.length > 0 && (
        <p className="text-center text-xs text-muted">
          {photos.length}/{MAX_PHOTOS} photos
        </p>
      )}
      {error && <p className={errorText}>{error}</p>}
    </div>
  );
}
