import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import ComingSoon from "@/components/ComingSoon";
import Skeleton from "@/components/Skeleton";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";

// Class page. The back link shows instantly; the class streams in.
// Day 3 adds the weeks list with notes.
export default function ClassPage({ params }: PageProps<"/class/[classId]">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <Link href="/library" className="text-sm text-indigo-600">
        ← Back
      </Link>
      <Suspense fallback={<Skeleton rows={2} />}>
        <ClassContent params={params} />
      </Suspense>
    </main>
  );
}

async function ClassContent({ params }: { params: PageProps<"/class/[classId]">["params"] }) {
  const { classId } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("classes")
    .select("id, name, color, emoji")
    .eq("id", classId)
    .maybeSingle();
  if (!data) notFound();
  const c = data as ClassRow;

  return (
    <>
      <h1 className="text-2xl font-bold">
        {c.emoji} {c.name}
      </h1>
      <Link
        href={`/snap?classId=${c.id}`}
        className="flex items-center justify-center gap-2 rounded-2xl py-4 font-semibold text-white"
        style={{ backgroundColor: c.color }}
      >
        📸 Snap a board for {c.name}
      </Link>
      <ComingSoon day="Day 3 (morning): weeks and notes" />
    </>
  );
}
