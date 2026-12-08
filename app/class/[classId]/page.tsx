import Link from "next/link";
import { notFound } from "next/navigation";
import PageShell from "@/components/PageShell";
import ComingSoon from "@/components/ComingSoon";
import SnapButton from "@/components/SnapButton";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow } from "@/lib/types";

// Class page. Day 2: snap into this class. Day 3 adds the weeks list with notes.
export default async function ClassPage({ params }: PageProps<"/class/[classId]">) {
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
    <PageShell title={`${c.emoji} ${c.name}`} backHref="/library">
      <Link
        href={`/snap?classId=${c.id}`}
        className="flex items-center justify-center gap-2 rounded-2xl py-4 font-semibold text-white"
        style={{ backgroundColor: c.color }}
      >
        📸 Snap a board for {c.name}
      </Link>
      <ComingSoon day="Day 3 (morning): weeks and notes" />
      <SnapButton classId={c.id} />
    </PageShell>
  );
}
