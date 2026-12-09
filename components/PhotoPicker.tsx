"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MAX_INPUT_BYTES, MAX_PHOTOS, PhotoReadError, compressImage } from "@/lib/image";
import { errorText } from "@/components/ui";
import PhotoScan from "@/components/PhotoScan";
import { useT } from "@/components/I18nProvider";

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
  const t = useT();
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Plays the full-screen "board found → flash → into the tray" moment for the newest photo.
  const [scan, setScan] = useState<{ url: string; count: number } | null>(null);
  const endScan = useCallback(() => setScan(null), []);

  // Desktop: highlight while image files are dragged over the page.
  const [dragging, setDragging] = useState(false);

  async function addFiles(list: FileList | File[] | null) {
    if (!list || list.length === 0 || busy) return;
    setError(null);
    const room = MAX_PHOTOS - photos.length;
    const files = Array.from(list).slice(0, room);
    if (list.length > room) setError(t.snap.tooMany(MAX_PHOTOS));

    setBusy(true);
    const added: PickedPhoto[] = [];
    for (const file of files) {
      if (file.type && !file.type.startsWith("image/")) {
        setError(t.snap.notPhoto);
        continue;
      }
      if (file.size > MAX_INPUT_BYTES) {
        setError(t.snap.tooBig);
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
            ? t.snap[err.code]
            : `${t.snap.readError} (${file.type || "?"}, ${Math.round(file.size / 1024)} KB: ${err instanceof Error ? err.message : String(err)})`,
        );
      }
    }
    setBusy(false);
    onChange([...photos, ...added]);
    if (added.length > 0) setScan({ url: added[added.length - 1].url, count: photos.length + added.length });
  }

  // Paste (Ctrl/Cmd+V) and drag-and-drop anywhere on the page. Listeners live on window,
  // so keep a ref to the latest addFiles instead of re-subscribing on every render.
  const addFilesRef = useRef(addFiles);
  useEffect(() => {
    addFilesRef.current = addFiles;
  });
  useEffect(() => {
    const hasFiles = (e: DragEvent) => Array.from(e.dataTransfer?.types ?? []).includes("Files");
    let depth = 0; // dragenter/dragleave fire for every child element

    function onPaste(e: ClipboardEvent) {
      const files = Array.from(e.clipboardData?.files ?? []).filter((f) => f.type.startsWith("image/"));
      if (files.length === 0) return; // plain text: let it paste normally (e.g. into the topic field)
      e.preventDefault();
      addFilesRef.current(files);
    }
    function onDragEnter(e: DragEvent) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth++;
      setDragging(true);
    }
    function onDragOver(e: DragEvent) {
      if (!hasFiles(e)) return;
      e.preventDefault(); // required, or the browser opens the file instead of dropping it
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
    }
    function onDragLeave(e: DragEvent) {
      if (!hasFiles(e)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    }
    function onDrop(e: DragEvent) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      setDragging(false);
      addFilesRef.current(Array.from(e.dataTransfer?.files ?? []));
    }

    window.addEventListener("paste", onPaste);
    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("paste", onPaste);
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  function remove(id: string) {
    const p = photos.find((x) => x.id === id);
    if (p) URL.revokeObjectURL(p.url);
    onChange(photos.filter((x) => x.id !== id));
  }

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className="flex flex-col gap-3">
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-brand-600/15 p-6 backdrop-blur-sm">
          <div className="rounded-3xl border-2 border-dashed border-brand-600 bg-white/90 px-8 py-10 text-center text-lg font-semibold text-brand-600 shadow-float">
            {full ? t.snap.tooMany(MAX_PHOTOS) : t.snap.dropHere}
          </div>
        </div>
      )}
      {scan && <PhotoScan key={scan.url} url={scan.url} count={scan.count} onDone={endScan} />}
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

      {photos.length > 0 ? (
        <>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p, i) => (
              <div key={p.id} className="lv-photo-in relative aspect-square overflow-hidden rounded-2xl bg-black/[0.07] shadow-card ring-1 ring-black/5">
                {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
                <img src={p.url} alt={t.snap.photo(i + 1)} className="h-full w-full object-cover" />
                <button
                  type="button"
                  onClick={() => remove(p.id)}
                  aria-label={t.snap.removePhoto(i + 1)}
                  className="absolute top-1.5 right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur"
                >
                  ×
                </button>
              </div>
            ))}
            {!full && (
              <button
                type="button"
                onClick={() => cameraRef.current?.click()}
                disabled={busy}
                className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-brand-200 bg-white/70 px-1 text-center text-[13px] leading-tight font-semibold text-brand-600 transition active:scale-[0.97] disabled:opacity-60"
              >
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.6A1.5 1.5 0 0 1 10 3.8h4a1.5 1.5 0 0 1 1.2.6L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle cx="12" cy="12.5" r="3.4" stroke="currentColor" strokeWidth="1.8" />
          </svg>
                {busy ? t.snap.preparing : t.snap.addPhotoTile}
              </button>
            )}
          </div>
          <p key={photos.length} className="-mt-1 text-[13px] text-muted">
            <span className="lv-badge inline-block">{t.snap.count(photos.length, MAX_PHOTOS)}</span>
            {!full && (
              <>
                {" · "}
                <button type="button" onClick={() => galleryRef.current?.click()} disabled={busy} className="font-semibold text-brand-600 disabled:opacity-60">
                  {t.snap.orGallery}
                </button>
              </>
            )}
          </p>
        </>
      ) : (
        <>
          <button
            type="button"
            onClick={() => cameraRef.current?.click()}
            disabled={busy}
            className="relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-3xl bg-board py-12 text-lg font-semibold text-white shadow-card ring-4 ring-[#c9a46a]/80 transition active:scale-[0.98] disabled:opacity-60"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.2l1.1-1.6A1.5 1.5 0 0 1 10 3.8h4a1.5 1.5 0 0 1 1.2.6L16.3 6h1.2A2.5 2.5 0 0 1 20 8.5v8a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 16.5v-8Z"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <circle cx="12" cy="12.5" r="3.4" stroke="currentColor" strokeWidth="1.8" />
          </svg>
            </span>
            {busy ? t.snap.preparing : t.snap.takePhoto}
            {!busy && <span className="text-sm font-normal text-white/70">{t.snap.upTo(MAX_PHOTOS)}</span>}
          </button>
          <button
            type="button"
            onClick={() => galleryRef.current?.click()}
            disabled={busy}
            className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-black/10 bg-white font-semibold text-ink transition active:scale-[0.98] disabled:opacity-60"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
              <circle cx="9" cy="10" r="1.6" fill="currentColor" />
              <path d="m4 17 5-4.5 4 3.5 2.5-2 4.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
            {t.snap.gallery}
          </button>
        </>
      )}
      {/* Only on computers (mouse/trackpad); phones use the camera buttons. */}
      {!full && <p className="hidden text-center text-xs text-muted pointer-fine:block">{t.snap.pasteHint}</p>}
      {error && <p className={errorText}>{error}</p>}
    </div>
  );
}
