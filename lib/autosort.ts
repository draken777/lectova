// Guesses which class + week a board photo belongs to, from the photo time and the
// student's weekly schedule. See mds/TECH_SPEC.md §5. Pure functions, unit tested.

export type AutosortSlot = {
  class_id: string;
  weekday: number; // 1 = Monday … 7 = Sunday
  start_time: string; // "10:00" or "10:00:00"
  end_time: string;
};

export type AutosortInput = {
  takenAt: Date;
  slots: AutosortSlot[];
  semesterStart: string; // "YYYY-MM-DD"
  timezone: string; // e.g. "Asia/Baku"
};

export type AutosortResult = {
  classId: string | null;
  weekNumber: number;
  confidence: "high" | "low";
};

const BEFORE_MIN = 15; // students may snap a bit before class starts…
const AFTER_MIN = 30; // …and often right after it ends
export const MAX_WEEK = 20;

/** "10:05" / "10:05:00" → minutes since midnight */
export function toMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Date + weekday + time of day as seen in the student's timezone. */
export function localParts(date: Date, timezone: string) {
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    }).formatToParts(date);
  } catch {
    return localParts(date, "UTC"); // unknown timezone string
  }
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    weekday: weekdays.indexOf(get("weekday")) + 1,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Whole days from a to b (both "YYYY-MM-DD"). Negative if b is before a. */
export function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}

export function weekNumberFor(semesterStart: string, localDate: string): number {
  const week = Math.floor(daysBetween(semesterStart, localDate) / 7) + 1;
  return Math.min(MAX_WEEK, Math.max(1, week));
}

/** How far a time is from a slot (0 if inside it). */
function distanceToSlot(minutes: number, slot: AutosortSlot) {
  const start = toMinutes(slot.start_time);
  const end = toMinutes(slot.end_time);
  if (minutes < start) return start - minutes;
  if (minutes > end) return minutes - end;
  return 0;
}

export function autosort({ takenAt, slots, semesterStart, timezone }: AutosortInput): AutosortResult {
  const local = localParts(takenAt, timezone);
  const weekNumber = weekNumberFor(semesterStart, local.date);
  const today = slots.filter((s) => s.weekday === local.weekday);

  const inWindow = today.filter(
    (s) =>
      local.minutes >= toMinutes(s.start_time) - BEFORE_MIN &&
      local.minutes <= toMinutes(s.end_time) + AFTER_MIN,
  );
  const byDistance = (list: AutosortSlot[]) =>
    [...list].sort((a, b) => distanceToSlot(local.minutes, a) - distanceToSlot(local.minutes, b))[0];

  if (inWindow.length > 0) {
    return { classId: byDistance(inWindow).class_id, weekNumber, confidence: "high" };
  }
  if (today.length > 0) {
    return { classId: byDistance(today).class_id, weekNumber, confidence: "low" };
  }
  return { classId: null, weekNumber, confidence: "low" };
}
