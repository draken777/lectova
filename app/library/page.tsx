import Link from "next/link";
import { Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";
import SnapButton from "@/components/SnapButton";
import Skeleton from "@/components/Skeleton";
import Logo from "@/components/Logo";
import { TopBar } from "@/components/PageShell";

// Home. The header and camera button show instantly; your classes stream in.
export default function LibraryPage() {
  return (
    <>
      <TopBar
        center={<Logo />}
        action={
          <Link
            href="/settings"
            aria-label="Settings"
            className="flex h-10 w-10 items-center justify-center rounded-full text-muted active:bg-black/5"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M12 15a3 3 0 100-6 3 3 0 000 6z M19.4 13.5a7.6 7.6 0 000-3l2-1.6-2-3.4-2.4 1a7.5 7.5 0 00-2.6-1.5L14 2.5h-4l-.4 2.5A7.5 7.5 0 007 6.5l-2.4-1-2 3.4 2 1.6a7.6 7.6 0 000 3l-2 1.6 2 3.4 2.4-1a7.5 7.5 0 002.6 1.5l.4 2.5h4l.4-2.5a7.5 7.5 0 002.6-1.5l2.4 1 2-3.4-2-1.6z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
            </svg>
          </Link>
        }
      />
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-2 pb-32">
        <div>
          <p className="text-sm text-muted">Your semester</p>
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">Classes</h1>
        </div>
        <Suspense fallback={<Skeleton rows={4} tall grid />}>
          <ClassGrid />
        </Suspense>
      </main>
      <SnapButton />
    </>
  );
}

async function ClassGrid() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("classes")
    .select("id, name, color, emoji, notes(count)")
    .order("created_at");

  if (error) {
    return (
      <p className="rounded-2xl bg-red-50 p-4 text-sm text-red-700">
        Couldn&apos;t load your classes. Check your internet and refresh.
      </p>
    );
  }
  const classes = (data ?? []) as (ClassRow & { notes: { count: number }[] })[];
  if (classes.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-brand-200 bg-white/70 px-6 py-10 text-center">
        <span className="text-4xl">📚</span>
        <p className="text-lg font-semibold text-ink">No classes yet</p>
        <p className="text-sm text-muted">
          Just tap <b>Snap the board</b> in your next lecture. Notes go into &quot;General&quot; until you add your
          classes.
        </p>
        <Link href="/settings" className="mt-1 text-sm font-semibold text-brand-600">
          Add your classes →
        </Link>
      </div>
    );
  }
  const total = classes.reduce((sum, c) => sum + (c.notes?.[0]?.count ?? 0), 0);

  return (
    <>
      <ul className="grid grid-cols-2 gap-3">
        {classes.map((c) => {
          const count = c.notes?.[0]?.count ?? 0;
          return (
            <li key={c.id}>
              <Link
                href={`/class/${c.id}`}
                className="relative flex h-36 flex-col justify-between overflow-hidden rounded-2xl p-4 text-white shadow-card transition active:scale-[0.97]"
                style={{
                  background: `linear-gradient(145deg, ${c.color}, color-mix(in oklab, ${c.color} 70%, black))`,
                }}
              >
                <span className="pointer-events-none absolute -top-6 -right-6 h-24 w-24 rounded-full bg-white/10" />
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-2xl backdrop-blur-sm">
                  {c.emoji}
                </span>
                <span>
                  <span className="line-clamp-2 block text-[17px] leading-snug font-semibold">{c.name}</span>
                  <span className="text-xs font-medium text-white/80">
                    {count} {count === 1 ? "note" : "notes"}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {total === 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-4">
          <span className="text-2xl">💡</span>
          <p className="text-sm text-ink/80">
            In your next lecture, tap <b>Snap the board</b>. Lectova files the notes under the right class and week
            for you.
          </p>
        </div>
      )}
    </>
  );
}
