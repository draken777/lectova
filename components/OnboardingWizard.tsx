"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import SemesterForm from "@/components/SemesterForm";
import ClassesEditor from "@/components/ClassesEditor";
import ScheduleGrid from "@/components/ScheduleGrid";
import { card, primaryButton, secondaryButton } from "@/components/ui";

const STEPS = [
  { title: "When did your semester start?", hint: "Step 1 of 3" },
  { title: "Add your classes", hint: "Step 2 of 3" },
  { title: "When are your classes?", hint: "Step 3 of 3 · optional, lets Lectova sort photos automatically" },
];

/** 3 short screens: semester start → classes → weekly times. */
export default function OnboardingWizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [classCount, setClassCount] = useState(0);

  function finish() {
    router.push("/library");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-1.5">
        {STEPS.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-colors ${i <= step ? "bg-brand-600" : "bg-black/[0.07]"}`} />
        ))}
      </div>
      <div>
        <p className="text-xs font-semibold tracking-wide text-brand-600 uppercase">{STEPS[step].hint}</p>
        <h2 className="mt-1 text-xl font-bold text-ink">{STEPS[step].title}</h2>
      </div>

      {step === 0 && (
        <div className={`${card} p-4`}>
          <SemesterForm saveLabel="Next" onSaved={() => setStep(1)} />
        </div>
      )}

      {step === 1 && (
        <>
          <ClassesEditor onChange={(c) => setClassCount(c.length)} />
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(0)} className={`${secondaryButton} flex-1`}>
              Back
            </button>
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={classCount === 0}
              className={`${primaryButton} flex-[2]`}
            >
              {classCount === 0 ? "Add at least 1 class" : "Next"}
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <ScheduleGrid />
          <p className="text-xs text-muted">
            No time to add your schedule? Skip it. You can still snap from inside a class, or add
            times later in Settings.
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setStep(1)} className={`${secondaryButton} flex-1`}>
              Back
            </button>
            <button type="button" onClick={finish} className={`${secondaryButton} flex-1`}>
              Skip
            </button>
            <button type="button" onClick={finish} className={`${primaryButton} flex-[1.5]`}>
              Finish
            </button>
          </div>
        </>
      )}
    </div>
  );
}
