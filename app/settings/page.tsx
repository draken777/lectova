import PageShell from "@/components/PageShell";
import SemesterForm from "@/components/SemesterForm";
import SettingsClasses from "@/components/SettingsClasses";
import LogoutButton from "@/components/LogoutButton";
import { card } from "@/components/ui";

// Same building blocks as onboarding, all on one page.
export default function SettingsPage() {
  return (
    <PageShell title="Settings" backHref="/library" backLabel="Classes">
      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-xs font-semibold tracking-wider text-muted uppercase">Semester</h2>
        <div className={`${card} p-4`}>
          <SemesterForm />
        </div>
      </section>
      <SettingsClasses />
      <div className="flex justify-center pt-4">
        <LogoutButton />
      </div>
    </PageShell>
  );
}
