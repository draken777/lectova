"use client";

import { useState } from "react";
import ClassesEditor from "@/components/ClassesEditor";
import ScheduleGrid from "@/components/ScheduleGrid";
import { useT } from "@/components/I18nProvider";

/** Classes + schedule on the Settings page; the schedule reloads when classes change. */
export default function SettingsClasses() {
  const t = useT();
  const [version, setVersion] = useState(0);
  return (
    <>
      <section className="flex flex-col gap-2">
        <h2 className="mt-2 px-1 text-xs font-semibold tracking-wider text-muted uppercase">{t.settings.classes}</h2>
        <ClassesEditor onChange={() => setVersion((v) => v + 1)} />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="mt-2 px-1 text-xs font-semibold tracking-wider text-muted uppercase">{t.settings.schedule}</h2>
        <ScheduleGrid key={version} />
      </section>
    </>
  );
}
