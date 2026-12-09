import PageShell from "@/components/PageShell";
import SemesterForm from "@/components/SemesterForm";
import ScheduleGrid from "@/components/ScheduleGrid";
import LogoutButton from "@/components/LogoutButton";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import InstallRow from "@/components/InstallRow";
import { card } from "@/components/ui";
import { getT } from "@/lib/i18n/server";

const sectionTitle = "px-1 text-xs font-semibold tracking-wider text-muted uppercase";

// Same building blocks as onboarding, all on one page.
export default async function SettingsPage() {
  const t = await getT();
  return (
    <PageShell title={t.settings.title} backHref="/library" backLabel={t.settings.back}>
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>{t.language.appLanguage}</h2>
        <LocaleSwitcher />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>{t.settings.semester}</h2>
        <div className={`${card} p-4`}>
          <SemesterForm />
        </div>
      </section>
      <section className="flex flex-col gap-2">
        <h2 className={sectionTitle}>{t.settings.schedule}</h2>
        <ScheduleGrid />
        <p className="px-1 text-xs text-muted">{t.settings.scheduleHint}</p>
      </section>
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
