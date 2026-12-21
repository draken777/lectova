import { describe, expect, it } from "vitest";
import { examCacheKey, MAX_NOTE_CHARS, MAX_TOTAL_CHARS, packNotes, parseExamPack } from "./exam";

describe("packNotes", () => {
  it("orders notes by week and labels them", () => {
    const { text, trimmed } = packNotes([
      { week_number: 3, topic: "Loops", content_md: "for i…" },
      { week_number: 1, topic: null, content_md: "intro" },
    ]);
    expect(text.indexOf("Week 1")).toBeLessThan(text.indexOf("Week 3 · Loops"));
    expect(trimmed).toBe(false);
  });

  it("shortens a very long note", () => {
    const { text, trimmed } = packNotes([{ week_number: 1, topic: null, content_md: "x".repeat(MAX_NOTE_CHARS + 50) }]);
    expect(trimmed).toBe(true);
    expect(text).toContain("note shortened");
  });

  it("stops before the total limit", () => {
    const notes = Array.from({ length: 20 }, (_, i) => ({ week_number: i + 1, topic: null, content_md: "y".repeat(MAX_NOTE_CHARS) }));
    const { text, trimmed } = packNotes(notes);
    expect(trimmed).toBe(true);
    expect(text.length).toBeLessThanOrEqual(MAX_TOTAL_CHARS);
  });
});

describe("parseExamPack", () => {
  it("accepts a good pack and drops empty questions", () => {
    const pack = parseExamPack({
      summary: " ## Week 1\nStuff ",
      formulas: "",
      questions: [{ question: "What is F?", answer: "ma" }, { question: " ", answer: "x" }, null],
    });
    expect(pack).toEqual({ summary: "## Week 1\nStuff", formulas: "", questions: [{ question: "What is F?", answer: "ma" }] });
  });

  it("rejects broken output", () => {
    expect(parseExamPack(null)).toBeNull();
    expect(parseExamPack({ summary: "x", questions: [] })).toBeNull();
    expect(parseExamPack({ summary: 3, questions: [{ question: "a", answer: "b" }] })).toBeNull();
  });
});

it("cache key ignores week order", () => {
  expect(examCacheKey("c1", [3, 1, 2])).toBe(examCacheKey("c1", [1, 2, 3]));
});
