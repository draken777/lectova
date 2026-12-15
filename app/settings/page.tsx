import PageShell from "@/components/PageShell";
import SemesterForm from "@/components/SemesterForm";
import ScheduleGrid from "@/components/ScheduleGrid";
import LogoutButton from "@/components/LogoutButton";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import ThemeSwitcher from "@/components/ThemeSwitcher";
import InstallRow from "@/components/InstallRow";
import { card } from "@/components/ui";
import Skeleton from "@/components/Skeleton";
import { getT } from "@/lib/i18n/server";
import { createClient } from "@/lib/supabase/server";
import type { ClassRow, SlotRow } from "@/lib/types";
import { Suspense } from "react";

const sectionTitle = "px-1 text-xs font-semibold tracking-wider text-muted uppercase";

// Same building blocks as onboarding, all on one page.
export default async function SettingsPage() {
  const t = await getT();
  return (
    <PageShell title={t.settings.title} backHref="/library" backLabel={t.settings.back} nav>
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>{t.language.appLanguage}</h2>
        <LocaleSwitcher />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>{t.theme.title}</h2>
        <ThemeSwitcher />
        <p className="px-1 text-xs text-muted">{t.theme.hint}</p>
      </section>
      <Suspense fallback={<Skeleton rows={3} />}>
        <SemesterAndSchedule />
      </Suspense>
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>{t.install.settingsTitle}</h2>
        <InstallRow />
      </section>
      <div className="flex justify-center pt-4">
        <LogoutButton />
      </div>
    </PageShell>
  );
}

/** Semester + schedule, loaded on the server in one go (was: two extra waits after the page opened). */
async function SemesterAndSchedule() {
  const t = await getT();
  const supabase = await createClient();
  const [profileRes, classesRes, slotsRes] = await Promise.all([
    supabase.from("profiles").select("semester_start").maybeSingle(),
    supabase.from("classes").select("id, name, color, emoji").order("created_at"),
    supabase
      .from("class_slots")
      .select("id, class_id, weekday, start_time, end_time")
      .order("weekday")
      .order("start_time"),
  ]);
  // If anything failed, let the forms load (and show their own error) in the browser.
  const ok = !profileRes.error && !classesRes.error && !slotsRes.error;
  return (
    <>
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>{t.settings.semester}</h2>
        <div className={`${card} p-4`}>
          <SemesterForm initialDate={ok ? (profileRes.data?.semester_start ?? null) : undefined} />
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>{t.settings.schedule}</h2>
        <ScheduleGrid
          initial={ok ? { classes: (classesRes.data ?? []) as ClassRow[], slots: (slotsRes.data ?? []) as SlotRow[] } : undefined}
        />
        <p className="px-1 text-xs text-muted">{t.settings.scheduleHint}</p>
      </section>
    </>
  );
}
