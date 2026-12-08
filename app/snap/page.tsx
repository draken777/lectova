import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import PageShell from "@/components/PageShell";
import SnapFlow from "@/components/SnapFlow";
import Skeleton from "@/components/Skeleton";
import { createClient } from "@/lib/supabase/server";
import type { AutosortSlot } from "@/lib/autosort";
import type { ClassRow } from "@/lib/types";
import { toNoteLanguage } from "@/lib/language";

// The title shows instantly; classes + schedule stream in.
export default function SnapPage({ searchParams }: PageProps<"/snap">) {
  return (
    <PageShell title="Snap the board" backHref="/library">
      <Suspense fallback={<Skeleton rows={2} tall />}>
        <SnapLoader searchParams={searchParams} />
      </Suspense>
      <Link href="/settings" className="text-center text-xs text-muted/70">
        Wrong class or week? Check your schedule in Settings
      </Link>
    </PageShell>
  );
}

async function SnapLoader({ searchParams }: { searchParams: PageProps<"/snap">["searchParams"] }) {
  const { classId } = await searchParams;
  const supabase = await createClient();
  const [classesRes, slotsRes, profileRes] = await Promise.all([
    supabase.from("classes").select("id, name, color, emoji").order("created_at"),
    supabase.from("class_slots").select("class_id, weekday, start_time, end_time"),
    supabase.from("profiles").select("*").maybeSingle(), // "*" so it still works before the language column exists
  ]);

  if (classesRes.error || slotsRes.error) {
    return (
      <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
        Couldn&apos;t load your classes. Check your internet and refresh.
      </p>
    );
  }
  const classes = (classesRes.data ?? []) as ClassRow[];
  if (classes.length === 0) redirect("/onboarding");

  const preset = typeof classId === "string" && classes.some((c) => c.id === classId) ? classId : undefined;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <SnapFlow
      classes={classes}
      slots={(slotsRes.data ?? []) as AutosortSlot[]}
      semesterStart={profileRes.data?.semester_start ?? today}
      timezone={profileRes.data?.timezone ?? "Asia/Baku"}
      presetClassId={preset}
      defaultLanguage={toNoteLanguage((profileRes.data as { note_language?: string } | null)?.note_language)}
    />
  );
}
