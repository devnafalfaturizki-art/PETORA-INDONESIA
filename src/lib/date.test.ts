import { describe, expect, it } from "vitest";
import {
  formatDateOnly,
  formatDateTime,
  formatDateTimeLocal,
  getLocalDayRange,
  getLocalDateRange,
} from "./date";

describe("business date helpers", () => {
  it("creates a Jakarta local-day range", () => {
    const range = getLocalDayRange(
      "Asia/Jakarta",
      new Date("2026-12-12T12:00:00Z"),
    );

    expect(range.start.toISOString()).toBe("2026-12-11T17:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-12T17:00:00.000Z");
  });

  it("creates an inclusive date range in Jakarta", () => {
    const range = getLocalDateRange("Asia/Jakarta", "2026-12-01", "2026-12-31");

    expect(range?.start.toISOString()).toBe("2026-11-30T17:00:00.000Z");
    expect(range?.end.toISOString()).toBe("2026-12-31T17:00:00.000Z");
  });

  it("rejects invalid calendar dates", () => {
    expect(
      getLocalDateRange("Asia/Jakarta", "2026-02-31", "2026-03-01"),
    ).toBeNull();
  });

  it("formats in Jakarta timezone", () => {
    expect(formatDateTime(new Date("2026-12-12T12:00:00Z"))).toContain("19.00");
  });

  it("formats date-only values as ISO", () => {
    expect(formatDateOnly(new Date("2026-12-12T12:00:00Z"))).toBe("2026-12-12");
  });

  it("formats datetime-local values in Jakarta timezone", () => {
    expect(formatDateTimeLocal(new Date("2026-12-12T12:00:00Z"))).toBe(
      "2026-12-12T19:00",
    );
  });
});
