import { Suspense } from "react";
import PageShell from "@/components/PageShell";
import SnapFlow from "@/components/SnapFlow";
import Skeleton from "@/components/Skeleton";
import { createClient } from "@/lib/supabase/server";
import type { AutosortSlot } from "@/lib/autosort";
import type { ClassRow, GroupRow } from "@/lib/types";
import { toNoteLanguage } from "@/lib/language";
import { getT } from "@/lib/i18n/server";

// The title shows instantly; classes + schedule stream in.
export default async function SnapPage({ searchParams }: PageProps<"/snap">) {
  const t = await getT();
  return (
    <PageShell title={t.snap.title} backHref="/library" backLabel={t.common.back} nav>
      <Suspense fallback={<Skeleton rows={2} tall />}>
        <SnapLoader searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function SnapLoader({ searchParams }: { searchParams: PageProps<"/snap">["searchParams"] }) {
  const { classId, groupId } = await searchParams;
  const supabase = await createClient();
  const [classesRes, slotsRes, profileRes, groupsRes] = await Promise.all([
    supabase.from("classes").select("id, name, color, emoji").order("created_at"),
    supabase.from("class_slots").select("class_id, weekday, start_time, end_time"),
    supabase.from("profiles").select("*").maybeSingle(), // "*" so it still works before the language column exists
    supabase.from("groups").select("id, name, code").order("created_at", { ascending: false }), // empty before the groups migration
  ]);

  if (classesRes.error || slotsRes.error) {
    return (
      <p className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
        {(await getT()).snap.loadError}
      </p>
    );
  }
  const classes = (classesRes.data ?? []) as ClassRow[];

  const groups = (groupsRes.data ?? []) as GroupRow[];
  const presetGroup = typeof groupId === "string" && groups.some((g) => g.id === groupId) ? groupId : undefined;
  const preset = typeof classId === "string" && classes.some((c) => c.id === classId) ? classId : undefined;
  const today = new Date().toISOString().slice(0, 10);

  return (
    <SnapFlow
      classes={classes}
      slots={(slotsRes.data ?? []) as AutosortSlot[]}
      semesterStart={profileRes.data?.semester_start ?? today}
      timezone={profileRes.data?.timezone ?? "Asia/Baku"}
      presetClassId={preset}
      groups={groups}
      presetGroupId={presetGroup}
      defaultLanguage={toNoteLanguage((profileRes.data as { note_language?: string } | null)?.note_language)}
    />
  );
}
