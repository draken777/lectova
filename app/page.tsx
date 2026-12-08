import Link from "next/link";

// Landing page. The full version (benefits, screenshot) is built on Day 3.
export default function LandingPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-4 py-10 text-center">
      <div className="text-6xl">📸</div>
      <h1 className="text-3xl font-bold">BoardSnap</h1>
      <p className="text-gray-600">
        Snap the whiteboard. Get clean, exam-ready notes, filed by class and week.
      </p>
      <div className="flex flex-col gap-3">
        <Link href="/signup" className="rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white">
          Start free
        </Link>
        <Link href="/login" className="rounded-xl border border-gray-300 px-4 py-3 font-semibold">
          Log in
        </Link>
      </div>
    </main>
  );
}
