import Link from "next/link";

/** Big floating camera button (bottom right). Pass classId to file the photo into that class. */
export default function SnapButton({ classId }: { classId?: string }) {
  const href = classId ? `/snap?classId=${classId}` : "/snap";
  return (
    <Link
      href={href}
      aria-label="Snap the board"
      className="fixed right-5 bottom-6 z-10 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-600 text-3xl text-white shadow-lg active:scale-95"
      style={{ marginBottom: "env(safe-area-inset-bottom)" }}
    >
      📸
    </Link>
  );
}
