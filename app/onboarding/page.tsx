import OnboardingWizard from "@/components/OnboardingWizard";

export default function OnboardingPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-4 px-4 py-6">
      <h1 className="text-2xl font-bold">Set up your semester</h1>
      <OnboardingWizard />
    </main>
  );
}
