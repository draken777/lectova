import Logo from "@/components/Logo";
import OnboardingWizard from "@/components/OnboardingWizard";

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-5 pb-10">
      <Logo />
      <div>
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-ink">Set up your semester</h1>
        <p className="mt-1 text-sm text-muted">Takes about a minute. You can change everything later.</p>
      </div>
      <OnboardingWizard />
    </main>
  );
}
