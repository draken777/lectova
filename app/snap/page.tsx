import Link from "next/link";
import { redirect } from "next/navigation";
import PageShell from "@/components/PageShell";
import SnapFlow from "@/components/SnapFlow";
import { createClient } from "@/lib/supabase/server";
import type { AutosortSlot } from "@/lib/autosort";
import type { ClassRow } from "@/lib/types";

export default async function SnapPage({ searchParams }: PageProps<"/snap">) {
  const { classId } = await searchParams;
  const supabase = await createClient();
  const [classesRes, slotsRes, profileRes] = await Promise.all([
    supabase.from("classes").select("id, name, color, emoji").order("created_at"),
    supabase.from("class_slots").select("class_id, weekday, start_time, end_time"),
    supabase.from("profiles").select("semester_start, timezone").maybeSingle(),
  ]);

  if (classesRes.error || slotsRes.error) {
    return (
      <PageShell title="Snap the board" backHref="/library">
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
          Couldn&apos;t load your classes. Check your internet and refresh.
        </p>
      </PageShell>
    );
  }
  const classes = (classesRes.data ?? []) as ClassRow[];
  if (classes.length === 0) redirect("/onboarding");

  const preset = typeof classId === "string" && classes.some((c) => c.id === classId) ? classId : undefined;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <PageShell title="Snap the board" backHref={preset ? `/class/${preset}` : "/library"}>
      <SnapFlow
        classes={classes}
        slots={(slotsRes.data ?? []) as AutosortSlot[]}
        semesterStart={profileRes.data?.semester_start ?? today}
        timezone={profileRes.data?.timezone ?? "Asia/Baku"}
        presetClassId={preset}
      />
      <Link href="/settings" className="text-center text-xs text-gray-400">
        Wrong class or week? Check your schedule in Settings
      </Link>
    </PageShell>
  );
}
