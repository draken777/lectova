"use client";

import { useRef, useState } from "react";
import { MAX_INPUT_BYTES, MAX_PHOTOS, compressImage } from "@/lib/image";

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
      if (!file.type.startsWith("image/")) {
        setError("That file isn't a photo.");
        continue;
      }
      if (file.size > MAX_INPUT_BYTES) {
        setError("One photo is bigger than 8 MB, so it was skipped.");
        continue;
      }
      try {
        const blob = await compressImage(file);
        added.push({
          id: crypto.randomUUID(),
          blob,
          url: URL.createObjectURL(blob),
          takenAt: file.lastModified || Date.now(),
        });
      } catch {
        setError("Couldn't read one of the photos. Try taking it again.");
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
            <div key={p.id} className="relative aspect-square overflow-hidden rounded-xl bg-gray-200">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={p.url} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              <button
                type="button"
                onClick={() => remove(p.id)}
                aria-label={`Remove photo ${i + 1}`}
                className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white"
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
        className={`flex flex-col items-center justify-center gap-1 rounded-2xl bg-indigo-600 font-semibold text-white disabled:opacity-60 ${photos.length === 0 ? "py-10 text-lg" : "py-4"}`}
      >
        <span className={photos.length === 0 ? "text-5xl" : "text-2xl"}>📸</span>
        {busy ? "Preparing photo…" : photos.length === 0 ? "Take a photo of the board" : "Take another photo"}
      </button>
      <button
        type="button"
        onClick={() => galleryRef.current?.click()}
        disabled={busy || full}
        className="rounded-xl border border-gray-300 bg-white py-3 font-semibold disabled:opacity-60"
      >
        Choose from gallery
      </button>
      <p className="text-center text-xs text-gray-500">
        {photos.length}/{MAX_PHOTOS} photos
      </p>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
