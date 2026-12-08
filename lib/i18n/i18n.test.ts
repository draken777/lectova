import { describe, expect, it } from "vitest";
import { azOrdinal } from "./az";
import { getDict, localeFromHeader } from "./index";

describe("i18n", () => {
  it("Azerbaijani ordinals", () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 13, 16, 20, 40].map(azOrdinal)).toEqual([
      "1-ci", "2-ci", "3-cü", "4-cü", "5-ci", "6-cı", "7-ci", "8-ci", "9-cu", "10-cu", "13-cü", "16-cı", "20-ci", "40-cı",
    ]);
  });
  it("Russian plurals", () => {
    const ru = getDict("ru").common;
    expect([1, 2, 5, 11, 21, 22].map(ru.notesCount)).toEqual([
      "1 заметка", "2 заметки", "5 заметок", "11 заметок", "21 заметка", "22 заметки",
    ]);
  });
  it("browser language", () => {
    expect(localeFromHeader("az-AZ,az;q=0.9,en;q=0.8")).toBe("az");
    expect(localeFromHeader("ru-RU,ru;q=0.9")).toBe("ru");
    expect(localeFromHeader("de-DE,en;q=0.5")).toBe("en");
    expect(localeFromHeader(null)).toBe("en");
  });
});
