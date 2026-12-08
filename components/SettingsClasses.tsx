"use client";

import { useState } from "react";
import ClassesEditor from "@/components/ClassesEditor";
import ScheduleGrid from "@/components/ScheduleGrid";

/** Classes + schedule on the Settings page; the schedule reloads when classes change. */
export default function SettingsClasses() {
  const [version, setVersion] = useState(0);
  return (
    <>
      <section className="flex flex-col gap-2">
        <h2 className="mt-2 px-1 text-xs font-semibold tracking-wider text-muted uppercase">Classes</h2>
        <ClassesEditor onChange={() => setVersion((v) => v + 1)} />
      </section>
      <section className="flex flex-col gap-2">
        <h2 className="mt-2 px-1 text-xs font-semibold tracking-wider text-muted uppercase">Weekly schedule</h2>
        <ScheduleGrid key={version} />
      </section>
    </>
  );
}
