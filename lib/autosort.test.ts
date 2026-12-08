import { describe, expect, it } from "vitest";
import { autosort, daysBetween, localParts, weekNumberFor, type AutosortSlot } from "./autosort";

const TZ = "Asia/Baku"; // UTC+4, no daylight saving
// Baku local time → Date. 2026-12-07 is a Monday.
const baku = (iso: string) => new Date(`${iso}+04:00`);

const slots: AutosortSlot[] = [
  { class_id: "pp1", weekday: 1, start_time: "10:00:00", end_time: "11:15:00" }, // Mon
  { class_id: "linalg", weekday: 1, start_time: "13:00:00", end_time: "14:15:00" }, // Mon
  { class_id: "physics", weekday: 3, start_time: "16:00:00", end_time: "17:15:00" }, // Wed
];
const base = { slots, semesterStart: "2026-09-14", timezone: TZ };

describe("localParts", () => {
  it("uses the student's timezone, not UTC", () => {
    // 2026-12-07 22:30 UTC is already Tuesday 02:30 in Baku
    const p = localParts(new Date("2026-12-07T22:30:00Z"), TZ);
    expect(p).toEqual({ date: "2026-12-08", weekday: 2, minutes: 150 });
  });
  it("Sunday is 7", () => {
    expect(localParts(baku("2026-12-13T12:00:00"), TZ).weekday).toBe(7);
  });
  it("falls back to UTC for an unknown timezone", () => {
    expect(localParts(new Date("2026-12-07T10:00:00Z"), "Not/AZone").minutes).toBe(600);
  });
});

describe("week number", () => {
  it("first day is week 1, day 7 is week 2", () => {
    expect(weekNumberFor("2026-09-14", "2026-09-14")).toBe(1);
    expect(weekNumberFor("2026-09-14", "2026-09-20")).toBe(1);
    expect(weekNumberFor("2026-09-14", "2026-09-21")).toBe(2);
  });
  it("before semester start clamps to 1", () => {
    expect(weekNumberFor("2026-09-14", "2026-09-01")).toBe(1);
  });
  it("far after the semester clamps to 20", () => {
    expect(weekNumberFor("2026-09-14", "2027-06-01")).toBe(20);
  });
  it("daysBetween works across month ends", () => {
    expect(daysBetween("2026-01-30", "2026-03-01")).toBe(30);
  });
});

describe("autosort", () => {
  it("during class → that class, high confidence (the demo: PP1 Monday 10:40, week 13)", () => {
    expect(autosort({ ...base, takenAt: baku("2026-12-07T10:40:00") })).toEqual({
      classId: "pp1",
      weekNumber: 13,
      confidence: "high",
    });
  });
  it("15 minutes before start still matches", () => {
    expect(autosort({ ...base, takenAt: baku("2026-12-07T09:45:00") }).classId).toBe("pp1");
  });
  it("exactly at slot end matches", () => {
    const r = autosort({ ...base, takenAt: baku("2026-12-07T11:15:00") });
    expect(r).toMatchObject({ classId: "pp1", confidence: "high" });
  });
  it("up to 30 minutes after the end still matches", () => {
    const r = autosort({ ...base, takenAt: baku("2026-12-07T11:45:00") });
    expect(r).toMatchObject({ classId: "pp1", confidence: "high" });
  });
  it("outside every window → nearest class that day, low confidence", () => {
    const r = autosort({ ...base, takenAt: baku("2026-12-07T12:30:00") }); // 75 min after PP1, 30 before LinAlg
    expect(r).toMatchObject({ classId: "linalg", confidence: "low" });
  });
  it("Sunday with no classes → no suggestion", () => {
    expect(autosort({ ...base, takenAt: baku("2026-12-13T10:30:00") })).toEqual({
      classId: null,
      weekNumber: 13,
      confidence: "low",
    });
  });
  it("no slots at all → no class, but still a week", () => {
    const r = autosort({ ...base, slots: [], takenAt: baku("2026-12-09T16:30:00") });
    expect(r).toEqual({ classId: null, weekNumber: 13, confidence: "low" });
  });
  it("before semester start → week 1", () => {
    const r = autosort({ ...base, takenAt: baku("2026-09-07T10:30:00") });
    expect(r).toMatchObject({ classId: "pp1", weekNumber: 1 });
  });
  it("overlapping windows pick the slot the photo is inside", () => {
    const tight: AutosortSlot[] = [
      { class_id: "a", weekday: 1, start_time: "10:00", end_time: "11:15" },
      { class_id: "b", weekday: 1, start_time: "11:25", end_time: "12:40" },
    ];
    const r = autosort({ ...base, slots: tight, takenAt: baku("2026-12-07T11:30:00") });
    expect(r).toMatchObject({ classId: "b", confidence: "high" });
  });
});
