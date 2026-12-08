import Logo from "@/components/Logo";
import LocaleSwitcher from "@/components/LocaleSwitcher";
import OnboardingWizard from "@/components/OnboardingWizard";
import { getT } from "@/lib/i18n/server";

export default async function OnboardingPage() {
  const t = await getT();
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-5 pb-10">
      <div className="flex items-center justify-between">
        <Logo />
        <LocaleSwitcher compact />
      </div>
      <div>
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-ink">{t.onboarding.title}</h1>
        <p className="mt-1 text-sm text-muted">{t.onboarding.subtitle}</p>
      </div>
      <OnboardingWizard />
    </main>
  );
}
