import PageShell from "@/components/PageShell";
import SemesterForm from "@/components/SemesterForm";
import SettingsClasses from "@/components/SettingsClasses";
import LogoutButton from "@/components/LogoutButton";

// Same building blocks as onboarding, all on one page.
export default function SettingsPage() {
  return (
    <PageShell title="Settings" backHref="/library">
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Semester</h2>
        <SemesterForm />
      </section>
      <SettingsClasses />
      <div className="pt-4">
        <LogoutButton />
      </div>
    </PageShell>
  );
}
