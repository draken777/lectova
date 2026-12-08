"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import SemesterForm from "@/components/SemesterForm";
import ClassesEditor from "@/components/ClassesEditor";
import ScheduleGrid from "@/components/ScheduleGrid";
import { card, primaryButton, secondaryButton } from "@/components/ui";
import { useT } from "@/components/I18nProvider";


/** 3 short screens: semester start → classes → weekly times. */
export default function OnboardingWizard() {
  const router = useRouter();
  const t = useT();
  const STEPS = [
    { title: t.onboarding.step1, hint: t.onboarding.step1Hint },
    { title: t.onboarding.step2, hint: t.onboarding.step2Hint },
    { title: t.onboarding.step3, hint: t.onboarding.step3Hint },
  ];
  const [step, setStep] = useState(0);
  const [classCount, setClassCount] = useState(0);

  function finish() {
    router.push("/library");
    router.refresh();
  }

  const skipThis = () => (step < STEPS.length - 1 ? setStep(step + 1) : finish());
  const skipButton = "h-11 text-sm font-semibold text-muted active:text-ink";

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <div className="flex flex-1 gap-1.5">
          {STEPS.map((_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-brand-600" : "bg-black/[0.07]"}`} />
          ))}
        </div>
        <button type="button" onClick={finish} className="text-sm font-semibold text-brand-600">
          {t.onboarding.skipAll}
        </button>
      </div>
      <div>
        <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase">{STEPS[step].hint}</p>
        <h2 className="mt-1 text-xl font-bold text-ink">{STEPS[step].title}</h2>
      </div>

      {step === 0 && (
        <div className={`${card} p-4`}>
          <SemesterForm saveLabel={t.common.next} onSaved={() => setStep(1)} />
        </div>
      )}

      {step === 1 && (
        <>
          <ClassesEditor onChange={(c) => setClassCount(c.length)} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(0)} className={`${secondaryButton} flex-1`}>
              {t.common.back}
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={classCount === 0}
              className={`${primaryButton} flex-[2]`}
            >
              {classCount === 0 ? t.onboarding.addOrSkip : t.common.next}
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <ScheduleGrid />
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(1)} className={`${secondaryButton} flex-1`}>
              {t.common.back}
            </button>
            <button type="button" onClick={finish} className={`${primaryButton} flex-[2]`}>
              {t.onboarding.finish}
            </button>
          </div>
        </>
      )}

      <button type="button" onClick={skipThis} className={skipButton}>
        {t.onboarding.skipStep}
      </button>
      <p className="-mt-3 text-center text-xs text-muted">{t.onboarding.later}</p>
    </div>
  );
}
