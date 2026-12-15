import Link from "next/link";

/** Big floating "Snap" button. Pass classId to file the photo into that class, groupId to post it to a group. */
export default function SnapButton({ classId, groupId, label }: { classId?: string; groupId?: string; label: string }) {
  const href = classId ? `/snap?classId=${classId}` : groupId ? `/snap?groupId=${groupId}` : "/snap";
  const specific = Boolean(classId || groupId);
  return (
    <div
      // Wide screens: the top bar already has Snap, so only the class-specific button stays (bottom right).
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-20 flex justify-center px-4 pb-5 ${specific ? "lg:justify-end lg:px-8" : "lg:hidden"}`}
      style={{ paddingBottom: "max(1.25rem, env(safe-area-inset-bottom))" }}
    >
      {/* prefetch: the Snap page (with your classes) is loaded in the background, so the tap opens it at once. */}
      <Link
        href={href}
        prefetch
        aria-label={label}
        className="pointer-events-auto inline-flex h-14 items-center gap-2.5 rounded-full bg-brand-600 pr-6 pl-5 text-base font-semibold text-white shadow-float transition active:scale-95"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path
            d="M4 8.5A2.5 2.5 0 016.5 6h1.2l1.1-1.6A1 1 0 019.6 4h4.8a1 1 0 01.8.4L16.3 6h1.2A2.5 2.5 0 0120 8.5v8a2.5 2.5 0 01-2.5 2.5h-11A2.5 2.5 0 014 16.5v-8z"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="12" cy="12.5" r="3.3" stroke="currentColor" strokeWidth="1.8" />
        </svg>
        {label}
      </Link>
    </div>
  );
}
