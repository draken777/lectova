import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";
import SnapButton from "@/components/SnapButton";
import Skeleton from "@/components/Skeleton";

// Home. The header and camera button show instantly; your classes stream in.
export default function LibraryPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your classes</h1>
        <Link href="/settings" className="text-sm font-semibold text-indigo-600">
          Settings
        </Link>
      </div>
      <Suspense fallback={<Skeleton rows={2} tall />}>
        <ClassGrid />
      </Suspense>
      <SnapButton />
    </main>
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
      <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
        Couldn&apos;t load your classes. Check your internet and refresh.
      </p>
    );
  }
  const classes = (data ?? []) as (ClassRow & { notes: { count: number }[] })[];
  if (classes.length === 0) redirect("/onboarding");

  return (
    <ul className="grid grid-cols-2 gap-3">
      {classes.map((c) => (
        <li key={c.id}>
          <Link
            href={`/class/${c.id}`}
            className="flex h-32 flex-col justify-between rounded-2xl p-4 text-white shadow-sm"
            style={{ backgroundColor: c.color }}
          >
            <span className="text-3xl">{c.emoji}</span>
            <span>
              <span className="block font-semibold leading-tight">{c.name}</span>
              <span className="text-xs opacity-90">
                {c.notes?.[0]?.count ?? 0} {(c.notes?.[0]?.count ?? 0) === 1 ? "note" : "notes"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
